// S02: 서버 컴포넌트. 이 코드는 브라우저가 아니라 Next.js 서버에서 실행됩니다.
import { ordersApi } from '@/lib/orders-api';

interface Product { id: number; name: string; price: number; stock: number }

export const dynamic = 'force-dynamic';

export default async function Home() {
  let items: Product[] = [];
  let error: string | null = null;
  try {
    const res = await ordersApi('/products?limit=10');
    if (!res.ok) throw new Error(`orders API ${res.status}`);
    items = (await res.json()).items;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  return (
    <main>
      <h1>상품 (서버에서 렌더링)</h1>
      {error ? <p role="alert">주문 API에 연결하지 못했습니다: {error}</p> : (
        <ul>{items.map(p => <li key={p.id}>{p.name} · {p.price}원 · 재고 {p.stock}</li>)}</ul>
      )}
      <p>브라우저 Network 탭에는 이 목록을 가져오는 요청이 보이지 않습니다. 서버끼리 주고받았기 때문입니다.</p>
    </main>
  );
}
