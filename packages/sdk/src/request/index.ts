import { getErrorMessage } from "../helpers";

import { FsRequestError } from "./base";

import type {
  FsRequestInit,
  FsRequestOption,
  FsResponseError,
  IRequest,
  RequestMethod,
  RequestResult,
} from "./base";

export * from "./base";

// The header is a number of seconds or a date. Only the number is used here.
const parseRetryAfter = (value: string | null): number | undefined =>
  value && /^\d+$/.test(value) ? Number(value) : undefined;

export class FsRequest implements IRequest {
  private _baseApiUrl: string;
  private _refreshInFlight?: Promise<boolean>;
  public getAuthToken: FsRequestOption["getAuthToken"];

  constructor(
    private _baseUrl: string,
    private option: FsRequestOption,
  ) {
    this.option = this.option ?? {};
    this.option.apiBaseName = this.option.apiBaseName ?? "api";
    this._baseApiUrl = this._baseUrl + "/" + this.option.apiBaseName;
    this.getAuthToken = this.option.getAuthToken;
  }

  /**
   * Set the callback function to refresh the auth token.
   * This is called on 401 errors to attempt token refresh before retrying.
   */
  setRefreshAuthToken(callback: () => Promise<boolean>): void {
    this.option.refreshAuthToken = callback;
  }

  baseUrl = () => this._baseUrl;
  baseApiUrl = () => this._baseApiUrl;

  /**
   * Collapses concurrent refresh attempts into a single call. The server
   * rotates the refresh token and drops the old session, so a second refresh
   * racing the first would present a token that no longer exists and log the
   * user out right after a successful refresh.
   */
  private refreshAuthTokenOnce(): Promise<boolean> {
    const refreshAuthToken = this.option.refreshAuthToken;
    if (!refreshAuthToken) {
      return Promise.resolve(false);
    }

    if (!this._refreshInFlight) {
      const pending = (async () => {
        try {
          return await refreshAuthToken();
        } catch {
          return false;
        }
      })();

      this._refreshInFlight = pending;
      // Compare identity before clearing: a callback that rejects synchronously
      // settles `pending` before the assignment above runs, and an unguarded
      // reset would then wipe the promise of the next refresh instead.
      void pending.finally(() => {
        if (this._refreshInFlight === pending) {
          this._refreshInFlight = undefined;
        }
      });
    }

    return this._refreshInFlight;
  }

  /**
   * @internal Implementation detail of {@link createRequest}; not intended for
   * direct use. Kept public for backward compatibility — scheduled to become
   * non-public in the next major.
   * @deprecated
   */
  async createRequestHeader<TData>(
    headers?: RequestInit["headers"],
    data?: TData,
  ) {
    let requestHeaders: Record<string, string> = {
      "Content-Type": "application/json;charset=utf-8",
    };

    if (Array.isArray(headers)) {
      for (const [key, value] of headers) {
        requestHeaders[key] = value;
      }
    } else if (headers instanceof Headers) {
      requestHeaders = {
        ...requestHeaders,
        ...Object.fromEntries(headers.entries()),
      };
    } else {
      requestHeaders = { ...requestHeaders, ...headers };
    }

    if (data instanceof FormData) {
      delete requestHeaders["Content-Type"];
    }

    if (this.option.disableAutoAuthHeader) {
      return requestHeaders;
    }

    const authToken = await this.getAuthToken?.();
    if (authToken) {
      if (this.option.authUseXAuthTokenHeader) {
        requestHeaders["X-Auth-Token"] = authToken;
      } else if (this.option.authCookieName) {
        const existingCookie = requestHeaders["Cookie"];
        requestHeaders["Cookie"] = existingCookie
          ? `${existingCookie};${this.option.authCookieName}=${authToken}`
          : `${this.option.authCookieName}=${authToken}`;
      } else {
        requestHeaders["Authorization"] = `Bearer ${authToken}`;
      }
    }

    return requestHeaders;
  }

  /**
   * @internal Implementation detail of {@link createRequest}; not intended for
   * direct use. Kept public for backward compatibility — scheduled to become
   * non-public in the next major.
   * @deprecated
   */
  async createRequestInit<TData>(
    method: string,
    data?: TData,
    requestInit?: FsRequestInit<TData>,
  ): Promise<RequestInit> {
    const { headers, data: _, onResponse: __, ...restInit } = requestInit ?? {};
    requestInit = {
      mode: "cors",
      cache: "no-cache",
      credentials: "same-origin",
      redirect: "follow",
      referrerPolicy: "strict-origin-when-cross-origin",
      ...restInit,
      method,
      headers: await this.createRequestHeader(headers, data),
    };

    if (data) {
      requestInit.body = data instanceof FormData ? data : JSON.stringify(data);
    }

    return requestInit;
  }

  /**
   * @internal Implementation detail of {@link createRequest}; not intended for
   * direct use. Kept public for backward compatibility — scheduled to become
   * non-public in the next major.
   * @deprecated
   */
  createRequestUrl(url: string): string {
    return !url.startsWith("http://") && !url.startsWith("https://")
      ? this._baseApiUrl + url
      : url;
  }

  async createRequest<TResult = Response, TData = unknown>(
    method: RequestMethod,
    url: string,
    init: FsRequestInit<TData> & { rawResponse: true },
    isRetry?: boolean,
  ): Promise<TResult>;
  async createRequest<TResult = unknown, TData = unknown>(
    method: RequestMethod,
    url: string,
    init?: FsRequestInit<TData>,
    isRetry?: boolean,
  ): Promise<TResult>;
  async createRequest<TResult = unknown, TData = unknown>(
    method: RequestMethod,
    url: string,
    init?: FsRequestInit<TData>,
    isRetry = false,
  ): Promise<Response | TResult> {
    const sentToken = await this.getAuthToken?.();
    const requestInit = await this.createRequestInit(method, init?.data, init);
    const response = await fetch(this.createRequestUrl(url), requestInit);
    if (init?.rawResponse) {
      return response;
    }

    if (!response.ok) {
      // Handle 401 Unauthorized - attempt token refresh and retry once
      if (
        response.status === 401 &&
        !isRetry &&
        !init?.skipAuthRefresh &&
        this.option.refreshAuthToken
      ) {
        // Another tab may have stored a new token while this request was sent.
        const token = await this.getAuthToken?.();
        const isReplaced = Boolean(token) && token !== sentToken;
        if (isReplaced || (await this.refreshAuthTokenOnce())) {
          // Retry the request with new token
          return this.createRequest<TResult, TData>(method, url, init, true);
        }
      }

      let msg = response.statusText ?? `HTTP error! status: ${response.status}`;
      let details: FsResponseError | undefined;
      try {
        const text = await response.text();
        try {
          const errorResponse = JSON.parse(text);
          msg = getErrorMessage(errorResponse.error, msg);
          details = errorResponse.error;
        } catch {
          msg = text || msg;
        }
      } catch (error) {
        const err = error instanceof Error ? error.message : String(error);
        msg = `${msg} (Failed to read error details: ${err})`;
      }

      throw new FsRequestError(
        msg,
        response.status,
        parseRetryAfter(response.headers.get("Retry-After")),
        details,
      );
    }

    const result: RequestResult<TResult> = await response.json();
    if ("error" in result) {
      throw new FsRequestError(getErrorMessage(result.error));
    }

    init?.onResponse?.(response);

    return result.data;
  }

  async get<TResult = unknown>(url: string, init?: FsRequestInit) {
    return this.createRequest<TResult>("GET", url, init);
  }

  async post<TResult, TData>(url: string, init?: FsRequestInit<TData>) {
    return this.createRequest<TResult, TData>("POST", url, init);
  }

  async put<TResult, TData>(url: string, init?: FsRequestInit<TData>) {
    return this.createRequest<TResult, TData>("PUT", url, init);
  }

  async delete<TResult = unknown>(url: string, init?: FsRequestInit) {
    return this.createRequest<TResult>("DELETE", url, init);
  }

  async patch<TResult, TData>(url: string, init?: FsRequestInit<TData>) {
    return this.createRequest<TResult, TData>("PATCH", url, init);
  }

  async head<TResult = unknown>(url: string, init?: FsRequestInit) {
    return this.createRequest<TResult>("HEAD", url, init);
  }

  async options<TResult = unknown>(url: string, init?: FsRequestInit) {
    return this.createRequest<TResult>("OPTIONS", url, init);
  }

  async connect<TResult = unknown>(url: string, init?: FsRequestInit) {
    return this.createRequest<TResult>("CONNECT", url, init);
  }

  async trace<TResult = unknown>(url: string, init?: FsRequestInit) {
    return this.createRequest<TResult>("TRACE", url, init);
  }
}
