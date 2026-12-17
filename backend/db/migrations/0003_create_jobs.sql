CREATE TABLE jobs (
    id          uuid        PRIMARY KEY,
    client_id   uuid        NOT NULL REFERENCES users (id),
    trade_id    smallint    NOT NULL REFERENCES trades (id),
    title       text        NOT NULL CHECK (char_length(title) <= 100),
    description text        NOT NULL CHECK (char_length(description) <= 4000),
    budget_min  integer     NOT NULL CHECK (budget_min > 0),
    budget_max  integer     NOT NULL,
    zip         text        NOT NULL CHECK (zip ~ '^[0-9]{5}$'),
    status      text        NOT NULL CHECK (status IN ('Open', 'Awarded')),
    created_at  timestamptz NOT NULL DEFAULT now(),
    CHECK (budget_max >= budget_min)
);