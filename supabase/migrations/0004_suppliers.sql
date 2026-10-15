-- ============================================================
-- SmartRetail ERP — Migration 0004
-- Suppliers table
-- ============================================================
-- Suppliers are the people/businesses we BUY from.
-- ============================================================

create table public.suppliers (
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

  unique (shop_id, phone)
);

create index suppliers_shop_id_idx on public.suppliers(shop_id);
create index suppliers_phone_idx on public.suppliers(phone);
create index suppliers_name_idx on public.suppliers(name);
create index suppliers_active_idx on public.suppliers(shop_id, is_active);

create trigger suppliers_set_updated_at
  before update on public.suppliers
  for each row execute function public.set_updated_at();

-- ────────────────────────────────────────────────────────────
-- RLS
-- ────────────────────────────────────────────────────────────
alter table public.suppliers enable row level security;

create policy "suppliers_select_own_shop"
  on public.suppliers for select
  using (shop_id = public.current_shop_id());

create policy "suppliers_insert_own_shop"
  on public.suppliers for insert
  with check (shop_id = public.current_shop_id());

create policy "suppliers_update_own_shop"
  on public.suppliers for update
  using (shop_id = public.current_shop_id());