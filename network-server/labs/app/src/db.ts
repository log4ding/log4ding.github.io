// 7·8주차: 커넥션 풀. 요청마다 새 연결을 만들지 않고 정해진 수의 연결을 재사용합니다.
import pg from 'pg';

export type Pool = pg.Pool;
export type Client = pg.PoolClient;

export function createPool(url: string, max: number): pg.Pool {
  return new pg.Pool({ connectionString: url, max, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 3_000 });
}

// 트랜잭션 도우미: 성공하면 COMMIT, 예외가 나면 ROLLBACK. 연결은 항상 풀에 반납합니다.
export async function tx<T>(pool: pg.Pool, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
