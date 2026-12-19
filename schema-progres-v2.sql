-- ============================================================================
-- PROGRES PETA (app/) DI AKUN: sinkron antar HP/laptop
-- Tempel SELURUH isi file ini ke: Supabase → SQL Editor → New query → Run
-- (aman dijalankan berulang)
--
--   kunci = 'mulai'    nilai = "2026-12-20"          tanggal mulai Peta
--   kunci = 'hari:3'   nilai = ["tes","sesi1",...]   langkah yang selesai di Hari 3
--   kunci = 'salah'    nilai = ["猫","犬",...]        kata yang pernah salah
-- ============================================================================

create table if not exists public.progres_v2 (
    user_id    uuid not null references public.profiles(id) on delete cascade,
    level      text not null check (level in ('N3','N4','N5')),
    kunci      text not null check (length(kunci) between 1 and 40),
    nilai      jsonb not null,
    diubah     timestamptz not null default now(),
    primary key (user_id, level, kunci)
);

alter table public.progres_v2 enable row level security;

drop policy if exists "progres_v2: kelola sendiri" on public.progres_v2;
create policy "progres_v2: kelola sendiri" on public.progres_v2
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
