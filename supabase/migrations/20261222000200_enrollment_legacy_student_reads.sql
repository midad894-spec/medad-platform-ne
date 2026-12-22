drop policy if exists "قراءة التسجيلات الخاصة" on public.enrollments;
create policy "قراءة التسجيلات الخاصة"
on public.enrollments
for select
to authenticated
using (user_id = auth.uid() or student_id = auth.uid() or is_admin());