-- ============================================================================
--  PERINGKAT MINGGUAN GAME KERJA SAMBILAN — BelajarN3
--  Cara pakai: Supabase → SQL Editor → New query → tempel semua ini → RUN
--  Aman dijalankan berulang. Tidak mengubah atau menghapus data yang sudah ada.
--
--  Hanya pemain yang memilih ikut yang tercatat, dengan nama panggilan pilihannya sendiri.
--  Tabel tidak bisa dibaca atau ditulis langsung; semuanya lewat empat fungsi di bawah.
--  Minggu baru mulai Senin jam 05.00 WIB, sama dengan pergantian hari di aplikasi.
-- ============================================================================
create table if not exists public.papan_kerja (
    user_id  uuid primary key references public.profiles(id) on delete cascade,
    nama     text not null,
    minggu   date not null,
    bintang  integer not null default 0,
    koin     integer not null default 0,
    pangkat  smallint not null default 0,
    terakhir timestamptz
);
create unique index if not exists papan_kerja_nama on public.papan_kerja (lower(nama));
create index if not exists papan_kerja_urut on public.papan_kerja (minggu, bintang desc, koin desc);

alter table public.papan_kerja enable row level security;   -- tanpa kebijakan = tertutup
revoke all on table public.papan_kerja from public, anon, authenticated;

create or replace function public.minggu_kerja()
returns date language sql stable set search_path = pg_catalog, pg_temp
as $$ select date_trunc('week', (now() at time zone 'Asia/Jakarta') - interval '5 hours')::date $$;

-- Ikut peringkat, atau ganti nama panggilan.
create or replace function public.ikut_papan(p_nama text)
returns json language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_id uuid := auth.uid(); v_nama text := btrim(regexp_replace(coalesce(p_nama, ''), '\s+', ' ', 'g'));
begin
  if v_id is null then return json_build_object('ok', false, 'pesan', 'Masuk dulu, ya.'); end if;
  if v_nama !~ '^[A-Za-z0-9_ .ぁ-ゖァ-ヺー一-龯々-]{2,16}$' then
    return json_build_object('ok', false, 'pesan', 'Nama 2 sampai 16 huruf atau angka.');
  end if;
  insert into public.papan_kerja (user_id, nama, minggu) values (v_id, v_nama, public.minggu_kerja())
    on conflict (user_id) do update set nama = excluded.nama;
  return json_build_object('ok', true, 'nama', v_nama);
exception when unique_violation then
  return json_build_object('ok', false, 'pesan', 'Nama itu sudah dipakai. Coba yang lain.');
end;
$$;

create or replace function public.keluar_papan()
returns void language sql security definer set search_path = public, pg_temp
as $$ delete from public.papan_kerja where user_id = auth.uid() $$;

-- Tambah hasil satu shift. Dibatasi: nilai wajar satu shift, dan paling cepat satu shift tiap 40 detik.
create or replace function public.catat_kerja(p_bintang integer, p_koin integer, p_pangkat integer)
returns boolean language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_minggu date := public.minggu_kerja();
begin
  if auth.uid() is null or coalesce(p_bintang, 0) not between 1 and 3 then return false; end if;
  update public.papan_kerja
     set bintang  = case when minggu = v_minggu then bintang else 0 end + p_bintang,
         koin     = case when minggu = v_minggu then koin else 0 end + least(greatest(coalesce(p_koin, 0), 0), 600),
         pangkat  = least(greatest(coalesce(p_pangkat, 0), 0), 4),
         minggu   = v_minggu,
         terakhir = now()
   where user_id = auth.uid() and (terakhir is null or terakhir < now() - interval '40 seconds');
  return found;
end;
$$;

-- 20 teratas minggu ini, ditambah posisi sendiri. Tidak pernah mengirim id atau username akun.
create or replace function public.lihat_papan()
returns json language sql stable security definer set search_path = public, pg_temp
as $$
  with urut as (
    select user_id, nama, bintang, koin, pangkat,
           row_number() over (order by bintang desc, koin desc, terakhir) as no
      from public.papan_kerja where minggu = public.minggu_kerja() and bintang > 0
  )
  select json_build_object(
    'daftar', coalesce((select json_agg(json_build_object('no', no, 'nama', nama, 'bintang', bintang, 'koin', koin, 'pangkat', pangkat,
                'aku', user_id is not distinct from auth.uid()) order by no) from urut where no <= 20), '[]'::json),
    'aku', (select json_build_object('nama', p.nama, 'no', u.no, 'bintang', coalesce(u.bintang, 0), 'koin', coalesce(u.koin, 0), 'pangkat', p.pangkat)
              from public.papan_kerja p left join urut u on u.user_id = p.user_id where p.user_id = auth.uid()))
$$;

revoke all on function public.ikut_papan(text), public.keluar_papan(), public.catat_kerja(integer, integer, integer), public.lihat_papan(), public.minggu_kerja() from public, anon;
grant execute on function public.ikut_papan(text), public.keluar_papan(), public.catat_kerja(integer, integer, integer) to authenticated;
grant execute on function public.lihat_papan() to anon, authenticated;
