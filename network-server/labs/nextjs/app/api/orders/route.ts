// S02: Route Handler로 만든 BFF(Backend for Frontend)
// 브라우저 → (같은 출처) /api/orders → Next 서버 → 내부 주문 API
// 장점: 내부 API 주소를 숨기고, CORS가 필요 없고, 쿠키를 서버끼리 전달할 수 있습니다.
import { NextResponse, type NextRequest } from 'next/server';
import { ordersApi } from '@/lib/orders-api';

export async function POST(req: NextRequest) {
  // 1. 입력은 BFF에서도 다시 검증합니다. 브라우저에서 보낸 값은 믿지 않습니다.
  const body = await req.json().catch(() => null);
  const productId = Number(body?.productId);
  const quantity = Number(body?.quantity ?? 1);
  if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return NextResponse.json({ error: { code: 'validation_failed', message: 'productId·quantity를 확인하세요' } }, { status: 422 });
  }
  // 2. 브라우저의 세션 쿠키와 멱등 키를 내부 API로 그대로 전달합니다.
  const idem = req.headers.get('idempotency-key');
  try {
    const upstream = await ordersApi('/orders', {
      method: 'POST',
      cookie: req.headers.get('cookie') ?? undefined,
      headers: idem ? { 'Idempotency-Key': idem } : {},
      body: JSON.stringify({ productId, quantity }),
    });
    // 3. 상태 코드와 본문을 그대로 돌려줍니다. 내부 오류 상세는 숨깁니다.
    const data = await upstream.json().catch(() => ({}));
    return NextResponse.json(upstream.status >= 500 ? { error: { code: 'upstream_error' } } : data, { status: upstream.status });
  } catch {
    // 내부 API가 응답하지 않음(타임아웃·연결 거부) → BFF가 만든 504
    return NextResponse.json({ error: { code: 'upstream_timeout' } }, { status: 504 });
  }
}
