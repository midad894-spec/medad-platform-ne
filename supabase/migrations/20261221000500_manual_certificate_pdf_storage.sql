-- Manual certificates are uploaded as ready-made PDFs and delivered unchanged.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('manual-certificates','manual-certificates',false,20971520,array['application/pdf'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Medad certificate managers upload manual PDFs" on storage.objects;
create policy "Medad certificate managers upload manual PDFs" on storage.objects for insert to authenticated
with check (bucket_id='manual-certificates' and (public.is_admin() or public.has_staff_permission('manage_certificates')));
drop policy if exists "Medad certificate managers read manual PDFs" on storage.objects;
create policy "Medad certificate managers read manual PDFs" on storage.objects for select to authenticated
using (bucket_id='manual-certificates' and (public.is_admin() or public.has_staff_permission('manage_certificates')));
drop policy if exists "Medad certificate managers delete manual PDFs" on storage.objects;
create policy "Medad certificate managers delete manual PDFs" on storage.objects for delete to authenticated
using (bucket_id='manual-certificates' and (public.is_admin() or public.has_staff_permission('manage_certificates')));
