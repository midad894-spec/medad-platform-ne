drop policy if exists "course calendar managed by course staff" on public.events;
create policy "course calendar managed by course staff" on public.events
for all to authenticated
using (
  course_id is not null
  and (is_admin() or has_staff_permission('manage_courses'))
)
with check (
  course_id is not null
  and (is_admin() or has_staff_permission('manage_courses'))
);

drop policy if exists "initiative calendar managed by initiative staff" on public.events;
create policy "initiative calendar managed by initiative staff" on public.events
for all to authenticated
using (
  initiative_id is not null
  and (is_admin() or has_staff_permission('manage_initiatives'))
)
with check (
  initiative_id is not null
  and (is_admin() or has_staff_permission('manage_initiatives'))
);
