import { type AdminApi, createAdminApi } from './api';
import { test as base } from './auth.fixture';

export type { AdminApi } from './api';

/** Adds `api`, to prepare a test and to check its result on the server. */
export const test = base.extend<{ api: AdminApi }>({
  api: async ({}, use) => {
    const api = await createAdminApi();
    await use(api);
    await api.dispose();
  },
});

export { expect } from '@playwright/test';
