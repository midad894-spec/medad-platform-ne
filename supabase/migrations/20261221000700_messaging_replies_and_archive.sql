alter table public.contact_messages
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists admin_reply text,
  add column if not exists replied_at timestamptz,
  add column if not exists admin_hidden_at timestamptz;

alter table public.notifications
  add column if not exists admin_hidden_at timestamptz;

grant select, insert, update, delete on public.notifications to authenticated;
grant select, update on public.contact_messages to authenticated;

drop policy if exists "Users read own contact messages" on public.contact_messages;
create policy "Users read own contact messages"
on public.contact_messages for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users update own contact messages" on public.contact_messages;
create policy "Users update own contact messages"
on public.contact_messages for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Staff manage support messages" on public.contact_messages;
create policy "Staff manage support messages"
on public.contact_messages for all to authenticated
using (
  exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
  or (select public.has_staff_permission('manage_support'))
)
with check (
  exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
  or (select public.has_staff_permission('manage_support'))
);

drop policy if exists "Staff manage notifications" on public.notifications;
create policy "Staff manage notifications"
on public.notifications for all to authenticated
using (
  exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
  or (select public.has_staff_permission('manage_notifications'))
)
with check (
  exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
  or (select public.has_staff_permission('manage_notifications'))
);
