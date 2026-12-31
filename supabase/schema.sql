-- Run once in the Supabase SQL editor. A username is the public display name; the email stays private.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,14}$'),
  username_key text generated always as (lower(username)) stored unique,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "usernames are public" on public.profiles for select using (true);
grant select on public.profiles to anon, authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username) values (new.id, new.raw_user_meta_data ->> 'username');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
