CREATE INDEX jobs_open_newest ON jobs (created_at, id) WHERE status = 'Open';
CREATE INDEX jobs_open_by_trade ON jobs (trade_id, created_at, id) WHERE status = 'Open';
CREATE INDEX jobs_by_client ON jobs (client_id);
CREATE INDEX bids_by_pro ON bids (pro_id);