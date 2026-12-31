alter table public.student_dashboard_settings
  add column if not exists hidden_sections text[] not null default '{}'::text[];
