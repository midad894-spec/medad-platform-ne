create or replace function public.issue_initiative_certificate_if_eligible(p_initiative_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
 v_student uuid := auth.uid();
 v_participation public.initiative_participations%rowtype;
 v_template uuid;
 v_available_at timestamptz;
 v_issue_mode text;
 v_certificate uuid;
begin
 if v_student is null then raise exception 'authentication required'; end if;
 select * into v_participation from public.initiative_participations
 where initiative_id=p_initiative_id and user_id=v_student and status in ('active','completed')
 limit 1;
 if not found or (v_participation.status<>'completed' and v_participation.progress<100) then return null; end if;
 select id,available_at,issue_mode into v_template,v_available_at,v_issue_mode from public.certificate_templates
 where active and initiative_id=p_initiative_id order by created_at desc limit 1;
 if v_template is null or v_issue_mode='manual' or (v_available_at is not null and v_available_at>now()) then return null; end if;
 select id into v_certificate from public.certificates
 where student_id=v_student and initiative_id=p_initiative_id and issue_type='automatic' limit 1;
 if v_certificate is not null then return v_certificate; end if;
 insert into public.certificates(user_id,student_id,initiative_id,template_id,issue_type,metadata)
 values(v_student,v_student,p_initiative_id,v_template,'automatic',jsonb_build_object('source','initiative_completion'))
 on conflict (student_id,initiative_id) where issue_type='automatic' and initiative_id is not null do nothing
 returning id into v_certificate;
 if v_certificate is null then
  select id into v_certificate from public.certificates where student_id=v_student and initiative_id=p_initiative_id and issue_type='automatic' limit 1;
 end if;
 return v_certificate;
end;
$function$;
