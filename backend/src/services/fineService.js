// Mengimpor aturan bisnis (tarif denda, batas denda, lama pinjam)
const { rules } = require('../config');

// Jumlah milidetik dalam satu hari, dipakai untuk konversi tanggal ke nomor hari
const MS_PER_DAY = 86400000;

// Mengubah 'YYYY-MM-DD' menjadi nomor hari sejak epoch (UTC) agar bebas masalah zona waktu
function toDayNumber(dateStr) {
  // Tolak jika bukan string berformat YYYY-MM-DD
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    // Lempar error agar pemanggil tahu format salah
    throw new Error('Format tanggal harus YYYY-MM-DD');
  } // Akhir cek format
  // Pecah string menjadi tahun, bulan, dan hari berupa angka
  const [y, m, d] = dateStr.split('-').map(Number);
  // Buat timestamp UTC (bulan di JavaScript dimulai dari 0)
  const ms = Date.UTC(y, m - 1, d);
  // Buat objek Date untuk memeriksa apakah tanggal benar-benar ada (mis. 30 Februari)
  const check = new Date(ms);
  // Jika komponen hasil tidak sama dengan input, berarti tanggal tidak valid
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    // Lempar error tanggal tidak valid
    throw new Error('Tanggal tidak valid');
  } // Akhir cek keberadaan tanggal
  // Kembalikan nomor hari (pembulatan ke bawah)
  return Math.floor(ms / MS_PER_DAY);
} // Akhir toDayNumber

// Menambah sejumlah hari pada tanggal 'YYYY-MM-DD' dan mengembalikan string tanggal baru
function addDays(dateStr, days) {
  // Hitung timestamp tanggal awal lalu tambah hari dalam milidetik
  const ms = (toDayNumber(dateStr) + days) * MS_PER_DAY;
  // Ambil bagian tanggal saja dari format ISO (10 karakter pertama)
  return new Date(ms).toISOString().slice(0, 10);
} // Akhir addDays

// Mengembalikan tanggal hari ini (zona waktu lokal server) dalam format 'YYYY-MM-DD'
function todayString() {
  // Ambil waktu sekarang
  const now = new Date();
  // Susun tahun-bulan-hari dengan angka nol di depan bila perlu
  const mm = String(now.getMonth() + 1).padStart(2, '0'); // Bulan 2 digit
  const dd = String(now.getDate()).padStart(2, '0'); // Hari 2 digit
  // Gabungkan menjadi string tanggal
  return `${now.getFullYear()}-${mm}-${dd}`;
} // Akhir todayString

// Menghitung jumlah hari terlambat (0 jika tepat waktu atau lebih awal)
function daysLate(dueDate, returnDate) {
  // Selisih nomor hari; nilai negatif dipotong menjadi 0
  return Math.max(0, toDayNumber(returnDate) - toDayNumber(dueDate));
} // Akhir daysLate

// Menghitung denda: hari terlambat x tarif, dibatasi denda maksimal
function calculateFine(dueDate, returnDate, options = rules) {
  // Hitung berapa hari terlambat
  const late = daysLate(dueDate, returnDate);
  // Hitung denda mentah sebelum dibatasi
  const raw = late * options.finePerDay;
  // Terapkan batas maksimal denda
  const fine = Math.min(raw, options.maxFine);
  // Kembalikan rincian lengkap agar mudah diuji dan ditampilkan
  return { daysLate: late, rawFine: raw, fine, capped: raw > options.maxFine };
} // Akhir calculateFine

// Ekspor semua fungsi agar bisa dipakai service lain dan unit test
module.exports = { toDayNumber, addDays, todayString, daysLate, calculateFine };
