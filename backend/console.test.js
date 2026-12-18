import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import 'dotenv/config';
import jwt from 'jsonwebtoken';

test('Delivery console', async (t) => {
  const schema = 'test_' + randomUUID().replaceAll('-', '');
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.set('options', '-c search_path=' + schema);
  process.env.DATABASE_URL = url.href;
  const { pool, query } = await import('./src/config/db.js');
  const { seed } = await import('./src/db/demo.js');
  const { expireOrders } = await import('./src/services/autoCancelService.js');
  const { moveRiders } = await import('./src/services/movementService.js');
  const { default: app } = await import('./src/app.js');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.close();
    await query('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE');
    await pool.end();
  });
  await query('CREATE SCHEMA ' + schema);
  assert.equal((await query('SELECT current_schema() s')).rows[0].s, schema);
  await query(await readFile('src/db/schema.sql', 'utf8'));
  async function api(path, token, method = 'GET', body, expected = 200) {
    const res = await fetch(
      'http://127.0.0.1:' + server.address().port + '/api/' + path,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: JSON.stringify(body),
      },
    );
    const data = await res.json();
    assert.equal(res.status, expected, path + ' ' + data.message);
    return data;
  }
  const login = (name, password, code) =>
    api(
      'auth/login',
      null,
      'POST',
      { email: name + '@example.com', password },
      code,
    );
  let admin, rider;
  await t.test('seed twice, login, JWT, RBAC and ownership', async () => {
    await seed();
    await seed();
    await login('admin', 'wrong', 401);
    admin = (await login('admin', 'AdminDemo42!')).token;
    rider = (await login('rider1', 'RiderDemo42!')).token;
    for (const token of [
      null,
      'invalid',
      jwt.sign({ id: 1 }, process.env.JWT_SECRET, { expiresIn: -1 }),
    ])
      await api('health', token, 'GET', undefined, 401);
    for (const path of ['orders', 'stores', 'riders', 'riders/2/orders'])
      await api(path, rider, 'GET', undefined, 403);
    await api('orders/210/accept', rider, 'PATCH', undefined, 403);
    await api('orders/210/cancel', rider, 'PATCH', undefined, 403);
    await api('orders', rider, 'POST', {}, 403);
    await api('riders/me/orders', admin, 'GET', undefined, 403);
    assert.equal((await api('auth/me', rider)).rider_id, 1);
    assert.equal((await api('orders', admin)).length, 210);
    assert.equal((await api('stores', admin)).length, 5);
    assert.equal((await api('riders', admin)).length, 10);
    const mine = await api('riders/me/orders', rider);
    assert.ok(mine.length && mine.every((o) => o.rider_id === 1));
    await api('orders/201', rider);
    await api('orders/202', rider, 'GET', undefined, 404);
  });
  const data = {
    customer_name: 'Test',
    store_id: 1,
    customer_lat: 21.139,
    customer_lng: 79.064,
    amount: 99.99,
  };
  const create = (body = data, code = 201) =>
    api('orders', admin, 'POST', body, code);
  const patch = (id, action, code) =>
    api('orders/' + id + '/' + action, admin, 'PATCH', undefined, code);
  await t.test('only the six permitted status changes are allowed', async () => {
    const { canTransition } = await import('./src/services/orderService.js');
    const allowed = {
      placed: ['accepted', 'cancelled'],
      accepted: ['rider_assigned', 'cancelled'],
      rider_assigned: ['picked_up'],
      picked_up: ['delivered'],
      delivered: [],
      cancelled: [],
    };
    for (const [from, targets] of Object.entries(allowed)) {
      for (const to of Object.keys(allowed)) {
        assert.equal(canTransition(from, to), targets.includes(to), from + ' -> ' + to);
      }
    }
  });
  await t.test(
    'validation, manual cancellation and expiry including late acceptance',
    async () => {
      for (const bad of [
        { store_id: 999 },
        { store_id: 1.5 },
        { customer_lat: 91 },
        { customer_lng: -181 },
        { customer_lat: null },
        { amount: -2 },
        { amount: 1.001 },
        { amount: '1' },
        { customer_name: '  ' },
      ])
        await create({ ...data, ...bad }, 400);
      await patch(210, 'cancel');
      await patch(208, 'cancel');
      await patch(210, 'accept', 409);
      for (const id of [1, 2, 201, 205]) await patch(id, 'cancel', 409);
      const fresh = await create();
      await query(
        "UPDATE orders SET created_at=now()-interval '121 seconds' WHERE id=209",
      );
      await expireOrders();
      assert.equal((await api('orders/209', admin)).status, 'cancelled');
      assert.equal((await api('orders/' + fresh.id, admin)).status, 'placed');
      const { id } = await create();
      await query(
        "UPDATE orders SET created_at=now()-interval '120 seconds' WHERE id=$1",
        [id],
      );
      await patch(id, 'accept', 409);
      assert.equal((await api('orders/' + id, admin)).status, 'cancelled');
    },
  );
  await t.test('assignment uses store distance, ignoring client status and rider', async () => {
    await query('DELETE FROM orders');
    // The customer is at store 1. Rider 5 is closest to the pickup at store 5.
    const order = await create({
      ...data,
      store_id: 5,
      status: 'delivered',
      rider_id: 1,
    });
    assert.equal(order.status, 'placed');
    assert.equal(order.rider_id, null);
    const assigned = await patch(order.id, 'accept');
    assert.equal(assigned.status, 'rider_assigned');
    assert.equal(assigned.rider_id, 5);
  });
  await t.test(
    'nearest, concurrent capacity, FIFO movement and waiting retry',
    async () => {
      await query('DELETE FROM orders');
      const first = await create({ ...data, customer_lat: 21.138 });
      assert.equal((await patch(first.id, 'accept')).rider_id, 1);
      await patch(first.id, 'accept', 409);
      const jobs = await Promise.all(
        Array.from({ length: 20 }, () => create()),
      );
      const results = await Promise.all(jobs.map((o) => patch(o.id, 'accept')));
      const waiting = results.filter((o) => o.status === 'accepted');
      assert.equal(waiting.length, 1);
      assert.ok(
        (await api('riders', admin)).every(
          (r) => r.active_count === 2 && !r.available,
        ),
      );
      await query('UPDATE riders SET lat=21.140,lng=79.064 WHERE id=1');
      const read = () => api('orders/' + first.id, admin);
      await moveRiders();
      const moved = await read();
      assert.ok(moved.rider_lat < 21.14 && moved.rider_lat > 21.139);
      assert.equal(moved.status, 'rider_assigned');
      await moveRiders();
      assert.equal((await read()).status, 'picked_up');
      await moveRiders();
      const enRoute = await read();
      assert.equal(enRoute.status, 'picked_up');
      assert.ok(enRoute.rider_lat < 21.139 && enRoute.rider_lat > 21.138);
      assert.equal(
        (await api('orders/' + waiting[0].id, admin)).status,
        'accepted',
      );
      await moveRiders();
      const delivered = await read();
      assert.equal(delivered.status, 'delivered');
      assert.equal(delivered.rider_lat, 21.138);
      const second = results.find((o) => o.rider_id === 1);
      assert.equal(
        (await api('orders/' + second.id, admin)).status,
        'rider_assigned',
      );
      assert.equal((await api('orders/' + waiting[0].id, admin)).rider_id, 1);
    },
  );
});
