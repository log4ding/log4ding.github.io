// 13주차 ④: 병목 찾기 — 같은 초당 요청 수에서 "기다리는" 요청과 "이벤트 루프를 막는" 요청을 비교
//   서버를 DEBUG_ROUTES=true로 실행한 뒤:
//   MODE=wait  k6 run k6/bottleneck.js           (100ms 대기: 루프는 다른 요청 처리 가능)
//   MODE=block k6 run k6/bottleneck.js           (100ms 동기 계산: 그동안 루프가 멈춤)
//   MODE=block RATE=12 k6 run k6/bottleneck.js   (처리 능력 초과: 대기열이 계속 쌓임)
import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3000';
const MODE = __ENV.MODE || 'wait';
// 100ms 동기 작업은 1초에 최대 10건만 처리할 수 있습니다. 8이면 사용률 약 80%.
const RATE = Number(__ENV.RATE || 8);

export const options = {
  scenarios: {
    slow: { executor: 'constant-arrival-rate', rate: RATE, timeUnit: '1s', duration: '30s', preAllocatedVUs: 20, maxVUs: 300, exec: 'slow' },
    // 느린 요청과 별개로, 가벼운 요청이 얼마나 기다리는지 계속 찔러 봅니다.
    probe: { executor: 'constant-arrival-rate', rate: 10, timeUnit: '1s', duration: '30s', preAllocatedVUs: 10, maxVUs: 100, exec: 'probe' },
  },
  thresholds: { 'http_req_duration{name:healthz}': ['p(95)<50'] },
};

export function slow() {
  http.get(`${BASE}/debug/${MODE}?ms=100`, { tags: { name: MODE } });
}

export function probe() {
  const h = http.get(`${BASE}/healthz`, { tags: { name: 'healthz' } });
  check(h, { 'healthz 200': r => r.status === 200 });
}
