# 중간 과제 2 · 선착순 쿠폰 API

동시에 요청이 몰려도 정해진 수량만, 한 사람에게 한 장만 발급되는 API를 만들고 증명합니다.

예상 시간: 180분 권장

## 시작 조건

1. 5~8주차 완료. labs/app이 로컬에서 실행되고 npm run race가 동작하는 상태.
2. labs/app을 hw2 폴더로 복사해서 진행합니다. 기존 엔드포인트는 그대로 두고 새 기능만 추가합니다.

## 요구사항

1. migrations/003_coupons.sql을 추가하세요. coupons(id, name, total_quantity, issued_count) 와 coupon_issues(coupon_id, user_id, issued_at) 테이블, 그리고 필요한 제약 조건(수량 음수 방지, 한 사람 한 장)을 포함합니다.
2. POST /coupons/:id/issue(로그인 필요)를 만드세요. 성공 201, 이미 받음 409(already_issued), 소진 409(sold_out), 없는 쿠폰 404. 에러 형식은 6주차 규칙을 따릅니다.
3. 수량 100장 쿠폰에 서로 다른 사용자 300명이 동시에 요청해도 정확히 100장만 발급되고, 같은 사용자가 동시에 5번 요청해도 1장만 발급됨을 스크립트로 증명하세요(scripts/race.ts를 참고해 새 스크립트 작성).
4. GET /me/coupons를 cursor 페이지네이션으로 만들고, 사용한 쿼리에 맞는 인덱스를 추가한 뒤 EXPLAIN (ANALYZE) 결과를 인덱스 전·후로 비교하세요.
5. 선택한 동시성 처리 방법(조건부 UPDATE, SELECT … FOR UPDATE, UNIQUE 제약 등)과 다른 방법을 비교해, 왜 이 방법을 골랐는지 5문장 이내로 쓰세요.

## 시간 배분

1. 0~20분 — 테이블·제약 설계
2. 20~70분 — 마이그레이션과 발급 API 구현
3. 70~110분 — 동시성 검증 스크립트 작성·실행
4. 110~150분 — 목록 API, 인덱스, EXPLAIN 비교
5. 150~180분 — 보고서 정리

## 제출물

1. hw2/ 폴더: 추가·수정한 migrations, src, scripts 파일 (node_modules 제외)
2. REPORT.md: API 명세(요청·응답 예시), 동시성 스크립트 실행 결과 2종, EXPLAIN 전·후 결과와 해석, 방법 선택 이유

## 평가 기준

1. 정확성 — 35점 — 300명 동시 요청에 정확히 100장, 동일 사용자 동시 5회에 1장. 결과를 스크립트 출력으로 증명
2. 데이터 설계 — 20점 — 제약 조건으로 규칙을 DB에서도 보장 (CHECK, UNIQUE, FK)
3. API 품질 — 20점 — 상태 코드·에러 code가 규칙대로이고 입력 검증과 인증이 있음
4. 성능 근거 — 15점 — cursor 페이지네이션과 인덱스, EXPLAIN 비교 해석
5. 설명 — 10점 — 동시성 처리 방법 비교와 선택 이유가 정확함

## 힌트

1. issued_count를 ‘읽고 → 비교하고 → 쓰는’ 순서로 만들면 naive 주문과 같은 문제가 생깁니다. UPDATE coupons SET issued_count = issued_count + 1 WHERE id = $1 AND issued_count < total_quantity RETURNING … 형태를 떠올려 보세요.
2. 한 사람 한 장은 coupon_issues에 UNIQUE (coupon_id, user_id)를 두면 DB가 보장합니다. 중복 시 에러 코드 23505를 409로 바꿉니다. 수량 차감과 발급 기록은 같은 트랜잭션 안에서 처리해야 한쪽만 반영되지 않습니다.
3. 사용자 300명을 만들 때 로그인(scrypt)이 느립니다. 스크립트에서 가입·로그인을 먼저 끝낸 뒤 발급 요청만 Promise.all로 동시에 보내세요.
4. EXPLAIN 비교에는 데이터가 충분해야 합니다. sql/explain-lab.sql처럼 generate_series로 발급 기록을 많이 만들어 두세요.

## 완료와 정리

1. 완료 기준: 깨끗한 DB에서 npm run migrate 후 제출 스크립트를 실행하면 같은 결과가 나옵니다. 과제 후 docker compose down -v로 데이터를 지우면 다음 실습을 깨끗하게 시작할 수 있습니다.
