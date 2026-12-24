import {
  request,
  type APIRequestContext,
  type Browser,
  type BrowserContext,
} from '@playwright/test';

export const apiBase = process.env.VITE_BASE_API_URL ?? 'http://localhost:8000';
const dashBase = process.env.DASH_E2E_URL ?? 'http://localhost:3000';

export interface Tokens {
  token: string;
  refresh_token?: string;
}

export interface TestPermission {
  resource: string;
  value: string;
  modifier?: string;
}

export type TestField = { type: string; name: string } & Record<string, unknown>;

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

export const TEST_PASSWORD = 'Test-pass-123';

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
);

let sequence = 0;
/** Tests share one server, so every record needs a name of its own. */
export const uniqueName = (prefix: string) =>
  `${prefix}${Date.now().toString(36)}${process.pid}${sequence++}`;

export const apiLogin = async (
  api: APIRequestContext,
  login: string,
  password: string,
): Promise<Tokens> => {
  const res = await api.post(`${apiBase}/api/auth/local/login`, {
    data: { login, password },
  });
  if (!res.ok()) throw new Error(`login ${login}: ${res.status()}`);
  return (await res.json()).data;
};

/** Calls the API as the admin, with a session apart from the browser's. */
export const createAdminApi = async () => {
  const api = await request.newContext();
  const { token } = await apiLogin(api, 'admin', '123');
  const headers = { Authorization: `Bearer ${token}` };

  const send = async (method: Method, path: string, data?: unknown) => {
    const res = await api.fetch(`${apiBase}/api${path}`, {
      method,
      headers: { ...headers, 'Content-Type': 'application/json' },
      // A string is sent as it is.
      data: typeof data === 'string' ? Buffer.from(data) : data,
    });
    if (!res.ok()) {
      throw new Error(`${method} ${path}: ${res.status()} ${await res.text()}`);
    }
    return res;
  };
  const call = async <T = { id: string }>(
    method: Method,
    path: string,
    data?: unknown,
  ): Promise<T> => (await (await send(method, path, data)).json()).data as T;

  const schemas: string[] = [];

  // Other specs expect the first page of the lists to show the seed records.
  const created: string[] = [];
  const create = async (schema: string, path: string, data: unknown) => {
    const record = await call('POST', path, data);
    created.push(`${schema}/${record.id}`);
    return record;
  };

  return {
    call,
    api,
    headers,
    uploadPixel: async (name: string) => {
      const res = await api.post(`${apiBase}/api/file/upload`, {
        headers,
        multipart: { file: { name, mimeType: 'image/png', buffer: PIXEL } },
      });
      if (!res.ok()) throw new Error(`upload: ${await res.text()}`);
    },
    createRole: (name: string, permissions: TestPermission[]) =>
      create('role', '/role', { name, permissions }),
    createUser: (username: string, roleIds: string[]) =>
      create('user', '/content/user', {
        username,
        email: `${username}@example.com`,
        password: TEST_PASSWORD,
        provider: 'local',
        active: true,
        roles: roleIds.map((id) => ({ id })),
      }),
    /** The response body as text, for numbers that JSON.parse would round. */
    text: async (path: string) => (await send('GET', path)).text(),
    /** Creates a schema with a unique name. */
    createSchema: async (
      fields: TestField[],
      extra: Record<string, unknown> = {},
    ): Promise<string> => {
      const name = String(extra.name ?? uniqueName('t'));
      await send('POST', '/schema', {
        name,
        namespace: `${name}s`,
        label_field: fields[0].name,
        fields: fields.map((f) => ({ label: f.name, optional: true, ...f })),
        ...extra,
      });
      schemas.push(name);
      return name;
    },
    /** Also deletes a schema that the test itself creates. */
    cleanUpSchema: (name: string) => {
      schemas.push(name);
    },
    /** Deletes what was created here. */
    dispose: async () => {
      for (const path of created.reverse()) {
        // The server keeps a role with permissions and a user with a root role.
        await (path.startsWith('role/')
          ? call('PUT', `/${path}`, { permissions: [] })
          : call('PUT', `/content/${path}`, { roles: { $clear: true } }));
        await call('DELETE', `/content/${path}`);
      }
      for (const name of schemas) {
        // A test may have deleted or renamed it.
        await api.delete(`${apiBase}/api/schema/${name}`, { headers });
      }
      await api.dispose();
    },
  };
};

export type AdminApi = Awaited<ReturnType<typeof createAdminApi>>;

/** A browser context that is signed in as the user, with its own session. */
export const signedInContext = async (
  browser: Browser,
  login: string,
  password = TEST_PASSWORD,
): Promise<BrowserContext> => {
  const api = await request.newContext();
  const tokens = await apiLogin(api, login, password);
  await api.dispose();
  const context = await browser.newContext({
    baseURL: dashBase,
    storageState: { cookies: [], origins: [] },
  });
  const cookies = [{ name: 'token', value: tokens.token, url: dashBase }];
  if (tokens.refresh_token) {
    cookies.push({
      name: 'token_refresh',
      value: tokens.refresh_token,
      url: dashBase,
    });
  }
  await context.addCookies(cookies);
  return context;
};
