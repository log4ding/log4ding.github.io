# 주문 API 실습 앱 (Network & Server for Frontend)

5주차부터 13주차까지 같은 앱을 조금씩 읽고 바꿔 가며 사용합니다. Node.js 22.6 이상이 필요합니다.

## 로컬 실행

```bash
npm install
docker compose up -d          # PostgreSQL 17 + Redis 7
npm run migrate               # migrations/*.sql 적용
npm start                     # http://localhost:3000
```

| 명령 | 용도 | 주차 |
|---|---|---|
| `npm test` | 실제 DB를 붙인 통합 테스트 (서버가 떠 있어야 함) | 10 |
| `npm run race` | 동시 주문으로 재고 정합성 확인 (`ORDER_MODE=naive`로 서버를 띄우면 깨짐) | 8·10 |
| `npm run worker` | 주문 이벤트 큐 소비 (`FAIL_RATE=0.5`로 재시도·DLQ 관찰) | 11 |
| `k6 run k6/*.js` | 스모크·부하·스파이크·병목 테스트 | 13 |

`DEBUG_ROUTES=true`로 서버를 띄우면 `/debug/block`, `/debug/wait`, `/debug/n-plus-one`, `/debug/joined`가 열립니다. 운영에서는 켜지 않습니다.

k6가 없으면 Docker로 실행합니다: `docker run --rm -i -e BASE_URL=http://host.docker.internal:3000 grafana/k6:0.57.0 run - < k6/smoke.js`

## 엔드포인트

`GET /healthz` `GET /readyz` `GET /metrics` · `POST /signup` `POST /login` `POST /logout` `GET /me` · `GET /products` `GET /products/:id` `PATCH /products/:id`(admin) · `POST /orders`(Idempotency-Key 지원) `GET /orders`

## K8s 배포 (12주차)

```bash
docker build -t ns-orders:v1 .
minikube image load ns-orders:v1
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/postgres.yaml -f k8s/redis.yaml
kubectl apply -f k8s/api.yaml       # migrate Job은 DB가 준비될 때까지 재시도
kubectl -n orders port-forward svc/api 3000:80
```
