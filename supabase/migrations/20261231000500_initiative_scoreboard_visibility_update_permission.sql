-- Allow initiative managers to toggle only the scoreboard visibility flag.
-- Keep participant status, progress, ownership, and enrollment data protected.
grant update (scoreboard_hidden)
on table public.initiative_participations
to authenticated;

drop policy if exists "staff update initiative scoreboard visibility"
on public.initiative_participations;

create policy "staff update initiative scoreboard visibility"
on public.initiative_participations
for update
to authenticated
using (
  is_admin()
  or has_staff_permission('manage_initiatives')
)
with check (
  is_admin()
  or has_staff_permission('manage_initiatives')
);
