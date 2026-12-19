// Animasi hanya jalan bila pengguna dan sistem tidak meminta gerakan dikurangi.
export function bolehGerak({ kurangi, sistemKurangi }) {
  return !kurangi && !sistemKurangi;
}
