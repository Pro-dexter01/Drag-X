revoke execute on function public.expire_access_keys() from public, anon, authenticated;
grant execute on function public.expire_access_keys() to service_role;
