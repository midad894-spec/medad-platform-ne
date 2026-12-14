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

-- Projects and weekly challenges with member progress and one-time points rewards.
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(), title text not null, description text not null default '',
 committee_id uuid references public.committees(id) on delete set null,
 status text not null default 'planned' check(status in ('planned','active','paused','completed')),
 starts_on date, ends_on date, owner_id uuid references public.profiles(id) on delete set null,
 created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
create table if not exists public.weekly_challenges (
 id uuid primary key default gen_random_uuid(), title text not null, description text not null default '',
 starts_on date not null, ends_on date not null, goal_type text not null default 'count',
 goal_value integer not null default 1 check(goal_value>0), points integer not null default 0 check(points>=0),
 is_published boolean not null default false, created_by uuid references public.profiles(id),
 created_at timestamptz not null default now(), check(ends_on>=starts_on)
);
create table if not exists public.challenge_participations (
 id uuid primary key default gen_random_uuid(),
 challenge_id uuid not null references public.weekly_challenges(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 progress integer not null default 0 check(progress>=0),
 status text not null default 'active' check(status in ('active','completed')),
 joined_at timestamptz not null default now(), completed_at timestamptz,
 unique(challenge_id,user_id)
);
alter table public.projects enable row level security;
alter table public.weekly_challenges enable row level security;
alter table public.challenge_participations enable row level security;
drop policy if exists "admin manages projects" on public.projects;
create policy "admin manages projects" on public.projects for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "members read projects" on public.projects;
create policy "members read projects" on public.projects for select to authenticated using(public.is_admin() or owner_id=(select auth.uid()));
drop policy if exists "admin manages challenges" on public.weekly_challenges;
create policy "admin manages challenges" on public.weekly_challenges for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "read published challenges" on public.weekly_challenges;
create policy "read published challenges" on public.weekly_challenges for select to anon,authenticated using(is_published);
drop policy if exists "admin manages challenge participations" on public.challenge_participations;
create policy "admin manages challenge participations" on public.challenge_participations for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "members read own challenge participations" on public.challenge_participations;
create policy "members read own challenge participations" on public.challenge_participations for select to authenticated using(user_id=(select auth.uid()) or public.is_admin());
grant select,insert,update,delete on public.projects,public.weekly_challenges,public.challenge_participations to authenticated;
grant select on public.weekly_challenges to anon;
create index if not exists projects_committee_status_idx on public.projects(committee_id,status);
create index if not exists weekly_challenges_dates_idx on public.weekly_challenges(is_published,starts_on,ends_on);
create index if not exists challenge_participations_user_idx on public.challenge_participations(user_id,status);
create unique index if not exists points_weekly_challenge_once_idx on public.points_ledger(user_id,reference_type,reference_id) where reference_type='weekly_challenge';
create or replace function public.update_challenge_progress(p_challenge_id uuid,p_progress integer)
returns void language plpgsql security definer set search_path=public as $$
declare v_goal integer; v_points integer; v_title text;
begin
 if auth.uid() is null then raise exception 'authentication required'; end if;
 if p_progress<0 then raise exception 'invalid progress'; end if;
 select goal_value,points,title into v_goal,v_points,v_title from public.weekly_challenges where id=p_challenge_id and is_published=true;
 if not found then raise exception 'challenge unavailable'; end if;
 if p_progress>v_goal then raise exception 'progress exceeds goal'; end if;
 insert into public.challenge_participations(challenge_id,user_id,progress,status,completed_at)
 values(p_challenge_id,auth.uid(),p_progress,case when p_progress>=v_goal then 'completed' else 'active' end,case when p_progress>=v_goal then now() else null end)
 on conflict(challenge_id,user_id) do update set progress=excluded.progress,status=excluded.status,completed_at=case when excluded.status='completed' then coalesce(challenge_participations.completed_at,now()) else null end;
 if p_progress>=v_goal and v_points>0 then
  insert into public.points_ledger(user_id,points,reason,reference_type,reference_id)
  values(auth.uid(),v_points,'إتمام تحدي: '||v_title,'weekly_challenge',p_challenge_id)
  on conflict(user_id,reference_type,reference_id) where reference_type='weekly_challenge' do nothing;
 end if;
end; $$;
revoke all on function public.update_challenge_progress(uuid,integer) from public;
grant execute on function public.update_challenge_progress(uuid,integer) to authenticated;

-- Admin-only leaderboard; the view runs with caller RLS so only admins see all members.
create or replace view public.admin_points_leaderboard with (security_invoker=true) as
select p.user_id,coalesce(pr.full_name,'عضو مِداد') as full_name,
       sum(p.points)::bigint as total_points,count(*)::bigint as awards_count
from public.points_ledger p join public.profiles pr on pr.id=p.user_id
group by p.user_id,pr.full_name;
grant select on public.admin_points_leaderboard to authenticated;

-- Optional committee-specific calendar entries.
alter table public.events add column if not exists committee_id uuid references public.committees(id) on delete set null;
create index if not exists events_committee_starts_idx on public.events(committee_id,starts_at);

 
-- Personal and broadcast notifications with per-member read receipts.
-- All notification content is private to authenticated members and administrators.
create table if not exists public.notifications (
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid references public.profiles(id) on delete cascade,
 title text not null check(char_length(title) between 2 and 180),
 body text not null check(char_length(body) between 1 and 5000),
 href text,
 kind text not null default 'general' check(kind in ('general','course','certificate','task','initiative','system')),
 is_published boolean not null default false,
 created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 constraint notifications_href_internal check(href is null or (left(href,1)='/' and left(href,2)<>'//'))
);
create table if not exists public.notification_reads (
 notification_id uuid not null references public.notifications(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 read_at timestamptz not null default now(),
 primary key(notification_id,user_id)
);
alter table public.notifications enable row level security;
alter table public.notification_reads enable row level security;
drop policy if exists "admin manages notifications" on public.notifications;
create policy "admin manages notifications" on public.notifications for all to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "members read their notifications" on public.notifications;
create policy "members read their notifications" on public.notifications for select to authenticated using(is_published and (recipient_id is null or recipient_id=(select auth.uid())));
drop policy if exists "members read own notification receipts" on public.notification_reads;
create policy "members read own notification receipts" on public.notification_reads for select to authenticated using(user_id=(select auth.uid()) or public.is_admin());
drop policy if exists "members create own notification receipts" on public.notification_reads;
create policy "members create own notification receipts" on public.notification_reads for insert to authenticated with check(user_id=(select auth.uid()));
drop policy if exists "members update own notification receipts" on public.notification_reads;
create policy "members update own notification receipts" on public.notification_reads for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
grant select,insert,update,delete on public.notifications to authenticated;
grant select,insert,update on public.notification_reads to authenticated;
create index if not exists notifications_audience_created_idx on public.notifications(is_published,recipient_id,created_at desc);
create index if not exists notification_reads_user_read_idx on public.notification_reads(user_id,read_at desc);


-- Granular staff permissions. Members retain role='member'; these grants never confer root admin.
grant select on public.profiles to authenticated;
create table if not exists public.staff_permissions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 permission_key text not null check(permission_key in (
  'manage_students','manage_enrollments','manage_certificates','manage_operations',
  'manage_initiatives','manage_announcements','manage_notifications','manage_support','view_reports'
 )),
 granted_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 unique(user_id,permission_key)
);
create index if not exists staff_permissions_user_idx on public.staff_permissions(user_id);
create index if not exists staff_permissions_granted_by_idx on public.staff_permissions(granted_by);
alter table public.staff_permissions enable row level security;
grant select,insert,update,delete on public.staff_permissions to authenticated;
drop policy if exists "staff permissions own or admin read" on public.staff_permissions;
create policy "staff permissions own or admin read" on public.staff_permissions
 for select to authenticated using(user_id=(select auth.uid()) or (select public.is_admin()));
drop policy if exists "staff permissions admin insert" on public.staff_permissions;
create policy "staff permissions admin insert" on public.staff_permissions
 for insert to authenticated with check((select public.is_admin()) and (select role from public.profiles where id=user_id)='member');
drop policy if exists "staff permissions admin update" on public.staff_permissions;
create policy "staff permissions admin update" on public.staff_permissions
 for update to authenticated using((select public.is_admin()))
 with check((select public.is_admin()) and (select role from public.profiles where id=user_id)='member');
drop policy if exists "staff permissions admin delete" on public.staff_permissions;
create policy "staff permissions admin delete" on public.staff_permissions
 for delete to authenticated using((select public.is_admin()));

create table if not exists public.staff_permission_audit (
 id bigint generated always as identity primary key,
 user_id uuid not null references public.profiles(id) on delete cascade,
 permission_key text not null,
 action text not null check(action in ('granted','revoked')),
 changed_by uuid references public.profiles(id) on delete set null,
 changed_at timestamptz not null default now()
);
create index if not exists staff_permission_audit_user_idx on public.staff_permission_audit(user_id,changed_at desc);
create index if not exists staff_permission_audit_changed_by_idx on public.staff_permission_audit(changed_by);
alter table public.staff_permission_audit enable row level security;
grant select,insert on public.staff_permission_audit to authenticated;
drop policy if exists "staff permission audit admin read" on public.staff_permission_audit;
create policy "staff permission audit admin read" on public.staff_permission_audit
 for select to authenticated using((select public.is_admin()));
drop policy if exists "staff permission audit admin insert" on public.staff_permission_audit;
create policy "staff permission audit admin insert" on public.staff_permission_audit
 for insert to authenticated with check((select public.is_admin()));

create or replace function public.log_staff_permission_change()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
 if tg_op='INSERT' then
  insert into public.staff_permission_audit(user_id,permission_key,action,changed_by)
  values(new.user_id,new.permission_key,'granted',new.granted_by);
  return new;
 elsif tg_op='DELETE' then
  insert into public.staff_permission_audit(user_id,permission_key,action,changed_by)
  values(old.user_id,old.permission_key,'revoked',auth.uid());
  return old;
 end if;
 return null;
end;
$$;
drop trigger if exists staff_permission_audit_trigger on public.staff_permissions;
create trigger staff_permission_audit_trigger after insert or delete on public.staff_permissions
 for each row execute function public.log_staff_permission_change();

create or replace function public.set_staff_permissions(target_user uuid,permission_keys text[])
returns void language plpgsql security invoker set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'not authorized' using errcode='42501'; end if;
 if target_user=auth.uid() or not exists(select 1 from public.profiles where id=target_user and role='member') then
  raise exception 'target must be another member account' using errcode='22023';
 end if;
 if exists(select 1 from unnest(coalesce(permission_keys,array[]::text[])) as p where p not in (
  'manage_students','manage_enrollments','manage_certificates','manage_operations',
  'manage_initiatives','manage_announcements','manage_notifications','manage_support','view_reports'
 )) then raise exception 'invalid permission key' using errcode='22023'; end if;
 delete from public.staff_permissions where user_id=target_user;
 insert into public.staff_permissions(user_id,permission_key,granted_by)
 select target_user,p,auth.uid() from (select distinct unnest(coalesce(permission_keys,array[]::text[])) as p) selected;
end;
$$;
revoke all on function public.set_staff_permissions(uuid,text[]) from public,anon;
grant execute on function public.set_staff_permissions(uuid,text[]) to authenticated;


-- Permission-aware RLS for delegated staff. This helper is SECURITY INVOKER:
-- it can only see the current user's own staff_permissions rows under that table's RLS.
create or replace function public.has_staff_permission(required_permission text)
returns boolean language sql stable security invoker set search_path=public as $$
 select auth.uid() is not null and exists(
  select 1 from public.staff_permissions sp
  where sp.user_id=(select auth.uid()) and sp.permission_key=required_permission
 );
$$;
revoke all on function public.has_staff_permission(text) from public,anon;
grant execute on function public.has_staff_permission(text) to authenticated;

-- Data API grants are paired with RLS; the grants alone do not expose rows.
grant select on public.profiles,public.courses,public.enrollments,public.certificates,
 public.certificate_templates,public.initiatives,public.initiative_participations,
 public.announcements,public.tasks,public.projects,public.events,public.points_ledger,
 public.weekly_challenges,public.challenge_participations,public.committees,public.committee_members
 to authenticated;
grant select,insert,update,delete on public.courses,public.certificates,public.certificate_templates,
 public.initiatives,public.announcements to authenticated;
grant select on public.initiative_participations to authenticated;
grant select,update on public.contact_messages to authenticated;

drop policy if exists "staff can read profiles for assigned modules" on public.profiles;
create policy "staff can read profiles for assigned modules" on public.profiles for select to authenticated
using(public.has_staff_permission('manage_students') or public.has_staff_permission('manage_enrollments')
 or public.has_staff_permission('manage_certificates') or public.has_staff_permission('manage_operations')
 or public.has_staff_permission('manage_notifications') or public.has_staff_permission('view_reports'));
drop policy if exists "staff can read course catalogue for admin modules" on public.courses;
create policy "staff can read course catalogue for admin modules" on public.courses for select to authenticated
using(public.has_staff_permission('manage_enrollments') or public.has_staff_permission('manage_certificates')
 or public.has_staff_permission('view_reports'));

drop policy if exists "staff manages enrollments" on public.enrollments;
create policy "staff manages enrollments" on public.enrollments for all to authenticated
using(public.has_staff_permission('manage_enrollments')) with check(public.has_staff_permission('manage_enrollments'));
drop policy if exists "staff reports read enrollments" on public.enrollments;
create policy "staff reports read enrollments" on public.enrollments for select to authenticated
using(public.has_staff_permission('view_reports'));
drop policy if exists "staff manages certificates" on public.certificates;
create policy "staff manages certificates" on public.certificates for all to authenticated
using(public.has_staff_permission('manage_certificates')) with check(public.has_staff_permission('manage_certificates'));
drop policy if exists "staff reports read certificates" on public.certificates;
create policy "staff reports read certificates" on public.certificates for select to authenticated
using(public.has_staff_permission('view_reports'));
drop policy if exists "staff manages certificate templates" on public.certificate_templates;
create policy "staff manages certificate templates" on public.certificate_templates for all to authenticated
using(public.has_staff_permission('manage_certificates')) with check(public.has_staff_permission('manage_certificates'));

drop policy if exists "staff manages initiatives" on public.initiatives;
create policy "staff manages initiatives" on public.initiatives for all to authenticated
using(public.has_staff_permission('manage_initiatives')) with check(public.has_staff_permission('manage_initiatives'));
drop policy if exists "staff reads initiative participation counts" on public.initiative_participations;
create policy "staff reads initiative participation counts" on public.initiative_participations for select to authenticated
using(public.has_staff_permission('manage_initiatives') or public.has_staff_permission('view_reports'));
drop policy if exists "staff manages announcements" on public.announcements;
create policy "staff manages announcements" on public.announcements for all to authenticated
using(public.has_staff_permission('manage_announcements')) with check(public.has_staff_permission('manage_announcements'));

drop policy if exists "staff manages faqs" on public.faqs;
create policy "staff manages faqs" on public.faqs for all to authenticated
using(public.has_staff_permission('manage_support')) with check(public.has_staff_permission('manage_support'));
drop policy if exists "staff reads contact messages" on public.contact_messages;
create policy "staff reads contact messages" on public.contact_messages for select to authenticated
using(public.has_staff_permission('manage_support'));
drop policy if exists "staff updates contact messages" on public.contact_messages;
create policy "staff updates contact messages" on public.contact_messages for update to authenticated
using(public.has_staff_permission('manage_support')) with check(public.has_staff_permission('manage_support'));
drop policy if exists "staff manages notifications" on public.notifications;
create policy "staff manages notifications" on public.notifications for all to authenticated
using(public.has_staff_permission('manage_notifications')) with check(public.has_staff_permission('manage_notifications'));

drop policy if exists "staff manages operations committees" on public.committees;
create policy "staff manages operations committees" on public.committees for all to authenticated
using(public.has_staff_permission('manage_operations')) with check(public.has_staff_permission('manage_operations'));
drop policy if exists "staff manages operations committee members" on public.committee_members;
create policy "staff manages operations committee members" on public.committee_members for all to authenticated
using(public.has_staff_permission('manage_operations')) with check(public.has_staff_permission('manage_operations'));
drop policy if exists "staff manages operations tasks" on public.tasks;
create policy "staff manages operations tasks" on public.tasks for all to authenticated
using(public.has_staff_permission('manage_operations')) with check(public.has_staff_permission('manage_operations'));
drop policy if exists "staff manages operations events" on public.events;
create policy "staff manages operations events" on public.events for all to authenticated
using(public.has_staff_permission('manage_operations')) with check(public.has_staff_permission('manage_operations'));
drop policy if exists "staff manages operations library" on public.library_resources;
create policy "staff manages operations library" on public.library_resources for all to authenticated
using(public.has_staff_permission('manage_operations')) with check(public.has_staff_permission('manage_operations'));
drop policy if exists "staff manages operations points" on public.points_ledger;
create policy "staff manages operations points" on public.points_ledger for all to authenticated
using(public.has_staff_permission('manage_operations')) with check(public.has_staff_permission('manage_operations'));
drop policy if exists "staff manages operations projects" on public.projects;
create policy "staff manages operations projects" on public.projects for all to authenticated
using(public.has_staff_permission('manage_operations')) with check(public.has_staff_permission('manage_operations'));
drop policy if exists "staff manages operations challenges" on public.weekly_challenges;
create policy "staff manages operations challenges" on public.weekly_challenges for all to authenticated
using(public.has_staff_permission('manage_operations')) with check(public.has_staff_permission('manage_operations'));
drop policy if exists "staff manages challenge participation records" on public.challenge_participations;
create policy "staff manages challenge participation records" on public.challenge_participations for all to authenticated
using(public.has_staff_permission('manage_operations')) with check(public.has_staff_permission('manage_operations'));

drop policy if exists "staff reports read tasks" on public.tasks;
create policy "staff reports read tasks" on public.tasks for select to authenticated using(public.has_staff_permission('view_reports'));
drop policy if exists "staff reports read projects" on public.projects;
create policy "staff reports read projects" on public.projects for select to authenticated using(public.has_staff_permission('view_reports'));
drop policy if exists "staff reports read events" on public.events;
create policy "staff reports read events" on public.events for select to authenticated using(public.has_staff_permission('view_reports'));
drop policy if exists "staff reports read points" on public.points_ledger;
create policy "staff reports read points" on public.points_ledger for select to authenticated using(public.has_staff_permission('view_reports'));
drop policy if exists "staff reports read challenges" on public.weekly_challenges;
create policy "staff reports read challenges" on public.weekly_challenges for select to authenticated using(public.has_staff_permission('view_reports'));
drop policy if exists "staff reports read challenge participations" on public.challenge_participations;
create policy "staff reports read challenge participations" on public.challenge_participations for select to authenticated using(public.has_staff_permission('view_reports'));
drop policy if exists "staff reports read committees" on public.committees;
create policy "staff reports read committees" on public.committees for select to authenticated using(public.has_staff_permission('view_reports'));
drop policy if exists "staff reports read committee members" on public.committee_members;
create policy "staff reports read committee members" on public.committee_members for select to authenticated using(public.has_staff_permission('view_reports'));
drop policy if exists "staff reports read announcements" on public.announcements;
create policy "staff reports read announcements" on public.announcements for select to authenticated using(public.has_staff_permission('view_reports'));

drop policy if exists "staff reports read initiatives" on public.initiatives;
create policy "staff reports read initiatives" on public.initiatives
 for select to authenticated using(public.has_staff_permission('view_reports'));


-- Delegated course content management. The permission does not grant root dashboard access.
alter table public.staff_permissions drop constraint if exists staff_permissions_permission_key_check;
alter table public.staff_permissions add constraint staff_permissions_permission_key_check
check(permission_key in ('manage_students','manage_enrollments','manage_certificates','manage_courses','manage_operations','manage_initiatives','manage_announcements','manage_notifications','manage_support','view_reports'));
create or replace function public.set_staff_permissions(target_user uuid,permission_keys text[])
returns void language plpgsql security invoker set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'not authorized' using errcode='42501'; end if;
 if target_user=auth.uid() or not exists(select 1 from public.profiles where id=target_user and role='member') then
  raise exception 'target must be another member account' using errcode='22023';
 end if;
 if exists(select 1 from unnest(coalesce(permission_keys,array[]::text[])) as p where p not in (
  'manage_students','manage_enrollments','manage_certificates','manage_courses','manage_operations',
  'manage_initiatives','manage_announcements','manage_notifications','manage_support','view_reports'
 )) then raise exception 'invalid permission key' using errcode='22023'; end if;
 delete from public.staff_permissions where user_id=target_user;
 insert into public.staff_permissions(user_id,permission_key,granted_by)
 select target_user,p,auth.uid() from (select distinct unnest(coalesce(permission_keys,array[]::text[])) as p) selected;
end;
$$;
revoke all on function public.set_staff_permissions(uuid,text[]) from public,anon;
grant execute on function public.set_staff_permissions(uuid,text[]) to authenticated;

grant select,insert,update,delete on public.courses,public.course_modules,public.lessons,
 public.lesson_resources,public.quizzes,public.quiz_questions to authenticated;
drop policy if exists "staff manages courses" on public.courses;
create policy "staff manages courses" on public.courses for all to authenticated
using(public.has_staff_permission('manage_courses')) with check(public.has_staff_permission('manage_courses'));
drop policy if exists "staff manages course modules" on public.course_modules;
create policy "staff manages course modules" on public.course_modules for all to authenticated
using(public.has_staff_permission('manage_courses')) with check(public.has_staff_permission('manage_courses'));
drop policy if exists "staff manages course lessons" on public.lessons;
create policy "staff manages course lessons" on public.lessons for all to authenticated
using(public.has_staff_permission('manage_courses')) with check(public.has_staff_permission('manage_courses'));
drop policy if exists "staff manages lesson resources" on public.lesson_resources;
create policy "staff manages lesson resources" on public.lesson_resources for all to authenticated
using(public.has_staff_permission('manage_courses')) with check(public.has_staff_permission('manage_courses'));
drop policy if exists "staff manages quizzes" on public.quizzes;
create policy "staff manages quizzes" on public.quizzes for all to authenticated
using(public.has_staff_permission('manage_courses')) with check(public.has_staff_permission('manage_courses'));
drop policy if exists "staff manages quiz questions" on public.quiz_questions;
create policy "staff manages quiz questions" on public.quiz_questions for all to authenticated
using(public.has_staff_permission('manage_courses')) with check(public.has_staff_permission('manage_courses'));
