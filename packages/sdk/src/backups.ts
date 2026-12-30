import { FsRequestError, type IRequest } from "./request";

import type { Backup, BackupList } from "./types";

const pathOf = (id: string) => `/backup/${encodeURIComponent(id)}`;

/**
 * Makes backups of the database. The server allows this to signed in root users
 * only, and only if backups are on.
 */
export class Backups {
  constructor(private request: IRequest) {}

  /** Lists all backups with the newest first. */
  async list(): Promise<BackupList> {
    return this.request.get<BackupList>("/backup");
  }

  /**
   * Starts a backup and does not wait for its end. Nobody can restore it without
   * the passphrase, which the server does not keep.
   */
  async create(passphrase: string): Promise<Backup> {
    return this.request.post<Backup>("/backup", { data: { passphrase } });
  }

  /** Returns a backup, with the progress of one that is running. */
  async get(id: string): Promise<Backup> {
    return this.request.get<Backup>(pathOf(id));
  }

  /** Returns the response with the encrypted file as its body. */
  async download(id: string): Promise<Response> {
    const response = await this.request.get<Response>(
      `${pathOf(id)}/download`,
      {
        rawResponse: true,
      },
    );
    if (!response.ok) {
      const answer = (await response.json().catch(() => undefined)) as
        | { error?: { message?: string } }
        | undefined;
      throw new FsRequestError(
        answer?.error?.message ?? response.statusText,
        response.status,
      );
    }
    return response;
  }

  /**
   * The address of the file for a link in a browser, which sends the cookie of
   * the session. So the file does not have to fit into the memory.
   */
  downloadUrl(id: string): string {
    return `${this.request.baseApiUrl()}${pathOf(id)}/download`;
  }

  /** Deletes a backup and its file. */
  async delete(id: string): Promise<boolean> {
    return this.request.delete<boolean>(pathOf(id));
  }
}
