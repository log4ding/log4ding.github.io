// 13주차 ②: 부하 테스트 — 목표 처리량(초당 요청 수)을 정해 두고 응답 시간·오류율이 기준을 지키는지 확인
// 열린 모델(arrival-rate): 서버가 느려져도 요청은 계속 같은 속도로 도착합니다. 실제 사용자 트래픽에 가깝습니다.
//   RATE=50 k6 run k6/load.js
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3000';
const RATE = Number(__ENV.RATE || 50);
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = {
  scenarios: {
    browse: {
      executor: 'ramping-arrival-rate',
      startRate: 5, timeUnit: '1s', preAllocatedVUs: 20, maxVUs: 200,
      stages: [
        { target: RATE, duration: '30s' },   // 워밍업하며 목표까지 증가
        { target: RATE, duration: '1m' },    // 목표 유지: 이 구간을 해석합니다
        { target: 0, duration: '10s' },
      ],
      exec: 'browse',
    },
    order: {
      executor: 'constant-arrival-rate',
      rate: Math.max(1, Math.round(RATE / 10)), timeUnit: '1s', duration: '1m40s',
      preAllocatedVUs: 10, maxVUs: 50,
      exec: 'order',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:GET /products/:id}': ['p(95)<200'],
    'http_req_duration{name:POST /orders}': ['p(95)<500'],
  },
};

// 시작 전에 한 번: 테스트 계정을 만들고 로그인 쿠키를 모든 VU가 공유
export function setup() {
  const email = `k6-${Date.now()}@study.local`;
  http.post(`${BASE}/signup`, JSON.stringify({ email, password: 'password123' }), { headers: JSON_HEADERS });
  const res = http.post(`${BASE}/login`, JSON.stringify({ email, password: 'password123' }), { headers: JSON_HEADERS });
  const sid = res.cookies.sid && res.cookies.sid[0] ? res.cookies.sid[0].value : '';
  if (!sid) throw new Error('로그인 실패: 서버와 DB가 떠 있는지 확인하세요');
  return { cookie: `sid=${sid}` };
}

export function browse() {
  const id = 1 + Math.floor(Math.random() * 50);
  const res = http.get(`${BASE}/products/${id}`, { tags: { name: 'GET /products/:id' } });
  check(res, { 'detail 200': r => r.status === 200 });
}

export function order(data) {
  const productId = 1 + Math.floor(Math.random() * 50);
  const res = http.post(`${BASE}/orders`, JSON.stringify({ productId, quantity: 1 }), {
    headers: { ...JSON_HEADERS, Cookie: data.cookie },
    tags: { name: 'POST /orders' },
    // 재고 소진(409)은 기대한 응답이므로 실패로 세지 않음
    responseCallback: http.expectedStatuses(201, 409),
  });
  check(res, { 'order 201/409': r => r.status === 201 || r.status === 409 });
}
