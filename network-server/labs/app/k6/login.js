// 심화 S01: 로그인은 왜 느릴까 — scrypt는 libuv 스레드 풀(기본 4개)에서 실행됩니다.
//   k6 run k6/login.js
//   서버를 UV_THREADPOOL_SIZE=8 npm start로 다시 띄워 같은 테스트를 비교해 보세요.
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3000';
const RATE = Number(__ENV.RATE || 40);
const H = { 'Content-Type': 'application/json' };

export const options = {
  scenarios: {
    login: { executor: 'constant-arrival-rate', rate: RATE, timeUnit: '1s', duration: '30s', preAllocatedVUs: 50, maxVUs: 300 },
  },
  thresholds: { 'http_req_duration{name:POST /login}': ['p(95)<300'] },
};

export function setup() {
  const email = `login-${Date.now()}@study.local`;
  http.post(`${BASE}/signup`, JSON.stringify({ email, password: 'password123' }), { headers: H });
  return { email };
}

export default function (data) {
  const res = http.post(`${BASE}/login`, JSON.stringify({ email: data.email, password: 'password123' }), { headers: H, tags: { name: 'POST /login' } });
  check(res, { 'login 200': r => r.status === 200 });
}
