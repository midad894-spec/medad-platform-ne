-- Medad-only initiative page layout and configurable registration fields.
-- Does not alter any Wisal tables, policies, or functions.

create table if not exists public.initiative_page_settings (
  initiative_id uuid primary key references public.initiatives(id) on delete cascade,
  section_order text[] not null default array[
    'hero','cover','welcome','certificate','calendar_links','stats','join_date',
    'checkin','nightly_schedule','harvest','activity_log'
  ]::text[],
  hidden_sections text[] not null default '{}'::text[],
  theme text not null default 'olive' check (theme in ('olive','classic','warm')),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
alter table public.initiative_page_settings enable row level security;
grant select, insert, update, delete on public.initiative_page_settings to authenticated;
drop policy if exists "initiative page settings readable by participants and staff" on public.initiative_page_settings;
create policy "initiative page settings readable by participants and staff"
on public.initiative_page_settings for select to authenticated
using (
  has_staff_permission('manage_initiatives')
  or exists (
    select 1 from public.initiative_participations p
    where p.initiative_id = initiative_page_settings.initiative_id
      and p.user_id = (select auth.uid())
  )
);
drop policy if exists "initiative page settings managed by initiative staff" on public.initiative_page_settings;
create policy "initiative page settings managed by initiative staff"
on public.initiative_page_settings for all to authenticated
using (has_staff_permission('manage_initiatives'))
with check (has_staff_permission('manage_initiatives'));

alter table public.profiles
  add column if not exists age integer,
  add column if not exists nationality text,
  add column if not exists gender text,
  add column if not exists residence_country text,
  add column if not exists phone text,
  add column if not exists custom_fields jsonb not null default '{}'::jsonb;
alter table public.profiles
  add constraint profiles_age_range_check check (age is null or age between 1 and 120);
alter table public.profiles
  add constraint profiles_gender_check check (gender is null or gender in ('male','female'));

create table if not exists public.registration_form_settings (
  id boolean primary key default true check (id = true),
  fields jsonb not null default '[
    {"key":"age","label":"العمر","type":"age","enabled":true,"required":false,"builtin":true},
    {"key":"nationality","label":"الجنسية","type":"country","enabled":true,"required":false,"builtin":true},
    {"key":"gender","label":"الجنس","type":"gender","enabled":true,"required":false,"builtin":true},
    {"key":"residence_country","label":"الدولة المقيم بها","type":"country","enabled":true,"required":false,"builtin":true},
    {"key":"phone","label":"رقم الهاتف","type":"phone","enabled":true,"required":false,"builtin":true}
  ]'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  constraint registration_form_fields_array check (jsonb_typeof(fields) = 'array')
);
insert into public.registration_form_settings(id) values (true) on conflict (id) do nothing;
alter table public.registration_form_settings enable row level security;
grant select on public.registration_form_settings to anon, authenticated;
grant insert, update, delete on public.registration_form_settings to authenticated;
drop policy if exists "registration form settings are publicly readable" on public.registration_form_settings;
create policy "registration form settings are publicly readable"
on public.registration_form_settings for select to anon, authenticated using (true);
drop policy if exists "root admins manage registration form settings" on public.registration_form_settings;
create policy "root admins manage registration form settings"
on public.registration_form_settings for all to authenticated
using (is_admin())
with check (is_admin());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  age_text text := coalesce(new.raw_user_meta_data ->> 'age', '');
begin
  insert into public.profiles (
    id, full_name, age, nationality, gender, residence_country, phone, custom_fields
  ) values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case
      when length(age_text) between 1 and 3 and age_text !~ '[^0-9]'
      then case
        when age_text::integer between 1 and 120 then age_text::integer
        else null
      end
      else null
    end,
    nullif(left(new.raw_user_meta_data ->> 'nationality', 100), ''),
    case when new.raw_user_meta_data ->> 'gender' in ('male','female')
      then new.raw_user_meta_data ->> 'gender' else null end,
    nullif(left(new.raw_user_meta_data ->> 'residence_country', 100), ''),
    nullif(left(new.raw_user_meta_data ->> 'phone', 32), ''),
    case when jsonb_typeof(new.raw_user_meta_data -> 'custom_fields') = 'object'
      then new.raw_user_meta_data -> 'custom_fields' else '{}'::jsonb end
  );
  return new;
end;
$function$;
