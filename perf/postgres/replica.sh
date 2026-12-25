#!/bin/sh
set -e

partial="$PGDATA.partial"

if [ ! -d "$PGDATA" ]; then
  rm -rf "$partial"
  PGPASSWORD="$POSTGRES_PASSWORD" gosu postgres pg_basebackup \
    --host=postgres --username="$POSTGRES_USER" --pgdata="$partial" \
    --write-recovery-conf --checkpoint=fast
  mv "$partial" "$PGDATA"
fi

exec docker-entrypoint.sh "$@"
