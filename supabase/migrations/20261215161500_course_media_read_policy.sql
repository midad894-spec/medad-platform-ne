-- Allow only enrolled students (or admins) to sign lesson media URLs after release.
drop policy if exists "course media enrolled read" on storage.objects;
create policy "course media enrolled read"
on storage.objects for select to authenticated
using (
  bucket_id = 'course-media'
  and (
    public.is_admin()
    or exists (
      select 1
      from public.lessons l
      where storage.objects.name in (l.video_path,l.audio_path,l.pdf_path)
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
