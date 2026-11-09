-- Add the Better Auth signup field required by the application.
-- Safe to rerun. Execute this against the same database used by DATABASE_URL.

alter table if exists better_auth."user"
  add column if not exists "accountType" text;

create index if not exists better_auth_user_account_type_idx
  on better_auth."user" ("accountType");
