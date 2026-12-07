// Kelas error khusus agar setiap kegagalan bisnis punya status HTTP dan kode yang jelas
class AppError extends Error {
  // Konstruktor menerima status HTTP, kode unik (untuk assert di test), dan pesan
  constructor(status, code, message) {
    super(message); // Teruskan pesan ke kelas Error bawaan
    this.name = 'AppError'; // Beri nama agar mudah dikenali di log
    this.status = status; // Simpan status HTTP (400, 404, 422, dst.)
    this.code = code; // Simpan kode error, misalnya OUT_OF_STOCK
  } // Akhir konstruktor
} // Akhir kelas

// Ekspor kelas agar dapat dipakai di service dan route
module.exports = AppError;
