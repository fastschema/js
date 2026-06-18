import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { cleanup, createTestFs, userSchemas, waitServerReady } from "../utils";

import type { Tag } from "../utils";
import type { FastSchema, FilterObject, Pagination } from "src";

interface FileType extends Blob {
  readonly lastModified: number;
  readonly name: string;
  readonly webkitRelativePath: string;
}

let FileObj: {
  new (fileBits: BlobPart[], fileName: string, options?: FilePropertyBag): File;
  prototype: File;
};

if (typeof File === "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const stdFile = require("@web-std/file");
  FileObj = stdFile.File;
} else {
  FileObj = File;
}

let fs: FastSchema;

// Integration suite: requires a live FastSchema backend on :8000. Skipped by
// default; run with RUN_INTEGRATION=1 against a running server. Hooks live
// inside the suite so they are skipped together with it.
const integration = describe.skipIf(!process.env.RUN_INTEGRATION);

integration.sequential("Content tests", async () => {
  afterAll(async () => cleanup(fs));
  beforeAll(async () => {
    fs = await createTestFs();
    await waitServerReady(fs);
    await fs.schemas().create(userSchemas["tag"]);
  });

  it("should create, update, get and delete tags", async () => {
    const tags: Tag[] = [];
    for (let i = 0; i < 20; i++) {
      const name = `tag ${i + 1}`;
      const description = `description ${i + 1}`;
      tags.push(
        (await fs.schema("tag")?.create<Tag>({ name, description })) as Tag,
      );
    }

    expect(tags[0]).toBeDefined();
    expect(tags[0].name).toBe("tag 1");

    const updated = await fs
      ?.schema("tag")
      ?.update(tags[0].id as number, { description: "updated desc tag 1" });
    expect(updated).toBeDefined();
    expect(updated?.description).toBe("updated desc tag 1");

    const allTags = (await fs?.schema("tag")?.get<Tag>()) as Pagination<Tag>;
    expect(allTags).toBeDefined();
    expect(allTags.items.length).toBe(10); // default limit is 10

    const filteredTags = await fs?.schema("tag")?.get<Tag>({
      limit: 5,
      page: 2,
      sort: "-id",
      filter: {
        name: { $neq: "tag 1" } as FilterObject,
      },
    });

    expect(filteredTags).toBeDefined();
    expect(filteredTags?.items.length).toBe(5);
    expect(filteredTags?.current_page).toBe(2);
    expect(filteredTags?.per_page).toBe(5);
    expect(filteredTags?.total).toBeDefined();
    expect(filteredTags?.last_page).toBeDefined();

    const lastTagId = tags?.at(-1)?.id as number;
    const lastTag = (await fs?.schema("tag")?.get<Tag>(lastTagId)) as Tag;
    expect(lastTag).toBeDefined();
    expect(lastTag.id).toBe(lastTagId);
    expect(await fs?.schema("tag")?.get<Tag>(`${lastTagId}`)).toStrictEqual(
      lastTag,
    );

    for (const tag of tags) {
      await fs?.schema("tag")?.delete(tag.id as number);
    }
  });

  it("should successfully upload a file", async () => {
    const files: FileType[] = [];
    for (let i = 0; i < 5; i++) {
      files.push(new FileObj([`test content ${i + 1}`], `test${i + 1}.txt`));
    }

    const result = await fs.file().upload(files);
    expect(result).toBeDefined();
    expect(result.success.length).toBe(5);
    expect(result.success[0].url).toBeDefined();

    // get list of files
    const filteredFiles = await fs?.schema("file")?.get({
      limit: 5,
      page: 1,
      sort: "-id",
    });
    expect(filteredFiles).toBeDefined();
    expect(filteredFiles?.items.length).toBe(5);

    // get a single file
    const singleFile = await fs
      ?.schema("file")
      ?.get(result.success[0].id as number);
    expect(singleFile).toBeDefined();
    expect(singleFile?.id).toBe(result.success[0].id);
  });
});
