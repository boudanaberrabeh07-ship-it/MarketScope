-- MarketScope cloud data + server-side access enforcement
-- Run once in Supabase SQL Editor.

create table if not exists public.competitors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 90),
  url text not null,
  wilaya text not null,
  price numeric(14,2),
  offer text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists competitors_user_created_idx
  on public.competitors(user_id, created_at desc);

alter table public.competitors enable row level security;

drop policy if exists "Users with active access can read their competitors" on public.competitors;
drop policy if exists "Users with active access can add their competitors" on public.competitors;
drop policy if exists "Users with active access can update their competitors" on public.competitors;
drop policy if exists "Users with active access can delete their competitors" on public.competitors;

create policy "Users with active access can read their competitors"
on public.competitors for select to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (
        (p.subscription_status = 'trial' and p.trial_ends_at > now())
        or
        (p.subscription_status = 'active' and
          (p.subscription_ends_at is null or p.subscription_ends_at > now()))
      )
  )
);

create policy "Users with active access can add their competitors"
on public.competitors for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (
        (p.subscription_status = 'trial' and p.trial_ends_at > now())
        or
        (p.subscription_status = 'active' and
          (p.subscription_ends_at is null or p.subscription_ends_at > now()))
      )
  )
);

create policy "Users with active access can update their competitors"
on public.competitors for update to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (
        (p.subscription_status = 'trial' and p.trial_ends_at > now())
        or
        (p.subscription_status = 'active' and
          (p.subscription_ends_at is null or p.subscription_ends_at > now()))
      )
  )
)
with check (user_id = (select auth.uid()));

create policy "Users with active access can delete their competitors"
on public.competitors for delete to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (
        (p.subscription_status = 'trial' and p.trial_ends_at > now())
        or
        (p.subscription_status = 'active' and
          (p.subscription_ends_at is null or p.subscription_ends_at > now()))
      )
  )
);

grant select, insert, update, delete on public.competitors to authenticated;
