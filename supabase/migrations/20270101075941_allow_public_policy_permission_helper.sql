-- Public catalogue RLS policies call this invoker helper. It returns false
-- for anon because auth.uid() is NULL; no staff_permissions rows are exposed.
grant execute on function public.has_staff_permission(text) to anon;