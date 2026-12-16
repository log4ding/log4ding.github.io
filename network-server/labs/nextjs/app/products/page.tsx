// S02: form + Server Action. 자바스크립트 없이도 동작하는 POST 요청이 만들어집니다.
import { placeOrder } from './actions';

export default async function Products({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const { result } = await searchParams;
  return (
    <main>
      <h1>Server Action으로 주문</h1>
      {result && <p role="status">결과: {result}</p>}
      <form action={placeOrder}>
        <label>상품 ID <input name="productId" type="number" defaultValue={1} min={1} /></label>
        <button type="submit">주문</button>
      </form>
    </main>
  );
}
