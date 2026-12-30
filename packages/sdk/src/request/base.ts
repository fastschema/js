export type RequestMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "DELETE"
  | "PATCH"
  | "HEAD"
  | "OPTIONS"
  | "CONNECT"
  | "TRACE";

export class FsRequestError extends Error {
  public isNetworkError?: boolean;
  // HTTP status code when the error originates from a non-ok response.
  // Undefined for network/parse failures that never reached a response.
  public status?: number;
  // Seconds to wait before the next try, from the Retry-After header.
  public retryAfter?: number;
  // The code and the data of the error in the response, if it has them.
  public code?: string;
  public data?: unknown;
  constructor(
    message: string,
    status?: number,
    retryAfter?: number,
    details?: Pick<FsResponseError, "code" | "data">,
  ) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
    this.code = details?.code;
    this.data = details?.data;
    this.isNetworkError = message.includes("Failed to fetch");
  }
}

export type FsResponseError = {
  message: string;
  code?: string;
  detail?: string;
  data?: unknown;
};

export interface FsRequestOption {
  apiBaseName?: string;
  authCookieName?: string;
  disableAutoAuthHeader?: boolean;
  authUseXAuthTokenHeader?: boolean;
  getAuthToken: (authKey?: string) => Promise<string | undefined>;
  /**
   * Optional callback to refresh the auth token when a 401 error is received.
   * Returns true if refresh was successful and request should be retried.
   */
  refreshAuthToken?: () => Promise<boolean>;
}

export type FsRequestInit<TData = unknown> = RequestInit & {
  data?: TData;
  rawResponse?: boolean;
  /** Called with the response of a request that succeeded, to read its headers. */
  onResponse?: (response: Response) => void;
  /**
   * Opt this request out of the 401 refresh interceptor. Mandatory for the
   * refresh endpoint itself: without it, a rejected refresh triggers another
   * refresh and recurses forever.
   */
  skipAuthRefresh?: boolean;
};

export type RequestResult<TData> =
  | {
      error: FsResponseError | string;
    }
  | {
      data: TData;
    };

export interface IRequest {
  baseUrl: () => string;
  baseApiUrl: () => string;
  getAuthToken: FsRequestOption["getAuthToken"];
  get: <TResult = unknown>(
    url: string,
    init?: FsRequestInit<unknown>,
  ) => Promise<TResult>;
  post: <TResult = unknown, TData = unknown>(
    url: string,
    init?: FsRequestInit<TData>,
  ) => Promise<TResult>;
  put: <TResult = unknown, TData = unknown>(
    url: string,
    init?: FsRequestInit<TData>,
  ) => Promise<TResult>;
  delete: <TResult = unknown>(
    url: string,
    init?: FsRequestInit<unknown>,
  ) => Promise<TResult>;
  patch: <TResult = unknown, TData = unknown>(
    url: string,
    init?: FsRequestInit<TData>,
  ) => Promise<TResult>;
  head: <TResult = unknown>(
    url: string,
    init?: FsRequestInit<unknown>,
  ) => Promise<TResult>;
  options: <TResult = unknown>(
    url: string,
    init?: FsRequestInit<unknown>,
  ) => Promise<TResult>;
  connect: <TResult = unknown>(
    url: string,
    init?: FsRequestInit<unknown>,
  ) => Promise<TResult>;
  trace: <TResult = unknown>(
    url: string,
    init?: FsRequestInit<unknown>,
  ) => Promise<TResult>;
}
