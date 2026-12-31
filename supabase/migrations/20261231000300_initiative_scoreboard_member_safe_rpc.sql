create or replace function public.get_initiative_scoreboard(p_initiative_id uuid)
returns table(rank_no bigint, initials text, points bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  with scores as (
    select
      participation.user_id,
      coalesce(
        (
          select string_agg(left(name_part.word, 1), '.' order by name_part.ordinality)
          from regexp_split_to_table(trim(coalesce(profile.full_name, '')), '\s+')
            with ordinality as name_part(word, ordinality)
          where name_part.word <> ''
        ),
        'م.م'
      ) as initials,
      case
        when initiative.tracking_mode in ('nightly', 'quantity', 'both') then
          coalesce(
            sum(case when daily_log.completed then coalesce(daily_log.quantity, 0)::numeric else 0::numeric end),
            0
          )::bigint
        else
          (count(daily_log.id) filter (where daily_log.completed))::bigint
      end as points
    from public.initiative_participations as participation
    join public.initiatives as initiative
      on initiative.id = participation.initiative_id
    left join public.profiles as profile
      on profile.id = participation.user_id
    left join public.initiative_daily_logs as daily_log
      on daily_log.participation_id = participation.id
    where participation.initiative_id = p_initiative_id
      and exists (
        select 1
        from public.initiative_participations as viewer
        where viewer.initiative_id = p_initiative_id
          and viewer.user_id = (select auth.uid())
      )
    group by participation.user_id, profile.full_name, initiative.tracking_mode
  )
  select
    row_number() over (order by scores.points desc, scores.initials asc) as rank_no,
    scores.initials,
    scores.points
  from scores
  order by scores.points desc, scores.initials asc;
$function$;

revoke all on function public.get_initiative_scoreboard(uuid) from public;
revoke all on function public.get_initiative_scoreboard(uuid) from anon;
grant execute on function public.get_initiative_scoreboard(uuid) to authenticated;
