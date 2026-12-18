-- Orders now require a signed-in customer account.
-- Anonymous visitors can still browse, quote a bag and see pickup times, but only
-- the "authenticated" role may call place_order. The app enforces the same rule.
revoke execute on function public.place_order(jsonb) from anon;
