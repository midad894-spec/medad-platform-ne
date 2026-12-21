create table if not exists public.notification_subscriptions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique,
 p256dh text not null,
 auth text not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.notification_subscriptions enable row level security;
grant select,insert,update,delete on public.notification_subscriptions to authenticated;
drop policy if exists "Users manage own notification subscriptions" on public.notification_subscriptions;
create policy "Users manage own notification subscriptions" on public.notification_subscriptions for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create table if not exists public.notification_dismissals (
 notification_id uuid not null references public.notifications(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 dismissed_at timestamptz not null default now(),
 primary key(notification_id,user_id)
);
alter table public.notification_dismissals enable row level security;
grant select,insert,delete on public.notification_dismissals to authenticated;
drop policy if exists "Users manage own notification dismissals" on public.notification_dismissals;
create policy "Users manage own notification dismissals" on public.notification_dismissals for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create index if not exists notification_subscriptions_user_id_idx on public.notification_subscriptions(user_id);
