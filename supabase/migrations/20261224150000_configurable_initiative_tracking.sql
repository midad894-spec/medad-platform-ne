alter table public.initiatives
  add column if not exists tracking_mode text not null default 'yes_no',
  add column if not exists tracking_quantity_label text not null default 'عدد الآيات';

alter table public.initiatives
  drop constraint if exists initiatives_tracking_mode_check;
alter table public.initiatives
  add constraint initiatives_tracking_mode_check
  check (tracking_mode in ('yes_no','quantity','both'));

alter table public.initiative_daily_logs
  add column if not exists quantity integer;

alter table public.initiative_daily_logs
  drop constraint if exists initiative_daily_logs_quantity_check;
alter table public.initiative_daily_logs
  add constraint initiative_daily_logs_quantity_check
  check (quantity is null or quantity between 0 and 100000);

comment on column public.initiatives.tracking_mode is
  'Daily initiative tracking input: yes_no, quantity, or both.';
comment on column public.initiatives.tracking_quantity_label is
  'Label shown for the optional numeric daily tracking value.';
