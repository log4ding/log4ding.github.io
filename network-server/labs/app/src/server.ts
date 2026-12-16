// 5·12주차: 서버 시작 · 요청 처리 공통 흐름 · 정상 종료
import http from 'node:http';
import { createClient } from 'redis';
import { loadConfig } from './config.ts';
import { createPool } from './db.ts';
import { buildRouter, type Cache } from './app.ts';
import { HttpError, readJson, requestIdOf, send, type Ctx } from './http.ts';
import { log } from './log.ts';
import { observe, render } from './metrics.ts';

const config = loadConfig();
const pool = createPool(config.databaseUrl, config.dbPoolMax);
const redis = createClient({ url: config.redisUrl, socket: { reconnectStrategy: (n: number) => Math.min(n * 200, 2000) } });
redis.on('error', err => log('warn', 'redis_error', { error: String(err) }));
await redis.connect().catch(err => log('warn', 'redis_unavailable', { error: String(err) }));

const cache: Cache = {
  get: k => redis.get(k),
  set: async (k, v, ttl) => { await redis.set(k, v, { EX: ttl }); },
  del: async k => { await redis.del(k); },
  enqueue: async (q, p) => { await redis.lPush(q, p); },
  ping: async () => { try { return (await redis.ping()) === 'PONG'; } catch { return false; } },
};

let draining = false;
const router = buildRouter({ pool, cache, orderMode: config.orderMode, debugRoutes: process.env.DEBUG_ROUTES === 'true', isDraining: () => draining });

const server = http.createServer(async (req, res) => {
  const started = process.hrtime.bigint();
  const url = new URL(req.url ?? '/', 'http://localhost');
  const requestId = requestIdOf(req);
  res.setHeader('X-Request-Id', requestId);
  let routeName = 'unmatched';
  res.on('finish', () => {
    const seconds = Number(process.hrtime.bigint() - started) / 1e9;
    observe(req.method ?? 'GET', routeName, res.statusCode, seconds);
    if (routeName !== '/metrics' && routeName !== '/healthz') {
      log('info', 'request', { requestId, method: req.method, path: url.pathname, route: routeName, status: res.statusCode, ms: Math.round(seconds * 1000) });
    }
  });
  try {
    if (req.method === 'GET' && url.pathname === '/metrics') {
      res.writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4' });
      res.end(render({ db_pool_total: pool.totalCount, db_pool_idle: pool.idleCount, db_pool_waiting: pool.waitingCount }));
      routeName = '/metrics';
      return;
    }
    const m = router.match(req.method ?? 'GET', url.pathname);
    if (m === 'method') throw new HttpError(405, 'method_not_allowed', '허용되지 않는 메서드입니다');
    if (!m) throw new HttpError(404, 'not_found', '경로가 없습니다');
    routeName = m.route.name;
    const ctx: Ctx = { req, res, url, params: m.params, requestId, body: () => readJson(req) };
    const data = await m.route.handler(ctx);
    send(res, res.statusCode || 200, data);
  } catch (err) {
    if (err instanceof HttpError) {
      send(res, err.status, { error: { code: err.code, message: err.message, requestId } });
    } else {
      // 내부 오류 내용은 로그에만. 응답에는 requestId로 추적할 수 있게만 남깁니다.
      log('error', 'unhandled_error', { requestId, error: err instanceof Error ? err.stack : String(err) });
      send(res, 500, { error: { code: 'internal', message: '서버 오류', requestId } });
    }
  }
});

// 2주차: 앞단 프록시·로드밸런서의 idle timeout보다 길게 둬야 "재사용하려던 연결이 이미 닫힘" 오류를 줄입니다.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

server.listen(config.port, config.host, () => log('info', 'listening', { host: config.host, port: config.port, orderMode: config.orderMode }));

async function shutdown(signal: string): Promise<void> {
  if (draining) return;
  draining = true;
  const delay = Number(process.env.SHUTDOWN_DELAY_MS ?? 0);
  log('info', 'shutdown_start', { signal, delayMs: delay });
  await new Promise(r => setTimeout(r, delay)); // readyz 실패가 전파될 시간
  server.close(async () => {
    await pool.end().catch(() => undefined);
    await redis.quit().catch(() => undefined);
    log('info', 'shutdown_done');
    process.exit(0);
  });
  server.closeIdleConnections();
  setTimeout(() => { log('warn', 'shutdown_forced'); process.exit(1); }, 20_000).unref();
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
