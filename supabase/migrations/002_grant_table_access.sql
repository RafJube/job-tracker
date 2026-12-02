-- Job Tracker: let logged-in users reach the tables through the Supabase API.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
--
-- Newer Supabase projects no longer grant table access to API roles
-- automatically. Without these grants every query fails with
-- "permission denied for table ...".
--
-- Only the "authenticated" role gets access (logged-out visitors get none).
-- The Row Level Security policies from 001 still apply on top of this,
-- so each user can still only read and write their own rows.

grant select, insert, update, delete on table public.applications to authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;
