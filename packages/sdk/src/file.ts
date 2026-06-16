import { Schema } from "./schema";

import type { FsFilesUploadResult } from "./types";

export class FsFileSchema extends Schema {
  async upload(files: File[]): Promise<FsFilesUploadResult> {
    const formData = new FormData();
    for (const file of files) {
      formData.append("file", file);
    }

    return this._fs.request().post<FsFilesUploadResult>("/file/upload", {
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  }
}
