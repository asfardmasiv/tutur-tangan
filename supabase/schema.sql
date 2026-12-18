-- ============================================================
-- IsyaratKu (Mindful BISINDO Learning) - Supabase SQL Schema
-- Jalankan script ini di Supabase SQL Editor
-- ============================================================

-- 1. Tabel profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  xp int not null default 0,
  streak int not null default 1,
  current_mood text check (current_mood in ('semangat', 'biasa', 'lelah')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Trigger otomatis membuat profil saat user baru mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, username, xp, streak, current_mood)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    0,
    1,
    null
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Tabel lessons
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  order_index int not null unique,
  target_letters text[] not null,
  xp_reward int not null default 20
);

alter table public.lessons enable row level security;

create policy "Anyone authenticated can read lessons"
  on public.lessons for select
  to authenticated
  using (true);

-- Seed Unit 1: Abjad Dasar BISINDO (C, I, L, O, U, V)
insert into public.lessons (id, title, order_index, target_letters, xp_reward)
values
  ('11111111-1111-4111-8111-111111111101', 'Huruf C & O', 1, ARRAY['C', 'O'], 20),
  ('11111111-1111-4111-8111-111111111102', 'Huruf I & L', 2, ARRAY['I', 'L'], 20),
  ('11111111-1111-4111-8111-111111111103', 'Huruf U & V', 3, ARRAY['U', 'V'], 20),
  ('11111111-1111-4111-8111-111111111104', 'Evaluasi Unit 1', 4, ARRAY['C', 'I', 'L', 'O', 'U', 'V'], 30)
on conflict (order_index) do nothing;

-- 3. Tabel user_progress
create table if not exists public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  is_completed boolean not null default false,
  completed_at timestamptz,
  unique (user_id, lesson_id)
);

alter table public.user_progress enable row level security;

create policy "Users can view their own progress"
  on public.user_progress for select
  using (auth.uid() = user_id);

create policy "Users can insert their own progress"
  on public.user_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own progress"
  on public.user_progress for update
  using (auth.uid() = user_id);
