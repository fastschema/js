# Javascript SDK for FastSchema

**Document**

https://fastschema.com/docs/sdk/

FastSchema SDK provides a convenient way to connect to the FastSchema backend and perform various operations.

The FastSchema JavaScript SDK works in both Node.js and browser environments. To use the SDK, you need to install it using npm.

## Installation

FastSchema SDK can be installed using browser script tags or npm.

### Browser

```html
<script src="https://unpkg.com/fastschema@latest/dist/fastschema.umd.js"></script>
<script>
  const fs = new fastschema.FastSchema("http://localhost:8000");
</script>
```

### NPM

```bash
npm install fastschema
```

## Login and initialize

The initialization must be done before any other operation.

```typescript
import { FastSchema } from "fastschema";

// Create a new instance of FastSchema
const fs = new FastSchema("https://localhost:8000");

// Login
await fs.auth().login({
  login: "admin",
  password: "123",
});

// Initialize: This must be called before any other operation
await fs.init();
```

## API keys

A program can use an [API key](https://fastschema.com/docs/backend/api-keys) instead of a login:

```typescript
const fs = new FastSchema("https://localhost:8000", {
  apiKey: process.env.FASTSCHEMA_API_KEY,
});
await fs.init();
```

**Never use an API key in code that runs in a browser.** Everyone who opens the page can read it.

`init()` loads the schemas, for which a role of the key needs the permission `api.config`. A key has no account, so the methods of `fs.auth()` and `fs.file().registerURL()` do not work with it.

A signed in user with a root role can manage the keys:

```typescript
const { items } = await fs.apiKeys().list({ page: 1, limit: 20 });

const created = await fs.apiKeys().create({
  name: "Nightly import",
  role_ids: [roleId],
  expires_at: new Date("2027-04-10"), // Optional, 90 days by default
});
console.log(created.key); // Only this answer contains the key

await fs.apiKeys().revoke(created.id);
```

## Schema operations

### Create schema

```typescript
await fs.schemas().create({
  name: "tag",
  namespace: "tags",
  label_field: "name",
  fields: [
    {
      name: "name",
      label: "Name",
      type: "string",
      sortable: true,
      filterable: true,
      unique: false,
    },
    {
      name: "description",
      label: "Description",
      type: "string",
      optional: true,
    },
  ],
});
```

### Get schema

This operation will throw an error if the schema does not exist.

```typescript
const schemaTag = fs.schema("tag");
```

### Update a schema

```typescript
await fs.schemas().update("tag", {
  schema: {
    // Same as create
  },
  rename_fields: {
    // Rename fields
  },
  rename_tables: {
    // Rename tables
  },
});
```

### Delete a schema

```typescript
await fs.schemas().delete("tag");
```

## Content operations

### Get content

```typescript
fs.schema("tag").get<Tag>(params);
```

`params` can be one of the following:

- `id: number | string`: ID of the content

- A filter object that represents the following interface:

  ```typescript
  interface ListOptions {
    filter?: Filter;
    page?: number;
    limit?: number;
    sort?: string;
    select?: string;
  }
  ```

  Refer to the [Filter documentation](https://fastschema.com/docs/headless-cms/list-records.html#filter) for more information about the filter object.

### Create content

```typescript
interface Tag {
  name: string;
  description: string;
}

const createdTag = await fs.schema("tag").create<Tag>({
  name: "Tag 01",
  description: "A description",
});
```

### Update content

```typescript
const updated = await fs.schema("tag").update(id, {
  description: "updated desc tag 1",
});
```

### Delete content

```typescript
await fs.schema("tag").delete(id);
```

### Upload files

```typescript
const files: File[] = [];
for (let i = 0; i < 5; i++) {
  files.push(new File([`test ${i}`], `test${i}.txt`));
}

const result = await fs.file().upload(files);
```

**Note**

Nodejs version before 20 does not support the `File` object.
You can use package `@web-std/file` to create a `File` object.

#### Private files

A server can have disks for private files. The URL of such a file is a link that works
only for a short time, so do not store it. Store the id of the file and ask for a new
link when you need one.

```typescript
const { private: disks } = await fs.file().disks();
const { success } = await fs.file().upload(files, { disk: disks[0] });

const url = await fs.file().getURL(success[0].id!);
const download = await fs.file().getURL(success[0].id!, { download: true });
```

`isPrivateFile(file)` reports whether the URL of a file is such a link, and
`fs.file().isPrivateURL(url)` does the same for a URL without a record. It compares the
address with the one of the API.

## Versions

If a schema has the setting [versions](https://fastschema.com/docs/backend/versions), the server keeps the history of its records:

```typescript
const posts = fs.schema("post");

const { items } = await posts.versions(id);
const { data } = await posts.version(id, 3);
const { changed } = await posts.compareVersions(id, 3); // With the record as it is now

const plan = await posts.restore(id, 3, { dryRun: true });
console.log(plan.restored, plan.skipped);
await posts.restore(id, 3, { fields: ["title"] });
```

With the version that you have loaded, an update does not overwrite the change of someone else. `delete(id, { baseVersion })` works the same way.

```typescript
const { record, version } = await posts.getWithVersion(id);
try {
  await posts.update(id, { title: "New" }, { baseVersion: version });
} catch (error) {
  const conflict = getVersionConflict(error);
  if (!conflict) throw error;
  console.log(`Changed by ${conflict.actor_id} at ${conflict.created_at}`);
}
```

## Webhooks

A signed in user with a root role can manage the [webhooks](https://fastschema.com/docs/backend/webhooks), if the server has them turned on:

```typescript
const created = await fs.webhooks().create({
  name: "Search index",
  url: "https://example.com/webhook",
  schemas: ["tag"], // Or ["*"] for all
  events: ["content.create", "content.update", "content.delete"],
});
console.log(created.secret); // Only this answer and that of rotate() have it

const { status, error } = await fs.webhooks().test(created.id);

const failed = await fs.webhooks().deliveries({
  webhook: created.id,
  status: "failed",
});
for (const { id } of failed.items) {
  await fs.webhooks().resend(id);
}
```

To verify the messages in your program, use a library of [Standard Webhooks](https://www.standardwebhooks.com).

## Backups

A signed in user with a root role can make [backups](https://fastschema.com/docs/backend/backup) of the database, if the server has them turned on. The content of uploaded files is not in a backup.

```typescript
let backup = await fs.backups().create(passphrase); // At least 12 characters
while (backup.state === "running") {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  backup = await fs.backups().get(backup.id);
}
if (backup.state === "failed") throw new Error(backup.error);

const { body } = await fs.backups().download(backup.id); // The encrypted file
await fs.backups().delete(backup.id);
```

The command `fastschema backup restore` restores the file. In a browser, use a link to `fs.backups().downloadUrl(id)`.

## Jobs

A signed in user with a root role can see the [jobs](https://fastschema.com/docs/plugins/jobs) of the plugins and start one now:

```typescript
const { items } = await fs.jobs().list();
for (const { plugin, name, state, next_run_at } of items) {
  console.log(plugin, name, state, next_run_at);
}

// Does not wait for the end. Fails with the status 409 if the job runs already.
await fs.jobs().run("hello", "clean-up");
```

## Realtime Updates

FastSchema provides a way to listen to events in real-time.

- `create`: When a new record is created
- `update`: When a record is updated
- `delete`: When a record is deleted
- `*`: Listen to all events

```typescript
const schemaTag = fs.schema("tag");

const cb1 = (data: T, event: EventType, error: Error) => {
  console.log("Event:", event, "Data:", data, "Error:", error);
};

const cb2 = (data: T[], event: EventType, error: Error) => {
  console.log("Event:", event, "Data:", data, "Error:", error);
};

const cb3 = (data: T | T[], event: EventType, error: Error) => {
  console.log("Event:", event, "Data:", data, "Error:", error);
};

schemaTag.on("create", cb1);
schemaTag.on("update", cb2);
schemaTag.on("delete", cb2);
schemaTag.on("*", cb3);
```

You can also listen to events for a specific record.

```typescript
schemaTag.on("create", id, cb1);
schemaTag.on("update", id, cb1);
schemaTag.on("delete", id, cb1);
```

or use the configuration events:

```typescript
schemaTag.on({
  id?: number;
  once?: boolean;
  select?: string;
  filter?: Filter;
}, cb1);
```

The configuration object can have the following properties:

- `id`: ID of the record
- `once`: If true, the callback will be called only once
- `select`: Fields to select, separated by commas. This is useful when you want to select only specific fields to reduce the payload size.
- `filter`: Filter object, used to filter the records that will trigger the event.
