// 10주차: 같은 상품에 동시 주문을 보내 재고가 맞는지 확인합니다.
//   npm run race            (기본: 재고 10개, 동시 50건)
//   STOCK=5 CONCURRENCY=100 npm run race
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const STOCK = Number(process.env.STOCK ?? 10);
const N = Number(process.env.CONCURRENCY ?? 50);
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://study:study@localhost:5432/orders', max: 1 });

const email = `race-${randomUUID()}@study.local`;
const json = { 'Content-Type': 'application/json' };
await fetch(BASE + '/signup', { method: 'POST', headers: json, body: JSON.stringify({ email, password: 'password123' }) });
const login = await fetch(BASE + '/login', { method: 'POST', headers: json, body: JSON.stringify({ email, password: 'password123' }) });
const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0];
const { rows } = await db.query("INSERT INTO products (name, price, stock) VALUES ('race item', 1000, $1) RETURNING id", [STOCK]);
const productId = Number(rows[0].id);

const results = await Promise.all(Array.from({ length: N }, () =>
  fetch(BASE + '/orders', { method: 'POST', headers: { ...json, Cookie: cookie }, body: JSON.stringify({ productId, quantity: 1 }) }).then(r => r.status)));
const count = (s: number) => results.filter(x => x === s).length;
const after = await db.query('SELECT stock FROM products WHERE id = $1', [productId]);
const orders = await db.query('SELECT count(*)::int AS n FROM orders WHERE product_id = $1', [productId]);
await db.end();

console.table({ 처음_재고: STOCK, 동시_요청: N, 성공_201: count(201), 품절_409: count(409), 남은_재고: after.rows[0].stock, 생성된_주문: orders.rows[0].n });
const ok = orders.rows[0].n + after.rows[0].stock === STOCK;
console.log(ok ? '✅ 주문 수 + 남은 재고 = 처음 재고' : '❌ 재고가 맞지 않습니다: 주문은 생겼는데 재고가 덜 줄었습니다 (lost update)');
process.exit(ok ? 0 : 1);
