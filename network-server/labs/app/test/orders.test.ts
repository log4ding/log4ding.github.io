// 10주차: 실제 DB를 붙인 통합 테스트. 서버(npm start)와 compose(db, redis)가 떠 있어야 합니다.
//   BASE_URL=http://localhost:3000 npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://study:study@localhost:5432/orders', max: 2 });
let cookie = '';
let productId = 0;

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
}

before(async () => {
  const email = `t-${randomUUID()}@study.local`;
  assert.equal((await call('POST', '/signup', { email, password: 'password123' })).status, 201);
  const login = await fetch(BASE + '/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'password123' }) });
  assert.equal(login.status, 200);
  cookie = (login.headers.get('set-cookie') ?? '').split(';')[0];
  const { rows } = await db.query("INSERT INTO products (name, price, stock) VALUES ('test item', 500, 5) RETURNING id");
  productId = Number(rows[0].id);
});
after(() => db.end());

test('로그인 없이 주문하면 401', async () => {
  const saved = cookie; cookie = '';
  const r = await call('POST', '/orders', { productId, quantity: 1 });
  cookie = saved;
  assert.equal(r.status, 401);
  assert.equal(r.json.error.code, 'unauthenticated');
});

test('잘못된 입력은 422와 일정한 에러 형식', async () => {
  const r = await call('POST', '/orders', { productId, quantity: 0 });
  assert.equal(r.status, 422);
  assert.ok(r.json.error.requestId);
});

test('같은 Idempotency-Key로 두 번 보내도 주문은 하나', async () => {
  const key = randomUUID();
  const a = await call('POST', '/orders', { productId, quantity: 1 }, { 'Idempotency-Key': key });
  const b = await call('POST', '/orders', { productId, quantity: 1 }, { 'Idempotency-Key': key });
  assert.equal(a.status, 201);
  assert.equal(b.json.id, a.json.id);
  assert.equal(b.headers.get('idempotent-replayed'), 'true');
});

test('재고 4개에 동시 주문 20건이면 정확히 4건만 성공', async () => {
  const results = await Promise.all(Array.from({ length: 20 }, () => call('POST', '/orders', { productId, quantity: 1 })));
  const ok = results.filter(r => r.status === 201).length;
  const soldOut = results.filter(r => r.status === 409).length;
  const { rows } = await db.query('SELECT stock FROM products WHERE id = $1', [productId]);
  assert.equal(ok, 4);
  assert.equal(soldOut, 16);
  assert.equal(rows[0].stock, 0);
});
