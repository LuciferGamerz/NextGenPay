create policy profiles_require_mfa_if_enrolled
  on public.profiles
  as restrictive
  for select
  to authenticated
  using (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
    or not exists (
      select 1
      from auth.mfa_factors
      where user_id = (select auth.uid())
        and status = 'verified'
    )
  );

create policy transactions_require_mfa_if_enrolled
  on public.transactions
  as restrictive
  for select
  to authenticated
  using (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
    or not exists (
      select 1
      from auth.mfa_factors
      where user_id = (select auth.uid())
        and status = 'verified'
    )
  );

create policy deposit_wallets_require_mfa_if_enrolled
  on public.deposit_wallets
  as restrictive
  for select
  to authenticated
  using (
    coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
    or not exists (
      select 1
      from auth.mfa_factors
      where user_id = (select auth.uid())
        and status = 'verified'
    )
  );

create or replace function public.request_sell(p_amount text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_amount numeric(30, 8);
  v_transaction public.transactions;
begin
  if v_user_id is null then
    raise exception 'authentication_required' using errcode = 'P0001';
  end if;
  if exists (
    select 1
    from auth.mfa_factors
    where user_id = v_user_id and status = 'verified'
  ) and coalesce((select auth.jwt() ->> 'aal'), 'aal1') <> 'aal2' then
    raise exception 'mfa_required' using errcode = 'P0001';
  end if;
  if p_amount !~ '^(0|[1-9][0-9]{0,21})(\.[0-9]{1,8})?$' then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;
  v_amount := p_amount::numeric;
  if v_amount <= 0 then
    raise exception 'invalid_amount' using errcode = 'P0001';
  end if;

  update public.profiles
  set usdt_balance = usdt_balance - v_amount
  where id = v_user_id and usdt_balance >= v_amount;
  if not found then
    raise exception 'insufficient_balance' using errcode = 'P0001';
  end if;

  insert into public.transactions (user_id, type, amount, status)
  values (v_user_id, 'SELL', v_amount, 'PENDING')
  returning * into v_transaction;
  return to_jsonb(v_transaction);
end;
$$;