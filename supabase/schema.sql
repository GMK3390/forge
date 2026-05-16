-- Run this in your Supabase SQL editor

create table if not exists profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  created_at timestamptz default now()
);

create table if not exists weeks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  week_start date not null,
  data jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, week_start)
);

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create or replace trigger weeks_updated_at
  before update on weeks
  for each row execute function update_updated_at();

create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

alter table profiles enable row level security;
alter table weeks enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'profiles' and policyname = 'Users can read own profile') then
    create policy "Users can read own profile" on profiles for select using (auth.uid() = id);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'weeks' and policyname = 'Users can read own weeks') then
    create policy "Users can read own weeks" on weeks for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'weeks' and policyname = 'Users can insert own weeks') then
    create policy "Users can insert own weeks" on weeks for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'weeks' and policyname = 'Users can update own weeks') then
    create policy "Users can update own weeks" on weeks for update using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'weeks' and policyname = 'Users can delete own weeks') then
    create policy "Users can delete own weeks" on weeks for delete using (auth.uid() = user_id);
  end if;
end $$;
