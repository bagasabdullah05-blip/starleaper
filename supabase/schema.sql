-- Star Leap Hub — skema Supabase
-- Jalankan di Supabase Dashboard → SQL Editor → New query → paste → Run

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  token text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists public.players (
  id bigint generated always as identity primary key,
  player_id text unique not null,
  name text not null,
  level text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.builds (
  id bigint generated always as identity primary key,
  character_id text not null,
  name text not null,
  content text not null,
  data jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.collections (
  user_id uuid not null references public.users(id) on delete cascade,
  character_id text not null,
  stars int not null default 1,
  level int not null default 1,
  primary key (user_id, character_id)
);

-- Situs komunitas: semua orang boleh baca & tulis (tanpa Supabase Auth).
alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.players enable row level security;
alter table public.builds enable row level security;
alter table public.collections enable row level security;

create policy "baca semua" on public.users for select using (true);
create policy "buat akun" on public.users for insert with check (true);

create policy "baca semua" on public.sessions for select using (true);
create policy "buat sesi" on public.sessions for insert with check (true);
create policy "hapus sesi" on public.sessions for delete using (true);

create policy "baca semua" on public.players for select using (true);
create policy "tambah id" on public.players for insert with check (true);

create policy "baca semua" on public.builds for select using (true);
create policy "tambah build" on public.builds for insert with check (true);

create policy "koleksi pemilik" on public.collections for select using (true);
create policy "simpan koleksi" on public.collections for insert with check (true);
create policy "ubah koleksi" on public.collections for update using (true) with check (true);

-- Supabase baru tidak memberi akses tabel otomatis ke role anon.
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
