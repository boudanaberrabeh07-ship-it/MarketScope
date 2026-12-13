-- MarketScope annual BaridiMob / CCP payment requests
-- Run in Supabase SQL Editor. Payment confirmation is manual and must be done
-- by the owner after independently verifying the transfer in BaridiMob/CCP.

create table if not exists public.market_payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider = 'baridimob'),
  amount integer not null check (amount = 1500),
  currency text not null default 'DZD' check (currency = 'DZD'),
  status text not null default 'pending' check (status in ('pending','confirmed','rejected')),
  reference text not null check (char_length(reference) between 3 and 100),
  created_at timestamptz not null default now()
);

create index if not exists market_payment_requests_user_created_idx
  on public.market_payment_requests(user_id, created_at desc);

alter table public.market_payment_requests enable row level security;

drop policy if exists "Users can read their MarketScope payment requests" on public.market_payment_requests;
drop policy if exists "Users can submit pending MarketScope payment requests" on public.market_payment_requests;

create policy "Users can read their MarketScope payment requests"
on public.market_payment_requests for select to authenticated
using (user_id = (select auth.uid()));

create policy "Users can submit pending MarketScope payment requests"
on public.market_payment_requests for insert to authenticated
with check (
  user_id = (select auth.uid())
  and provider = 'baridimob'
  and amount = 1500
  and currency = 'DZD'
  and status = 'pending'
);

revoke update, delete on public.market_payment_requests from anon, authenticated;
grant select, insert on public.market_payment_requests to authenticated;

-- No client-side policy can confirm a payment or activate a subscription.
-- After verifying receipt, the owner must update the user's profile securely
-- in Supabase Dashboard: subscription_status='active',
-- subscription_ends_at = now() + interval '1 year'.
