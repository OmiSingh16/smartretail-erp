-- ============================================================
-- SmartRetail ERP — Migration 0006
-- Sales + Sale Items
-- ============================================================
-- Sales are records of stock sold to customers.
-- Every sale:
--   1. Creates a sale + sale_items
--   2. DECREASES product stock (with insufficient stock check)
--   3. Creates inventory_transactions (type = SALE)
--   4. Updates customer outstanding (if credit sale)
-- All done atomically via create_sale() function.
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- SALES
-- ────────────────────────────────────────────────────────────
create table public.sales (
  id                uuid primary key default uuid_generate_v4(),
  shop_id           uuid not null references public.shops(id) on delete cascade,

  -- customer_id is NULLABLE — NULL means "walk-in customer"
  customer_id       uuid references public.customers(id) on delete restrict,

  invoice_number    text not null,
  sale_date         date not null default current_date,

  -- Amounts
  subtotal          numeric(14,2) not null default 0 check (subtotal >= 0),
  discount          numeric(14,2) not null default 0 check (discount >= 0),
  gst_amount        numeric(14,2) not null default 0 check (gst_amount >= 0),
  grand_total       numeric(14,2) not null default 0 check (grand_total >= 0),

  paid_amount       numeric(14,2) not null default 0 check (paid_amount >= 0),
  due_amount        numeric(14,2) not null default 0 check (due_amount >= 0),

  payment_status    public.payment_status not null default 'DUE',
  payment_method    text,

  notes             text,

  created_by        uuid references public.profiles(id) on delete set null,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  unique (shop_id, invoice_number)
);

create index sales_shop_id_idx on public.sales(shop_id);
create index sales_customer_id_idx on public.sales(customer_id);
create index sales_date_idx on public.sales(shop_id, sale_date desc);
create index sales_payment_status_idx on public.sales(shop_id, payment_status);
create index sales_invoice_number_idx on public.sales(shop_id, invoice_number);

create trigger sales_set_updated_at
  before update on public.sales
  for each row execute function public.set_updated_at();

-- ────────────────────────────────────────────────────────────
-- SALE ITEMS
-- ────────────────────────────────────────────────────────────
create table public.sale_items (
  id                uuid primary key default uuid_generate_v4(),
  sale_id           uuid not null references public.sales(id) on delete cascade,
  product_id        uuid not null references public.products(id) on delete restrict,

  -- Snapshot at time of sale (so historical invoices stay accurate
  -- even if product details change later)
  product_name      text not null,
  product_sku       text not null,

  quantity          integer not null check (quantity > 0),
  unit_price        numeric(12,2) not null check (unit_price >= 0),
  purchase_price    numeric(12,2) not null default 0,   -- COGS snapshot for profit calc
  gst_percentage    numeric(5,2) not null default 0 check (gst_percentage >= 0 and gst_percentage <= 100),
  discount          numeric(12,2) not null default 0 check (discount >= 0),

  line_subtotal     numeric(14,2) not null default 0,
  line_gst          numeric(14,2) not null default 0,
  line_total        numeric(14,2) not null default 0,

  created_at        timestamptz not null default now()
);

create index sale_items_sale_id_idx on public.sale_items(sale_id);
create index sale_items_product_id_idx on public.sale_items(product_id);

-- ────────────────────────────────────────────────────────────
-- RLS
-- ────────────────────────────────────────────────────────────
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;

create policy "sales_select_own_shop"
  on public.sales for select
  using (shop_id = public.current_shop_id());

create policy "sales_insert_own_shop"
  on public.sales for insert
  with check (shop_id = public.current_shop_id());

create policy "sales_update_own_shop"
  on public.sales for update
  using (shop_id = public.current_shop_id());

create policy "sale_items_select_own_shop"
  on public.sale_items for select
  using (
    exists (
      select 1 from public.sales s
      where s.id = sale_items.sale_id
        and s.shop_id = public.current_shop_id()
    )
  );

create policy "sale_items_insert_own_shop"
  on public.sale_items for insert
  with check (
    exists (
      select 1 from public.sales s
      where s.id = sale_items.sale_id
        and s.shop_id = public.current_shop_id()
    )
  );

-- ────────────────────────────────────────────────────────────
-- INVOICE NUMBER GENERATOR
-- ────────────────────────────────────────────────────────────
-- Generates unique invoice numbers per shop per year.
-- Format: INV-YYYY-NNNNN
-- Uses an advisory lock to avoid races when two cashiers
-- checkout at the same instant.
-- ────────────────────────────────────────────────────────────
create or replace function public.generate_invoice_number(p_shop_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year     text;
  v_prefix   text;
  v_last_num integer;
  v_next_num integer;
begin
  perform set_config('row_security', 'off', true);

  v_year := to_char(current_date, 'YYYY');
  v_prefix := 'INV-' || v_year || '-';

  -- Advisory lock per shop to prevent race conditions
  perform pg_advisory_xact_lock(hashtext(p_shop_id::text || v_year));

  -- Find the highest existing invoice number for this shop this year
  select coalesce(
    max(
      case
        when invoice_number ~ ('^' || v_prefix || '[0-9]+$')
        then substring(invoice_number from length(v_prefix) + 1)::integer
        else 0
      end
    ),
    0
  )
  into v_last_num
  from public.sales
  where shop_id = p_shop_id;

  v_next_num := v_last_num + 1;
  return v_prefix || lpad(v_next_num::text, 5, '0');
end;
$$;

-- ────────────────────────────────────────────────────────────
-- ATOMIC SALE CREATION
-- ────────────────────────────────────────────────────────────
-- The core POS checkout function.
--   1. Validates input + stock
--   2. Calculates totals server-side
--   3. Creates sale + items
--   4. DECREASES stock via record_inventory_transaction
--   5. Generates invoice number
-- All atomic — a failure anywhere rolls back everything.
-- ────────────────────────────────────────────────────────────
create or replace function public.create_sale(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id         uuid;
  v_customer_id     uuid;
  v_sale_date       date;
  v_paid_amount     numeric(14,2);
  v_payment_method  text;
  v_notes           text;
  v_items           jsonb;
  v_item            jsonb;

  v_sale_id         uuid;
  v_invoice_number  text;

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
  perform set_config('row_security', 'off', true);

  -- ── Extract payload ──
  v_shop_id        := (p_payload ->> 'shop_id')::uuid;
  v_customer_id    := nullif(p_payload ->> 'customer_id', '')::uuid;
  v_sale_date      := coalesce((p_payload ->> 'sale_date')::date, current_date);
  v_paid_amount    := coalesce((p_payload ->> 'paid_amount')::numeric, 0);
  v_payment_method := p_payload ->> 'payment_method';
  v_notes          := p_payload ->> 'notes';
  v_items          := p_payload -> 'items';

  if v_items is null or jsonb_array_length(v_items) = 0 then
    raise exception 'Sale must have at least one item';
  end if;

  -- ── Verify customer if provided ──
  if v_customer_id is not null then
    select shop_id into v_shop_check
    from public.customers
    where id = v_customer_id and is_active = true;

    if v_shop_check is null then
      raise exception 'Customer not found or inactive';
    end if;
    if v_shop_check <> v_shop_id then
      raise exception 'Customer does not belong to this shop';
    end if;
  end if;

  -- ── Step 1: Calculate totals + verify stock ──
  for v_item in select * from jsonb_array_elements(v_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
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

    -- Fetch product + verify stock + shop
    select id, name, sku, shop_id, current_stock
      into v_product
    from public.products
    where id = v_product_id and is_active = true;

    if v_product.id is null then
      raise exception 'Product not found or inactive: %', v_product_id;
    end if;
    if v_product.shop_id <> v_shop_id then
      raise exception 'Product does not belong to this shop';
    end if;
    if v_product.current_stock < v_quantity then
      raise exception 'Insufficient stock for % (SKU %). Available: %, requested: %',
        v_product.name, v_product.sku, v_product.current_stock, v_quantity;
    end if;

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

  -- ── Credit sale requires a customer ──
  if v_customer_id is null and v_paid_amount < v_grand_total then
    raise exception 'Credit sale requires a registered customer';
  end if;

  v_due_amount := v_grand_total - v_paid_amount;

  v_payment_status := case
    when v_due_amount = 0 then 'PAID'::public.payment_status
    when v_paid_amount = 0 then 'DUE'::public.payment_status
    else 'PARTIAL'::public.payment_status
  end;

  -- ── Generate invoice number ──
  v_invoice_number := public.generate_invoice_number(v_shop_id);

  -- ── Step 2: Insert sale header ──
  insert into public.sales (
    shop_id, customer_id, invoice_number, sale_date,
    subtotal, discount, gst_amount, grand_total,
    paid_amount, due_amount, payment_status, payment_method,
    notes, created_by
  ) values (
    v_shop_id, v_customer_id, v_invoice_number, v_sale_date,
    v_subtotal, v_discount_total, v_gst_total, v_grand_total,
    v_paid_amount, v_due_amount, v_payment_status, v_payment_method,
    v_notes, auth.uid()
  )
  returning id into v_sale_id;

  -- ── Step 3: Insert items + DECREASE stock + log inventory ──
  for v_item in select * from jsonb_array_elements(v_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity   := (v_item ->> 'quantity')::integer;
    v_unit_price := (v_item ->> 'unit_price')::numeric;
    v_gst_pct    := coalesce((v_item ->> 'gst_percentage')::numeric, 0);
    v_discount   := coalesce((v_item ->> 'discount')::numeric, 0);

    -- Refetch snapshot (fresh)
    select id, name, sku, shop_id, purchase_price
      into v_product
    from public.products
    where id = v_product_id;

    v_line_subtotal := v_quantity * v_unit_price;
    v_line_gst      := round(v_line_subtotal * v_gst_pct / 100.0, 2);
    v_line_total    := v_line_subtotal - v_discount + v_line_gst;

    -- Insert item
    insert into public.sale_items (
      sale_id, product_id, product_name, product_sku,
      quantity, unit_price, purchase_price, gst_percentage, discount,
      line_subtotal, line_gst, line_total
    ) values (
      v_sale_id, v_product_id, v_product.name, v_product.sku,
      v_quantity, v_unit_price, v_product.purchase_price, v_gst_pct, v_discount,
      v_line_subtotal, v_line_gst, v_line_total
    );

    -- DECREASE stock via inventory ledger (negative quantity)
    perform public.record_inventory_transaction(
      p_product_id      => v_product_id,
      p_type            => 'SALE'::public.inventory_transaction_type,
      p_quantity        => -v_quantity,     -- NEGATIVE = stock decrease
      p_reference_type  => 'sale',
      p_reference_id    => v_sale_id,
      p_reason          => 'Sale to customer'
    );
  end loop;

  return jsonb_build_object(
    'id', v_sale_id,
    'invoice_number', v_invoice_number,
    'grand_total', v_grand_total,
    'paid_amount', v_paid_amount,
    'due_amount', v_due_amount,
    'payment_status', v_payment_status
  );
end;
$$;