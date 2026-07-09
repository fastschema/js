import { Schema } from "./schema";

import type { FsFile, FsFilesUploadResult } from "./types";

export interface FsRegisterURLInput {
  url: string;
  name?: string;
  type?: string;
  size?: number;
  disk?: string;
}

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

  // Register an externally hosted file by its absolute URL. No bytes are
  // uploaded: the URL is stored as the record path and served verbatim.
  async registerURL(input: FsRegisterURLInput): Promise<FsFile> {
    const { url, name, type, size, disk } = input;
    return this.create<FsFile>({
      path: url,
      name: name ?? url.split("/").pop() ?? url,
      type: type ?? "",
      size: size ?? 0,
      disk: disk ?? "",
    } as FsFile);
  }
}
