/*
  Postgres-only: Create roles used by RLS policies in the schema migration.
  Run this FIRST when using plain PostgreSQL (before create_bookmyshow_schema).
  Skip this if you use Supabase (it already has these roles).
*/
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated;
  END IF;
END
$$;
