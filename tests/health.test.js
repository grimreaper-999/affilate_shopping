import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';

test('health check and admin protection', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}`;
  assert.equal((await fetch(`${base}/health`)).status, 200);
  assert.equal((await fetch(`${base}/api/admin/products`, { method: 'POST' })).status, 401);
});
