-- NECTAR core schema: catalog, customization, content, schedules, orders, staff.
create extension if not exists pgcrypto;

-- ───────────────────────── Staff & roles ─────────────────────────
create type public.staff_role as enum ('staff', 'manager', 'owner');

create table public.staff_members (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role        public.staff_role not null default 'staff',
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create or replace function public.has_role(min_role public.staff_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.staff_members s
    where s.user_id = auth.uid() and s.active and s.role >= min_role
  );
$$;

-- ───────────────────────── Catalog ─────────────────────────
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  description text,
  sort_order  int not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.products (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name         text not null,
  subtitle     text,                       -- e.g. "Iced Matcha Latte"
  headline     text,
  description  text not null default '',
  long_description text,
  category_id  uuid references public.categories (id) on delete set null,
  base_price   numeric(10,2) not null check (base_price >= 0),
  image_path   text,
  theme        jsonb not null default '{}'::jsonb,
  ingredients  text[] not null default '{}',
  tags         text[] not null default '{}',
  is_featured  boolean not null default false,   -- appears in the hero
  is_customizable boolean not null default true,
  available    boolean not null default true,     -- temporarily sold out
  archived     boolean not null default false,
  sort_order   int not null default 0,
  calories     int,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint theme_is_object check (jsonb_typeof(theme) = 'object')
);
create index products_category_idx on public.products (category_id) where not archived;
create index products_featured_idx on public.products (sort_order) where is_featured and not archived;

create table public.product_extra_categories (
  product_id  uuid references public.products (id) on delete cascade,
  category_id uuid references public.categories (id) on delete cascade,
  primary key (product_id, category_id)
);

create table public.ingredients (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  image_path text,                -- transparent particle image
  created_at timestamptz not null default now()
);

-- ───────────────────────── Customization ─────────────────────────
create type public.selection_type as enum ('single', 'multiple');

create table public.option_groups (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  description text,
  selection   public.selection_type not null default 'single',
  required    boolean not null default false,
  max_select  int check (max_select is null or max_select > 0),
  sort_order  int not null default 0,
  active      boolean not null default true
);

create table public.options (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.option_groups (id) on delete cascade,
  slug        text not null,
  name        text not null,
  price_delta numeric(10,2) not null default 0,
  is_default  boolean not null default false,
  available   boolean not null default true,
  layer_image text,          -- transparent layer for the live preview
  layer_kind  text,          -- 'topping' | 'cream' | 'particles' | 'size' ...
  meta        jsonb not null default '{}'::jsonb,  -- e.g. {"scale":0.88} for sizes
  sort_order  int not null default 0,
  unique (group_id, slug)
);
create index options_group_idx on public.options (group_id, sort_order);

-- Which groups a product offers, and optional per-product exclusions.
create table public.product_option_groups (
  product_id uuid references public.products (id) on delete cascade,
  group_id   uuid references public.option_groups (id) on delete cascade,
  sort_order int not null default 0,
  primary key (product_id, group_id)
);
create table public.product_excluded_options (
  product_id uuid references public.products (id) on delete cascade,
  option_id  uuid references public.options (id) on delete cascade,
  primary key (product_id, option_id)
);

-- ───────────────────────── Content & settings ─────────────────────────
create table public.content_blocks (
  key        text primary key,            -- e.g. 'home.hero', 'story.philosophy'
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.store_settings (
  id          boolean primary key default true check (id),   -- singleton row
  brand_name  text not null default 'NECTAR',
  tagline     text not null default 'Every sip, a new experience.',
  currency    text not null default 'USD',
  locale      text not null default 'en-US',
  timezone    text not null default 'America/La_Paz',
  contact     jsonb not null default '{}'::jsonb,
  social      jsonb not null default '{}'::jsonb,
  pickup_enabled   boolean not null default true,
  delivery_enabled boolean not null default false,
  delivery_fee     numeric(10,2) not null default 0,
  delivery_min_order numeric(10,2) not null default 0,
  delivery_notes   text,
  ordering_open    boolean not null default true,
  logo_path   text,
  updated_at  timestamptz not null default now()
);

create table public.payment_methods (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  instructions text,
  active      boolean not null default true,
  sort_order  int not null default 0
);

create table public.promotions (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text,
  image_path  text,
  cta_label   text,
  cta_href    text,
  starts_at   timestamptz,
  ends_at     timestamptz,
  active      boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

-- ───────────────────────── Schedules ─────────────────────────
create table public.business_hours (
  weekday       smallint primary key check (weekday between 0 and 6),  -- 0 = Sunday
  is_open       boolean not null default true,
  opens_at      time not null default '08:00',
  closes_at     time not null default '20:00',
  check (closes_at > opens_at)
);

create table public.schedule_config (
  id                 boolean primary key default true check (id),
  slot_minutes       int not null default 15 check (slot_minutes between 5 and 120),
  lead_minutes       int not null default 20 check (lead_minutes >= 0),
  capacity_per_slot  int not null default 6 check (capacity_per_slot > 0),
  days_ahead         int not null default 6 check (days_ahead between 0 and 30)
);

create table public.blocked_slots (
  id         uuid primary key default gen_random_uuid(),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  reason     text,
  check (ends_at > starts_at)
);

-- ───────────────────────── Customers & orders ─────────────────────────
create table public.customers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text not null unique,
  created_at timestamptz not null default now()
);

create type public.order_status as enum ('pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled');
create type public.fulfillment_type as enum ('pickup', 'delivery');

create table public.order_counters (
  year  int primary key,
  last  int not null default 0
);

create table public.orders (
  id            uuid primary key default gen_random_uuid(),
  number        text not null unique,
  public_token  uuid not null default gen_random_uuid(),
  customer_id   uuid not null references public.customers (id),
  customer_name text not null,
  customer_phone text not null,
  fulfillment   public.fulfillment_type not null,
  scheduled_for timestamptz not null,
  delivery_address text,
  notes         text,
  payment_method_id uuid references public.payment_methods (id),
  payment_method_name text not null,
  status        public.order_status not null default 'pending',
  subtotal      numeric(10,2) not null,
  delivery_fee  numeric(10,2) not null default 0,
  total         numeric(10,2) not null,
  currency      text not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (status, scheduled_for);
create index orders_slot_idx on public.orders (scheduled_for) where status <> 'cancelled';

create table public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  product_id  uuid references public.products (id) on delete set null,
  product_name text not null,
  product_image text,
  quantity    int not null check (quantity between 1 and 50),
  base_price  numeric(10,2) not null,
  unit_price  numeric(10,2) not null,
  line_total  numeric(10,2) not null,
  snapshot    jsonb not null           -- full product + theme snapshot at purchase time
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_item_options (
  id            uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  option_id     uuid references public.options (id) on delete set null,
  group_name    text not null,
  option_name   text not null,
  price_delta   numeric(10,2) not null
);
create index order_item_options_item_idx on public.order_item_options (order_item_id);

create table public.order_events (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  status     public.order_status not null,
  note       text,
  actor      uuid references auth.users (id),
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

-- ───────────────────────── updated_at triggers ─────────────────────────
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.store_settings for each row execute function public.touch_updated_at();
create trigger content_touch before update on public.content_blocks for each row execute function public.touch_updated_at();

-- Log every status change.
create or replace function public.log_order_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_events (order_id, status, actor) values (new.id, new.status, auth.uid());
  end if;
  return new;
end $$;
create trigger orders_status_log after insert or update of status on public.orders
  for each row execute function public.log_order_status();
