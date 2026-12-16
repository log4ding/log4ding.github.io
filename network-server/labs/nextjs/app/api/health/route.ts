// S03: K8s Probe용. 외부 의존성을 확인하지 않는 가벼운 응답 (liveness)
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ok: true });
}
