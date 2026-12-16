// 12주차: Prometheus 텍스트 형식으로 요청 수와 응답 시간 분포를 노출합니다.
const buckets = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5];
const counts = new Map<string, number>();
const hist = new Map<string, { b: number[]; sum: number; count: number }>();

export function observe(method: string, route: string, status: number, seconds: number): void {
  const key = `method="${method}",route="${route}",status="${status}"`;
  counts.set(key, (counts.get(key) ?? 0) + 1);
  const hkey = `method="${method}",route="${route}"`;
  const h = hist.get(hkey) ?? { b: buckets.map(() => 0), sum: 0, count: 0 };
  buckets.forEach((le, i) => { if (seconds <= le) h.b[i]++; });
  h.sum += seconds; h.count++;
  hist.set(hkey, h);
}

export function render(extra: Record<string, number> = {}): string {
  const lines: string[] = [];
  lines.push('# TYPE http_requests_total counter');
  for (const [k, v] of counts) lines.push(`http_requests_total{${k}} ${v}`);
  lines.push('# TYPE http_request_duration_seconds histogram');
  for (const [k, h] of hist) {
    buckets.forEach((le, i) => lines.push(`http_request_duration_seconds_bucket{${k},le="${le}"} ${h.b[i]}`));
    lines.push(`http_request_duration_seconds_bucket{${k},le="+Inf"} ${h.count}`);
    lines.push(`http_request_duration_seconds_sum{${k}} ${h.sum}`);
    lines.push(`http_request_duration_seconds_count{${k}} ${h.count}`);
  }
  for (const [name, v] of Object.entries(extra)) { lines.push(`# TYPE ${name} gauge`); lines.push(`${name} ${v}`); }
  return lines.join('\n') + '\n';
}
