alter table public.lessons
  add column if not exists transcript_path text,
  add column if not exists transcript_name text,
  add column if not exists summary text,
  add column if not exists mind_map text,
  add column if not exists quick_questions jsonb not null default '[]'::jsonb;

alter table public.lessons
  drop constraint if exists lessons_quick_questions_array_check;

alter table public.lessons
  add constraint lessons_quick_questions_array_check
  check (jsonb_typeof(quick_questions) = 'array');

drop policy if exists "course media enrolled read" on storage.objects;

create policy "course media enrolled read"
on storage.objects for select to authenticated
using (
  bucket_id = 'course-media'
  and (
    is_admin()
    or exists (
      select 1 from public.lessons l
      where (
        objects.name = l.video_path
        or objects.name = l.audio_path
        or objects.name = l.pdf_path
        or objects.name = l.transcript_path
      )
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
  )
);
