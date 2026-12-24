create table if not exists public.task_updates (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete restrict,
  event_type text not null default 'note' check (event_type in ('note','status')),
  body text not null check (char_length(trim(body)) between 2 and 3000),
  created_at timestamptz not null default now()
);
create index if not exists task_updates_task_created_idx on public.task_updates(task_id, created_at desc);
alter table public.task_updates enable row level security;
drop policy if exists "assignees and operations staff read task updates" on public.task_updates;
create policy "assignees and operations staff read task updates"
on public.task_updates for select to authenticated
using (
  is_admin() or has_staff_permission('manage_operations')
  or exists (select 1 from public.tasks t where t.id = task_id and t.assigned_to = (select auth.uid()))
);
revoke all on public.task_updates from anon, authenticated;
grant select on public.task_updates to authenticated;
create or replace function public.log_task_status_update()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare status_label text;
begin
  if new.status is distinct from old.status then
    status_label := case new.status
      when 'open' then 'أُعيدت المهمة إلى حالة مفتوحة'
      when 'in_progress' then 'بدأ تنفيذ المهمة'
      when 'done' then 'اكتمل تنفيذ المهمة'
      when 'cancelled' then 'أُلغيت المهمة'
      else 'تغيرت حالة المهمة' end;
    insert into public.task_updates(task_id, author_id, event_type, body)
    values (new.id, coalesce(auth.uid(), new.created_by), 'status', status_label);
  end if;
  return new;
end;
$$;
drop trigger if exists tasks_log_status_update on public.tasks;
create trigger tasks_log_status_update after update of status on public.tasks
for each row execute function public.log_task_status_update();
create or replace function public.start_my_task(p_task_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  update public.tasks set status = 'in_progress', updated_at = now()
  where id = p_task_id and assigned_to = auth.uid() and status = 'open';
  if not found then raise exception 'task unavailable or already started'; end if;
end;
$$;
create or replace function public.add_my_task_update(p_task_id uuid, p_body text)
returns void language plpgsql security definer set search_path = ''
as $$
declare clean_body text := btrim(coalesce(p_body, ''));
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if char_length(clean_body) < 2 or char_length(clean_body) > 3000 then
    raise exception 'update must contain between 2 and 3000 characters';
  end if;
  if not exists (select 1 from public.tasks where id = p_task_id and assigned_to = auth.uid() and status in ('open','in_progress')) then
    raise exception 'task unavailable';
  end if;
  insert into public.task_updates(task_id, author_id, event_type, body)
  values (p_task_id, auth.uid(), 'note', clean_body);
end;
$$;
revoke all on function public.start_my_task(uuid) from public, anon;
revoke all on function public.add_my_task_update(uuid, text) from public, anon;
grant execute on function public.start_my_task(uuid) to authenticated;
grant execute on function public.add_my_task_update(uuid, text) to authenticated;
