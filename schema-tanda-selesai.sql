-- ============================================================================
-- TAMBAHAN UNTUK CEKLIS "SUDAH DIPELAJARI" (Bunpou) & "SUDAH DIKERJAKAN" (Dokkai)
-- Tempel SELURUH isi file ini ke: Supabase → SQL Editor → New query → Run
-- (aman dijalankan berulang)
--
--   jenis = 'bunpou'      kunci = nama pola (mis. 〜ことはない)
--   jenis = 'dokkai'      kunci = nomor hari bacaan; benar/total = skor terbaik
--   jenis = 'dokkai-info' kunci = id bacaan Email & info; benar/total = skor terbaik
-- ============================================================================

create table if not exists public.tanda_selesai (
    user_id    uuid not null references public.profiles(id) on delete cascade,
    level      text not null default 'N3',
    jenis      text not null check (jenis in ('bunpou','dokkai','dokkai-info')),
    kunci      text not null check (length(kunci) between 1 and 200),
    benar      int,
    total      int,
    tgl        date not null default current_date,
    primary key (user_id, level, jenis, kunci)
);

alter table public.tanda_selesai enable row level security;

drop policy if exists "tanda: kelola sendiri" on public.tanda_selesai;
create policy "tanda: kelola sendiri" on public.tanda_selesai
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
