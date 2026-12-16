// 13주차 ①: 스모크 테스트 — 부하가 아니라 "스크립트와 서버가 정상인지" 1명으로 확인
//   k6 run k6/smoke.js
//   docker run --rm -i -e BASE_URL=http://host.docker.internal:3000 grafana/k6:0.57.0 run - < k6/smoke.js
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3000';
export const options = {
  vus: 1,
  duration: '20s',
  thresholds: { http_req_failed: ['rate==0'], checks: ['rate==1'] },
};

export default function () {
  const list = http.get(`${BASE}/products?limit=20`, { tags: { name: 'GET /products' } });
  check(list, { 'list 200': r => r.status === 200 });
  const id = 1 + Math.floor(Math.random() * 50);
  const one = http.get(`${BASE}/products/${id}`, { tags: { name: 'GET /products/:id' } });
  check(one, { 'detail 200': r => r.status === 200 });
  sleep(1);
}
