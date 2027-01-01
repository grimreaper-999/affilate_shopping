#!/usr/bin/env bash
# Usage: TARGET_DATABASE_URL=postgres://... npm run restore -- backups/<file>.dump
# The target is a separate variable, and must be empty, so live data is not overwritten.
set -euo pipefail
: "${TARGET_DATABASE_URL:?Set TARGET_DATABASE_URL to an empty database}"
file="${1:?Give the backup file to restore}"

query() { psql "$TARGET_DATABASE_URL" --no-psqlrc -v ON_ERROR_STOP=1 -tAc "$1"; }

tables=$(query "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'")
if [ "$tables" != 0 ]; then
  echo "The target database is not empty. Nothing was changed." >&2
  exit 1
fi

pg_restore --single-transaction --no-owner --no-privileges --file=- "$file" \
  | sed '/^SET transaction_timeout = 0;$/d' \
  | psql "$TARGET_DATABASE_URL" --no-psqlrc --quiet -v ON_ERROR_STOP=1

echo "Restored. Rows per table:"
for table in User Retailer Product Offer Outfit OutfitItem Click TryOn; do
  echo "  $table: $(query "SELECT count(*) FROM \"$table\"")"
done
