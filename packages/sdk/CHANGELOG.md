# Changelog

## 1.8.0

### Fixed

- A 401 answer from `POST /auth/token/refresh` no longer triggers another
  refresh. Previously the refresh request went through the same 401 interceptor
  that issued it, so an expired refresh token produced an unbounded loop of
  refresh calls.
- Concurrent 401 responses now share a single refresh call. The server rotates
  the refresh token and drops the old session, so parallel refreshes used to
  sign the user out immediately after a successful refresh.

### Changed

- `Auth.refreshToken()` no longer throws when the server rejects the refresh
  token with a 4xx. It clears the access and refresh tokens and resolves to
  `undefined`. A 5xx answer or a network failure still throws, and both tokens
  are left in place: a server outage is not an expired session.
  Callers that relied on the thrown error to detect a dead session should check
  for an `undefined` result instead.

### Added

- `FsRequestInit.skipAuthRefresh` opts a single request out of the 401 refresh
  interceptor.
- `FastSchemaOptions.onAuthExpired` is called once when a session that used to
  be valid can no longer be refreshed. It does not fire for guests, nor when the
  refresh failed only because the server was unreachable.
