#!/usr/bin/env bash
# Usage: DATABASE_URL=postgres://... npm run backup
set -euo pipefail
umask 077 # backups hold user data
: "${DATABASE_URL:?Set DATABASE_URL to the database to back up}"

mkdir -p backups
file="backups/outfit-$(date +%Y%m%d-%H%M%S).dump"
pg_dump --format=custom --no-owner --no-privileges --dbname="$DATABASE_URL" --file="$file.partial"
mv "$file.partial" "$file"
echo "Saved $file"
