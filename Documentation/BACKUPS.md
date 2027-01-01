# Backups

Needs the PostgreSQL command-line tools (`pg_dump`, `pg_restore`, `psql`), version 16 or newer.

## Back up
Use the **External Database URL** from Render with `?sslmode=require` added.

```bash
DATABASE_URL="<external url>?sslmode=require" npm run backup
```

The file is saved in `backups/`. It holds user data: never commit or share it, and keep a copy somewhere other than your computer.

## Test a restore
Restore into a new, empty local database, never the live one.

```bash
createdb outfit_restore
TARGET_DATABASE_URL=postgres://postgres:postgres@localhost:5432/outfit_restore npm run restore -- backups/<file>.dump
```

Compare the row counts with what you expect, then run `dropdb outfit_restore`.

## How often
Nothing runs these for you. Before real users sign up, choose a database plan with automatic backups, or schedule `npm run backup` on a private machine. Do not upload backups from GitHub Actions in a public repository.
