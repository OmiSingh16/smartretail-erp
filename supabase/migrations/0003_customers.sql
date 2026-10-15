-- ============================================================
-- SmartRetail ERP — Migration 0003
-- Customers table
-- ============================================================
-- Customers are the people/businesses we SELL to.
-- Walk-in customers are represented by customer_id = NULL on sales.
-- ============================================================

create table public.customers (
  id              uuid primary key default uuid_generate_v4(),
  shop_id         uuid not null references public.shops(id) on delete cascade,

  name            text not null,
  phone           text not null,
  email           text,
  address         text,
  gstin           text,
  notes           text,

  is_active       boolean not null default true,

  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  -- Phone must be unique per shop (two shops can share a phone number)
  unique (shop_id, phone)
);

create index customers_shop_id_idx on public.customers(shop_id);
create index customers_phone_idx on public.customers(phone);
create index customers_name_idx on public.customers(name);
create index customers_active_idx on public.customers(shop_id, is_active);

-- updated_at trigger (function already exists from migration 0001)
create trigger customers_set_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

-- ────────────────────────────────────────────────────────────
-- RLS
-- ────────────────────────────────────────────────────────────
alter table public.customers enable row level security;

create policy "customers_select_own_shop"
  on public.customers for select
  using (shop_id = public.current_shop_id());

create policy "customers_insert_own_shop"
  on public.customers for insert
  with check (shop_id = public.current_shop_id());

create policy "customers_update_own_shop"
  on public.customers for update
  using (shop_id = public.current_shop_id());