-- Trades ledger: one row per execution. Mirrors the target spreadsheet.
-- Run this in the Supabase SQL Editor (or via the Supabase CLI).

create table if not exists public.trades (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  date        date not null,
  "order"     text not null check ("order" in ('Buy', 'Sell')),
  ticker      text not null,
  currency    text not null default 'USD' check (currency in ('USD', 'THB')),
  share       numeric(20, 7) not null check (share > 0),
  price       numeric(20, 4) not null check (price >= 0),
  fee         numeric(20, 4) not null default 0 check (fee >= 0),
  total_cost  numeric(20, 4) not null,
  pl          numeric(20, 4),               -- realized P/L; null until a round closes
  created_at  timestamptz not null default now()
);

-- Fast lookups when grouping a user's trades into rounds (per ticker+currency, in date order).
create index if not exists trades_user_ticker_date_idx
  on public.trades (user_id, ticker, currency, date);

-- Row-Level Security: every user sees and touches only their own rows.
alter table public.trades enable row level security;

drop policy if exists "trades are private to owner" on public.trades;
create policy "trades are private to owner"
  on public.trades
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
