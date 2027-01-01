-- Restore public catalogue SELECT privileges while keeping row access governed by RLS.
grant select on table public.courses to anon;
grant select on table public.initiatives to anon;
-- The public course visibility policy checks enrollment membership in an EXISTS
-- subquery. RLS still prevents anon from seeing any enrollment rows.
grant select on table public.enrollments to anon;