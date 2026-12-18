-- Bank QR payments ("QR Simple") with manual verification by staff.
-- A payment method of kind 'bank_qr' shows the store's QR image after the order is placed.
-- The customer pays from their bank app and taps "I've paid"; staff check their bank and mark it paid.
-- Orders paid this way cannot move past "pending" until a staff member confirms the payment.

alter table public.payment_methods
  add column kind text not null default 'in_person' check (kind in ('in_person', 'bank_qr')),
  add column qr_image_url text,
  add column qr_expires_on date; -- bank QRs expire; an expired QR method is not offered at checkout

create type public.payment_status as enum ('not_required', 'awaiting', 'reported', 'paid');

alter table public.orders
  add column payment_kind text not null default 'in_person',
  add column payment_status public.payment_status not null default 'not_required',
  add column payment_reported_at timestamptz,
  add column paid_at timestamptz;

create index orders_payment_status_idx on public.orders (payment_status) where payment_status in ('awaiting', 'reported');

-- Snapshot the payment kind when the order is created (place_order inserts the row).
create or replace function public.set_order_payment() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_kind text; v_exp date; v_tz text;
begin
  select kind, qr_expires_on into v_kind, v_exp from public.payment_methods where id = new.payment_method_id;
  select timezone into v_tz from public.store_settings where id;
  if v_kind = 'bank_qr' and v_exp is not null and v_exp < (now() at time zone coalesce(v_tz, 'UTC'))::date then
    raise exception 'QR_EXPIRED' using errcode = 'P0001';
  end if;
  new.payment_kind := coalesce(v_kind, 'in_person');
  new.payment_status := case when new.payment_kind = 'bank_qr' then 'awaiting' else 'not_required' end;
  new.payment_reported_at := null;
  new.paid_at := null;
  return new;
end $$;

create trigger orders_set_payment before insert on public.orders
  for each row execute function public.set_order_payment();

-- Guard payment updates: only QR orders change payment status, paid_at is stamped by the database,
-- and a QR order cannot be confirmed or prepared before its payment is marked as received.
create or replace function public.guard_order_payment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.payment_status is distinct from old.payment_status then
    if old.payment_kind <> 'bank_qr' then raise exception 'PAYMENT_NOT_APPLICABLE' using errcode = 'P0001'; end if;
    if new.payment_status = 'not_required' then raise exception 'PAYMENT_NOT_APPLICABLE' using errcode = 'P0001'; end if;
    new.paid_at := case when new.payment_status = 'paid' then now() else null end;
  end if;
  if new.status is distinct from old.status
     and new.status in ('confirmed', 'preparing', 'ready', 'delivered')
     and new.payment_kind = 'bank_qr' and new.payment_status <> 'paid' then
    raise exception 'PAYMENT_NOT_RECEIVED' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger orders_guard_payment before update on public.orders
  for each row execute function public.guard_order_payment();

-- Staff may now also update payment_status (still never amounts).
grant update (status, notes, payment_status) on public.orders to authenticated;

-- Customer says they paid (token-protected, like the confirmation page). Returns the new payment status.
create or replace function public.report_payment(p_number text, p_token uuid)
returns text language plpgsql volatile security definer set search_path = public as $$
declare v_status public.payment_status;
begin
  update public.orders
     set payment_status = 'reported', payment_reported_at = now()
   where number = p_number and public_token = p_token
     and payment_kind = 'bank_qr' and payment_status = 'awaiting' and status <> 'cancelled';
  select payment_status into v_status from public.orders where number = p_number and public_token = p_token;
  if v_status is null then raise exception 'ORDER_NOT_FOUND' using errcode = 'P0001'; end if;
  return v_status::text;
end $$;

revoke all on function public.report_payment(text, uuid) from public;
grant execute on function public.report_payment(text, uuid) to anon, authenticated;

-- Confirmation page now also returns how to pay.
create or replace function public.get_public_order(p_number text, p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', o.number, 'status', o.status, 'customer_name', o.customer_name,
    'fulfillment', o.fulfillment, 'scheduled_for', o.scheduled_for, 'delivery_address', o.delivery_address,
    'payment_method', o.payment_method_name, 'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee,
    'total', o.total, 'currency', o.currency, 'created_at', o.created_at, 'notes', o.notes,
    'payment_kind', o.payment_kind, 'payment_status', o.payment_status,
    'payment_qr', case when o.payment_kind = 'bank_qr' then pm.qr_image_url end,
    'payment_instructions', pm.instructions,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'name', i.product_name, 'image', i.product_image, 'quantity', i.quantity,
        'unit_price', i.unit_price, 'line_total', i.line_total, 'theme', i.snapshot->'theme',
        'options', (select coalesce(jsonb_agg(jsonb_build_object('group', x.group_name, 'name', x.option_name, 'price_delta', x.price_delta)), '[]'::jsonb)
                    from public.order_item_options x where x.order_item_id = i.id)) order by i.id)
      from public.order_items i where i.order_id = o.id), '[]'::jsonb))
  from public.orders o left join public.payment_methods pm on pm.id = o.payment_method_id
  where o.number = p_number and o.public_token = p_token;
$$;

revoke execute on function public.set_order_payment(), public.guard_order_payment() from public, anon, authenticated;
