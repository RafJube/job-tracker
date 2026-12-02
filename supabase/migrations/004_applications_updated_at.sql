-- Job Tracker: track when an application was last modified,
-- so the applications list can be sorted by "last updated".
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.

begin;

alter table public.applications
  add column updated_at timestamptz not null default now();

-- Existing rows: start from their creation date.
update public.applications set updated_at = created_at;

-- Keep updated_at current on every change.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger applications_set_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

commit;

notify pgrst, 'reload schema';
