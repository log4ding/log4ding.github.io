// 6~11주차에서 하나씩 읽어 가는 주문 API의 라우트 모음
import type { Pool } from './db.ts';
import { tx } from './db.ts';
import { HttpError, Router, parseCookies, type Ctx } from './http.ts';
import { hashPassword, verifyPassword, newSessionId, sessionCookie, SESSION_COOKIE, SESSION_TTL_SECONDS } from './auth.ts';
import { log } from './log.ts';

export interface Cache {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
  enqueue(queue: string, payload: string): Promise<void>;
  ping(): Promise<boolean>;
}

export interface Deps { pool: Pool; cache: Cache; orderMode: 'safe' | 'naive'; debugRoutes: boolean; isDraining: () => boolean }

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// ---- 6주차: 입력 검증 도우미 ----
function obj(v: unknown): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new HttpError(400, 'invalid_body', 'JSON 객체가 필요합니다');
  return v as Record<string, unknown>;
}
function int(v: unknown, name: string, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) throw new HttpError(422, 'validation_failed', `${name}는 ${min}~${max} 정수여야 합니다`);
  return v;
}
function str(v: unknown, name: string, min: number, max: number): string {
  if (typeof v !== 'string' || v.length < min || v.length > max) throw new HttpError(422, 'validation_failed', `${name}는 ${min}~${max}자 문자열이어야 합니다`);
  return v;
}
function limitOf(url: URL): number {
  const raw = url.searchParams.get('limit');
  if (raw === null) return 20;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 100) throw new HttpError(422, 'validation_failed', 'limit은 1~100');
  return n;
}
function idOf(ctx: Ctx): number {
  const n = Number(ctx.params.id);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'not_found', '리소스를 찾을 수 없습니다');
  return n;
}

// ---- 9주차: 인증 / 인가 ----
async function authenticate(deps: Deps, ctx: Ctx): Promise<void> {
  const sid = parseCookies(ctx.req.headers.cookie)[SESSION_COOKIE];
  if (!sid) throw new HttpError(401, 'unauthenticated', '로그인이 필요합니다');
  const { rows } = await deps.pool.query(
    'SELECT u.id, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = $1 AND s.expires_at > now()', [sid]);
  if (!rows[0]) throw new HttpError(401, 'unauthenticated', '세션이 만료되었거나 없습니다');
  ctx.userId = Number(rows[0].id);
  ctx.role = rows[0].role;
}
function requireRole(ctx: Ctx, role: string): void {
  if (ctx.role !== role) throw new HttpError(403, 'forbidden', '권한이 없습니다');
}

export function buildRouter(deps: Deps): Router {
  const r = new Router();
  const { pool, cache } = deps;

  // ---- 12주차: 상태 확인 ----
  r.add('GET', '/healthz', async () => ({ ok: true }));
  r.add('GET', '/readyz', async () => {
    if (deps.isDraining()) throw new HttpError(503, 'draining', '종료 중');
    await pool.query('SELECT 1');
    return { ok: true, redis: await cache.ping() };
  });

  // ---- 9주차: 가입 · 로그인 ----
  r.add('POST', '/signup', async ctx => {
    const b = obj(await ctx.body());
    const email = str(b.email, 'email', 3, 200).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw new HttpError(422, 'validation_failed', 'email 형식이 아닙니다');
    const password = str(b.password, 'password', 8, 200);
    try {
      const { rows } = await pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, role',
        [email, await hashPassword(password)]);
      ctx.res.statusCode = 201;
      return rows[0];
    } catch (err) {
      if ((err as { code?: string }).code === '23505') throw new HttpError(409, 'email_taken', '이미 가입된 email입니다');
      throw err;
    }
  });
  r.add('POST', '/login', async ctx => {
    const b = obj(await ctx.body());
    const email = str(b.email, 'email', 3, 200).toLowerCase();
    const password = str(b.password, 'password', 1, 200);
    const { rows } = await pool.query('SELECT id, password_hash FROM users WHERE email = $1', [email]);
    // 없는 계정과 틀린 비밀번호를 같은 응답으로: 가입 여부를 알려주지 않습니다.
    if (!rows[0] || !(await verifyPassword(password, rows[0].password_hash))) throw new HttpError(401, 'invalid_credentials', 'email 또는 비밀번호가 올바르지 않습니다');
    const sid = newSessionId();
    await pool.query(`INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, now() + interval '${SESSION_TTL_SECONDS} seconds')`, [sid, rows[0].id]);
    ctx.res.setHeader('Set-Cookie', sessionCookie(sid));
    return { ok: true };
  });
  r.add('POST', '/logout', async ctx => {
    const sid = parseCookies(ctx.req.headers.cookie)[SESSION_COOKIE];
    if (sid) await pool.query('DELETE FROM sessions WHERE id = $1', [sid]);
    ctx.res.setHeader('Set-Cookie', sessionCookie('', 0));
    return { ok: true };
  });
  r.add('GET', '/me', async ctx => {
    await authenticate(deps, ctx);
    const { rows } = await pool.query('SELECT id, email, role, created_at FROM users WHERE id = $1', [ctx.userId]);
    return rows[0];
  });

  // ---- 6·7주차: 상품 목록 (커서 페이지네이션) ----
  r.add('GET', '/products', async ctx => {
    const limit = limitOf(ctx.url);
    const after = Number(ctx.url.searchParams.get('cursor') ?? 0);
    const { rows } = await pool.query('SELECT id, name, price, stock FROM products WHERE id > $1 ORDER BY id LIMIT $2', [after, limit + 1]);
    const page = rows.slice(0, limit);
    return { items: page, nextCursor: rows.length > limit ? String(page[page.length - 1].id) : null };
  });

  // ---- 11주차: 캐시 어사이드 ----
  r.add('GET', '/products/:id', async ctx => {
    const id = idOf(ctx);
    const key = `product:${id}`;
    const cached = await cache.get(key).catch(() => null); // 캐시 장애는 DB로 우회
    if (cached) { ctx.res.setHeader('X-Cache', 'HIT'); return JSON.parse(cached); }
    const { rows } = await pool.query('SELECT id, name, price, stock FROM products WHERE id = $1', [id]);
    if (!rows[0]) throw new HttpError(404, 'not_found', '상품이 없습니다');
    await cache.set(key, JSON.stringify(rows[0]), 30).catch(() => undefined);
    ctx.res.setHeader('X-Cache', 'MISS');
    return rows[0];
  });
  r.add('PATCH', '/products/:id', async ctx => {
    await authenticate(deps, ctx);
    requireRole(ctx, 'admin');
    const id = idOf(ctx);
    const b = obj(await ctx.body());
    const price = b.price === undefined ? null : int(b.price, 'price', 0, 10_000_000);
    const stock = b.stock === undefined ? null : int(b.stock, 'stock', 0, 1_000_000);
    const { rows } = await pool.query(
      'UPDATE products SET price = COALESCE($2, price), stock = COALESCE($3, stock), updated_at = now() WHERE id = $1 RETURNING id, name, price, stock',
      [id, price, stock]);
    if (!rows[0]) throw new HttpError(404, 'not_found', '상품이 없습니다');
    await cache.del(`product:${id}`).catch(() => undefined); // 쓰기 후 무효화
    return rows[0];
  });

  // ---- 8·10주차: 주문 (트랜잭션 · 멱등 키) ----
  r.add('POST', '/orders', async ctx => {
    await authenticate(deps, ctx);
    const b = obj(await ctx.body());
    const productId = int(b.productId, 'productId', 1, Number.MAX_SAFE_INTEGER);
    const quantity = int(b.quantity, 'quantity', 1, 100);
    const rawKey = ctx.req.headers['idempotency-key'];
    const idemKey = typeof rawKey === 'string' ? str(rawKey, 'Idempotency-Key', 8, 100) : null;
    const userId = ctx.userId!;

    let order: Record<string, unknown>;
    if (deps.orderMode === 'naive') {
      // 일부러 잘못 만든 버전: 읽고 → 계산하고 → 쓰는 사이에 다른 요청이 끼어들 수 있습니다.
      const { rows } = await pool.query('SELECT price, stock FROM products WHERE id = $1', [productId]);
      if (!rows[0]) throw new HttpError(404, 'not_found', '상품이 없습니다');
      if (rows[0].stock < quantity) throw new HttpError(409, 'out_of_stock', '재고가 부족합니다');
      await sleep(20); // 경쟁 구간을 눈에 보이게 넓힘
      await pool.query('UPDATE products SET stock = $2 WHERE id = $1', [productId, rows[0].stock - quantity]);
      const ins = await pool.query('INSERT INTO orders (user_id, product_id, quantity, total_price) VALUES ($1,$2,$3,$4) RETURNING *',
        [userId, productId, quantity, rows[0].price * quantity]);
      order = ins.rows[0];
    } else {
      if (idemKey) {
        const prev = await pool.query('SELECT * FROM orders WHERE user_id = $1 AND idempotency_key = $2', [userId, idemKey]);
        if (prev.rows[0]) { ctx.res.setHeader('Idempotent-Replayed', 'true'); return prev.rows[0]; }
      }
      try {
        order = await tx(pool, async c => {
          // 조건부 UPDATE 한 문장: 재고 확인과 차감이 원자적으로 일어납니다.
          const upd = await c.query('UPDATE products SET stock = stock - $2, updated_at = now() WHERE id = $1 AND stock >= $2 RETURNING price', [productId, quantity]);
          if (!upd.rows[0]) {
            const exists = await c.query('SELECT 1 FROM products WHERE id = $1', [productId]);
            throw exists.rows[0] ? new HttpError(409, 'out_of_stock', '재고가 부족합니다') : new HttpError(404, 'not_found', '상품이 없습니다');
          }
          const ins = await c.query('INSERT INTO orders (user_id, product_id, quantity, total_price, idempotency_key) VALUES ($1,$2,$3,$4,$5) RETURNING *',
            [userId, productId, quantity, upd.rows[0].price * quantity, idemKey]);
          return ins.rows[0];
        });
      } catch (err) {
        // 같은 멱등 키 요청이 동시에 들어와 UNIQUE 제약에 걸린 경우: 먼저 성공한 주문을 돌려줍니다.
        if ((err as { code?: string }).code === '23505' && idemKey) {
          const prev = await pool.query('SELECT * FROM orders WHERE user_id = $1 AND idempotency_key = $2', [userId, idemKey]);
          ctx.res.setHeader('Idempotent-Replayed', 'true');
          return prev.rows[0];
        }
        throw err;
      }
    }
    await cache.del(`product:${productId}`).catch(() => undefined);
    // 11주차: 후속 작업은 큐로. (DB 커밋과 큐 전송은 하나의 트랜잭션이 아닙니다 → outbox 패턴)
    await cache.enqueue('jobs:order-created', JSON.stringify({ orderId: order.id, userId, attempt: 0 }))
      .catch(err => log('warn', 'enqueue_failed', { orderId: order.id, error: String(err) }));
    ctx.res.statusCode = 201;
    return order;
  });

  r.add('GET', '/orders', async ctx => {
    await authenticate(deps, ctx);
    const limit = limitOf(ctx.url);
    const cursor = ctx.url.searchParams.get('cursor');
    let rows;
    if (cursor) {
      const [ts, id] = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
      if (!ts || !id) throw new HttpError(422, 'validation_failed', 'cursor가 올바르지 않습니다');
      ({ rows } = await pool.query(
        'SELECT * FROM orders WHERE user_id = $1 AND (created_at, id) < ($2::timestamptz, $3::bigint) ORDER BY created_at DESC, id DESC LIMIT $4',
        [ctx.userId, ts, id, limit + 1]));
    } else {
      ({ rows } = await pool.query('SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2', [ctx.userId, limit + 1]));
    }
    const page = rows.slice(0, limit);
    const last = page[page.length - 1];
    return {
      items: page,
      nextCursor: rows.length > limit ? Buffer.from(`${new Date(last.created_at).toISOString()}|${last.id}`).toString('base64url') : null,
    };
  });

  // ---- 13주차·심화 S01: 성능 실험용 (DEBUG_ROUTES=true일 때만) ----
  if (deps.debugRoutes) {
    r.add('GET', '/debug/block', async ctx => {
      const ms = Math.min(Number(ctx.url.searchParams.get('ms') ?? 100), 2000);
      const until = Date.now() + ms; let n = 0;
      while (Date.now() < until) n++; // 이벤트 루프를 막는 동기 작업
      return { blockedMs: ms, n };
    });
    r.add('GET', '/debug/wait', async ctx => {
      const ms = Math.min(Number(ctx.url.searchParams.get('ms') ?? 100), 10000);
      await sleep(ms); // 이벤트 루프를 막지 않는 대기 (외부 API 호출 흉내)
      return { waitedMs: ms };
    });
    r.add('GET', '/debug/n-plus-one', async ctx => {
      // 7주차 N+1: 상품마다 주문 수를 따로 조회
      const limit = limitOf(ctx.url);
      const { rows } = await pool.query('SELECT id, name FROM products ORDER BY id LIMIT $1', [limit]);
      for (const p of rows) {
        const c = await pool.query('SELECT count(*)::int AS n FROM orders WHERE product_id = $1', [p.id]);
        p.orderCount = c.rows[0].n;
      }
      return { items: rows, queries: rows.length + 1 };
    });
    r.add('GET', '/debug/joined', async ctx => {
      const limit = limitOf(ctx.url);
      const { rows } = await pool.query(
        'SELECT p.id, p.name, count(o.id)::int AS "orderCount" FROM products p LEFT JOIN orders o ON o.product_id = p.id GROUP BY p.id ORDER BY p.id LIMIT $1', [limit]);
      return { items: rows, queries: 1 };
    });
  }
  return r;
}
