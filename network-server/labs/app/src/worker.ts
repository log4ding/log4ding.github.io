// 11주차: 큐에서 작업을 꺼내 처리하는 워커. 실패하면 재시도하고, 계속 실패하면 DLQ로 보냅니다.
import { createClient } from 'redis';
import { loadConfig } from './config.ts';
import { log } from './log.ts';

const MAX_ATTEMPTS = 3;
const QUEUE = 'jobs:order-created';
const DLQ = 'jobs:order-created:dead';
const config = loadConfig();
const redis = createClient({ url: config.redisUrl });
redis.on('error', err => log('warn', 'redis_error', { error: String(err) }));
await redis.connect();

let running = true;
process.on('SIGTERM', () => { running = false; });
process.on('SIGINT', () => { running = false; });

// 실습용: FAIL_RATE=0.5면 절반 확률로 실패(외부 메일 서버 장애 흉내)
const failRate = Number(process.env.FAIL_RATE ?? 0);

async function handle(job: { orderId: number; userId: number; attempt: number }): Promise<void> {
  if (Math.random() < failRate) throw new Error('mail server timeout');
  log('info', 'order_email_sent', { orderId: job.orderId, userId: job.userId });
}

log('info', 'worker_started', { queue: QUEUE, failRate });
while (running) {
  // BRPOP: 작업이 들어올 때까지 최대 2초 기다림 (바쁜 대기 없이)
  const item = await redis.brPop(QUEUE, 2);
  if (!item) continue;
  const job = JSON.parse(item.element);
  try {
    await handle(job);
  } catch (err) {
    job.attempt += 1;
    if (job.attempt >= MAX_ATTEMPTS) {
      await redis.lPush(DLQ, JSON.stringify({ ...job, error: String(err) }));
      log('error', 'job_dead_lettered', { orderId: job.orderId, attempt: job.attempt });
    } else {
      const backoff = 200 * 2 ** job.attempt; // 지수 백오프: 400ms, 800ms ...
      log('warn', 'job_retry', { orderId: job.orderId, attempt: job.attempt, backoffMs: backoff });
      // 기다린 뒤 큐 뒤쪽에 다시 넣습니다. 타이머에만 맡기면 그 사이 종료될 때 작업이 사라집니다.
      await new Promise(r => setTimeout(r, backoff));
      await redis.lPush(QUEUE, JSON.stringify(job)); // lPush로 넣고 brPop으로 꺼내므로 FIFO
    }
  }
}
await redis.quit();
log('info', 'worker_stopped');
