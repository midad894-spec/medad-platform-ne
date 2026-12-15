-- Additive migration: certificate template design and secure background assets.
-- Existing templates, certificates, users, and course records are preserved.
alter table public.certificate_templates
  add column if not exists layout jsonb not null default '{}'::jsonb;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('certificate-templates', 'certificate-templates', true, 8388608, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Medad certificate template images are public" on storage.objects;
create policy "Medad certificate template images are public"
on storage.objects for select to public
using (bucket_id = 'certificate-templates');

drop policy if exists "Medad certificate managers upload templates" on storage.objects;
create policy "Medad certificate managers upload templates"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'certificate-templates'
  and (public.is_admin() or public.has_staff_permission('manage_certificates'))
);

drop policy if exists "Medad certificate managers update templates" on storage.objects;
create policy "Medad certificate managers update templates"
on storage.objects for update to authenticated
using (
  bucket_id = 'certificate-templates'
  and (public.is_admin() or public.has_staff_permission('manage_certificates'))
)
with check (
  bucket_id = 'certificate-templates'
  and (public.is_admin() or public.has_staff_permission('manage_certificates'))
);

drop policy if exists "Medad certificate managers delete templates" on storage.objects;
create policy "Medad certificate managers delete templates"
on storage.objects for delete to authenticated
using (
  bucket_id = 'certificate-templates'
  and (public.is_admin() or public.has_staff_permission('manage_certificates'))
);
