const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const createApp = require('../src');

test('catalog CRUD, filters and image upload', async t => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'node-kt2-'));
  const server = createApp({ uploadDir: temp }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await fs.rm(temp, { recursive: true, force: true });
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const send = (route, method='GET', body) => fetch(base + route, {
    method, headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const url = '/api/products';
  let r = await send(url, 'POST', { name: 'Mouse', price: 30, category: 'electronics' });
  assert.equal(r.status, 201);
  const item = await r.json();
  const route = url + '/' + item.id;
  r = await send(route);
  assert.equal((await r.json()).name, 'Mouse');
  r = await send(url + '?category=electronics&minPrice=20&maxPrice=40&page=1&limit=1');
  assert.deepEqual(await r.json(), { data: [item], total: 1, page: 1, limit: 1 });
  r = await send(route, 'PUT', { name: 'Keyboard', price: 40, category: 'electronics' });
  assert.equal((await r.json()).price, 40);
  r = await send(route, 'PATCH', { stock: 4 });
  assert.equal((await r.json()).stock, 4);
  assert.equal((await send(route, 'PATCH', { price: -1 })).status, 400);
  const form = new FormData();
  form.append('image', new Blob([Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+WNd0AAAAASUVORK5CYII=', 'base64'
  )], { type: 'image/png' }), 'pixel.png');
  r = await fetch(base + route + '/image', { method: 'POST', body: form });
  assert.equal(r.status, 200);
  const { imageUrl } = await r.json();
  assert.equal((await fetch(base + imageUrl)).status, 200);
  assert.equal((await send(route, 'DELETE')).status, 204);
  assert.equal((await send(route)).status, 404);
  assert.equal((await fetch(base + imageUrl)).status, 404);
});
