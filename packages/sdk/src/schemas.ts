import { Schema } from "./schema";

import type { FastSchema } from "./fs";
import type { SchemaDefinition, SchemaUpdateData } from "./types";

export class Schemas {
  constructor(private _fs: FastSchema) {}

  async create(schema: SchemaDefinition): Promise<Schema> {
    const createdSchema = await this._fs
      .request()
      .post<SchemaDefinition>("/schema", {
        data: schema,
      });
    await this._fs.sync();
    return new Schema(this._fs, createdSchema);
  }

  async update(name: string, data: SchemaUpdateData): Promise<Schema> {
    const updatedSchema = await this._fs
      .request()
      .put<SchemaDefinition>(`/schema/${name}`, { data });
    await this._fs.sync();
    return new Schema(this._fs, updatedSchema);
  }

  async delete(name: string): Promise<void> {
    await this._fs.request().delete(`/schema/${name}`);
    await this._fs.sync();
  }
}
