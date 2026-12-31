import { ApiKeys } from "./api-keys";
import { Auth, DefaultAuthStore } from "./auth";
import { NodeStore } from "./auth/node";
import { Backups } from "./backups";
import { DEFAULT_BRAND } from "./constants/brand";
import { FsFileSchema } from "./file";
import { Jobs } from "./jobs";
import { logger } from "./logger";
import { FsRequest, FsRequestError } from "./request";
import { Schema } from "./schema";
import { Schemas } from "./schemas";
import { schemaDefinitionDefaultValues } from "./types";
import { Webhooks } from "./webhooks";

import type { AuthStore } from "./auth";
import type { IRequest } from "./request";
import type {
  FieldDefinition,
  PKType,
  SchemaDefinition,
  UpdateOptions,
  User,
} from "./types";
import type { AppConfig, AppState, Brand, Entity } from "./types/app";

export interface FastSchemaBaseOptions {
  request?: FsRequest;
  authKey?: string;
  /**
   * An API key for a program, instead of a login. Never use one in code that
   * runs in a browser: everyone who opens the page can read it.
   */
  apiKey?: string;
  /**
   * Called once when a session that used to be valid can no longer be
   * refreshed. Not called for guests, and not called when the refresh only
   * failed because the server was unreachable.
   */
  onAuthExpired?: () => void;
}

export interface FastSchemaOptionsWithAuthStore extends FastSchemaBaseOptions {
  authStore: AuthStore;
}

export interface RelationInfo {
  schema: Schema;
  primaryCol: string;
  labelCol: string;
  selectableCols: string[];
}

export type FastSchemaOptions = (
  | FastSchemaBaseOptions
  | FastSchemaOptionsWithAuthStore
) & {
  authCookieName?: string;
  authDisableAutoHeader?: boolean;
  authUseXAuthTokenHeader?: boolean;
};

// Drops empty-string (and null/undefined) values so a partial brand response
// never overrides a populated default field with a blank.
function pruneEmpty<T extends object>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== "" && value !== null && value !== undefined) {
      out[key as keyof T] = value as T[keyof T];
    }
  }
  return out;
}

const checkApiKeyOptions = (opts: FastSchemaOptions) => {
  if (!opts.apiKey) {
    throw new Error("The option apiKey is empty");
  }
  if (opts.request || "authStore" in opts) {
    throw new Error("The option apiKey excludes request and authStore");
  }
};

export class FastSchema {
  private _request: IRequest;
  private _authStore: AuthStore;
  private _opts: FastSchemaOptions;
  private _auth: Auth;
  private _schemas: Schemas;
  private _apiKeys: ApiKeys;
  private _file: FsFileSchema | undefined;
  private _appState: AppState = {};

  constructor(
    private appUrl: string,
    opts?: FastSchemaOptions,
  ) {
    this.appUrl = appUrl;
    this._opts = { ...opts };
    const { apiKey } = this._opts;

    if (apiKey !== undefined) {
      checkApiKeyOptions(this._opts);
      // Stays empty, and keeps the session cookies of a browser out.
      this._authStore = new NodeStore("token");
    } else if ("authStore" in this._opts) {
      this._authStore = this._opts.authStore;
    } else {
      this._authStore = new DefaultAuthStore(this._opts.authKey);
    }

    this._request =
      opts?.request ??
      new FsRequest(this.appUrl, {
        // The server does not accept a key in a cookie.
        authCookieName: apiKey ? undefined : this._opts.authCookieName,
        disableAutoAuthHeader: this._opts.authDisableAutoHeader,
        authUseXAuthTokenHeader: this._opts.authUseXAuthTokenHeader,
        getAuthToken: apiKey
          ? () => Promise.resolve(apiKey)
          : this._authStore.getToken.bind(this._authStore),
      });
    this._auth = new Auth(this._authStore, this._request);
    this._schemas = new Schemas(this);
    this._apiKeys = new ApiKeys(this._request);

    // Set up automatic token refresh on 401 errors
    if (!apiKey && this._request instanceof FsRequest) {
      this._request.setRefreshAuthToken(async () => {
        // Read the stored refresh token first: a guest never had one, and must
        // not be told their session expired just because a 401 went by.
        const hadRefreshToken = !!(await this._authStore.getRefreshToken());

        try {
          const result = await this._auth.refreshToken();
          if (!result && hadRefreshToken) {
            this._opts.onAuthExpired?.();
          }
          return !!result;
        } catch {
          // Server or network failure. The session may still be good, so the
          // request just fails and the user stays signed in.
          return false;
        }
      });
    }
  }

  state(): AppState {
    return this._appState;
  }

  auth(): Auth {
    return this._auth;
  }

  request(): IRequest {
    return this._request;
  }

  /** Ends the session and forgets the user and the configuration. */
  async logout(): Promise<void> {
    await this._auth.logout();
    this._appState.authUser = undefined;
    this._appState.appConfig = undefined;
    this._appState.error = undefined;
  }

  async init(): Promise<void> {
    this._appState.error = undefined;

    // Auth and brand run in parallel: brand is public and needed for guests
    // too, so it must not sit behind the authenticated sync() branch.
    const authFlow = (async () => {
      try {
        if (this._opts.apiKey) {
          // A key has no account.
          await this.sync();
          return;
        }
        const authUser = await this.auth().me();
        if (authUser) {
          this._appState.authUser = authUser;
          await this.sync();
        }
      } catch (error) {
        // A 401 means the visitor is simply not signed in (guest) — an expected
        // state during init, not an error. Only surface genuine failures
        // (network, server errors, etc.), so that the app does not mistake them
        // for a guest or for a server without schemas.
        if (
          !this._opts.apiKey &&
          error instanceof FsRequestError &&
          error.status === 401
        ) {
          this._appState.authUser = undefined;
        } else {
          logger.error("FastSchema init error:", error);
          this._appState.error =
            error instanceof Error ? error : new Error(String(error));
        }
      }
    })();

    try {
      await Promise.all([authFlow, this.fetchBrand()]);
    } finally {
      this._appState.initialized = true;
    }
  }

  brand(): Brand {
    return this._appState.brand ?? DEFAULT_BRAND;
  }

  // Fetches the public brand and merges it over the default. Never throws so a
  // failed/absent endpoint just leaves the default brand in place.
  private async fetchBrand() {
    try {
      const b = await this._request.get<Partial<Brand>>("/config/brand");
      this._appState.brand = { ...DEFAULT_BRAND, ...pruneEmpty(b) };
    } catch {
      this._appState.brand = DEFAULT_BRAND;
    }
  }

  setAuthUser(user: User) {
    this._appState.authUser = user;
  }

  async sync() {
    this._appState.appConfig = await this._request.get<AppConfig>("/config");
  }

  schemas(): Schemas {
    return this._schemas;
  }

  apiKeys(): ApiKeys {
    return this._apiKeys;
  }

  /** Manages the webhooks, for users with a root role. */
  webhooks(): Webhooks {
    return new Webhooks(this._request);
  }

  /** Makes backups of the database, for users with a root role. */
  backups(): Backups {
    return new Backups(this._request);
  }

  /** Shows and starts the jobs of plugins, for users with a root role. */
  jobs(): Jobs {
    return new Jobs(this._request);
  }

  // Overload: default returns a Schema (stub).
  // Use {strict:true} when you need to distinguish "schema exists" vs "schema absent"
  // (e.g. existence checks in route loaders or guarded saves).
  schema(name: string): Schema;
  schema(name: string, opts: { strict: true }): Schema | undefined;
  schema(name: string, opts?: { strict?: boolean }): Schema | undefined {
    const definition = this._appState.appConfig?.schemas.find(
      (s) => s.name === name,
    );

    if (definition) return new Schema(this, definition);
    if (opts?.strict) return undefined;

    return new Schema(this, { ...schemaDefinitionDefaultValues, name });
  }

  relationInfo(
    field: FieldDefinition & { type: "relation" | "file" },
  ): RelationInfo;
  relationInfo(field: FieldDefinition): RelationInfo | undefined {
    if (!["relation", "file"].includes(field.type) || !field.relation) {
      return;
    }

    const relSchema = this.schema(field.relation.schema, { strict: true });
    if (!relSchema) {
      return;
    }

    const relSchemaDef = relSchema.definition();
    const relSchemaPrimaryCol = relSchemaDef.primary_field || "id";
    const relSchemaLabelCol =
      relSchemaDef.label_field || relSchemaPrimaryCol || "id";

    return {
      schema: relSchema,
      primaryCol: relSchemaPrimaryCol,
      labelCol: relSchemaLabelCol,
      selectableCols:
        field.type === "file"
          ? [field.name]
          : [
              `${field.name}.${relSchemaPrimaryCol}`,
              `${field.name}.${relSchemaLabelCol}`,
            ],
    };
  }

  getBackRefField(schemaName: string, field: FieldDefinition) {
    if (!field.relation) {
      return;
    }

    const relSchema = this.schema(field.relation.schema, { strict: true });
    if (!relSchema) {
      return;
    }

    const relSchemaDef = relSchema.definition();
    return relSchemaDef.fields.find((f) => {
      return (
        f.relation &&
        f.relation.schema === schemaName &&
        f.relation.field === field.name
      );
    });
  }

  async saveSchemaContent(
    schemaDef: SchemaDefinition,
    data: Entity,
    options?: UpdateOptions,
  ): Promise<Entity> {
    const schema = this.schema(schemaDef.name, { strict: true });
    if (!schema) {
      throw new Error(`Schema "${schemaDef.name}" not found`);
    }

    const pkField = schemaDef.primary_field || "id";
    const pkValue = data?.[pkField] as PKType | undefined;

    try {
      return pkValue
        ? await schema.update(pkValue, data, options)
        : await schema.create(data);
    } catch (error) {
      const action = pkValue ? "update" : "create";
      logger.error(`Failed to ${action} ${schemaDef.name}`, error);
      throw error;
    }
  }

  newDraftSchema(): Schema {
    return new Schema(this, schemaDefinitionDefaultValues);
  }

  file(): FsFileSchema {
    if (!this._file) {
      // "file" is a built-in FastSchema schema; always present after sync.
      // Default (non-strict) call is intentional: if called before sync a stub
      // is returned and the warning surfaces the early call.
      this._file = new FsFileSchema(this, this.schema("file").definition());
    }

    return this._file;
  }
}
