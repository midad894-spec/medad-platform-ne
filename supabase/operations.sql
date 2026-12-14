-- مِداد: جداول مساحة العمل التشغيلية
-- أُنشئت هذه الجداول على مشروع Supabase المتصل مع تفعيل RLS.
-- آمن لإعادة التنفيذ؛ لا يحذف بيانات أو جداول قائمة.

create table if not exists public.committees (
 id uuid primary key default gen_random_uuid(), name text not null,
 description text not null default '', is_active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.committee_members (
 id uuid primary key default gen_random_uuid(),
 committee_id uuid not null references public.committees(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 member_role text not null default 'member', created_at timestamptz not null default now(),
 unique(committee_id,user_id)
);
create table if not exists public.tasks (
 id uuid primary key default gen_random_uuid(), title text not null,
 description text not null default '', committee_id uuid references public.committees(id) on delete set null,
 assigned_to uuid references public.profiles(id) on delete set null, due_date date,
 status text not null default 'open' check(status in ('open','in_progress','done','cancelled')),
 priority text not null default 'normal' check(priority in ('low','normal','high','urgent')),
 created_by uuid references public.profiles(id), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.events (
 id uuid primary key default gen_random_uuid(), title text not null,
 description text not null default '', starts_at timestamptz not null, ends_at timestamptz,
 visibility text not null default 'public' check(visibility in ('public','members','private')),
 created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
create table if not exists public.points_ledger (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 points integer not null check(points > 0), reason text not null, reference_type text, reference_id uuid,
 created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
create table if not exists public.library_resources (
 id uuid primary key default gen_random_uuid(), title text not null, description text not null default '',
 resource_type text not null default 'link' check(resource_type in ('book','document','audio','video','link')),
 file_url text, external_url text, is_published boolean not null default false,
 created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
alter table public.committees enable row level security;
alter table public.committee_members enable row level security;
alter table public.tasks enable row level security;
alter table public.events enable row level security;
alter table public.points_ledger enable row level security;
alter table public.library_resources enable row level security;
drop policy if exists "admin manages committees" on public.committees;
create policy "admin manages committees" on public.committees for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "admin manages committee members" on public.committee_members;
create policy "admin manages committee members" on public.committee_members for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "members see own committee membership" on public.committee_members;
create policy "members see own committee membership" on public.committee_members for select to authenticated using(user_id=(select auth.uid()) or public.is_admin());
drop policy if exists "admin manages tasks" on public.tasks;
create policy "admin manages tasks" on public.tasks for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "assignees read own tasks" on public.tasks;
create policy "assignees read own tasks" on public.tasks for select to authenticated using(assigned_to=(select auth.uid()) or public.is_admin());
drop policy if exists "admin manages events" on public.events;
create policy "admin manages events" on public.events for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "members read visible events" on public.events;
create policy "members read visible events" on public.events for select to anon,authenticated using(visibility='public' or (visibility='members' and (select auth.uid()) is not null) or public.is_admin());
drop policy if exists "admin manages points ledger" on public.points_ledger;
create policy "admin manages points ledger" on public.points_ledger for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "members read own points" on public.points_ledger;
create policy "members read own points" on public.points_ledger for select to authenticated using(user_id=(select auth.uid()) or public.is_admin());
drop policy if exists "admin manages library" on public.library_resources;
create policy "admin manages library" on public.library_resources for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "read published library" on public.library_resources;
create policy "read published library" on public.library_resources for select to anon,authenticated using(is_published or public.is_admin());
create index if not exists committee_members_user_idx on public.committee_members(user_id);
create index if not exists tasks_assigned_idx on public.tasks(assigned_to,status,due_date);
create index if not exists events_starts_idx on public.events(starts_at);
create index if not exists points_ledger_user_idx on public.points_ledger(user_id,created_at desc);
create index if not exists library_resources_published_idx on public.library_resources(is_published,created_at desc);

-- Allow an authenticated assignee to complete only their own task.
create or replace function public.complete_my_task(p_task_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is null then raise exception 'authentication required'; end if;
 update public.tasks set status='done',updated_at=now()
 where id=p_task_id and assigned_to=auth.uid() and status in ('open','in_progress');
 if not found then raise exception 'task unavailable or already completed'; end if;
end; $$;
revoke all on function public.complete_my_task(uuid) from public;
grant execute on function public.complete_my_task(uuid) to authenticated;

-- Additional catalog metadata for structured educational programs.
alter table public.courses add column if not exists category text not null default 'عام';
alter table public.courses add column if not exists duration_label text not null default '';
alter table public.courses add column if not exists program_type text not null default 'course';
alter table public.courses add column if not exists featured boolean not null default false;
alter table public.courses add column if not exists enrollment_open boolean not null default true;
create index if not exists courses_category_published_idx on public.courses(category,published,created_at desc);

-- Public support: frequently asked questions and contact inbox.
create table if not exists public.faqs (
 id uuid primary key default gen_random_uuid(), question text not null, answer text not null,
 sort_order integer not null default 0, is_published boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.contact_messages (
 id uuid primary key default gen_random_uuid(), name text not null, email text not null,
 subject text not null default '', message text not null,
 status text not null default 'open' check(status in ('open','replied','closed')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.faqs enable row level security;
alter table public.contact_messages enable row level security;
drop policy if exists "admin manages faqs" on public.faqs;
create policy "admin manages faqs" on public.faqs for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "read published faqs" on public.faqs;
create policy "read published faqs" on public.faqs for select to anon,authenticated using(is_published or public.is_admin());
drop policy if exists "anyone can send contact message" on public.contact_messages;
create policy "anyone can send contact message" on public.contact_messages for insert to anon,authenticated with check(char_length(name) between 2 and 100 and char_length(email) between 5 and 254 and char_length(message) between 10 and 5000);
drop policy if exists "admin reads contact messages" on public.contact_messages;
create policy "admin reads contact messages" on public.contact_messages for select to authenticated using(public.is_admin());
drop policy if exists "admin updates contact messages" on public.contact_messages;
create policy "admin updates contact messages" on public.contact_messages for update to authenticated using(public.is_admin()) with check(public.is_admin());
create index if not exists faqs_public_sort_idx on public.faqs(is_published,sort_order);
create index if not exists contact_messages_status_idx on public.contact_messages(status,created_at desc);

-- Explicit Data API grants (RLS policies remain the row-level gate).
grant select,insert,update,delete on public.committees,public.committee_members,public.tasks,public.events,public.points_ledger,public.library_resources to authenticated;
grant select on public.events,public.library_resources to anon;
grant select,insert,update,delete on public.faqs to authenticated;
grant select on public.faqs to anon;
grant insert on public.contact_messages to anon,authenticated;
grant select,update on public.contact_messages to authenticated;

-- Multiple external learning sources per lesson.
create table if not exists public.lesson_resources (
 id uuid primary key default gen_random_uuid(),
 lesson_id uuid not null references public.lessons(id) on delete cascade,
 title text not null,
 provider text not null default 'website' check(provider in ('youtube','telegram','soundcloud','website','file')),
 url text not null,
 sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
alter table public.lesson_resources enable row level security;
drop policy if exists "admin manages lesson resources" on public.lesson_resources;
create policy "admin manages lesson resources" on public.lesson_resources for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "students read accessible lesson resources" on public.lesson_resources;
create policy "students read accessible lesson resources" on public.lesson_resources for select to authenticated using(
 public.is_admin() or exists (
  select 1 from public.lessons l
  where l.id=lesson_resources.lesson_id and (
   l.is_preview or exists(select 1 from public.enrollments e where e.course_id=l.course_id and e.user_id=(select auth.uid()) and e.status in ('active','completed'))
  )
 )
);
grant select,insert,update,delete on public.lesson_resources to authenticated;
create index if not exists lesson_resources_order_idx on public.lesson_resources(lesson_id,sort_order);
