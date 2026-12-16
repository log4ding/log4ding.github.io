// 13주차 ③: 스파이크 테스트 — 평소의 10배 요청이 갑자기 몰릴 때 버티는지, 끝난 뒤 회복하는지
//   k6 run k6/spike.js
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3000';
export const options = {
  scenarios: {
    spike: {
      executor: 'ramping-arrival-rate',
      startRate: 20, timeUnit: '1s', preAllocatedVUs: 50, maxVUs: 500,
      stages: [
        { target: 20, duration: '20s' },   // 평소
        { target: 200, duration: '5s' },   // 급증
        { target: 200, duration: '20s' },  // 유지
        { target: 20, duration: '5s' },    // 원래대로
        { target: 20, duration: '20s' },   // 회복 확인
      ],
    },
  },
  thresholds: { http_req_failed: ['rate<0.05'] },
};

export default function () {
  const res = http.get(`${BASE}/products?limit=20`, { tags: { name: 'GET /products' } });
  check(res, { '200': r => r.status === 200 });
}
