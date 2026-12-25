#!/bin/sh
set -e

if [ ! -s "$PGDATA/PG_VERSION" ]; then
  PGPASSWORD="$POSTGRES_PASSWORD" gosu postgres pg_basebackup \
    --host=postgres --username="$POSTGRES_USER" --pgdata="$PGDATA" \
    --write-recovery-conf --checkpoint=fast
fi

exec docker-entrypoint.sh "$@"
