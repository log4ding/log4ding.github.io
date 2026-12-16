// S02: 서버에서만 실행되어야 하는 코드. 클라이언트 컴포넌트에서 import하면 빌드가 실패합니다.
import 'server-only';

// NEXT_PUBLIC_ 접두사가 없으므로 브라우저 번들에 들어가지 않습니다.
const ORDERS_API_URL = process.env.ORDERS_API_URL ?? 'http://localhost:3000';

export async function ordersApi(path: string, init: RequestInit & { cookie?: string } = {}): Promise<Response> {
  const { cookie, headers, ...rest } = init;
  return fetch(ORDERS_API_URL + path, {
    ...rest,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...headers },
    // 내부 API가 느려도 Next 서버가 무한정 기다리지 않게 (2주차 타임아웃)
    signal: AbortSignal.timeout(3000),
    cache: 'no-store',
  });
}
