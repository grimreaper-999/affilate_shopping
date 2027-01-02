// Runs only when TEST_DATABASE_URL points to a migrated test database
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL is not set';
const tag = `test-${randomUUID()}`;
let prisma, firebase, server, base, retailer, product, offer, outfitId;

// In tests the bearer token is used as the Firebase user ID
const alice = `${tag}-alice`;
const bob = `${tag}-bob`;
const admin = `${tag}-admin`;

// Admin paths are called as the admin unless a user is given
async function call(method, path, body, user = path.startsWith('/admin') ? admin : alice) {
  const res = await fetch(base + path, {
    method,
    redirect: 'manual',
    headers: {
      'content-type': 'application/json',
      ...(user && { authorization: `Bearer ${user}` }),
    },
    body: body && JSON.stringify(body),
  });
  const isJson = res.headers.get('content-type')?.includes('json');
  return { status: res.status, location: res.headers.get('location'), body: isJson ? await res.json() : null };
}

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = url;
  ({ prisma } = await import('../src/config/db.js'));
  const { app } = await import('../src/app.js');
  ({ firebase } = await import('../src/services/firebase.js'));
  firebase.verify = async (token) => ({ uid: token, email: 'same@example.com' });
  await prisma.user.create({ data: { firebaseUid: admin, role: 'ADMIN' } });
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

// Removes only what this run created
after(async () => {
  if (skip) return;
  await prisma.user.deleteMany({ where: { firebaseUid: { in: [alice, bob, admin] } } }); // also deletes their outfits
  if (product) await prisma.product.delete({ where: { id: product.id } });
  if (retailer) await prisma.retailer.delete({ where: { id: retailer.id } });
  await prisma.$disconnect();
  server.close();
});

test('admin creates retailer, product and offer', { skip }, async () => {
  const r = await call('POST', '/admin/retailers', { name: tag });
  assert.equal(r.status, 201);
  retailer = r.body;
  assert.equal((await call('POST', '/admin/retailers', { name: tag })).status, 409);

  const p = await call('POST', '/admin/products', { title: tag, category: 'men' });
  assert.equal(p.status, 201);
  product = p.body;

  const data = { productId: product.id, retailerId: retailer.id, price: 499, affiliateUrl: 'https://example.com/x' };
  const o = await call('POST', '/admin/offers', data);
  assert.equal(o.status, 201);
  offer = o.body;
  assert.equal((await call('POST', '/admin/offers', { ...data, affiliateUrl: 'http://example.com' })).status, 400);
});

test('search and price comparison', { skip }, async () => {
  const found = await call('GET', `/products?q=${tag.toUpperCase()}`);
  assert.deepEqual(found.body.items.map((p) => p.id), [product.id]);

  const details = await call('GET', `/products/${product.id}`);
  assert.equal(details.body.offers[0].retailer, tag);
  assert.equal(details.body.offers[0].affiliateUrl, undefined);
  assert.equal((await call('GET', '/products/abc')).status, 400);
});

test('filters and pagination', { skip }, async () => {
  const ids = async (params) => (await call('GET', `/products?q=${tag}&${params}`)).body.items.map((p) => p.id);
  assert.deepEqual(await ids(`retailer=${tag}&minPrice=499&maxPrice=499`), [product.id]);
  assert.deepEqual(await ids('minPrice=500'), []);
  assert.deepEqual(await ids('retailer=%25'), []);
  for (const q of ['%25', '_']) {
    const { body } = await call('GET', `/products?q=${q}&retailer=${tag}`);
    assert.deepEqual(body.items, [], `q=${q} must be matched literally`);
  }

  const second = await call('GET', `/products?q=${tag}&page=2&limit=1`);
  assert.equal(second.body.total, 1);
  assert.deepEqual(second.body.items, []);
  assert.equal((await call('GET', '/products?limit=500')).status, 400);
  assert.equal((await call('GET', '/products?minPrice=10&maxPrice=5')).status, 400);
});

test('lists for filter menus', { skip }, async () => {
  const categories = (await call('GET', '/categories')).body;
  assert.equal(categories.filter((c) => c === 'men').length, 1);
  assert.ok((await call('GET', '/brands')).body.every(Boolean));
  const retailers = (await call('GET', '/retailers')).body;
  assert.deepEqual(retailers.find((r) => r.id === retailer.id), { id: retailer.id, name: tag });
});

test('outfit removes repeated products', { skip }, async () => {
  const created = await call('POST', '/outfits', { name: tag, productIds: [product.id, product.id] });
  assert.equal(created.status, 201);
  outfitId = created.body.id;
  const saved = await call('GET', `/outfits/${outfitId}`);
  assert.equal(saved.body.items.length, 1);
});

test('affiliate redirect records the click', { skip }, async () => {
  const res = await call('GET', `/out/${offer.id}?campaign=${tag}`);
  assert.equal(res.status, 302);
  assert.equal(res.location, 'https://example.com/x');
  assert.equal(await prisma.click.count({ where: { offerId: offer.id, campaign: tag } }), 1);
});

test('admin edits and hides a product', { skip }, async () => {
  const price = await call('PATCH', `/admin/offers/${offer.id}`, { price: 450, inStock: false });
  assert.equal(price.status, 200);
  assert.equal(Number(price.body.price), 450);
  assert.equal((await call('PATCH', `/admin/offers/${offer.id}`, { price: -1 })).status, 400);
  assert.equal((await call('PATCH', '/admin/products/2147483647', { hidden: true })).status, 404);

  assert.equal((await call('PATCH', `/admin/products/${product.id}`, { hidden: true })).status, 200);
  assert.equal((await call('GET', `/products/${product.id}`)).status, 404);
  assert.equal((await call('GET', `/products?q=${tag}`)).body.total, 0);
  assert.equal((await call('GET', `/out/${offer.id}`)).status, 404);
  assert.equal((await call('GET', `/outfits/${outfitId}`)).body.items.length, 0);
  assert.equal((await call('POST', '/outfits', { name: tag, productIds: [product.id] })).status, 400);
  assert.ok((await call('GET', '/admin/products/hidden')).body.some((p) => p.id === product.id));
});

test('bad input returns 400', { skip }, async () => {
  const offerData = { productId: 1, retailerId: 1, price: 5, affiliateUrl: 'https://example.com' };
  const cases = [
    ['/admin/retailers', { name: 123 }],
    ['/admin/retailers', { name: 'x', websiteUrl: 'javascript:alert(1)' }],
    ['/admin/products', { title: { a: 1 }, category: 'men' }],
    ['/admin/products', { title: 'x'.repeat(201), category: 'men' }],
    ['/admin/products', { title: 'a\0b', category: 'men' }],
    ['/admin/offers', { ...offerData, price: '5' }],
    ['/admin/offers', { ...offerData, productId: true }],
    ['/outfits', { name: 'x'.repeat(101), productIds: [1] }],
    ['/outfits', { name: 'x', productIds: [[1]] }],
  ];
  for (const [path, body] of cases) {
    assert.equal((await call('POST', path, body)).status, 400, `${path} ${JSON.stringify(body)}`);
  }
  assert.equal((await call('GET', '/products?q=%00')).status, 400);
});

test('outfit can be edited', { skip }, async () => {
  const extra = [];
  for (const title of ['one', 'two']) {
    extra.push((await call('POST', '/admin/products', { title: `${tag}-${title}`, category: 'men' })).body.id);
  }
  const [a, b] = extra;
  const path = `/outfits/${outfitId}`;
  const order = (res) => res.body.items.map((item) => item.productId);

  try {
    assert.deepEqual(order(await call('PATCH', path, { productIds: [a, b] })), [a, b]);
    assert.deepEqual(order(await call('PATCH', path, { productIds: [b, a] })), [b, a]);
    const renamed = await call('PATCH', path, { name: 'renamed' });
    assert.equal(renamed.body.name, 'renamed');
    assert.deepEqual(order(renamed), [b, a]);

    assert.equal((await call('PATCH', path, { productIds: [] })).status, 400);
    assert.equal((await call('PATCH', path, {})).status, 400);
    assert.equal((await call('PATCH', `/outfits/${randomUUID()}`, { name: 'x' })).status, 404);
    assert.deepEqual(order(await call('GET', path)), [b, a]);
  } finally {
    await prisma.product.deleteMany({ where: { id: { in: extra } } });
  }
});

test('people see and edit only their own outfits', { skip }, async () => {
  const path = `/outfits/${outfitId}`;
  assert.equal((await call('GET', path, undefined, bob)).status, 404);
  assert.equal((await call('PATCH', path, { name: 'taken' }, bob)).status, 404);
  assert.deepEqual((await call('GET', '/outfits', undefined, bob)).body, []);

  const mine = (await call('GET', '/outfits')).body;
  assert.deepEqual(mine.map((o) => o.id), [outfitId]);
  assert.notEqual(mine[0].name, 'taken');

  for (const [method, url] of [['GET', '/outfits'], ['POST', '/outfits'], ['GET', path], ['PATCH', path]]) {
    assert.equal((await call(method, url, undefined, null)).status, 401, `${method} ${url}`);
  }
});

test('only admins can use admin endpoints', { skip }, async () => {
  for (const [method, url] of [
    ['POST', '/admin/retailers'], ['POST', '/admin/products'], ['POST', '/admin/offers'],
    ['PATCH', '/admin/products/1'], ['PATCH', '/admin/offers/1'], ['GET', '/admin/products/hidden'],
  ]) {
    assert.equal((await call(method, url, undefined, null)).status, 401, `${method} ${url}`);
    assert.equal((await call(method, url, undefined, alice)).status, 403, `${method} ${url}`);
  }

  await prisma.user.update({ where: { firebaseUid: admin }, data: { role: 'USER' } });
  assert.equal((await call('GET', '/admin/products/hidden')).status, 403);
});

test('health check reaches the database', { skip }, async () => {
  const res = await fetch(`${base.replace(/\/api$/, '')}/health/db`);
  assert.equal(res.status, 200);
});

test('admins see broken links and click totals', { skip }, async () => {
  await prisma.user.update({ where: { firebaseUid: admin }, data: { role: 'ADMIN' } });
  const { linkChecker } = await import('../src/services/linkCheck.js');
  const real = linkChecker.check;
  linkChecker.check = async (url) => ({ linkStatus: url.includes('gone') ? 'broken' : 'ok', linkHttpStatus: url.includes('gone') ? 404 : 200 });
  try {
    await call('PATCH', `/admin/offers/${offer.id}`, { affiliateUrl: 'https://example.com/gone' });
    const before = await prisma.offer.findUnique({ where: { id: offer.id } });
    assert.equal((await call('POST', '/admin/links/check')).status, 200);
    const after = await prisma.offer.findUnique({ where: { id: offer.id } });
    assert.deepEqual(after.updatedAt, before.updatedAt, 'a link check must not change the price date');

    const broken = (await call('GET', '/admin/links/broken')).body;
    assert.ok(broken.some((o) => o.id === offer.id && o.linkHttpStatus === 404));

    await call('PATCH', `/admin/offers/${offer.id}`, { affiliateUrl: 'https://example.com/new' });
    assert.ok(!(await call('GET', '/admin/links/broken')).body.some((o) => o.id === offer.id));
  } finally {
    linkChecker.check = real;
  }

  await prisma.click.create({ data: { offerId: offer.id, campaign: tag } });
  const { body } = await call('GET', '/admin/reports/clicks?days=7');
  assert.ok(body.byCampaign.some((c) => c.name === tag && c.clicks === 2)); // one from the redirect test
  assert.ok(body.byRetailer.some((r) => r.name === retailer.name));
  assert.equal((await call('GET', '/admin/reports/clicks?days=0')).status, 400);

  for (const [method, path] of [['POST', '/admin/links/check'], ['GET', '/admin/links/broken'], ['GET', '/admin/reports/clicks']]) {
    assert.equal((await call(method, path, undefined, alice)).status, 403);
  }
});
