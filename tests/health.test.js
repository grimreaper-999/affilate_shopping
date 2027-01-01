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

test('try-on rate limit replies with JSON', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const url = `http://localhost:${server.address().port}/api/try-on`;
  let res;
  for (let i = 0; i < 6; i++) res = await fetch(url, { method: 'POST' });
  assert.equal(res.status, 429);
  assert.equal(typeof (await res.json()).error, 'string');
});
