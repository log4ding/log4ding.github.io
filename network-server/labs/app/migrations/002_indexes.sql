-- 8주차: 조회 패턴에 맞춘 인덱스와 멱등 키 제약
CREATE INDEX IF NOT EXISTS orders_user_created_idx ON orders (user_id, created_at DESC, id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS orders_user_idem_uidx ON orders (user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
