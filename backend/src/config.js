// Memuat variabel dari file .env ke dalam process.env
require('dotenv').config(); // Jalankan dotenv agar nilai .env terbaca

// Objek konfigurasi tunggal yang dipakai oleh seluruh aplikasi
const config = {
  // Port server; jika tidak diatur di .env maka pakai 4000
  port: Number(process.env.PORT) || 4000,
  // Kunci rahasia JWT; nilai default hanya untuk pengembangan lokal
  jwtSecret: process.env.JWT_SECRET || 'rahasia-dev-ganti-di-produksi',
  // Masa berlaku token login
  jwtExpiresIn: '8h',
  // Lokasi file database SQLite
  dbPath: process.env.DB_PATH || './data/library.db',
  // ===== ATURAN BISNIS (sumber utama kasus uji) =====
  rules: {
    // Lama peminjaman standar dalam hari
    loanDays: 7,
    // Tarif denda per hari keterlambatan (Rupiah)
    finePerDay: 1000,
    // Batas maksimal denda untuk satu peminjaman (Rupiah)
    maxFine: 20000,
    // Jumlah maksimal buku yang boleh dipinjam bersamaan oleh satu anggota
    maxActiveLoans: 3,
  },
}; // Akhir objek konfigurasi

// Ekspor agar bisa di-import file lain
module.exports = config;
