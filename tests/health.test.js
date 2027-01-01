import test from 'node:test';
import assert from 'node:assert/strict';

process.env.FIREBASE_PROJECT_ID ??= 'demo-project';
const { app } = await import('../src/app.js');

test('health check and admin protection', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}`;
  assert.equal((await fetch(`${base}/health`)).status, 200);
  assert.equal((await fetch(`${base}/api/admin/products`, { method: 'POST' })).status, 401);
});

test('a token that is not from Firebase is rejected', async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const url = `http://localhost:${server.address().port}/api/outfits`;
  const res = await fetch(url, { headers: { authorization: 'Bearer not-a-token' } });
  assert.equal(res.status, 401);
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

test('limits are counted per visitor behind a trusted proxy', async (t) => {
  app.set('trust proxy', 1);
  const server = app.listen(0);
  t.after(() => {
    app.set('trust proxy', 0);
    server.close();
  });
  const url = `http://localhost:${server.address().port}/api/out/abc`;
  const hit = async (ip) => (await fetch(url, { headers: { 'x-forwarded-for': ip } })).status;

  for (let i = 0; i < 30; i++) assert.equal(await hit('203.0.113.1'), 400);
  assert.equal(await hit('203.0.113.1'), 429);
  assert.equal(await hit('203.0.113.2'), 400);
});
