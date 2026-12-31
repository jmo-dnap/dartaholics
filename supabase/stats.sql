-- Run once in the Supabase SQL editor, after schema.sql. One row per logged-in player per finished match.
create table public.match_results (
  user_id uuid not null references auth.users (id) on delete cascade,
  match_id uuid not null,
  played_at timestamptz not null default now(),
  game text not null check (game in ('cricket', 'cutthroat', '501', '301', 'chicago')),
  won boolean not null,
  legs_for int not null,
  legs_against int not null,
  marks int not null default 0,
  mark_turns int not null default 0,
  best_marks int not null default 0,
  points int not null default 0,
  point_turns int not null default 0,
  best_points int not null default 0,
  opponents jsonb not null default '[]',
  primary key (user_id, match_id)
);
alter table public.match_results enable row level security;
create policy "read own results" on public.match_results for select using ((select auth.uid()) = user_id);
create policy "add own results" on public.match_results for insert with check ((select auth.uid()) = user_id);
grant select, insert on public.match_results to authenticated;
