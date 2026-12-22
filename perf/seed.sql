SELECT EXISTS (SELECT FROM jobs) AS already_seeded \gset
\if :already_seeded
    \echo 'Seed data already exists.'
    \quit
\endif

BEGIN;

INSERT INTO users (id, email, password_hash, role, display_name)
SELECT md5('client-' || n)::uuid, 'client' || n || '@example.com', 'no-login', 'Client', 'Client ' || n
FROM generate_series(1, 10000) AS n;

INSERT INTO users (id, email, password_hash, role, display_name)
SELECT md5('pro-' || n)::uuid, 'pro' || n || '@example.com', 'no-login', 'Pro', 'Pro ' || n
FROM generate_series(1, 10000) AS n;


INSERT INTO jobs
    (id, client_id, trade_id, title, description, budget_min, budget_max, zip, status, created_at)
SELECT md5('job-' || n)::uuid,
       md5('client-' || (n % 10000 + 1))::uuid,
       n % 9 + 1,
       'Job ' || n,
       repeat('Repair work needed at a two-bedroom house. ', 20),
       100 + n % 900,
       1000 + n % 9000,
       lpad((n % 100000)::text, 5, '0'),
       CASE WHEN n % 5 = 0 THEN 'Awarded' ELSE 'Open' END,
       now() - n * interval '150 seconds'
FROM generate_series(1, 200000) AS n;

INSERT INTO bids
    (id, job_id, pro_id, amount, estimated_days, message, status, created_at)
SELECT md5('bid-' || n || '-' || b)::uuid,
       md5('job-' || n)::uuid,
       md5('pro-' || ((n + b * 1999) % 10000 + 1))::uuid,
       100 + (n + b * 37) % 5000,
       b * 2,
       repeat('Licensed, insured and available next week. ', 10),
       CASE WHEN n % 5 <> 0 THEN 'Pending' WHEN b = 1 THEN 'Accepted' ELSE 'Declined' END,
       now() - n * interval '150 seconds' + b * interval '20 seconds'
FROM generate_series(1, 200000) AS n
CROSS JOIN generate_series(1, 5) AS b;

COMMIT;

VACUUM ANALYZE;

SELECT (SELECT count(*) FROM users) AS users,
       (SELECT count(*) FROM jobs) AS jobs,
       (SELECT count(*) FROM bids) AS bids;