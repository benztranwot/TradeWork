CREATE TABLE bids (
    id             uuid        PRIMARY KEY,
    job_id         uuid        NOT NULL REFERENCES jobs (id),
    pro_id         uuid        NOT NULL REFERENCES users (id),
    amount         integer     NOT NULL CHECK (amount > 0),
    estimated_days integer     NOT NULL CHECK (estimated_days BETWEEN 1 AND 365),
    message        text        NOT NULL CHECK (char_length(message) <= 2000),
    status         text        NOT NULL CHECK (status IN ('Pending', 'Accepted', 'Declined')),
    created_at     timestamptz NOT NULL DEFAULT now(),
    UNIQUE (job_id, pro_id)
);
