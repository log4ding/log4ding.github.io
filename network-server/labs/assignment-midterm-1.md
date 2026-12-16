# 중간 과제 1 · 요청 한 번의 여정 보고서

직접 구성한 프록시 환경에서 요청 경로를 설계하고, 오류를 만들고, 누가 만든 오류인지 증거로 설명합니다.

예상 시간: 150분 권장

## 시작 조건

1. 1~4주차 완료. Docker Desktop 실행, network-server/labs/net의 compose 실습이 한 번 동작한 상태. 이미지 다운로드 시간은 과제 시간에 포함하지 않습니다.
2. labs/net 폴더를 hw1 폴더로 복사해서 진행합니다. 원본 파일은 수업 실습용으로 그대로 둡니다.

## 요구사항

1. compose.yaml에 백엔드 c를 추가하고 nginx.conf에 c.local Host 규칙을 만드세요. 또한 a.local의 /admin/ 경로는 c로 가게 하세요.
2. Host 3개(a.local, b.local, c.local)와 경로 2개(/, /api/ 또는 /admin/)의 조합 6가지 이상을 호출하고, 어느 백엔드가 응답했는지 표로 정리하세요. 근거로 응답의 backend 값이나 X-Backend 헤더를 남깁니다.
3. 502, 503, 504를 각각 재현하고, 각각 누가 만든 응답인지 증거(응답 본문·헤더, docker compose logs proxy, 백엔드 로그) 두 가지 이상으로 설명하세요.
4. c.local 인증서를 만들어 HTTPS로 접속하세요. openssl s_client -servername으로 a.local과 c.local이 서로 다른 인증서를 받는다는 것을 보이고, SNI가 무엇을 해결하는지 3문장 이내로 쓰세요.
5. keepalive.mjs로 ‘한 연결에 여러 요청’과 ‘요청마다 새 연결’을 각각 기록하고, L4 로드밸런서에서 이 차이가 어떤 쏠림을 만드는지 설명하세요.
6. 브라우저 → DNS → TCP → TLS → HTTP → 프록시 → 백엔드 흐름도를 그리고, 각 단계를 K8s 리소스(CoreDNS, Service, Ingress/Gateway, TLS Secret)에 대응시킨 표를 만드세요.

## 시간 배분

1. 0~20분 — 라우팅 설계와 파일 복사
2. 20~55분 — c 백엔드·Host·경로 규칙 추가, 6가지 호출 표
3. 55~90분 — 502·503·504 재현과 증거 수집
4. 90~115분 — c.local 인증서와 SNI 확인
5. 115~130분 — keep-alive 관찰
6. 130~150분 — 흐름도·K8s 대응표·보고서 정리

## 제출물

1. hw1/ 폴더: compose.yaml, nginx.conf, certs.sh (생성된 인증서·키는 제출하지 않음)
2. REPORT.md: 라우팅 결과표, 5xx 3종 재현 명령·증거·원인 설명, SNI 설명, keep-alive 관찰 기록
3. journey.png 또는 journey.md: 요청 흐름도와 K8s 리소스 대응표

## 평가 기준

1. 라우팅 구성 — 25점 — Host·경로 규칙이 의도대로 동작하고 6가지 조합의 결과표와 근거가 있음
2. 오류 출처 판별 — 25점 — 502·503·504를 재현하고 각각 생성 주체를 증거 두 가지 이상으로 설명
3. TLS·SNI — 20점 — c.local HTTPS 접속, 도메인별 다른 인증서 증거, SNI 역할 설명
4. 연결 이해 — 15점 — 연결과 요청의 차이 관찰, L4 분산 쏠림과의 관계 설명
5. 흐름과 매핑 — 15점 — 흐름도 단계가 빠짐없고 K8s 리소스 대응이 정확함

## 힌트

1. nginx 설정을 바꾼 뒤에는 docker compose restart proxy 또는 docker compose exec proxy nginx -s reload로 반영합니다. 문법 확인은 docker compose exec proxy nginx -t.
2. location /admin/은 location / 보다 구체적이므로 먼저 매칭됩니다. 결과가 이상하면 curl -i로 X-Backend 헤더부터 확인하세요.
3. certs.sh의 for host in 목록에 c.local을 추가하면 됩니다. curl은 --resolve c.local:8443:127.0.0.1 --cacert certs/c.local.pem 조합으로 hosts 파일 없이 테스트할 수 있습니다.
4. 503은 nginx가 직접 만든 것(return 503)과 앱이 보낸 것(?status=503)을 둘 다 만들 수 있습니다. 둘을 어떻게 구분하는지 보여주면 좋습니다.

## 완료와 정리

1. 완료 기준: 제출 폴더만으로 docker compose up 후 같은 결과를 재현할 수 있고, 각 오류의 출처를 증거로 설명합니다. 과제 후 docker compose down으로 정리합니다.
