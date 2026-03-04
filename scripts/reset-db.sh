#!/bin/bash
# Reset bookmyshow database and run all migrations (Postgres only)
# Run from repo root: bash project/scripts/reset-db.sh
# Or from project folder: bash scripts/reset-db.sh

set -e
MIGRATIONS="supabase/migrations"
[ ! -d "$MIGRATIONS" ] && MIGRATIONS="project/supabase/migrations"

echo "Dropping and recreating database bookmyshow..."
psql -U postgres -c "DROP DATABASE IF EXISTS bookmyshow;"
psql -U postgres -c "CREATE DATABASE bookmyshow;"

echo "Running migrations..."
psql -U postgres -d bookmyshow -f "$MIGRATIONS/20260304000000_postgres_roles.sql"
psql -U postgres -d bookmyshow -f "$MIGRATIONS/20260304165244_create_bookmyshow_schema.sql"
psql -U postgres -d bookmyshow -f "$MIGRATIONS/20260304165345_create_lock_seats_function.sql"
psql -U postgres -d bookmyshow -f "$MIGRATIONS/20260305100000_postgres_users_only.sql"

echo "Done. Database reset and migrations applied."
