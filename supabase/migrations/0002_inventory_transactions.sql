-- ============================================================
-- SmartRetail ERP — Migration 0002
-- Inventory transactions ledger
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- TRANSACTION TYPE ENUM
-- ────────────────────────────────────────────────────────────
create type public.inventory_transaction_type as enum (
  'PURCHASE',
  'SALE',
  'RETURN',
  'ADJUSTMENT',
  'TRANSFER'
);

-- ────────────────────────────────────────────────────────────
-- INVENTORY TRANSACTIONS TABLE
-- ────────────────────────────────────────────────────────────
create table public.inventory_transactions (
  id              uuid primary key default uuid_generate_v4(),
  shop_id         uuid not null references public.shops(id) on delete cascade,
  product_id      uuid not null references public.products(id) on delete restrict,

  type            public.inventory_transaction_type not null,
  quantity        integer not null check (quantity <> 0),
  stock_before    integer not null check (stock_before >= 0),
  stock_after     integer not null check (stock_after >= 0),

  reference_type  text,
  reference_id    uuid,
  reason          text,
  created_by      uuid references public.profiles(id) on delete set null,

  created_at      timestamptz not null default now()
);

create index inventory_transactions_shop_id_idx
  on public.inventory_transactions(shop_id);

create index inventory_transactions_product_id_idx
  on public.inventory_transactions(product_id);

create index inventory_transactions_created_at_idx
  on public.inventory_transactions(created_at desc);

create index inventory_transactions_reference_idx
  on public.inventory_transactions(reference_type, reference_id)
  where reference_id is not null;

-- ────────────────────────────────────────────────────────────
-- IMMUTABILITY
-- ────────────────────────────────────────────────────────────
create or replace function public.prevent_inventory_transaction_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Inventory transactions are immutable. Create a reversing entry instead.';
end;
$$;

create trigger inventory_transactions_no_update
  before update on public.inventory_transactions
  for each row execute function public.prevent_inventory_transaction_mutation();

create trigger inventory_transactions_no_delete
  before delete on public.inventory_transactions
  for each row execute function public.prevent_inventory_transaction_mutation();

-- ────────────────────────────────────────────────────────────
-- RLS
-- ────────────────────────────────────────────────────────────
alter table public.inventory_transactions enable row level security;

create policy "inventory_transactions_select_own_shop"
  on public.inventory_transactions for select
  using (shop_id = public.current_shop_id());

create policy "inventory_transactions_insert_own_shop"
  on public.inventory_transactions for insert
  with check (shop_id = public.current_shop_id());

-- ────────────────────────────────────────────────────────────
-- HELPER: record_inventory_transaction()
-- ────────────────────────────────────────────────────────────
create or replace function public.record_inventory_transaction(
  p_product_id      uuid,
  p_type            public.inventory_transaction_type,
  p_quantity        integer,
  p_reference_type  text default null,
  p_reference_id    uuid default null,
  p_reason          text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id       uuid;
  v_stock_before  integer;
  v_stock_after   integer;
  v_txn_id        uuid;
begin
  perform set_config('row_security', 'off', true);

  select shop_id, current_stock
    into v_shop_id, v_stock_before
  from public.products
  where id = p_product_id;

  if v_shop_id is null then
    raise exception 'Product not found: %', p_product_id;
  end if;

  v_stock_after := v_stock_before + p_quantity;

  if v_stock_after < 0 then
    raise exception 'Insufficient stock. Before: %, change: %, would be: %',
      v_stock_before, p_quantity, v_stock_after;
  end if;

  update public.products
    set current_stock = v_stock_after
  where id = p_product_id;

  insert into public.inventory_transactions (
    shop_id, product_id, type, quantity,
    stock_before, stock_after,
    reference_type, reference_id, reason, created_by
  ) values (
    v_shop_id, p_product_id, p_type, p_quantity,
    v_stock_before, v_stock_after,
    p_reference_type, p_reference_id, p_reason, auth.uid()
  )
  returning id into v_txn_id;

  return v_txn_id;
end;
$$;