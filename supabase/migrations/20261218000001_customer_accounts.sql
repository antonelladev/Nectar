-- Customer accounts (email + password through Supabase Auth).
-- A signed-in customer sees only their own profile, orders and order items.
-- Guest checkout keeps working: customers.user_id stays null until the account orders.

alter table public.customers add column user_id uuid unique references auth.users (id) on delete set null;
alter table public.customers add column email text;

create policy "customers read own profile" on public.customers
  for select using (user_id = auth.uid());

create policy "customers read own orders" on public.orders
  for select using (exists (
    select 1 from public.customers c where c.id = orders.customer_id and c.user_id = auth.uid()
  ));

create policy "customers read own order items" on public.order_items
  for select using (exists (
    select 1 from public.orders o join public.customers c on c.id = o.customer_id
    where o.id = order_items.order_id and c.user_id = auth.uid()
  ));

-- When a signed-in customer places an order, link their customer row to the account (once).
create or replace function public.link_order_customer()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    update public.customers set user_id = auth.uid()
      where id = new.customer_id and user_id is null
        and not exists (select 1 from public.customers x where x.user_id = auth.uid());
  end if;
  return new;
end $$;

create trigger orders_link_customer after insert on public.orders
  for each row execute function public.link_order_customer();
