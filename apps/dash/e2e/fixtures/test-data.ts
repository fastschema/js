import { request } from "@playwright/test";

const apiBase = process.env.VITE_BASE_API_URL ?? "http://localhost:8000";

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC",
  "base64",
);

const field = (name: string, type: string, extra: object = {}) => ({
  name,
  label: name.charAt(0).toUpperCase() + name.slice(1),
  type,
  ...extra,
});

const optional = { optional: true };

/** Schemas that the tests open by name, created when the server has none. */
const SCHEMAS = [
  {
    name: "category",
    namespace: "categories",
    label_field: "name",
    fields: [field("name", "string", { sortable: true })],
  },
  {
    name: "post",
    namespace: "posts",
    label_field: "title",
    fields: [
      field("title", "string", { sortable: true }),
      field("slug", "string"),
      field("category", "relation", {
        ...optional,
        relation: {
          schema: "category",
          field: "posts",
          type: "o2m",
          owner: false,
        },
      }),
    ],
  },
  {
    name: "product",
    namespace: "products",
    label_field: "name",
    fields: [
      field("name", "string", { sortable: true }),
      field("description", "text", {
        ...optional,
        renderer: { class: "editor" },
      }),
      field("image", "file", optional),
    ],
  },
];

const newRecord: Record<string, (n: number) => object> = {
  category: (n) => ({ name: `Category ${n}` }),
  post: (n) => ({ title: `Post ${n}`, slug: `e2e-post-${n}` }),
  // More than one page of the list, so that its pagination can be tested.
  product: (n) => ({ name: `Product ${String(n).padStart(2, "0")}` }),
};
const RECORD_COUNT: Record<string, number> = {
  category: 2,
  post: 2,
  product: 12,
};

/** Calls the API as the admin, with a session apart from the browser's. */
export async function connectAdmin() {
  const ctx = await request.newContext({ baseURL: apiBase });
  const login = await ctx.post("/api/auth/local/login", {
    data: { login: "admin", password: "123" },
  });
  if (!login.ok()) throw new Error(`login: ${login.status()}`);
  const headers = {
    Authorization: `Bearer ${(await login.json()).data.token}`,
  };

  return {
    send: async (method: string, path: string, data?: object) => {
      const res = await ctx.fetch(`/api${path}`, { method, headers, data });
      if (!res.ok()) {
        throw new Error(`${method} ${path}: ${await res.text()}`);
      }
      return (await res.json()).data;
    },
    uploadPixel: async (name: string) => {
      const res = await ctx.post("/api/file/upload", {
        headers,
        multipart: { file: { name, mimeType: "image/png", buffer: PIXEL } },
      });
      if (!res.ok()) throw new Error(`upload: ${await res.text()}`);
    },
    close: () => ctx.dispose(),
  };
}

/** Adds what is missing and never changes data that is already there. */
export async function ensureTestData(): Promise<void> {
  const { send, uploadPixel, close } = await connectAdmin();
  try {
    const existing = new Set(
      (await send("GET", "/schema")).map((s: { name: string }) => s.name),
    );
    for (const schema of SCHEMAS) {
      if (!existing.has(schema.name)) await send("POST", "/schema", schema);

      const { total } = await send("GET", `/content/${schema.name}?limit=1`);
      for (let n = total; n < RECORD_COUNT[schema.name]; n++) {
        await send(
          "POST",
          `/content/${schema.name}`,
          newRecord[schema.name](n),
        );
      }
    }
    const files = await send("GET", "/content/file?limit=1");
    if (files.total === 0) await uploadPixel("pixel.png");
  } finally {
    await close();
  }
}
