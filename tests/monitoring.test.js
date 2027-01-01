import test from 'node:test';
import assert from 'node:assert/strict';

process.env.ALERT_WEBHOOK_URL = 'https://hooks.example.test/x';
const { app } = await import('../src/app.js');
const { alert } = await import('../src/services/alert.js');
const { errorDetails } = await import('../src/services/log.js');

test('request log leaves out query strings and headers', async (t) => {
  const lines = [];
  t.mock.method(console, 'log', (line) => lines.push(line));
  const server = app.listen(0);
  t.after(() => server.close());

  const res = await fetch(`http://localhost:${server.address().port}/api/nothing?token=SECRET1`, {
    headers: { authorization: 'Bearer SECRET2' },
  });
  await new Promise((done) => setImmediate(done));

  const entry = JSON.parse(lines.find((l) => l.includes('"request"')));
  assert.equal(entry.path, '/api/nothing');
  assert.equal(entry.status, 404);
  assert.equal(entry.id, res.headers.get('x-request-id'));
  assert.ok(!lines.join().includes('SECRET'));
});

test('database error messages are not logged', () => {
  const err = Object.assign(new Error('email a@b.com'), { name: 'PrismaClientValidationError' });
  assert.ok(!JSON.stringify(errorDetails(err)).includes('a@b.com'));
});

test('alerts are sent at most once per 5 minutes', async (t) => {
  const send = t.mock.method(globalThis, 'fetch', async () => ({ ok: true }));
  await alert('first', 0);
  await alert('too soon', 1000);
  await alert('later', 5 * 60 * 1000);
  assert.equal(send.mock.callCount(), 2);
});
