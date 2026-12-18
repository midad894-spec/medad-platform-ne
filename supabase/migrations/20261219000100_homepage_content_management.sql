create table if not exists public.homepage_settings (
  id boolean primary key default true check (id = true),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.homepage_settings (id, content)
values (true, jsonb_build_object(
 'hero_eyebrow','مَسَاحَةٌ لِلْعِلْمِ وَالْبِنَاءِ وَالْأَثَر',
 'hero_title','لِلْعِلْمِ خُطًى، وَلِلْأَثَرِ امْتِدَاد.',
 'hero_description','مِداد بيئة تعليمية تجمع البرامج والدورات ومحتواها، وتعين الطالب على متابعة رحلته العلمية، وتمنح العمل التعليمي مساحةً أوضح للتنظيم والإدارة.',
 'about_title','منصةٌ تجمع أطرافَ الرحلة العلمية',
 'about_description','ليست الغاية أن تجد درسًا فحسب؛ بل أن تجد مسارًا مفهومًا، ومادةً منظمة، ومتابعةً تحفظ لك موضعك، وإدارةً تعين القائمين على البرامج على أداء رسالتهم.',
 'features_eyebrow','مَاذَا تَجِدُ فِي مِداد؟',
 'features_title','كلُّ خطوةٍ في موضعها',
 'features_description','بنية تعليمية وإدارية تنمو مع البرامج، وتضع وضوح التجربة وسهولة الوصول في المقدمة.',
 'journey_eyebrow','خُطُوَاتٌ وَاضِحَة',
 'journey_title','كيف تسير رحلتك؟',
 'cta_title','اجعل لطلب العلم مسارًا، وللعمل الصالح أثرًا.',
 'cta_description','ابدأ بالتعرّف إلى الدورات المتاحة، أو ادخل إلى مساحتك لمتابعة ما بدأت.',
 'section_order',jsonb_build_array('reviews','about','features','journey','cta')
)) on conflict (id) do nothing;
alter table public.homepage_settings enable row level security;
drop policy if exists "Homepage settings are public" on public.homepage_settings;
create policy "Homepage settings are public" on public.homepage_settings for select using (true);
drop policy if exists "Admins manage homepage settings" on public.homepage_settings;
create policy "Admins manage homepage settings" on public.homepage_settings for all to authenticated
using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'))
with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
