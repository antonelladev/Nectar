-- Row Level Security, public read API, slot availability and the trusted order function.

-- ───────────────────────── RLS ─────────────────────────
alter table public.staff_members enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_extra_categories enable row level security;
alter table public.ingredients enable row level security;
alter table public.option_groups enable row level security;
alter table public.options enable row level security;
alter table public.product_option_groups enable row level security;
alter table public.product_excluded_options enable row level security;
alter table public.content_blocks enable row level security;
alter table public.store_settings enable row level security;
alter table public.payment_methods enable row level security;
alter table public.promotions enable row level security;
alter table public.business_hours enable row level security;
alter table public.schedule_config enable row level security;
alter table public.blocked_slots enable row level security;
alter table public.customers enable row level security;
alter table public.order_counters enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_item_options enable row level security;
alter table public.order_events enable row level security;

-- Public catalog reads
create policy "public reads active categories" on public.categories for select using (active or public.has_role('staff'));
create policy "public reads live products" on public.products for select using (not archived or public.has_role('staff'));
create policy "public reads product categories" on public.product_extra_categories for select using (true);
create policy "public reads ingredients" on public.ingredients for select using (true);
create policy "public reads option groups" on public.option_groups for select using (true);
create policy "public reads options" on public.options for select using (true);
create policy "public reads product groups" on public.product_option_groups for select using (true);
create policy "public reads exclusions" on public.product_excluded_options for select using (true);
create policy "public reads content" on public.content_blocks for select using (true);
create policy "public reads settings" on public.store_settings for select using (true);
create policy "public reads payment methods" on public.payment_methods for select using (active or public.has_role('staff'));
create policy "public reads live promotions" on public.promotions for select using (
  (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())) or public.has_role('staff'));
create policy "public reads hours" on public.business_hours for select using (true);
create policy "public reads schedule config" on public.schedule_config for select using (true);
create policy "staff reads blocked slots" on public.blocked_slots for select using (public.has_role('staff'));

-- Manager writes: catalog, content, schedules
do $$
declare t text;
begin
  foreach t in array array['categories','products','product_extra_categories','ingredients','option_groups','options',
    'product_option_groups','product_excluded_options','content_blocks','promotions','business_hours',
    'schedule_config','blocked_slots','payment_methods']
  loop
    execute format('create policy "managers insert %1$s" on public.%1$I for insert with check (public.has_role(''manager''))', t);
    execute format('create policy "managers update %1$s" on public.%1$I for update using (public.has_role(''manager'')) with check (public.has_role(''manager''))', t);
    execute format('create policy "managers delete %1$s" on public.%1$I for delete using (public.has_role(''manager''))', t);
  end loop;
end $$;

-- Owner: settings and staff
create policy "owner updates settings" on public.store_settings for update using (public.has_role('owner')) with check (public.has_role('owner'));
create policy "staff sees staff" on public.staff_members for select using (public.has_role('staff'));
create policy "owner inserts staff" on public.staff_members for insert with check (public.has_role('owner'));
create policy "owner updates staff" on public.staff_members for update using (public.has_role('owner')) with check (public.has_role('owner'));
create policy "owner deletes staff" on public.staff_members for delete using (public.has_role('owner') and user_id <> auth.uid());

-- Orders: staff read & update status only. Inserts happen exclusively through place_order().
create policy "staff reads customers" on public.customers for select using (public.has_role('staff'));
create policy "staff reads orders" on public.orders for select using (public.has_role('staff'));
create policy "staff updates orders" on public.orders for update using (public.has_role('staff')) with check (public.has_role('staff'));
create policy "staff reads items" on public.order_items for select using (public.has_role('staff'));
create policy "staff reads item options" on public.order_item_options for select using (public.has_role('staff'));
create policy "staff reads events" on public.order_events for select using (public.has_role('staff'));

-- Staff may only change status/notes on orders, never amounts.
revoke update on public.orders from authenticated, anon;
grant update (status, notes) on public.orders to authenticated;

-- ───────────────────────── Slots ─────────────────────────
create or replace function public.available_slots(p_day date)
returns table (slot timestamptz, remaining int)
language plpgsql stable security definer set search_path = public as $$
declare
  cfg public.schedule_config;
  tz text;
  hrs public.business_hours;
  t time;
begin
  select * into cfg from public.schedule_config where id;
  select s.timezone into tz from public.store_settings s where s.id;
  select * into hrs from public.business_hours where weekday = extract(dow from p_day)::int;
  if cfg is null or hrs is null or not hrs.is_open then return; end if;
  if p_day < (now() at time zone tz)::date or p_day > (now() at time zone tz)::date + cfg.days_ahead then return; end if;

  t := hrs.opens_at;
  while t + make_interval(mins => cfg.slot_minutes) <= hrs.closes_at + interval '0 min' loop
    slot := (p_day + t) at time zone tz;
    if slot >= now() + make_interval(mins => cfg.lead_minutes)
       and not exists (select 1 from public.blocked_slots b where slot >= b.starts_at and slot < b.ends_at) then
      select cfg.capacity_per_slot - count(*) into remaining
        from public.orders o where o.scheduled_for = slot and o.status <> 'cancelled';
      if remaining > 0 then return next; end if;
    end if;
    t := t + make_interval(mins => cfg.slot_minutes);
    exit when t < hrs.opens_at; -- wrapped past midnight
  end loop;
end $$;

-- ───────────────────────── Price calculation (shared by quote and order) ─────────────────────────
-- Returns the validated line for one product + options, or raises.
create or replace function public.price_line(p_product uuid, p_option_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  prod public.products;
  grp record;
  chosen uuid[];
  n int;
  unit numeric(10,2);
  opts jsonb := '[]'::jsonb;
  o record;
begin
  select * into prod from public.products where id = p_product;
  if prod is null or prod.archived then raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0001'; end if;
  if not prod.available then raise exception 'PRODUCT_UNAVAILABLE:%', prod.name using errcode = 'P0001'; end if;
  p_option_ids := coalesce(p_option_ids, '{}');

  -- every option must belong to a group offered by this product, be available and not excluded
  if exists (
    select 1 from unnest(p_option_ids) oid
    left join public.options op on op.id = oid
    left join public.option_groups g on g.id = op.group_id
    left join public.product_option_groups pg on pg.group_id = op.group_id and pg.product_id = p_product
    where op.id is null or not op.available or not g.active or pg.product_id is null
       or exists (select 1 from public.product_excluded_options x where x.product_id = p_product and x.option_id = oid)
  ) then raise exception 'INVALID_OPTION:%', prod.name using errcode = 'P0001'; end if;

  chosen := array(select distinct unnest(p_option_ids));
  unit := prod.base_price;

  for grp in
    select g.* from public.option_groups g
    join public.product_option_groups pg on pg.group_id = g.id and pg.product_id = p_product
    where g.active order by pg.sort_order, g.sort_order
  loop
    select count(*) into n from public.options op where op.group_id = grp.id and op.id = any(chosen);
    if n = 0 and grp.required then
      -- fall back to the group default
      select array_append(chosen, op.id) into chosen from public.options op
        where op.group_id = grp.id and op.is_default and op.available
          and not exists (select 1 from public.product_excluded_options x where x.product_id = p_product and x.option_id = op.id)
        limit 1;
      select count(*) into n from public.options op where op.group_id = grp.id and op.id = any(chosen);
      if n = 0 then raise exception 'OPTION_REQUIRED:%', grp.name using errcode = 'P0001'; end if;
    end if;
    if grp.selection = 'single' and n > 1 then raise exception 'TOO_MANY_OPTIONS:%', grp.name using errcode = 'P0001'; end if;
    if grp.max_select is not null and n > grp.max_select then raise exception 'TOO_MANY_OPTIONS:%', grp.name using errcode = 'P0001'; end if;
  end loop;

  for o in
    select op.id, op.name, op.price_delta, g.name as group_name
    from public.options op join public.option_groups g on g.id = op.group_id
    where op.id = any(chosen) order by g.sort_order, op.sort_order
  loop
    unit := unit + o.price_delta;
    opts := opts || jsonb_build_object('option_id', o.id, 'group_name', o.group_name, 'option_name', o.name, 'price_delta', o.price_delta);
  end loop;

  return jsonb_build_object(
    'product_id', prod.id, 'product_name', prod.name, 'image', prod.image_path,
    'base_price', prod.base_price, 'unit_price', unit, 'options', opts,
    'snapshot', jsonb_build_object('slug', prod.slug, 'subtitle', prod.subtitle, 'theme', prod.theme));
end $$;

-- Quote a whole cart (used to re-sync the browser cart with server prices).
create or replace function public.quote_cart(p_items jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare it jsonb; line jsonb; lines jsonb := '[]'::jsonb; sub numeric(10,2) := 0; q int;
begin
  for it in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    q := greatest(1, least(50, coalesce((it->>'quantity')::int, 1)));
    begin
      line := public.price_line((it->>'product_id')::uuid,
        array(select jsonb_array_elements_text(coalesce(it->'option_ids', '[]'::jsonb))::uuid));
      line := line || jsonb_build_object('key', it->>'key', 'quantity', q, 'line_total', (line->>'unit_price')::numeric * q, 'ok', true);
      sub := sub + (line->>'unit_price')::numeric * q;
    exception when others then
      line := jsonb_build_object('key', it->>'key', 'ok', false, 'error', sqlerrm);
    end;
    lines := lines || line;
  end loop;
  return jsonb_build_object('lines', lines, 'subtotal', sub);
end $$;

-- ───────────────────────── place_order ─────────────────────────
create or replace function public.place_order(payload jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  st public.store_settings;
  pm public.payment_methods;
  v_name text := btrim(payload->'customer'->>'name');
  v_phone text := regexp_replace(coalesce(payload->'customer'->>'phone', ''), '[^0-9+]', '', 'g');
  v_fulfil public.fulfillment_type;
  v_slot timestamptz;
  v_address text := nullif(btrim(payload->>'address'), '');
  v_notes text := nullif(left(btrim(payload->>'notes'), 500), '');
  v_items jsonb := payload->'items';
  it jsonb; line jsonb; o jsonb;
  v_customer uuid; v_order uuid; v_item uuid;
  v_sub numeric(10,2) := 0; v_fee numeric(10,2) := 0; q int;
  v_year int; v_seq int; v_number text; v_token uuid;
  tz text;
begin
  select * into st from public.store_settings where id;
  tz := st.timezone;
  if not st.ordering_open then raise exception 'ORDERING_CLOSED' using errcode = 'P0001'; end if;

  if v_name is null or char_length(v_name) < 2 or char_length(v_name) > 80 then raise exception 'INVALID_NAME' using errcode = 'P0001'; end if;
  if v_phone !~ '^\+?[0-9]{7,15}$' then raise exception 'INVALID_PHONE' using errcode = 'P0001'; end if;

  begin v_fulfil := (payload->>'fulfillment')::public.fulfillment_type;
  exception when others then raise exception 'INVALID_FULFILLMENT' using errcode = 'P0001'; end;
  if v_fulfil = 'pickup' and not st.pickup_enabled then raise exception 'PICKUP_DISABLED' using errcode = 'P0001'; end if;
  if v_fulfil = 'delivery' and not st.delivery_enabled then raise exception 'DELIVERY_DISABLED' using errcode = 'P0001'; end if;
  if v_fulfil = 'delivery' and (v_address is null or char_length(v_address) < 6) then raise exception 'ADDRESS_REQUIRED' using errcode = 'P0001'; end if;

  select * into pm from public.payment_methods where slug = payload->>'payment_method' and active;
  if pm is null then raise exception 'INVALID_PAYMENT_METHOD' using errcode = 'P0001'; end if;

  if v_items is null or jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then raise exception 'EMPTY_CART' using errcode = 'P0001'; end if;
  if jsonb_array_length(v_items) > 30 then raise exception 'CART_TOO_LARGE' using errcode = 'P0001'; end if;

  begin v_slot := (payload->>'scheduled_for')::timestamptz;
  exception when others then raise exception 'INVALID_SLOT' using errcode = 'P0001'; end;
  -- serialise orders for the same slot so capacity cannot be exceeded
  perform pg_advisory_xact_lock(hashtext('nectar-slot'), extract(epoch from v_slot)::int);
  if not exists (select 1 from public.available_slots((v_slot at time zone tz)::date) s where s.slot = v_slot) then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  insert into public.customers (name, phone) values (v_name, v_phone)
    on conflict (phone) do update set name = excluded.name
    returning id into v_customer;

  v_year := extract(year from now() at time zone tz)::int;
  insert into public.order_counters (year, last) values (v_year, 1)
    on conflict (year) do update set last = public.order_counters.last + 1
    returning last into v_seq;
  v_number := format('NECTAR-%s-%s', v_year, lpad(v_seq::text, 4, '0'));

  insert into public.orders (number, customer_id, customer_name, customer_phone, fulfillment, scheduled_for,
      delivery_address, notes, payment_method_id, payment_method_name, subtotal, delivery_fee, total, currency, status)
    values (v_number, v_customer, v_name, v_phone, v_fulfil, v_slot, v_address, v_notes, pm.id, pm.name, 0, 0, 0, st.currency, 'pending')
    returning id, public_token into v_order, v_token;

  for it in select * from jsonb_array_elements(v_items) loop
    q := coalesce((it->>'quantity')::int, 0);
    if q < 1 or q > 50 then raise exception 'INVALID_QUANTITY' using errcode = 'P0001'; end if;
    line := public.price_line((it->>'product_id')::uuid,
      array(select jsonb_array_elements_text(coalesce(it->'option_ids', '[]'::jsonb))::uuid));
    insert into public.order_items (order_id, product_id, product_name, product_image, quantity, base_price, unit_price, line_total, snapshot)
      values (v_order, (line->>'product_id')::uuid, line->>'product_name', line->>'image', q,
              (line->>'base_price')::numeric, (line->>'unit_price')::numeric, (line->>'unit_price')::numeric * q,
              (line->'snapshot') || jsonb_build_object('options', line->'options'))
      returning id into v_item;
    for o in select * from jsonb_array_elements(line->'options') loop
      insert into public.order_item_options (order_item_id, option_id, group_name, option_name, price_delta)
        values (v_item, (o->>'option_id')::uuid, o->>'group_name', o->>'option_name', (o->>'price_delta')::numeric);
    end loop;
    v_sub := v_sub + (line->>'unit_price')::numeric * q;
  end loop;

  if v_fulfil = 'delivery' then
    if v_sub < st.delivery_min_order then raise exception 'DELIVERY_MINIMUM' using errcode = 'P0001'; end if;
    v_fee := st.delivery_fee;
  end if;
  update public.orders set subtotal = v_sub, delivery_fee = v_fee, total = v_sub + v_fee where id = v_order;

  return jsonb_build_object('number', v_number, 'token', v_token, 'total', v_sub + v_fee);
end $$;

-- Public, token-protected order lookup for the confirmation screen.
create or replace function public.get_public_order(p_number text, p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', o.number, 'status', o.status, 'customer_name', o.customer_name,
    'fulfillment', o.fulfillment, 'scheduled_for', o.scheduled_for, 'delivery_address', o.delivery_address,
    'payment_method', o.payment_method_name, 'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee,
    'total', o.total, 'currency', o.currency, 'created_at', o.created_at, 'notes', o.notes,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'name', i.product_name, 'image', i.product_image, 'quantity', i.quantity,
        'unit_price', i.unit_price, 'line_total', i.line_total, 'theme', i.snapshot->'theme',
        'options', (select coalesce(jsonb_agg(jsonb_build_object('group', x.group_name, 'name', x.option_name, 'price_delta', x.price_delta)), '[]'::jsonb)
                    from public.order_item_options x where x.order_item_id = i.id)) order by i.id)
      from public.order_items i where i.order_id = o.id), '[]'::jsonb))
  from public.orders o where o.number = p_number and o.public_token = p_token;
$$;

-- Function privileges: everything private by default, then expose the public API.
revoke all on function public.place_order(jsonb), public.get_public_order(text, uuid),
  public.available_slots(date), public.quote_cart(jsonb), public.price_line(uuid, uuid[]) from public;
grant execute on function public.place_order(jsonb), public.get_public_order(text, uuid),
  public.available_slots(date), public.quote_cart(jsonb) to anon, authenticated;
grant execute on function public.has_role(public.staff_role) to anon, authenticated;

-- Tables touched only through functions are not directly writable by API roles.
revoke insert, update, delete on public.customers, public.order_counters, public.order_items,
  public.order_item_options, public.order_events from anon, authenticated;
revoke insert, delete on public.orders from anon, authenticated;
revoke all on public.order_counters from anon, authenticated;

-- ───────────────────────── Storage ─────────────────────────
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
create policy "public reads media" on storage.objects for select using (bucket_id = 'media');
create policy "managers upload media" on storage.objects for insert with check (bucket_id = 'media' and public.has_role('manager'));
create policy "managers update media" on storage.objects for update using (bucket_id = 'media' and public.has_role('manager'));
create policy "managers delete media" on storage.objects for delete using (bucket_id = 'media' and public.has_role('manager'));
