drop policy if exists "members read projects" on public.projects;

create policy "members read projects"
on public.projects
for select
to authenticated
using (
  owner_id = (select auth.uid())
  or exists (
    select 1
    from public.committee_members cm
    where cm.committee_id = projects.committee_id
      and cm.user_id = (select auth.uid())
  )
  or (select public.is_admin())
);
