-- "يومياتي" — Supabase schema (eight modules)
-- Run once in Supabase → SQL Editor → New query → Run.

-- 1) settings (one row per account)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2) library
create table if not exists public.books (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  author text, category text, link text,
  status text not null default 'want',
  progress int not null default 0,
  added bigint
);
create index if not exists books_user_idx on public.books(user_id);

-- 3) daily table + meals (food)
create table if not exists public.day_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  weight numeric, water int not null default 0, sleep numeric,
  workout boolean not null default false,
  primary key (user_id, day)
);
create table if not exists public.meals (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null, name text not null, portion text,
  kcal int not null default 0
);
create index if not exists meals_user_idx on public.meals(user_id);

-- 4) study: exams, lectures, question banks
create table if not exists public.exams (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course text not null, exam_date date, exam_time text, place text
);
create index if not exists exams_user_idx on public.exams(user_id);

create table if not exists public.lectures (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course text not null, title text,
  watched int not null default 0, total int not null default 0
);
create index if not exists lectures_user_idx on public.lectures(user_id);

create table if not exists public.question_banks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course text not null, name text,
  solved int not null default 0, total int not null default 0
);
create index if not exists question_banks_user_idx on public.question_banks(user_id);

-- 5) Quran plan log
create table if not exists public.quran_log (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  kind text not null default 'new',      -- new | review
  pages numeric not null default 0,
  surah_from text, surah_to text, note text
);
create index if not exists quran_log_user_idx on public.quran_log(user_id);

-- 6) habits
create table if not exists public.habits (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null
);
create index if not exists habits_user_idx on public.habits(user_id);

create table if not exists public.habit_log (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  habit_id text not null,
  primary key (user_id, day, habit_id)
);

-- 7) monthly goals + weekly reviews
create table if not exists public.goals (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null,                  -- '2026-12'
  goal_text text not null,
  done boolean not null default false
);
create index if not exists goals_user_idx on public.goals(user_id);

create table if not exists public.reviews (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null, wins text, blockers text, next_step text
);
create index if not exists reviews_user_idx on public.reviews(user_id);

-- 8) achievements / certificates
create table if not exists public.achievements (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  kind text not null default 'cert',    -- cert | win
  day date, org text, link text, note text
);
create index if not exists achievements_user_idx on public.achievements(user_id);

-- 9) exercise library (name + how-to + optional video link)
create table if not exists public.exercises (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, muscle text, how_to text, video text
);
create index if not exists exercises_user_idx on public.exercises(user_id);

-- ---------- row level security: each account sees only its rows ----------
alter table public.profiles       enable row level security;
alter table public.books          enable row level security;
alter table public.day_logs       enable row level security;
alter table public.meals          enable row level security;
alter table public.exams          enable row level security;
alter table public.lectures       enable row level security;
alter table public.question_banks enable row level security;
alter table public.quran_log      enable row level security;
alter table public.habits         enable row level security;
alter table public.habit_log      enable row level security;
alter table public.goals          enable row level security;
alter table public.reviews        enable row level security;
alter table public.achievements   enable row level security;
alter table public.exercises      enable row level security;

drop policy if exists "own profile" on public.profiles;
drop policy if exists "own books" on public.books;
drop policy if exists "own days" on public.day_logs;
drop policy if exists "own meals" on public.meals;
drop policy if exists "own exams" on public.exams;
drop policy if exists "own lectures" on public.lectures;
drop policy if exists "own banks" on public.question_banks;
drop policy if exists "own quran" on public.quran_log;
drop policy if exists "own habits" on public.habits;
drop policy if exists "own habit log" on public.habit_log;
drop policy if exists "own goals" on public.goals;
drop policy if exists "own reviews" on public.reviews;
drop policy if exists "own achievements" on public.achievements;
drop policy if exists "own exercises" on public.exercises;

create policy "own profile"      on public.profiles       for all using (auth.uid() = id)      with check (auth.uid() = id);
create policy "own books"        on public.books          for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own days"         on public.day_logs       for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own meals"        on public.meals          for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own exams"        on public.exams          for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own lectures"     on public.lectures       for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own banks"        on public.question_banks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own quran"        on public.quran_log      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own habits"       on public.habits         for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own habit log"    on public.habit_log      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own goals"        on public.goals          for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own reviews"      on public.reviews        for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own achievements" on public.achievements   for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own exercises"    on public.exercises      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
