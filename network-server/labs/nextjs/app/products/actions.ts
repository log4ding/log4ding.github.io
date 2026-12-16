'use server';
// S02: Server Action도 결국 누구나 호출할 수 있는 POST 엔드포인트입니다.
// 화면에서 버튼을 숨겼다고 안전한 것이 아니므로, 인증·검증을 함수 안에서 다시 합니다.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ordersApi } from '@/lib/orders-api';

export async function placeOrder(formData: FormData): Promise<void> {
  const productId = Number(formData.get('productId'));
  if (!Number.isInteger(productId) || productId < 1) redirect('/products?result=invalid');
  const sid = (await cookies()).get('sid')?.value;
  if (!sid) redirect('/products?result=login-required');
  const res = await ordersApi('/orders', {
    method: 'POST',
    cookie: `sid=${sid}`,
    headers: { 'Idempotency-Key': crypto.randomUUID() },
    body: JSON.stringify({ productId, quantity: 1 }),
  });
  redirect(`/products?result=${res.ok ? 'ok' : res.status}`);
}
