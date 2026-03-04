# Reset bookmyshow database and run all migrations (Postgres only, no Supabase)
# Run from repo root: .\project\scripts\reset-db.ps1
# Or from project folder: .\scripts\reset-db.ps1

$ErrorActionPreference = "Stop"
$migrationsPath = "supabase/migrations"
if (-not (Test-Path $migrationsPath)) {
  $migrationsPath = "project/supabase/migrations"
}

Write-Host "Dropping and recreating database bookmyshow..." -ForegroundColor Yellow
psql -U postgres -c "DROP DATABASE IF EXISTS bookmyshow;"
psql -U postgres -c "CREATE DATABASE bookmyshow;"

Write-Host "Running migrations..." -ForegroundColor Yellow
psql -U postgres -d bookmyshow -f "$migrationsPath/20260304000000_postgres_roles.sql"
psql -U postgres -d bookmyshow -f "$migrationsPath/20260304165244_create_bookmyshow_schema.sql"
psql -U postgres -d bookmyshow -f "$migrationsPath/20260304165345_create_lock_seats_function.sql"
psql -U postgres -d bookmyshow -f "$migrationsPath/20260305100000_postgres_users_only.sql"

Write-Host "Done. Database reset and migrations applied." -ForegroundColor Green
