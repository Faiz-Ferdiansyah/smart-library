// Mengimpor konfigurasi
const config = require('./config');
// Mengimpor pembuat database
const { createDb } = require('./db');
// Mengimpor pengisi data contoh
const { seedIfEmpty } = require('./seed');
// Mengimpor pembuat aplikasi Express
const { createApp } = require('./app');

// Buka database file dan buat tabel bila belum ada
const db = createDb(config.dbPath);
// Isi data contoh hanya jika database masih kosong
if (seedIfEmpty(db)) console.log('Data contoh berhasil dibuat (admin@smartlibrary.test / admin123)');
// Buat aplikasi
const app = createApp(db);
// Jalankan server pada port yang dikonfigurasi
app.listen(config.port, () => {
  // Cetak alamat server agar mudah diklik
  console.log(`Smart Library API berjalan di http://localhost:${config.port}`);
}); // Akhir listen
