import type { IRequest } from "fastschema";

export interface CliLoginRedirect {
  redirect: string;
}

export async function cliLoginLocal(
  request: IRequest,
  login: string,
  password: string,
  carrier: string,
): Promise<CliLoginRedirect> {
  return request.post<CliLoginRedirect, { login: string; password: string; carrier: string }>(
    "/auth/cli/login/local",
    { data: { login, password, carrier } },
  );
}

export async function cliLoginOtp(
  request: IRequest,
  session_id: string,
  otp: string,
  carrier: string,
): Promise<CliLoginRedirect> {
  return request.post<CliLoginRedirect, { session_id: string; otp: string; carrier: string }>(
    "/auth/cli/login/otp",
    { data: { session_id, otp, carrier } },
  );
}

// Builds the social provider login URL for browser navigation.
// In CLI mode, the carrier is forwarded so the server callback delivers the
// credential to the loopback listener.
// In normal (web) mode, the callback redirects back to the dash with a one-time
// code in the URL fragment, which the dash exchanges for the token.
export function buildSocialUrl(
  baseApiUrl: string,
  provider: string,
  carrier?: string,
): string {
  if (carrier) {
    return `${baseApiUrl}/auth/${provider}/login?cli=${encodeURIComponent(carrier)}`;
  }
  return `${baseApiUrl}/auth/${provider}/login?web=1`;
}
