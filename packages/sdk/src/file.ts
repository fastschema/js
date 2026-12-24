import { Schema } from "./schema";

import type { FsFile, FsFilesUploadResult, PKType } from "./types";

const FILE_TYPES: Record<string, string> = {
  avif: "image/avif",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
  mov: "video/quicktime",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  wav: "audio/wav",
  pdf: "application/pdf",
};

const guessFileType = (fileName: string) =>
  FILE_TYPES[fileName.split(".").pop()?.toLowerCase() ?? ""] ?? "";

const parseFileName = (url: string): string => {
  if (!/^https?:\/\/[^/]/i.test(url)) {
    throw new Error("The URL has to start with http:// or https://");
  }
  const segment = new URL(url).pathname.split("/").pop() ?? "";
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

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

  /**
   * Deletes files with their content. Deleting through the content API removes
   * only the record, and the file stays available at its URL.
   */
  async deleteFiles(ids: PKType[]): Promise<void> {
    await this._fs.request().delete("/file", { data: ids });
  }

  // Register an externally hosted file by its absolute URL. No bytes are
  // uploaded: the URL is stored as the record path and served verbatim.
  async registerURL(input: FsRegisterURLInput): Promise<FsFile> {
    const { url, name, type, size, disk } = input;
    const fileName = parseFileName(url);
    return this.create<FsFile>({
      path: url,
      name: name || fileName || url,
      type: type || guessFileType(fileName),
      size: size ?? 0,
      disk: disk ?? "",
      owner_id: this._fs.state().authUser?.id,
    } as FsFile);
  }
}
