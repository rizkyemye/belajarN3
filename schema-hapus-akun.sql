-- ============================================================================
--  HAPUS AKUN SENDIRI — BelajarN3
--  Cara pakai: Supabase → SQL Editor → New query → tempel semua ini → RUN
--  Aman dijalankan berulang. Menjalankan berkas ini TIDAK menghapus akun siapa pun;
--  ia hanya memasang fungsi yang dipakai tombol "Hapus akun" di Profil.
-- ============================================================================
create extension if not exists pgcrypto with schema extensions;

-- Menghapus akun yang sedang masuk (bukan akun lain) setelah sandinya cocok.
-- Semua terjadi dalam satu transaksi: bila satu langkah gagal, tidak ada yang terhapus.
create or replace function public.hapus_akun(p_sandi text)
returns json
language plpgsql
security definer
set search_path = extensions, public, pg_temp
as $$
declare
  v_id   uuid := auth.uid();
  v_hash text;
  t      record;
begin
  if v_id is null then
    return json_build_object('ok', false, 'pesan', 'Harus masuk dulu.');
  end if;

  select u.encrypted_password into v_hash from auth.users u where u.id = v_id;
  if v_hash is null or v_hash = '' or crypt(coalesce(p_sandi, ''), v_hash) <> v_hash then
    perform pg_sleep(1);                                   -- memperlambat tebak-tebakan sandi
    return json_build_object('ok', false, 'pesan', 'Sandi salah.');
  end if;

  -- Semua tabel public yang menyimpan data per pengguna (kolom user_id uuid), termasuk tabel yang ditambah kelak.
  for t in
    select c.oid::regclass as nama
      from pg_catalog.pg_class c
      join pg_catalog.pg_attribute a on a.attrelid = c.oid and a.attname = 'user_id' and not a.attisdropped
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and a.atttypid = 'uuid'::regtype
  loop
    execute format('delete from %s where user_id = $1', t.nama) using v_id;
  end loop;

  delete from public.profiles p where p.id = v_id;
  delete from auth.users u where u.id = v_id;
  return json_build_object('ok', true);
end;
$$;

revoke all on function public.hapus_akun(text) from public, anon;
grant execute on function public.hapus_akun(text) to authenticated;
