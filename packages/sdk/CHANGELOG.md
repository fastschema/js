# Changelog

## Unreleased

### Added

- The option `apiKey` lets a program use an API key instead of a login. Do not
  use it in code that runs in a browser.
- `fastschema.apiKeys()` lists, creates and revokes API keys for users with a
  root role.
- `fastschema.webhooks()` manages webhooks and their deliveries for users with a
  root role.
- `fastschema.backups()` makes, downloads and deletes encrypted backups of the
  database for users with a root role.
- `fastschema.jobs()` shows and starts the jobs of plugins for users with a root
  role.
- A field definition can have `validation`, the rules for its values:
  `min_length`, `max_length`, `min`, `max`, `pattern`, `not_empty` and `message`.
  The form schemas of `createRootZodSchema()` check them, and
  `checkFieldRules()` checks one value.
- `FsRequestError` has the `code` and the `data` of the error of the server.
  `getInvalidFields()` returns the fields that the server refused.
- `file().upload()` has the option `disk`, which stores the files on a private
  disk of the server. `file().disks()` returns the names of these disks.
- `file().getURL()` returns a new link to a private file, and with the option
  `download` a link that saves the file. `isPrivateFile()` and
  `file().isPrivateURL()` tell if a file or a URL is private.
- `FsFile` has `thumbnails`, the URLs of the small versions of an image, if the
  server makes them. `state().appConfig.thumbnails` has their sizes.
- A schema definition can have `versions`, which turns the history of its records
  on. `schema.versions()`, `version()`, `compareVersions()` and `restore()` read
  and restore it.
- `schema.getWithVersion()` returns a record with its version. With this number as
  the option `baseVersion`, `schema.update()` and `schema.delete()` fail if
  someone else has changed the record since. `getVersionConflict()` tells who it
  was.
- `useRelationContentPicker()` has the option `updateRecord`, which sends the change
  instead of `schema.update()`, for example with a `baseVersion`. It returns
  `pendingOperation`, which is `$add`, `$clear` or null.

## 1.11.0

### Added

- `auth().changeEmail()` sends a link to a new email address of the signed in
  user, and `auth().confirmEmail()` confirms it with the token of the link.
- `auth().recoverCheck()` and `auth().resetPassword()` accept the session of a
  one-time password, for servers that send codes instead of links.

### Changed

- `js-cookie` 3.0.8 and `ws` 8.23.4 are the lowest versions now. Older ones have
  known vulnerabilities.

### Fixed

- `auth().recover()` and `auth().recoverCheck()` have the type of the answer of
  the server, which is an object and not a boolean.
- A request that fails after another tab has refreshed the tokens uses the new
  ones, and does not refresh them again.

## 1.10.0

### Added

- `auth().changePassword()` changes the password of the signed in user. It needs
  FastSchema v0.16. The server ends all sessions of the user, so call
  `fastschema.logout()` afterwards.
- `fastschema.logout()` ends the session and forgets the user and the
  configuration.
- `file().deleteFiles()` deletes files with their content in one request.
- `FsRequestError.retryAfter` tells how many seconds to wait after a 429.

### Fixed

- Two tabs that refresh the tokens at the same moment both stay signed in.
- Logout tells the server also when there is only an access token.
- The token cookies are `SameSite=Lax`, and `Secure` on HTTPS.
- `createDefaultFormValues()` keeps 0, `false` and empty strings of an existing
  record. The default of a field is for new records only.
- `useContentList()` returns the error of a request that failed.
- Names of schemas with a hyphen or a space, and user names with a dot or a
  hyphen, are accepted like on the server.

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
