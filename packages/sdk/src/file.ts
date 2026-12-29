import { FsRequestError } from "./request";
import { Schema } from "./schema";
import { isPrivateFile } from "./types";

import type {
  FsFile,
  FsFileDisks,
  FsFilesUploadResult,
  FsFileUploadOptions,
  FsFileURLOptions,
  PKType,
} from "./types";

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
  async upload(
    files: File[],
    options?: FsFileUploadOptions,
  ): Promise<FsFilesUploadResult> {
    const formData = new FormData();
    for (const file of files) {
      formData.append("file", file);
    }

    const query = options?.disk
      ? `?${new URLSearchParams({ disk: options.disk })}`
      : "";
    return this._fs
      .request()
      .post<FsFilesUploadResult>(`/file/upload${query}`, {
        data: formData,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
  }

  /** The disks that the user can upload files to. */
  async disks(): Promise<FsFileDisks> {
    return this._fs.request().get<FsFileDisks>("/file/disks");
  }

  /**
   * Returns the URL of a file as it is now. Use it when the link to a private
   * file has expired.
   */
  async getURL(id: PKType, options?: FsFileURLOptions): Promise<string> {
    const file = await this.readURL(id);
    if (!file.url) throw new Error("The file has no URL");
    return options?.download && isPrivateFile(file)
      ? `${file.url}&download=1`
      : file.url;
  }

  /**
   * Returns the URL and the thumbnails of a file as they are now. Use it when the
   * links to a private file have expired.
   */
  async getLinks(id: PKType): Promise<Pick<FsFile, "url" | "thumbnails">> {
    const { url, thumbnails } = await this.readURL(id, [
      "disk",
      "path",
      "type",
    ]);
    return { url, thumbnails };
  }

  private async readURL(
    id: PKType,
    select = ["disk", "path"],
  ): Promise<FsFile> {
    try {
      return await this._fs
        .request()
        .get<FsFile>(
          `/content/file/${encodeURIComponent(id)}?select=${select.join(",")}`,
        );
    } catch (error) {
      if (!(error instanceof FsRequestError) || error.status !== 403) {
        throw error;
      }
      // A role can have only the permission to list files. Its rule can replace the
      // filter, so the list can have other files.
      const list = await this.get<FsFile>({
        select,
        filter: { id },
      }).catch(() => undefined);
      const file = list?.items.find((item) => String(item.id) === String(id));
      if (!file) throw error;
      return file;
    }
  }

  /**
   * Reports whether a URL is a link of this server to a private file. For the
   * record of a file, use `isPrivateFile`.
   */
  isPrivateURL(url?: string | null): boolean {
    if (!url) return false;
    try {
      const api = new URL(
        this._fs.request().baseApiUrl(),
        globalThis.location?.href,
      );
      const { origin, pathname, searchParams } = new URL(url, api);
      return (
        origin === api.origin &&
        pathname.startsWith(`${api.pathname}/file/content/`) &&
        searchParams.has("signature")
      );
    } catch {
      return false;
    }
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
