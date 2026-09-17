revoke execute on function public.redeem_access_key(text, text, text) from public, anon, authenticated;
grant execute on function public.redeem_access_key(text, text, text) to service_role;
