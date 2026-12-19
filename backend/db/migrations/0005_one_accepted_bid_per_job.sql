CREATE UNIQUE INDEX bids_one_accepted_per_job ON bids (job_id) WHERE status = 'Accepted';
