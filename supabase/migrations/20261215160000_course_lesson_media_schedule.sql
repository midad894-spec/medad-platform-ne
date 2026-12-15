-- Course lesson media, scheduling and private uploads. Additive migration; existing lesson data is preserved.
alter table public.lessons
  add column if not exists audio_url text,
  add column if not exists pdf_url text,
  add column if not exists video_path text,
  add column if not exists audio_path text,
  add column if not exists pdf_path text,
  add column if not exists release_at timestamptz;

create index if not exists lessons_course_sort_idx
  on public.lessons(course_id, sort_order);

-- Keep uploaded lesson files private. The application creates short-lived signed URLs
-- only after checking enrollment and release time on the server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-media',
  'course-media',
  false,
  52428800,
  array['video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/wav','application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "course media staff upload" on storage.objects;
create policy "course media staff upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'course-media'
  and (
    public.is_admin()
    or public.has_staff_permission('manage_courses')
  )
);

drop policy if exists "course media staff update" on storage.objects;
create policy "course media staff update"
on storage.objects for update to authenticated
using (
  bucket_id = 'course-media'
  and (public.is_admin() or public.has_staff_permission('manage_courses'))
)
with check (
  bucket_id = 'course-media'
  and (public.is_admin() or public.has_staff_permission('manage_courses'))
);

drop policy if exists "course media staff delete" on storage.objects;
create policy "course media staff delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'course-media'
  and (public.is_admin() or public.has_staff_permission('manage_courses'))
);

drop policy if exists "lessons preview enrolled students or admins" on public.lessons;
create policy "lessons preview enrolled students or admins"
on public.lessons for select to authenticated
using (
  public.is_admin()
  or (
    (release_at is null or release_at <= now())
    and (
      is_preview
      or exists (
        select 1 from public.enrollments e
        where e.course_id = lessons.course_id
          and e.user_id = (select auth.uid())
          and e.status in ('active','completed')
      )
    )
  )
);

drop policy if exists "students read accessible lesson resources" on public.lesson_resources;
create policy "students read accessible lesson resources"
on public.lesson_resources for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.lessons l
    where l.id = lesson_resources.lesson_id
      and (l.release_at is null or l.release_at <= now())
      and (
        l.is_preview
        or exists (
          select 1 from public.enrollments e
          where e.course_id = l.course_id
            and e.user_id = (select auth.uid())
            and e.status in ('active','completed')
        )
      )
  )
);
