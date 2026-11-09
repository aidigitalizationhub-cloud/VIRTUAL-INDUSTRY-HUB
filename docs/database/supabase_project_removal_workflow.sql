-- Project removal workflow for existing databases. Safe to rerun.

alter table if exists public.projects
  add column if not exists removal_status text not null default 'active';
alter table if exists public.projects
  add column if not exists removal_requested_at timestamp with time zone;
alter table if exists public.projects
  add column if not exists removal_requested_by uuid;
alter table if exists public.projects
  add column if not exists removal_reason text;

update public.projects
set removal_status = 'active'
where removal_status is null;

alter table if exists public.projects
  drop constraint if exists projects_removal_status_check;
alter table if exists public.projects
  add constraint projects_removal_status_check
  check (removal_status in ('active', 'requested', 'approved', 'deleted'));

create index if not exists projects_removal_status_idx
  on public.projects (removal_status, removal_requested_at);
