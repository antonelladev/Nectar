-- Remember the language the customer used on the site (es / en) so emails sent later
-- (e.g. "your payment arrived") are written in it. The site stores it on the account
-- (user metadata "lang") when the order is placed; default Spanish.
alter table public.orders add column if not exists customer_lang text not null default 'es'
  check (customer_lang in ('es', 'en'));

create or replace function public.set_order_customer_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select u.email, case when u.raw_user_meta_data->>'lang' = 'en' then 'en' else 'es' end
    into new.customer_email, new.customer_lang
    from auth.users u where u.id = auth.uid();
  new.customer_lang := coalesce(new.customer_lang, 'es');
  return new;
end $$;

revoke execute on function public.set_order_customer_email() from public, anon, authenticated;
