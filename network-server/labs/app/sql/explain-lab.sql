-- 8주차: 인덱스가 있을 때와 없을 때 같은 쿼리의 실행 계획 비교
--   docker compose exec -T db psql -U study -d orders < sql/explain-lab.sql

-- 1) 연습용 데이터: 사용자 1,000명, 주문 200,000건 (이미 있으면 건너뜀)
INSERT INTO users (email, password_hash)
SELECT 'bulk-' || g || '@study.local', 'scrypt$00$00'
FROM generate_series(1, 1000) AS g
ON CONFLICT (email) DO NOTHING;

INSERT INTO orders (user_id, product_id, quantity, total_price, created_at)
SELECT u.id, 1 + (g % 50), 1, 1000, now() - (g || ' seconds')::interval
FROM generate_series(1, 200000) AS g
JOIN users u ON u.email = 'bulk-' || (1 + g % 1000) || '@study.local'
WHERE (SELECT count(*) FROM orders) < 100000;

ANALYZE orders;

\echo '===== 인덱스 없이 ====='
DROP INDEX IF EXISTS orders_user_created_idx;
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)
SELECT * FROM orders
WHERE user_id = (SELECT id FROM users WHERE email = 'bulk-7@study.local')
ORDER BY created_at DESC, id DESC
LIMIT 20;

\echo '===== (user_id, created_at DESC, id DESC) 인덱스 ====='
CREATE INDEX orders_user_created_idx ON orders (user_id, created_at DESC, id DESC);
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)
SELECT * FROM orders
WHERE user_id = (SELECT id FROM users WHERE email = 'bulk-7@study.local')
ORDER BY created_at DESC, id DESC
LIMIT 20;
