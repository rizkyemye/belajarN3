-- ============================================================================
-- TOMBOL "LAPORKAN SOAL" (app/)
-- Tempel SELURUH isi file ini ke: Supabase → SQL Editor → New query → Run
-- (aman dijalankan berulang)
--
-- Pengguna hanya bisa MENGIRIM laporan atas namanya sendiri, tidak bisa membaca laporan siapa pun.
-- Cara melihat: Supabase → Table Editor → laporan_soal, atau jalankan di SQL Editor:
--   select level, hari, alasan, tanya, jawaban, dipilih, count(*) over (partition by level, tanya) as jumlah
--   from public.laporan_soal where not selesai order by jumlah desc, dibuat desc;
-- Setelah soalnya dibenerin, centang kolom "selesai".
-- ============================================================================

create table if not exists public.laporan_soal (
    id         bigint generated always as identity primary key,
    user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
    level      text not null check (level in ('N3','N4','N5')),
    hari       int,
    tipe       text not null check (length(tipe) <= 40),
    tanya      text not null check (length(tanya) between 1 and 500),
    pilihan    jsonb not null check (length(pilihan::text) <= 2000),
    jawaban    text not null check (length(jawaban) <= 200),
    dipilih    text check (length(dipilih) <= 200),
    alasan     text not null check (alasan in ('jawaban','ganda','arti','suara')),
    selesai    boolean not null default false,
    dibuat     timestamptz not null default now(),
    unique (user_id, level, tanya, alasan)
);

alter table public.laporan_soal enable row level security;
revoke all on public.laporan_soal from anon, authenticated;
grant insert (level, hari, tipe, tanya, pilihan, jawaban, dipilih, alasan) on public.laporan_soal to authenticated;

drop policy if exists "laporan: kirim sendiri" on public.laporan_soal;
create policy "laporan: kirim sendiri" on public.laporan_soal
    for insert to authenticated with check (auth.uid() = user_id);
