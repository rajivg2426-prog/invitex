#!/bin/sh
# Fresh local database with the marketplace, then the configurable-split checks (Issue #57).
set -e
sh tests/run-marketplace-sql.sh >/dev/null
psql -q -d ivx -v ON_ERROR_STOP=1 -f tests/marketplace-split-test.sql
