// Memformat angka menjadi Rupiah, contoh 5000 -> "Rp5.000"
export function rupiah(n) {
  // Gunakan Intl bawaan browser dengan lokal Indonesia
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);
} // Akhir rupiah

// Memformat 'YYYY-MM-DD' menjadi "7 Nov 2026"; '-' bila kosong
export function tanggal(s) {
  // Kembalikan tanda strip jika tidak ada tanggal
  if (!s) return '-';
  // Pecah komponen tanggal
  const [y, m, d] = s.split('-').map(Number);
  // Buat Date di UTC agar tidak bergeser oleh zona waktu
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
} // Akhir tanggal

// Mengubah 'YYYY-MM' menjadi singkatan bulan, contoh "Jan"
export function bulan(s) {
  // Pecah tahun dan bulan
  const [y, m] = s.split('-').map(Number);
  // Ambil nama bulan singkat berbahasa Indonesia
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('id-ID', { month: 'short', timeZone: 'UTC' });
} // Akhir bulan

// Tanggal hari ini 'YYYY-MM-DD' (zona lokal browser) untuk nilai default input tanggal
export function hariIni() {
  // Ambil waktu sekarang
  const d = new Date();
  // Susun string dengan angka nol di depan
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
} // Akhir hariIni

// Peta status transaksi -> teks dan kelas warna lencana
export const STATUS_BADGE = {
  dipinjam: { label: 'Dipinjam', cls: 'bg-sky-500/15 text-sky-300' }, // Sedang dipinjam
  terlambat: { label: 'Terlambat', cls: 'bg-rose-500/15 text-rose-300' }, // Lewat jatuh tempo
  dikembalikan: { label: 'Dikembalikan', cls: 'bg-emerald-500/15 text-emerald-300' }, // Sudah kembali
}; // Akhir peta status
