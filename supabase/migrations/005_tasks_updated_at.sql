-- Job Tracker: track when a task was last modified,
-- so the tasks list can be sorted by "last updated".
-- Requires 004_applications_updated_at.sql (it creates public.set_updated_at()).
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.

begin;

alter table public.tasks
  add column updated_at timestamptz not null default now();

-- Existing rows: start from their creation date.
update public.tasks set updated_at = created_at;

-- Keep updated_at current on every change (title, due date, done...).
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

commit;

notify pgrst, 'reload schema';
