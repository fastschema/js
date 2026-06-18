import { it, expect, describe } from 'vitest';

import { Auth, FsRequest, FastSchema } from 'src';

import { createTestFs } from '../utils';

// `createTestFs` logs in against a live backend on :8000; gate that case behind
// the integration flag (run with RUN_INTEGRATION=1 against a running server).
const integrationIt = it.skipIf(!process.env.RUN_INTEGRATION);

describe.sequential('FS tests', async () => {
  it('should create an instance of FastSchema', () => {
    const appUrl = 'http://127.0.0.1:8000';
    const fs = new FastSchema(appUrl);
    expect(fs).toBeInstanceOf(FastSchema);
    expect(fs.auth()).toBeInstanceOf(Auth);
    expect(fs.request()).toBeInstanceOf(FsRequest);
  });

  integrationIt('should create an instance of FastSchema with custom options', async () => {
    const fs = await createTestFs({ authKey: 'authKey' });
    expect(fs).toBeInstanceOf(FastSchema);
    expect(fs.auth()).toBeInstanceOf(Auth);
    expect(fs.request()).toBeInstanceOf(FsRequest);
  });
});
