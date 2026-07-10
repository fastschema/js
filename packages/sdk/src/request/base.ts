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
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
    this.isNetworkError = message.includes("Failed to fetch");
  }
}

export type FsResponseError = {
  message: string;
  code?: string;
  detail?: string;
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
