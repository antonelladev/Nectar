-- Start of a calendar day in the store's timezone (used for "today" dashboards).
create or replace function public.store_day_start(p_day date)
returns timestamptz language sql stable security definer set search_path = public as $$
  select (p_day::timestamp) at time zone (select timezone from public.store_settings where id);
$$;
grant execute on function public.store_day_start(date) to authenticated;
