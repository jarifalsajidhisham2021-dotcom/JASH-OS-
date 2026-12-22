-- JASH OS Phase 1 database foundation
-- Run this in your Supabase SQL Editor after creating a project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'Asia/Dhaka',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark','light','system')),
  currency text not null default 'BDT',
  week_starts_on smallint not null default 6 check (week_starts_on between 0 and 6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;

create policy "Users can read own profile"
on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile"
on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users can read own preferences"
on public.user_preferences for select using (auth.uid() = user_id);
create policy "Users can insert own preferences"
on public.user_preferences for insert with check (auth.uid() = user_id);
create policy "Users can update own preferences"
on public.user_preferences for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Automatically create a profile and preferences row when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', 'My Workspace'));

  insert into public.user_preferences (user_id)
  values (new.id);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
