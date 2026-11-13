-- Draft only: apply to the dedicated DRAG X TEST Supabase project after review.
-- Do not apply to the currently connected production project.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists public.wallet_balances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  asset text not null check (asset in ('USDC', 'USDT')),
  balance numeric(38, 18) not null default 0 check (balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, asset)
);

create table if not exists public.wallet_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chain_id bigint not null check (chain_id = 11142220),
  network text not null default 'CELO_SEPOLIA' check (network = 'CELO_SEPOLIA'),
  asset text not null check (asset in ('USDC', 'USDT')),
  token_address text not null check (token_address ~ '^0x[a-fA-F0-9]{40}$'),
  receiver_address text not null check (receiver_address ~ '^0x[a-fA-F0-9]{40}$'),
  expected_amount numeric(38, 18) not null check (expected_amount > 0),
  tx_hash text,
  status text not null default 'PENDING' check (status in ('PENDING', 'CONFIRMED', 'EXPIRED')),
  confirmations integer not null default 0 check (confirmations >= 0),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  verified_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint wallet_deposits_tx_hash_format check (tx_hash is null or tx_hash ~ '^0x[a-fA-F0-9]{64}$')
);

create unique index if not exists wallet_deposits_network_tx_hash_uidx
  on public.wallet_deposits (chain_id, lower(tx_hash))
  where tx_hash is not null;
create index if not exists wallet_deposits_user_created_idx
  on public.wallet_deposits (user_id, created_at desc);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  asset text not null check (asset in ('USDC', 'USDT')),
  amount numeric(38, 18) not null check (amount > 0),
  kind text not null check (kind in ('DEPOSIT')),
  provider_reference text not null unique,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists wallet_transactions_user_created_idx
  on public.wallet_transactions (user_id, created_at desc);

alter table public.wallet_balances enable row level security;
alter table public.wallet_deposits enable row level security;
alter table public.wallet_transactions enable row level security;

revoke all on public.wallet_balances, public.wallet_deposits, public.wallet_transactions from anon, authenticated;
grant all on public.wallet_balances, public.wallet_deposits, public.wallet_transactions to service_role;

create or replace function private.credit_verified_celo_deposit(
  p_deposit_id uuid,
  p_tx_hash text,
  p_confirmations integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deposit public.wallet_deposits%rowtype;
  v_reference text;
begin
  select * into v_deposit
  from public.wallet_deposits
  where id = p_deposit_id
  for update;

  if not found then
    raise exception 'Deposit not found';
  end if;

  if v_deposit.status = 'CONFIRMED' then
    if lower(v_deposit.tx_hash) = lower(p_tx_hash) then
      return jsonb_build_object('credited', true, 'alreadyCredited', true);
    end if;
    raise exception 'Deposit already confirmed with a different transaction';
  end if;

  if v_deposit.status <> 'PENDING' or v_deposit.expires_at < now() then
    raise exception 'Deposit is no longer pending';
  end if;

  if p_confirmations < 3 then
    raise exception 'Insufficient confirmations';
  end if;

  if p_tx_hash !~ '^0x[a-fA-F0-9]{64}$' then
    raise exception 'Invalid transaction hash';
  end if;

  v_reference := 'CELO_SEPOLIA:' || lower(p_tx_hash);

  update public.wallet_deposits
  set tx_hash = lower(p_tx_hash),
      confirmations = p_confirmations,
      status = 'CONFIRMED',
      verified_at = now(),
      updated_at = now()
  where id = p_deposit_id;

  insert into public.wallet_transactions (
    user_id, asset, amount, kind, provider_reference, metadata
  ) values (
    v_deposit.user_id,
    v_deposit.asset,
    v_deposit.expected_amount,
    'DEPOSIT',
    v_reference,
    jsonb_build_object(
      'network', v_deposit.network,
      'chainId', v_deposit.chain_id,
      'depositId', v_deposit.id,
      'txHash', lower(p_tx_hash),
      'confirmations', p_confirmations
    )
  );

  insert into public.wallet_balances (user_id, asset, balance)
  values (v_deposit.user_id, v_deposit.asset, v_deposit.expected_amount)
  on conflict (user_id, asset)
  do update set
    balance = public.wallet_balances.balance + excluded.balance,
    updated_at = now();

  return jsonb_build_object('credited', true, 'alreadyCredited', false);
end;
$$;

revoke all on function private.credit_verified_celo_deposit(uuid, text, integer) from public, anon, authenticated;
grant execute on function private.credit_verified_celo_deposit(uuid, text, integer) to service_role;
