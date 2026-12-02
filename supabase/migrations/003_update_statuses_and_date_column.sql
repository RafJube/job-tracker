-- Job Tracker: align the applications table with the sample CSV
-- (supabase/seed/applications_sample.csv).
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
--
-- Changes:
--   1. Status "offer" becomes "offered", and a new status "withdrawn" is allowed.
--   2. Column "applied_on" is renamed to "application_date".
-- Existing rows are kept and updated.

begin;

-- 1. Statuses
alter table public.applications drop constraint if exists applications_status_check;

update public.applications set status = 'offered' where status = 'offer';

alter table public.applications
  add constraint applications_status_check
  check (status in ('applied', 'interviewing', 'offered', 'rejected', 'withdrawn'));

-- 2. Date column
alter table public.applications rename column applied_on to application_date;

commit;

-- Make the Supabase API pick up the renamed column right away.
notify pgrst, 'reload schema';
