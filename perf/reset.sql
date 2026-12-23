BEGIN;

DELETE FROM bids
USING users
WHERE users.id = bids.pro_id AND users.email LIKE 'load-%';

DELETE FROM jobs
USING users
WHERE users.id = jobs.client_id AND users.email LIKE 'load-%';

DELETE FROM users WHERE email LIKE 'load-%';

DO $$
BEGIN
    ASSERT (SELECT count(*) FROM users) = 20000, 'Expected 20,000 users';
    ASSERT (SELECT count(*) FROM jobs) = 200000, 'Expected 200,000 jobs';
    ASSERT (SELECT count(*) FROM bids) = 1000000, 'Expected 1,000,000 bids';
END $$;

COMMIT;

VACUUM ANALYZE;