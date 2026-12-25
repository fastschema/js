import { FsRequestError } from "../request/base";

import { parseUserInfo } from "./base";

import type { AuthData } from "./base";
import type { IRequest } from "../request/base";
import type { User } from "../types";
import type { AuthStore } from "./store";
import type {
  ChangeEmailData,
  ChangePasswordData,
  LoginData,
  PasswordRecovery,
  PasswordRecoveryCode,
  ResetPasswordData,
  SetupData,
  UserActivationStatus,
  UserRegisterData,
} from "../types/auth";

export * from "./store";
export * from "./base";

const SHARED_TOKEN_ATTEMPTS = 6;
const SHARED_TOKEN_INTERVAL_MS = 200;

/** Lets only one tab refresh at a time, in browsers that have locks. */
const withRefreshLock = async <T>(run: () => Promise<T>): Promise<T> => {
  const locks = globalThis.navigator?.locks;
  const result = locks ? locks.request("fastschema-refresh", run) : run();
  return result as Promise<T>;
};

export class Auth {
  private authData?: AuthData;
  constructor(
    private store: AuthStore,
    private request: IRequest,
  ) {}

  useToken(token: string) {
    this.authData = parseUserInfo(token);
  }

  async data() {
    if (!this.authData) {
      const token = await this.store.getToken();
      if (token) {
        this.useToken(token);
      }
    }
    return this.authData;
  }

  async user() {
    const authData = await this.data();
    return authData?.user;
  }

  async me() {
    const user = await this.request.get<User>("/auth/me");
    return user;
  }

  async logout() {
    // The server ends the session of either token. Without refresh tokens an
    // access token stays valid for days, so it has to be revoked as well.
    const refreshToken = await this.store.getRefreshToken();
    if (refreshToken || (await this.store.getToken())) {
      try {
        await this.request.post<boolean>(`/auth/logout`, {
          data: refreshToken ? { refresh_token: refreshToken } : {},
          skipAuthRefresh: true,
        });
      } catch {
        // Ignore errors - we still want to clear local state
      }
    }

    this.authData = undefined;
    await this.store.clearToken();
    await this.store.clearRefreshToken();
  }

  // Create the initial root user. Only available before the app is set up,
  // gated server-side by a one-time setup token. Returns true on success.
  async setup(data: SetupData): Promise<boolean> {
    return this.request.post<boolean>(`/setup`, { data });
  }

  // Use for local login or oauth login
  async login(provider: string, data?: LoginData) {
    const loginResponse = await this.request.post<AuthData>(
      `/auth/${provider}/login`,
      { data },
    );
    this.authData = {
      ...parseUserInfo(loginResponse.token),
      ...loginResponse,
    };

    await this.store.setToken(this.authData.token, loginResponse.expires);

    // Store refresh token if present in response
    if (loginResponse.refresh_token) {
      await this.store.setRefreshToken(
        loginResponse.refresh_token,
        loginResponse.refresh_token_expires,
      );
    }

    return this.authData;
  }

  // Redeem a one-time auth code (delivered by a browser-mediated social login
  // redirect) for the token, then persist it via the configured auth store. The
  // store decides where the token lives (cookie, localStorage, ...), so callers
  // are decoupled from the storage mechanism.
  async exchange(code: string, codeVerifier?: string): Promise<AuthData> {
    const response = await this.request.post<AuthData>(`/auth/exchange`, {
      data: { code, code_verifier: codeVerifier },
    });

    this.authData = {
      ...parseUserInfo(response.token),
      ...response,
    };

    await this.store.setToken(this.authData.token, response.expires);

    if (response.refresh_token) {
      await this.store.setRefreshToken(
        response.refresh_token,
        response.refresh_token_expires,
      );
    }

    return this.authData;
  }

  // Refresh access token using refresh token.
  // Resolves to undefined instead of throwing when the session is definitively
  // gone, so callers can tell "signed out" apart from "server unreachable".
  async refreshToken(): Promise<AuthData | undefined> {
    const refreshToken = await this.store.getRefreshToken();
    if (!refreshToken) {
      return undefined;
    }

    return withRefreshLock(async () => {
      const refreshed = await this.refreshedElsewhere(refreshToken);
      return refreshed ?? this.sendRefresh(refreshToken);
    });
  }

  // All tabs of a browser share the stored tokens. If the stored refresh token
  // is not the given one, another tab has refreshed the session already.
  private async refreshedElsewhere(
    refreshToken: string,
  ): Promise<AuthData | undefined> {
    const [token, current] = await Promise.all([
      this.store.getToken(),
      this.store.getRefreshToken(),
    ]);
    if (!token || !current || current === refreshToken) {
      return undefined;
    }
    this.authData = { ...parseUserInfo(token), token, refresh_token: current };
    return this.authData;
  }

  private async sendRefresh(
    refreshToken: string,
  ): Promise<AuthData | undefined> {
    let response: AuthData;
    try {
      response = await this.request.post<AuthData>(`/auth/token/refresh`, {
        data: { refresh_token: refreshToken },
        skipAuthRefresh: true,
      });
    } catch (error) {
      const status = error instanceof FsRequestError ? error.status : undefined;

      // The server answers 503 when the same refresh token was used a moment
      // ago. The tokens of that other request arrive shortly.
      const attempts = status === 503 ? SHARED_TOKEN_ATTEMPTS : 1;
      for (let i = 0; i < attempts; i++) {
        const refreshed = await this.refreshedElsewhere(refreshToken);
        if (refreshed) {
          return refreshed;
        }
        if (i < attempts - 1) {
          await new Promise((resolve) => {
            setTimeout(resolve, SHARED_TOKEN_INTERVAL_MS);
          });
        }
      }

      // A 4xx means the refresh token was rotated, revoked or expired: keeping
      // it around can only produce more rejected refreshes. A 5xx or a network
      // failure says nothing about the token, so the session is left intact.
      if (status !== undefined && status < 500) {
        this.authData = undefined;
        await this.store.clearToken();
        await this.store.clearRefreshToken();
        return undefined;
      }

      throw error;
    }

    this.authData = {
      ...parseUserInfo(response.token),
      ...response,
    };

    await this.store.setToken(this.authData.token, response.expires);

    // Update refresh token if a new one is provided
    if (response.refresh_token) {
      await this.store.setRefreshToken(
        response.refresh_token,
        response.refresh_token_expires,
      );
    }

    return this.authData;
  }

  // Use for local registration
  async register(data: UserRegisterData) {
    const registerResponse = await this.request.post<UserActivationStatus>(
      `/auth/local/register`,
      { data },
    );
    return registerResponse;
  }

  // Activate local registration
  async activate(token: string) {
    return this.request.post(`/auth/local/activate`, { data: { token } });
  }

  // Resend activation link
  async resendActivationLink(token: string): Promise<UserActivationStatus> {
    return this.request.post(`/auth/local/activate/send`, { data: { token } });
  }

  // Send a mail with a link or a one-time password to replace the password
  async recover(email: string): Promise<PasswordRecovery> {
    return this.request.post(`/auth/local/recover`, { data: { email } });
  }

  // Check the token of the link, or the one-time password. A verified one-time
  // password allows to call resetPassword() with its session.
  async recoverCheck(
    data: string | PasswordRecoveryCode,
  ): Promise<PasswordRecovery> {
    return this.request.post(`/auth/local/recover/check`, {
      data: typeof data === "string" ? { token: data } : data,
    });
  }

  // Reset password
  async resetPassword(data: ResetPasswordData): Promise<boolean> {
    return this.request.post(`/auth/local/recover/reset`, { data });
  }

  // Change the password of the signed in user. The server ends all sessions of
  // the user, so call logout() afterwards to forget the tokens.
  async changePassword(data: ChangePasswordData): Promise<boolean> {
    return this.request.post<boolean>(`/auth/local/password/change`, { data });
  }

  // Send a link to the new email address of the signed in user. The address
  // changes when confirmEmail() gets the token of the link.
  async changeEmail(data: ChangeEmailData): Promise<{ message: string }> {
    return this.request.post(`/auth/local/email/change`, { data });
  }

  async confirmEmail(token: string): Promise<{ message: string }> {
    return this.request.post(`/auth/local/email/confirm`, { data: { token } });
  }
}
