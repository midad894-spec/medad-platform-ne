create table if not exists public.student_dashboard_settings (
  id boolean primary key default true check (id = true),
  section_order text[] not null default array['welcome','calendar','reviews','quizzes','stats','admin_leaderboard','points','tasks_projects','announcements_initiatives','courses_certificates']::text[],
  updated_at timestamptz not null default now()
);
insert into public.student_dashboard_settings (id)
values (true)
on conflict (id) do nothing;
alter table public.student_dashboard_settings enable row level security;
grant select on public.student_dashboard_settings to authenticated;
grant insert, update, delete on public.student_dashboard_settings to authenticated;
drop policy if exists "student dashboard settings readable by authenticated" on public.student_dashboard_settings;
create policy "student dashboard settings readable by authenticated"
on public.student_dashboard_settings for select to authenticated using (true);
drop policy if exists "root admins manage student dashboard settings" on public.student_dashboard_settings;
create policy "root admins manage student dashboard settings"
on public.student_dashboard_settings for all to authenticated
using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
