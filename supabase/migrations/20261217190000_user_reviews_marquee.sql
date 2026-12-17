create table if not exists public.user_reviews (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  affiliation text not null default '',
  content text not null,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_reviews_name_length check (char_length(display_name) between 2 and 100),
  constraint user_reviews_content_length check (char_length(content) between 5 and 1200)
);

create index if not exists user_reviews_public_order_idx
  on public.user_reviews (is_published, sort_order, created_at desc);

alter table public.user_reviews enable row level security;

grant select on public.user_reviews to anon, authenticated;
grant insert, update, delete on public.user_reviews to authenticated;

drop policy if exists "Published reviews are public" on public.user_reviews;
create policy "Published reviews are public"
  on public.user_reviews for select
  to anon, authenticated
  using (is_published = true or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  ) or (select has_staff_permission('manage_reviews')));

drop policy if exists "Admins manage reviews" on public.user_reviews;
create policy "Staff manage reviews"
  on public.user_reviews for all
  to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  ) or (select has_staff_permission('manage_reviews')))
  with check (exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  ) or (select has_staff_permission('manage_reviews')));
