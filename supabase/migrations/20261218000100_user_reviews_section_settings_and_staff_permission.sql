create table if not exists public.user_reviews_settings (
  id boolean primary key default true check (id = true),
  section_eyebrow text not null default 'أَثَرٌ نَسْعَدُ بِهِ',
  section_title text not null default 'ماذا يقول روّاد مِداد؟',
  section_description text not null default 'كلماتٌ نعتز بها، وتجاربُ تلهمنا لمواصلة البناء.',
  helper_text text not null default 'اضغط على الشريط لإيقاف الحركة، واضغط خارجه لاستئنافها.',
  is_enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint user_reviews_settings_text_lengths check (
    char_length(section_eyebrow) between 1 and 100 and
    char_length(section_title) between 1 and 180 and
    char_length(section_description) between 1 and 500 and
    char_length(helper_text) between 1 and 240
  )
);
insert into public.user_reviews_settings (id) values (true) on conflict (id) do nothing;
alter table public.user_reviews_settings enable row level security;
grant select on public.user_reviews_settings to anon, authenticated;
grant insert, update, delete on public.user_reviews_settings to authenticated;
drop policy if exists "Public can read review section settings" on public.user_reviews_settings;
create policy "Public can read review section settings"
 on public.user_reviews_settings for select to anon, authenticated using (true);
drop policy if exists "Staff manage review section settings" on public.user_reviews_settings;
create policy "Staff manage review section settings"
 on public.user_reviews_settings for all to authenticated
 using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin') or (select has_staff_permission('manage_reviews')))
 with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin') or (select has_staff_permission('manage_reviews')));
alter table public.staff_permissions drop constraint if exists staff_permissions_permission_key_check;
alter table public.staff_permissions add constraint staff_permissions_permission_key_check
 check (permission_key = any (array['manage_students','manage_enrollments','manage_certificates','manage_courses','manage_operations','manage_initiatives','manage_announcements','manage_notifications','manage_support','manage_reviews','view_reports']::text[]));
