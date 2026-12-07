// Mengimpor kelas error agar validasi melempar error yang seragam
const AppError = require('./AppError');

// Memastikan nilai adalah string tidak kosong, lalu mengembalikan versi yang sudah di-trim
function requireString(value, field, max = 200) {
  // Tolak jika bukan string atau hanya berisi spasi
  if (typeof value !== 'string' || value.trim() === '') {
    // Lempar error validasi dengan nama field yang bermasalah
    throw new AppError(400, 'VALIDATION_ERROR', `${field} wajib diisi`);
  } // Akhir pengecekan kosong
  // Tolak jika terlalu panjang
  if (value.trim().length > max) {
    // Lempar error panjang berlebih
    throw new AppError(400, 'VALIDATION_ERROR', `${field} maksimal ${max} karakter`);
  } // Akhir pengecekan panjang
  // Kembalikan string yang sudah dirapikan
  return value.trim();
} // Akhir requireString

// Memastikan nilai adalah bilangan bulat >= min, lalu mengembalikannya sebagai number
function requireInt(value, field, min = 0) {
  // Ubah ke angka (string "3" menjadi 3)
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  // Tolak jika bukan bilangan bulat atau lebih kecil dari batas minimum
  if (!Number.isInteger(n) || n < min) {
    // Lempar error validasi angka
    throw new AppError(400, 'VALIDATION_ERROR', `${field} harus bilangan bulat >= ${min}`);
  } // Akhir pengecekan angka
  // Kembalikan angka valid
  return n;
} // Akhir requireInt

// Memastikan format email sederhana (teks@teks.teks)
function requireEmail(value, field = 'Email') {
  // Validasi dan rapikan string terlebih dahulu
  const email = requireString(value, field, 120);
  // Tolak jika tidak cocok pola email dasar
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    // Lempar error format email
    throw new AppError(400, 'VALIDATION_ERROR', `${field} tidak valid`);
  } // Akhir pengecekan pola
  // Kembalikan email huruf kecil agar unik secara konsisten
  return email.toLowerCase();
} // Akhir requireEmail

// Ekspor semua fungsi validasi
module.exports = { requireString, requireInt, requireEmail };
