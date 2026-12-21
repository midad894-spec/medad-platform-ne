alter table public.courses add column if not exists registration_closes_at timestamptz;
alter table public.courses add column if not exists calendar_visible boolean not null default true;
