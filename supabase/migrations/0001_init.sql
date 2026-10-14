-- ============================================================
-- SmartRetail ERP — Phase 1 Initial Schema
-- ============================================================
-- Tables: shops, profiles, categories, products
-- Multi-tenant: every domain table has shop_id
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- EXTENSIONS
-- ────────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";

create extension if not exists pg_trgm;

-- ────────────────────────────────────────────────────────────
-- SHOPS
-- ────────────────────────────────────────────────────────────
create table public.shops (
  id              uuid primary key default uuid_generate_v4(),
  name            text not null,
  address         text,
  phone           text,
  email           text,
  gstin           text,
  invoice_prefix  text not null default 'INV',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ────────────────────────────────────────────────────────────
-- PROFILES (extends auth.users)
-- ────────────────────────────────────────────────────────────
create type public.user_role as enum (
  'OWNER',
  'ADMIN',
  'CASHIER',
  'INVENTORY_MANAGER',
  'ACCOUNTANT'
);

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  shop_id     uuid not null references public.shops(id) on delete restrict,
  full_name   text not null,
  email       text,
  phone       text,
  role        public.user_role not null default 'CASHIER',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index profiles_shop_id_idx on public.profiles(shop_id);

-- ────────────────────────────────────────────────────────────
-- CATEGORIES
-- ────────────────────────────────────────────────────────────
create table public.categories (
  id          uuid primary key default uuid_generate_v4(),
  shop_id     uuid not null references public.shops(id) on delete cascade,
  name        text not null,
  description text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (shop_id, name)
);

create index categories_shop_id_idx on public.categories(shop_id);

-- ────────────────────────────────────────────────────────────
-- PRODUCTS
-- ────────────────────────────────────────────────────────────
create table public.products (
  id                uuid primary key default uuid_generate_v4(),
  shop_id           uuid not null references public.shops(id) on delete cascade,
  category_id       uuid references public.categories(id) on delete set null,
  name              text not null,
  sku               text not null,
  barcode           text,
  brand             text,
  description       text,
  purchase_price    numeric(12,2) not null default 0 check (purchase_price >= 0),
  selling_price     numeric(12,2) not null default 0 check (selling_price >= 0),
  gst_percentage    numeric(5,2) not null default 18 check (gst_percentage >= 0 and gst_percentage <= 100),
  current_stock     integer not null default 0 check (current_stock >= 0),
  minimum_stock     integer not null default 0 check (minimum_stock >= 0),
  warranty_months   integer default 0 check (warranty_months >= 0),
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (shop_id, sku)
);

create index products_shop_id_idx on public.products(shop_id);
create index products_category_id_idx on public.products(category_id);
create index products_sku_idx on public.products(sku);
create index products_barcode_idx on public.products(barcode) where barcode is not null;
create index products_name_search_idx on public.products using gin (name gin_trgm_ops);

-- Enable trigram for fast fuzzy product search (POS uses this)


-- ────────────────────────────────────────────────────────────
-- UPDATED_AT TRIGGER
-- ────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_shop_id uuid;
  existing_shop_count integer;
  meta_shop_id uuid;
  meta_full_name text;
begin
  -- Bypass RLS for the duration of this function (Supabase gotcha)
  perform set_config('row_security', 'off', true);

  meta_full_name := coalesce(new.raw_user_meta_data ->> 'full_name', new.email);
  meta_shop_id := (new.raw_user_meta_data ->> 'shop_id')::uuid;

  select count(*) into existing_shop_count from public.shops;

  if meta_shop_id is not null then
    new_shop_id := meta_shop_id;
  elsif existing_shop_count = 0 then
    insert into public.shops (name, email)
    values (
      coalesce(new.raw_user_meta_data ->> 'shop_name', 'My Retail Shop'),
      new.email
    )
    returning id into new_shop_id;
  else
    raise exception 'Signups are invite-only. Ask your shop owner for an invitation.';
  end if;

  insert into public.profiles (id, shop_id, full_name, email, role)
  values (
    new.id,
    new_shop_id,
    meta_full_name,
    new.email,
    case
      when existing_shop_count = 0 and meta_shop_id is null then 'OWNER'::public.user_role
      else 'CASHIER'::public.user_role
    end
  );

  return new;
end;
$$; language plpgsql;

create trigger shops_set_updated_at
  before update on public.shops
  for each row execute function public.set_updated_at();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ────────────────────────────────────────────────────────────
-- HELPER: get current user's shop_id (used in RLS policies)
-- ────────────────────────────────────────────────────────────
create or replace function public.current_shop_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select shop_id from public.profiles where id = auth.uid()
$$;

-- ────────────────────────────────────────────────────────────
-- HELPER: get current user's role
-- ────────────────────────────────────────────────────────────
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

-- ────────────────────────────────────────────────────────────
-- SIGNUP TRIGGER — Option C:
-- First user to sign up becomes OWNER, creates a shop.
-- Subsequent signups require an existing shop_id in metadata.
-- ────────────────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_shop_id uuid;
  existing_shop_count integer;
  meta_shop_id uuid;
  meta_full_name text;
begin
  meta_full_name := coalesce(new.raw_user_meta_data ->> 'full_name', new.email);
  meta_shop_id := (new.raw_user_meta_data ->> 'shop_id')::uuid;

  select count(*) into existing_shop_count from public.shops;

  if meta_shop_id is not null then
    -- Invited user: use the shop they were invited to
    new_shop_id := meta_shop_id;
  elsif existing_shop_count = 0 then
    -- First user: create a new shop
    insert into public.shops (name, email)
    values (
      coalesce(new.raw_user_meta_data ->> 'shop_name', 'My Retail Shop'),
      new.email
    )
    returning id into new_shop_id;
  else
    -- Signup without invite on an existing system: reject
    raise exception 'Signups are invite-only. Ask your shop owner for an invitation.';
  end if;

  insert into public.profiles (id, shop_id, full_name, email, role)
  values (
    new.id,
    new_shop_id,
    meta_full_name,
    new.email,
    case
      when existing_shop_count = 0 and meta_shop_id is null then 'OWNER'::public.user_role
      else 'CASHIER'::public.user_role
    end
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ────────────────────────────────────────────────────────────
alter table public.shops      enable row level security;
alter table public.profiles   enable row level security;
alter table public.categories enable row level security;
alter table public.products   enable row level security;

-- ── SHOPS ────────────────────────────────────────────────
-- Users can only see their own shop
create policy "shops_select_own"
  on public.shops for select
  using (id = public.current_shop_id());

-- Only OWNER can update the shop
create policy "shops_update_owner"
  on public.shops for update
  using (id = public.current_shop_id() and public.current_user_role() = 'OWNER');

-- ── PROFILES ─────────────────────────────────────────────
-- Users in a shop can see each other
create policy "profiles_select_same_shop"
  on public.profiles for select
  using (shop_id = public.current_shop_id());

-- Users can update their own profile (limited — handled in app)
create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid());

-- OWNER/ADMIN can update anyone in their shop
create policy "profiles_update_admin"
  on public.profiles for update
  using (
    shop_id = public.current_shop_id()
    and public.current_user_role() in ('OWNER', 'ADMIN')
  );

-- ── CATEGORIES ───────────────────────────────────────────
create policy "categories_select_own_shop"
  on public.categories for select
  using (shop_id = public.current_shop_id());

create policy "categories_insert_own_shop"
  on public.categories for insert
  with check (shop_id = public.current_shop_id());

create policy "categories_update_own_shop"
  on public.categories for update
  using (shop_id = public.current_shop_id());

-- ── PRODUCTS ─────────────────────────────────────────────
create policy "products_select_own_shop"
  on public.products for select
  using (shop_id = public.current_shop_id());

create policy "products_insert_own_shop"
  on public.products for insert
  with check (shop_id = public.current_shop_id());

create policy "products_update_own_shop"
  on public.products for update
  using (shop_id = public.current_shop_id());