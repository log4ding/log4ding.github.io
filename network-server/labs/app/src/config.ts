// 5주차: 설정은 코드 밖(환경 변수)에서 읽고, 시작할 때 한 번 검증합니다.
export interface Config {
  port: number;
  host: string;
  databaseUrl: string;
  redisUrl: string;
  orderMode: 'safe' | 'naive';
  dbPoolMax: number;
}

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) throw new Error(`환경 변수 ${name}가 필요합니다`);
  return value;
}

export function loadConfig(): Config {
  const orderMode = required('ORDER_MODE', 'safe');
  if (orderMode !== 'safe' && orderMode !== 'naive') throw new Error('ORDER_MODE는 safe 또는 naive');
  return {
    port: Number(required('PORT', '3000')),
    // 1주차: 127.0.0.1이면 컨테이너 밖에서 접속할 수 없습니다.
    host: required('HOST', '0.0.0.0'),
    databaseUrl: required('DATABASE_URL', 'postgres://study:study@localhost:5432/orders'),
    redisUrl: required('REDIS_URL', 'redis://localhost:6379'),
    orderMode,
    dbPoolMax: Number(required('DB_POOL_MAX', '10')),
  };
}
