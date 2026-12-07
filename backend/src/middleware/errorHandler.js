// Middleware untuk rute yang tidak ditemukan
function notFound(req, res) {
  // Kirim respon 404 dengan format error standar
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan' } });
} // Akhir notFound

// Middleware penangan error terpusat (harus punya 4 parameter agar dikenali Express)
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Error dari JSON body yang rusak
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'BAD_JSON', message: 'Body JSON tidak valid' } });
  } // Akhir cek JSON
  // Error bisnis yang kita lempar sendiri
  if (err.name === 'AppError') {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  } // Akhir cek AppError
  // Pelanggaran UNIQUE di SQLite (mis. email atau ISBN kembar)
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: { code: 'DUPLICATE', message: 'Data dengan nilai unik yang sama sudah ada' } });
  } // Akhir cek duplikat
  // Error lain dianggap kesalahan server
  console.error(err); // Cetak ke log untuk debugging
  return res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Terjadi kesalahan pada server' } });
} // Akhir errorHandler

// Ekspor kedua middleware
module.exports = { notFound, errorHandler };
