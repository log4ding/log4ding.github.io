import {tableMarkup} from '../k8s/learning.js';
const groups=[
 ['네트워크 기초 (PART 1)',[
  ['IP · 포트','IP는 컴퓨터(네트워크 인터페이스)의 주소, 포트는 그 안에서 어느 프로그램에 연결할지 고르는 번호.','localhost:3000의 3000'],
  ['바인딩 (bind)','서버가 어느 주소·포트에서 연결을 받을지 정하는 것.','127.0.0.1은 자기 자신만, 0.0.0.0은 모든 인터페이스'],
  ['localhost · 127.0.0.1','지금 실행 중인 환경 자신을 가리키는 주소.','컨테이너 안의 localhost는 컨테이너 자신'],
  ['TCP · 핸드셰이크','순서와 도착을 보장하는 연결 방식. 시작할 때 3번 주고받아 연결을 맺음.','SYN → SYN-ACK → ACK'],
  ['RTT (왕복 시간)','요청이 가서 응답이 돌아오기까지 걸리는 시간.','쿼리 51번 × 2ms = 약 100ms'],
  ['Keep-Alive','한 TCP 연결로 여러 HTTP 요청을 이어서 보내는 것.','curl 한 번에 URL 3개 → 연결 1개'],
  ['타임아웃','정해진 시간 안에 끝나지 않으면 기다리기를 멈추는 것.','connect timeout, idle timeout'],
  ['DNS · TTL','이름을 주소로 바꾸는 체계. TTL은 조회 결과를 캐시해도 되는 시간.','dig api.example.com'],
  ['프록시 · 리버스 프록시','요청을 대신 전달하는 서버. 리버스 프록시는 서버 앞에서 요청을 받아 뒤로 나눠 줌.','nginx, Ingress Controller'],
  ['L4 / L7 로드밸런서','L4는 IP·포트(연결) 기준, L7은 HTTP 내용(Host·경로·헤더) 기준으로 분산.','Service(L4) vs Ingress(L7)'],
  ['TLS · SNI · 인증서','TLS는 암호화·무결성·상대 확인. SNI는 접속할 도메인 이름을 TLS 시작 때 알리는 것.','https 종료를 프록시에서'],
  ['CORS','다른 출처로 보낸 요청의 응답을 브라우저가 읽어도 되는지 서버가 허락하는 규칙.','Access-Control-Allow-Origin']
 ]],
 ['서버 기본기 (PART 2)',[
  ['이벤트 루프','Node.js가 한 스레드로 여러 요청을 번갈아 처리하는 방식.','동기 CPU 작업은 모든 요청을 멈춤'],
  ['환경 변수 · 설정','코드 밖에서 실행할 때 주입하는 설정 값.','DATABASE_URL, ORDER_MODE'],
  ['구조화 로그 · requestId','한 줄에 JSON 하나로 남기는 로그. requestId로 요청 하나를 추적.','X-Request-Id 헤더'],
  ['멱등성 (idempotency)','같은 요청을 여러 번 보내도 서버 상태가 한 번 보낸 것과 같은 성질.','Idempotency-Key 헤더'],
  ['커서 페이지네이션','“마지막으로 본 항목 다음부터” 가져오는 목록 방식.','?cursor=6'],
  ['제약 조건','DB가 강제하는 데이터 규칙.','NOT NULL, UNIQUE, CHECK, FOREIGN KEY'],
  ['마이그레이션','스키마 변경을 순서 있는 파일로 관리하는 것.','001_init.sql, 002_indexes.sql'],
  ['N+1 쿼리','목록 1번 + 항목마다 1번씩 쿼리를 보내는 패턴.','상품 50개 → 쿼리 51번'],
  ['인덱스 · 실행 계획','인덱스는 정렬된 목차, 실행 계획은 DB가 쿼리를 어떻게 실행할지.','EXPLAIN ANALYZE, Seq Scan vs Index Scan'],
  ['트랜잭션 · 격리 수준','여러 쿼리를 전부 되거나 전부 안 되게 묶는 단위. 격리 수준은 동시 트랜잭션끼리 보이는 범위.','BEGIN … COMMIT, Read Committed'],
  ['Lost update (경쟁 조건)','둘이 같은 값을 읽고 각자 써서 한쪽 변경이 사라지는 문제.','재고 10에 주문 50건 성공'],
  ['커넥션 풀','DB 연결을 미리 만들어 두고 빌려 쓰는 것.','db_pool_waiting'],
  ['인증 · 인가','인증은 누구인지, 인가는 무엇을 해도 되는지.','401 vs 403'],
  ['세션 · JWT','로그인 상태를 서버 저장소의 ID로 기억하거나, 서명된 토큰에 담는 방식.','sid 쿠키, Authorization 헤더'],
  ['HttpOnly · SameSite','JS가 쿠키를 읽지 못하게, 다른 사이트 요청에 쿠키가 붙지 않게 하는 속성.','XSS·CSRF 방어'],
  ['Rate limit · 429','단위 시간당 요청 수 제한과 초과 시 응답.','Retry-After 헤더']
 ]],
 ['운영과 성능 (PART 3 · 심화)',[
  ['cache-aside · TTL','캐시에 없으면 DB에서 가져와 넣어 두는 방식. TTL은 캐시 유효 시간.','X-Cache: HIT / MISS'],
  ['캐시 무효화','원본이 바뀌었을 때 캐시를 지우거나 갱신하는 것.','주문 후 product:3 삭제'],
  ['큐 · 워커 · DLQ','나중에 처리할 작업을 쌓는 곳, 꺼내서 처리하는 프로세스, 계속 실패한 작업 보관함.','jobs:order-created:dead'],
  ['지수 백오프 · 지터','재시도 간격을 점점 늘리고, 무작위 값을 더해 몰리지 않게 하는 것.','400ms → 800ms'],
  ['메트릭 · 로그 · 트레이스','숫자 추세, 사건 기록, 요청 하나의 구간별 시간.','/metrics, JSON 로그, OpenTelemetry'],
  ['RED · USE','API는 Rate·Errors·Duration, 자원은 Utilization·Saturation·Errors로 봄.','라우트별 p95, 풀 대기 수'],
  ['p50 · p95 · p99','전체 요청 중 50·95·99%가 이 시간보다 빠름.','p99 2초 = 100명 중 1명은 2초'],
  ['SLI · SLO · 에러 버짓','측정 지표, 목표, 허용되는 실패량.','30일 99.5%, 0.5% 실패 허용'],
  ['우아한 종료','종료 신호를 받으면 새 요청을 멈추고 처리 중인 요청을 끝낸 뒤 종료.','SIGTERM → readyz 503 → close'],
  ['처리량 (RPS)','초당 처리한 요청 수.','http_reqs ~27/s'],
  ['열린 모델 · 닫힌 모델','도착률을 고정하는 부하 방식과, 사용자 수를 고정하는 방식.','constant-arrival-rate vs constant-vus'],
  ['스모크 · 부하 · 스트레스 · 스파이크','정상 확인, 목표 부하 유지, 한계 찾기, 급증 대응 테스트.','k6/smoke.js, load.js, spike.js'],
  ['리틀의 법칙','동시 처리 중 = 처리량 × 응답 시간.','100 RPS × 0.5초 = 50개'],
  ['libuv 스레드 풀','Node가 파일·DNS·일부 crypto를 처리하는 작은 스레드 묶음(기본 4개).','UV_THREADPOOL_SIZE'],
  ['BFF','특정 화면(프론트엔드)을 위해 API를 모으고 바꾸는 얇은 서버.','Next.js Route Handler'],
  ['서킷 브레이커','실패가 이어지면 한동안 호출을 멈추고 바로 실패시키는 장치.','연쇄 장애 방지'],
  ['아웃박스 패턴','DB 변경과 보낼 이벤트를 같은 트랜잭션에 기록하고 나중에 전달.','outbox 테이블 + 릴레이'],
  ['시그널 · PID 1','프로세스에 보내는 알림(SIGTERM 등)과 컨테이너의 첫 프로세스.','CMD ["node", ...]']
 ]]
];
export function glossaryMarkup(){return `<section class="glossary" aria-label="처음 보는 용어 사전"><h3>찾아보는 용어 사전</h3><p>처음부터 외우지 않아도 됩니다. 수업 중 낯선 단어가 나오면 이 페이지로 돌아오세요.</p>${groups.map(([title,rows])=>`<h3>${title}</h3>${tableMarkup({headers:['용어','쉬운 뜻','수업에서의 예'],rows})}`).join('')}<div class="callout">요청 경로: 브라우저 → DNS → (TLS) 리버스 프록시·LB → API 서버 → DB · Redis<br>K8s로 옮기면: Ingress/Gateway(L7) → Service(L4) → Pod</div></section>`;}
