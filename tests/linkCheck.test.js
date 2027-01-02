import test from 'node:test';
import assert from 'node:assert/strict';

const { checkLink, isPublic } = await import('../src/services/linkCheck.js');
const replies = (...list) => async () => list.shift();

test('link results', async () => {
  const status = async (request) => (await checkLink('https://shop.example/a', request)).linkStatus;
  assert.equal(await status(replies({ status: 301, location: '/b' }, { status: 200 })), 'ok');
  assert.equal(await status(replies({ status: 404 })), 'broken');
  assert.equal(await status(replies({ status: 403 })), 'unknown');
  assert.equal(await status(async () => ({ status: 302, location: '/a' })), 'broken');
});

test('internal addresses are never called', async () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '192.168.1.1', '::1', '::ffff:127.0.0.1', 'fd00::1']) {
    assert.equal(isPublic(ip), false, ip);
  }
  assert.equal(isPublic('8.8.8.8'), true);
  for (const url of ['https://127.0.0.1/', 'https://[::1]/', 'http://localhost:1/']) {
    assert.equal((await checkLink(url)).linkStatus, 'broken', url);
  }
});
