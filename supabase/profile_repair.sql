-- MarketScope: repair account profiles and automatic profile creation
-- Safe to run in Supabase SQL Editor. Does not reset existing subscription data.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  trial_started_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default (now() + interval '7 days'),
  subscription_status text not null default 'trial'
    check (subscription_status in ('trial','active','expired')),
  subscription_ends_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists email text,
  add column if not exists trial_started_at timestamptz default now(),
  add column if not exists trial_ends_at timestamptz default (now() + interval '7 days'),
  add column if not exists subscription_status text default 'trial',
  add column if not exists subscription_ends_at timestamptz,
  add column if not exists created_at timestamptz default now();

-- Keep existing values; fill only missing profile fields.
update public.profiles
set trial_started_at = coalesce(trial_started_at, now()),
    trial_ends_at = coalesce(trial_ends_at, now() + interval '7 days'),
    subscription_status = coalesce(subscription_status, 'trial'),
    created_at = coalesce(created_at, now());

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own MarketScope profile" on public.profiles;
create policy "Users can read their own MarketScope profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

grant select on public.profiles to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles
    (id, email, trial_started_at, trial_ends_at, subscription_status, created_at)
  values
    (new.id, new.email, now(), now() + interval '7 days', 'trial', now())
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill users who registered before the trigger was repaired.
insert into public.profiles
  (id, email, trial_started_at, trial_ends_at, subscription_status, created_at)
select
  u.id, u.email, now(), now() + interval '7 days', 'trial', now()
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;
