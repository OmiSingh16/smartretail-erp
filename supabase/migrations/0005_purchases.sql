-- ============================================================
-- SmartRetail ERP — Migration 0005
-- Purchases + Purchase Items
-- ============================================================
-- Purchases are records of stock bought from suppliers.
-- Every purchase:
--   1. Creates a purchase + purchase_items
--   2. Increases product stock
--   3. Creates inventory_transactions (type = PURCHASE)
--   4. Updates supplier payable (via payments)
-- All done atomically via create_purchase() function.
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- PAYMENT STATUS ENUM (shared with future sales)
-- ────────────────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_type where typname = 'payment_status') then
    create type public.payment_status as enum ('PAID', 'PARTIAL', 'DUE');
  end if;
end$$;

-- ────────────────────────────────────────────────────────────
-- PURCHASES
-- ────────────────────────────────────────────────────────────
create table public.purchases (
  id                uuid primary key default uuid_generate_v4(),
  shop_id           uuid not null references public.shops(id) on delete cascade,
  supplier_id       uuid not null references public.suppliers(id) on delete restrict,

  invoice_number    text not null,                    -- supplier's bill #
  purchase_date     date not null default current_date,

  -- Amounts
  subtotal          numeric(14,2) not null default 0 check (subtotal >= 0),
  discount          numeric(14,2) not null default 0 check (discount >= 0),
  gst_amount        numeric(14,2) not null default 0 check (gst_amount >= 0),
  grand_total       numeric(14,2) not null default 0 check (grand_total >= 0),

  paid_amount       numeric(14,2) not null default 0 check (paid_amount >= 0),
  due_amount        numeric(14,2) not null default 0 check (due_amount >= 0),

  payment_status    public.payment_status not null default 'DUE',
  payment_method    text,                             -- CASH, UPI, CARD, CREDIT, etc.

  notes             text,

  created_by        uuid references public.profiles(id) on delete set null,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  -- Invoice number unique per shop
  unique (shop_id, invoice_number)
);

create index purchases_shop_id_idx on public.purchases(shop_id);
create index purchases_supplier_id_idx on public.purchases(supplier_id);
create index purchases_date_idx on public.purchases(shop_id, purchase_date desc);
create index purchases_payment_status_idx on public.purchases(shop_id, payment_status);

create trigger purchases_set_updated_at
  before update on public.purchases
  for each row execute function public.set_updated_at();

-- ────────────────────────────────────────────────────────────
-- PURCHASE ITEMS
-- ────────────────────────────────────────────────────────────
create table public.purchase_items (
  id                uuid primary key default uuid_generate_v4(),
  purchase_id       uuid not null references public.purchases(id) on delete cascade,
  product_id        uuid not null references public.products(id) on delete restrict,

  -- Snapshot of product details at time of purchase
  product_name      text not null,
  product_sku       text not null,

  quantity          integer not null check (quantity > 0),
  unit_price        numeric(12,2) not null check (unit_price >= 0),
  gst_percentage    numeric(5,2) not null default 0 check (gst_percentage >= 0 and gst_percentage <= 100),
  discount          numeric(12,2) not null default 0 check (discount >= 0),

  -- Line total = (unit_price * quantity) - discount + gst
  line_subtotal     numeric(14,2) not null default 0,
  line_gst          numeric(14,2) not null default 0,
  line_total        numeric(14,2) not null default 0,

  created_at        timestamptz not null default now()
);

create index purchase_items_purchase_id_idx on public.purchase_items(purchase_id);
create index purchase_items_product_id_idx on public.purchase_items(product_id);

-- ────────────────────────────────────────────────────────────
-- RLS
-- ────────────────────────────────────────────────────────────
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;

-- Purchases
create policy "purchases_select_own_shop"
  on public.purchases for select
  using (shop_id = public.current_shop_id());

create policy "purchases_insert_own_shop"
  on public.purchases for insert
  with check (shop_id = public.current_shop_id());

create policy "purchases_update_own_shop"
  on public.purchases for update
  using (shop_id = public.current_shop_id());

-- Purchase items — access via purchase's shop
create policy "purchase_items_select_own_shop"
  on public.purchase_items for select
  using (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_items.purchase_id
        and p.shop_id = public.current_shop_id()
    )
  );

create policy "purchase_items_insert_own_shop"
  on public.purchase_items for insert
  with check (
    exists (
      select 1 from public.purchases p
      where p.id = purchase_items.purchase_id
        and p.shop_id = public.current_shop_id()
    )
  );

-- ────────────────────────────────────────────────────────────
-- ATOMIC PURCHASE CREATION
-- ────────────────────────────────────────────────────────────
-- Called from server action. Handles all 5 steps atomically:
--   1. Insert purchase header
--   2. Insert purchase items
--   3. Increase product stock
--   4. Log inventory_transactions (type = PURCHASE)
--   5. Update supplier payable (via due_amount on purchase)
--
-- Signature: pass the whole payload as a single JSONB object.
-- Returns the new purchase ID.
-- ────────────────────────────────────────────────────────────
create or replace function public.create_purchase(
  p_payload jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id         uuid;
  v_supplier_id     uuid;
  v_invoice_number  text;
  v_purchase_date   date;
  v_paid_amount     numeric(14,2);
  v_payment_method  text;
  v_notes           text;
  v_items           jsonb;
  v_item            jsonb;

  v_purchase_id     uuid;
  v_subtotal        numeric(14,2) := 0;
  v_discount_total  numeric(14,2) := 0;
  v_gst_total       numeric(14,2) := 0;
  v_grand_total     numeric(14,2) := 0;
  v_due_amount      numeric(14,2) := 0;
  v_payment_status  public.payment_status;

  v_product_id      uuid;
  v_quantity        integer;
  v_unit_price      numeric(12,2);
  v_gst_pct         numeric(5,2);
  v_discount        numeric(12,2);

  v_line_subtotal   numeric(14,2);
  v_line_gst        numeric(14,2);
  v_line_total      numeric(14,2);

  v_product         record;
  v_shop_check      uuid;
begin
  -- ── Bypass RLS inside this security definer function ──
  perform set_config('row_security', 'off', true);

  -- ── Extract payload ──
  v_shop_id        := (p_payload ->> 'shop_id')::uuid;
  v_supplier_id    := (p_payload ->> 'supplier_id')::uuid;
  v_invoice_number := p_payload ->> 'invoice_number';
  v_purchase_date  := coalesce((p_payload ->> 'purchase_date')::date, current_date);
  v_paid_amount    := coalesce((p_payload ->> 'paid_amount')::numeric, 0);
  v_payment_method := p_payload ->> 'payment_method';
  v_notes          := p_payload ->> 'notes';
  v_items          := p_payload -> 'items';

  if v_items is null or jsonb_array_length(v_items) = 0 then
    raise exception 'Purchase must have at least one item';
  end if;

  -- ── Verify supplier belongs to same shop ──
  select shop_id into v_shop_check
  from public.suppliers
  where id = v_supplier_id and is_active = true;

  if v_shop_check is null then
    raise exception 'Supplier not found or inactive';
  end if;
  if v_shop_check <> v_shop_id then
    raise exception 'Supplier does not belong to this shop';
  end if;

  -- ── Step 1: Calculate totals from items ──
  for v_item in select * from jsonb_array_elements(v_items)
  loop
    v_quantity   := (v_item ->> 'quantity')::integer;
    v_unit_price := (v_item ->> 'unit_price')::numeric;
    v_gst_pct    := coalesce((v_item ->> 'gst_percentage')::numeric, 0);
    v_discount   := coalesce((v_item ->> 'discount')::numeric, 0);

    if v_quantity <= 0 then
      raise exception 'Quantity must be positive for all items';
    end if;
    if v_unit_price < 0 then
      raise exception 'Unit price cannot be negative';
    end if;

    -- Line calc: subtotal = qty × price
    v_line_subtotal := v_quantity * v_unit_price;
    v_line_gst      := round(v_line_subtotal * v_gst_pct / 100.0, 2);
    v_line_total    := v_line_subtotal - v_discount + v_line_gst;

    v_subtotal       := v_subtotal + v_line_subtotal;
    v_discount_total := v_discount_total + v_discount;
    v_gst_total      := v_gst_total + v_line_gst;
    v_grand_total    := v_grand_total + v_line_total;
  end loop;

  -- ── Validate paid_amount ≤ grand_total ──
  if v_paid_amount > v_grand_total then
    raise exception 'Paid amount (%) cannot exceed grand total (%)',
      v_paid_amount, v_grand_total;
  end if;

  v_due_amount := v_grand_total - v_paid_amount;

  v_payment_status := case
    when v_due_amount = 0 then 'PAID'::public.payment_status
    when v_paid_amount = 0 then 'DUE'::public.payment_status
    else 'PARTIAL'::public.payment_status
  end;

  -- ── Step 2: Insert purchase header ──
  insert into public.purchases (
    shop_id, supplier_id, invoice_number, purchase_date,
    subtotal, discount, gst_amount, grand_total,
    paid_amount, due_amount, payment_status, payment_method,
    notes, created_by
  ) values (
    v_shop_id, v_supplier_id, v_invoice_number, v_purchase_date,
    v_subtotal, v_discount_total, v_gst_total, v_grand_total,
    v_paid_amount, v_due_amount, v_payment_status, v_payment_method,
    v_notes, auth.uid()
  )
  returning id into v_purchase_id;

  -- ── Step 3: Insert items + increase stock + log inventory ──
  for v_item in select * from jsonb_array_elements(v_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity   := (v_item ->> 'quantity')::integer;
    v_unit_price := (v_item ->> 'unit_price')::numeric;
    v_gst_pct    := coalesce((v_item ->> 'gst_percentage')::numeric, 0);
    v_discount   := coalesce((v_item ->> 'discount')::numeric, 0);

    -- Fetch product snapshot + verify shop
    select id, name, sku, shop_id into v_product
    from public.products
    where id = v_product_id and is_active = true;

    if v_product.id is null then
      raise exception 'Product not found or inactive: %', v_product_id;
    end if;
    if v_product.shop_id <> v_shop_id then
      raise exception 'Product does not belong to this shop';
    end if;

    v_line_subtotal := v_quantity * v_unit_price;
    v_line_gst      := round(v_line_subtotal * v_gst_pct / 100.0, 2);
    v_line_total    := v_line_subtotal - v_discount + v_line_gst;

    -- Insert item
    insert into public.purchase_items (
      purchase_id, product_id, product_name, product_sku,
      quantity, unit_price, gst_percentage, discount,
      line_subtotal, line_gst, line_total
    ) values (
      v_purchase_id, v_product_id, v_product.name, v_product.sku,
      v_quantity, v_unit_price, v_gst_pct, v_discount,
      v_line_subtotal, v_line_gst, v_line_total
    );

    -- Increase stock via inventory ledger helper
    perform public.record_inventory_transaction(
      p_product_id      => v_product_id,
      p_type            => 'PURCHASE'::public.inventory_transaction_type,
      p_quantity        => v_quantity,
      p_reference_type  => 'purchase',
      p_reference_id    => v_purchase_id,
      p_reason          => 'Purchase from supplier'
    );
  end loop;

  return v_purchase_id;
end;
$$;