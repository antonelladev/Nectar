-- Keep the signed-in customer's email on the order so the store can email them
-- (e.g. "your payment arrived"). Orders require an account, so auth.uid() is set.
alter table public.orders add column customer_email text;

create or replace function public.set_order_customer_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.customer_email := (select u.email from auth.users u where u.id = auth.uid());
  return new;
end $$;

create trigger orders_set_customer_email before insert on public.orders
  for each row execute function public.set_order_customer_email();

revoke execute on function public.set_order_customer_email() from public, anon, authenticated;
