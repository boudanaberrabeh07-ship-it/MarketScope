-- MarketScope Admin: secure owner-only access and payment activation
-- Run in Supabase SQL Editor after confirming the owner email below.

-- Admin authorization is stored in auth.users.app_metadata, not in client code.
-- Replace the email with the exact email used by the site owner to sign in.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'REPLACE_WITH_OWNER_LOGIN_EMAIL';

-- Allow admins to view all customer profiles.
drop policy if exists "MarketScope admins can read all profiles" on public.profiles;
create policy "MarketScope admins can read all profiles"
on public.profiles for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Allow admins to view all payment requests.
drop policy if exists "MarketScope admins can read all payment requests" on public.market_payment_requests;
create policy "MarketScope admins can read all payment requests"
on public.market_payment_requests for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Only the server-side function below can change a payment request or activate a subscription.
create or replace function public.admin_set_payment_status(p_request_id uuid, p_new_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_current_status text;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    raise exception 'not authorized';
  end if;

  if p_new_status not in ('confirmed', 'rejected') then
    raise exception 'invalid status';
  end if;

  select user_id, status into v_user_id, v_current_status
  from public.market_payment_requests
  where id = p_request_id
  for update;

  if v_user_id is null then
    raise exception 'payment request not found';
  end if;

  if v_current_status <> 'pending' then
    raise exception 'payment request is not pending';
  end if;

  update public.market_payment_requests
  set status = p_new_status
  where id = p_request_id;

  if p_new_status = 'confirmed' then
    update public.profiles
    set subscription_status = 'active',
        subscription_ends_at = greatest(
          coalesce(subscription_ends_at, now()),
          now()
        ) + interval '1 year'
    where id = v_user_id;

    if not found then
      raise exception 'customer profile not found';
    end if;
  end if;
end;
$$;

revoke all on function public.admin_set_payment_status(uuid, text) from public, anon;
grant execute on function public.admin_set_payment_status(uuid, text) to authenticated;
