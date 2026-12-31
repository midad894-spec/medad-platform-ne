-- Additive certificate preparation/review workflow. Existing templates and issued certificates remain intact.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;

alter table public.certificate_templates
  add column if not exists eligibility_mode text not null default 'completion',
  add column if not exists completion_percent integer not null default 100;
alter table public.certificate_templates drop constraint if exists certificate_templates_eligibility_mode_check;
alter table public.certificate_templates add constraint certificate_templates_eligibility_mode_check
  check (eligibility_mode in ('completion','completion_percent','admin_approval'));
alter table public.certificate_templates drop constraint if exists certificate_templates_completion_percent_check;
alter table public.certificate_templates add constraint certificate_templates_completion_percent_check
  check (completion_percent between 1 and 100);

create table if not exists public.certificate_preparation_batches (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.certificate_templates(id) on delete restrict,
  course_id uuid references public.courses(id) on delete restrict,
  initiative_id uuid references public.initiatives(id) on delete restrict,
  scheduled_at timestamptz not null,
  status text not null default 'review' check (status in ('review','ready','released','cancelled')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  released_at timestamptz,
  constraint certificate_preparation_batch_one_scope check (
    (course_id is not null and initiative_id is null) or
    (course_id is null and initiative_id is not null)
  )
);
create index if not exists certificate_preparation_batches_due_idx
  on public.certificate_preparation_batches(status,scheduled_at);

create table if not exists public.certificate_preparation_items (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.certificate_preparation_batches(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete restrict,
  completion_percent integer not null default 0 check (completion_percent between 0 and 100),
  status text not null default 'awaiting_review' check (status in ('awaiting_review','approved','rejected','released')),
  personal_layout jsonb not null default '{}'::jsonb,
  certificate_id uuid references public.certificates(id) on delete set null,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(batch_id,student_id)
);
create index if not exists certificate_preparation_items_batch_status_idx
  on public.certificate_preparation_items(batch_id,status);

alter table public.certificate_preparation_batches enable row level security;
alter table public.certificate_preparation_items enable row level security;
drop policy if exists "Medad certificate staff manage preparation batches" on public.certificate_preparation_batches;
create policy "Medad certificate staff manage preparation batches"
on public.certificate_preparation_batches for all to authenticated
using (public.is_admin() or public.has_staff_permission('manage_certificates'))
with check (public.is_admin() or public.has_staff_permission('manage_certificates'));
drop policy if exists "Medad certificate staff manage preparation items" on public.certificate_preparation_items;
create policy "Medad certificate staff manage preparation items"
on public.certificate_preparation_items for all to authenticated
using (public.is_admin() or public.has_staff_permission('manage_certificates'))
with check (public.is_admin() or public.has_staff_permission('manage_certificates'));
grant select,insert,update,delete on public.certificate_preparation_batches to authenticated;
grant select,insert,update,delete on public.certificate_preparation_items to authenticated;

-- Allow student-progress and student-management staff to read initiative participation data.
grant select on public.initiatives, public.initiative_participations, public.initiative_daily_logs to authenticated;
drop policy if exists "Staff view initiatives in student tracking" on public.initiatives;
create policy "Staff view initiatives in student tracking" on public.initiatives
for select to authenticated
using (public.is_admin() or public.has_staff_permission('manage_students') or public.has_staff_permission('view_course_progress'));
drop policy if exists "Staff view initiative participants in student tracking" on public.initiative_participations;
create policy "Staff view initiative participants in student tracking" on public.initiative_participations
for select to authenticated
using (public.is_admin() or public.has_staff_permission('manage_students') or public.has_staff_permission('view_course_progress') or public.has_staff_permission('manage_initiatives'));
drop policy if exists "Staff view initiative logs in student tracking" on public.initiative_daily_logs;
create policy "Staff view initiative logs in student tracking" on public.initiative_daily_logs
for select to authenticated
using (public.is_admin() or public.has_staff_permission('manage_students') or public.has_staff_permission('view_course_progress') or public.has_staff_permission('manage_initiatives'));

create or replace function public.release_due_certificate_batches()
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_item record;
  v_certificate uuid;
  v_count integer := 0;
begin
  if auth.uid() is not null
     and not (public.is_admin() or public.has_staff_permission('manage_certificates')) then
    raise exception 'certificate manager permission required';
  end if;
  for v_item in
    select i.id as item_id, i.student_id, i.personal_layout, b.id as batch_id,
           b.template_id, b.course_id, b.initiative_id, b.created_by
    from public.certificate_preparation_items i
    join public.certificate_preparation_batches b on b.id=i.batch_id
    where b.status='ready' and b.scheduled_at<=now() and i.status='approved'
    order by b.scheduled_at, i.created_at
    for update of i skip locked
  loop
    v_certificate := null;
    insert into public.certificates(user_id,student_id,course_id,initiative_id,template_id,issue_type,metadata)
    values(v_item.student_id,v_item.student_id,v_item.course_id,v_item.initiative_id,v_item.template_id,'automatic',
      jsonb_build_object('source','admin_prepared_batch','batch_id',v_item.batch_id,
        'personal_layout_override',coalesce(v_item.personal_layout,'{}'::jsonb)))
    on conflict do nothing returning id into v_certificate;
    if v_certificate is null then
      select c.id into v_certificate from public.certificates c
      where c.student_id=v_item.student_id
        and ((v_item.course_id is not null and c.course_id=v_item.course_id)
          or (v_item.initiative_id is not null and c.initiative_id=v_item.initiative_id))
        and c.issue_type='automatic'
      order by c.issued_at desc limit 1;
    end if;
    if v_certificate is not null then
      update public.certificate_preparation_items set status='released',certificate_id=v_certificate where id=v_item.item_id;
      insert into public.notifications(title,body,recipient_id,href,kind,is_published,created_by)
      values('شهادتك من مِداد أصبحت جاهزة','اعتمدت الإدارة شهادتك، ويمكنك الآن عرضها وتنزيلها من صفحة الشهادات.',
        v_item.student_id,'/certificates/'||v_certificate::text,'certificate',true,v_item.created_by);
      v_count:=v_count+1;
    end if;
  end loop;
  update public.certificate_preparation_batches b set status='released',released_at=coalesce(released_at,now())
  where b.status='ready' and b.scheduled_at<=now()
    and not exists(select 1 from public.certificate_preparation_items i where i.batch_id=b.id and i.status='approved');
  return v_count;
end;
$function$;
revoke all on function public.release_due_certificate_batches() from public, anon;
grant execute on function public.release_due_certificate_batches() to authenticated;

do $cron$
declare v_job_id bigint;
begin
  select jobid into v_job_id from cron.job where jobname='medad-release-certificate-batches';
  if v_job_id is not null then perform cron.unschedule(v_job_id); end if;
  perform cron.schedule('medad-release-certificate-batches','* * * * *','select public.release_due_certificate_batches();');
end;
$cron$;
