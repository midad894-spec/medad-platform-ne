drop policy if exists "Admins upload homepage course covers" on storage.objects;
create policy "Course and initiative staff upload covers" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'homepage-course-covers'
  and (
    is_admin()
    or has_staff_permission('manage_courses')
    or has_staff_permission('manage_initiatives')
  )
);

drop policy if exists "Admins update homepage course covers" on storage.objects;
create policy "Course and initiative staff update covers" on storage.objects
for update to authenticated
using (
  bucket_id = 'homepage-course-covers'
  and (
    is_admin()
    or has_staff_permission('manage_courses')
    or has_staff_permission('manage_initiatives')
  )
)
with check (
  bucket_id = 'homepage-course-covers'
  and (
    is_admin()
    or has_staff_permission('manage_courses')
    or has_staff_permission('manage_initiatives')
  )
);

drop policy if exists "Admins delete homepage course covers" on storage.objects;
create policy "Course and initiative staff delete covers" on storage.objects
for delete to authenticated
using (
  bucket_id = 'homepage-course-covers'
  and (
    is_admin()
    or has_staff_permission('manage_courses')
    or has_staff_permission('manage_initiatives')
  )
);
