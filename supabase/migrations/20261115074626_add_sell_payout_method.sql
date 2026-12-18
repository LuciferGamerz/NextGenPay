create type public.sell_payout_method as enum ('UPI', 'RTGS', 'IMPS', 'CDM');

alter table public.transactions
  add column payout_method public.sell_payout_method;

alter table public.transactions
  add constraint transactions_payout_method_sell_only
  check (payout_method is null or type = 'SELL');

revoke all on type public.sell_payout_method from public, anon;
grant usage on type public.sell_payout_method to authenticated;

drop function public.request_sell(text);

create function public.request_sell(
  p_amount text,
  p_payout_method public.sell_payout_method
)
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
  if p_payout_method is null then
    raise exception 'invalid_payout_method' using errcode = 'P0001';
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

  insert into public.transactions (user_id, type, amount, status, payout_method)
  values (v_user_id, 'SELL', v_amount, 'PENDING', p_payout_method)
  returning * into v_transaction;
  return to_jsonb(v_transaction);
end;
$$;

revoke all on function public.request_sell(text, public.sell_payout_method)
  from public, anon, authenticated;
grant execute on function public.request_sell(text, public.sell_payout_method)
  to authenticated;