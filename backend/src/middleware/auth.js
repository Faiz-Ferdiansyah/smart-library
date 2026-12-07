// Mengimpor library JWT untuk memverifikasi token
const jwt = require('jsonwebtoken');
// Mengimpor konfigurasi (kunci rahasia)
const config = require('../config');
// Mengimpor error khusus
const AppError = require('../utils/AppError');

// Middleware: wajib login (token Bearer valid)
function authRequired(req, res, next) {
  // Ambil header Authorization
  const header = req.headers.authorization || '';
  // Format yang benar: "Bearer <token>"
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  // Tolak jika token tidak ada
  if (!token) return next(new AppError(401, 'UNAUTHORIZED', 'Silakan login terlebih dahulu'));
  // Coba verifikasi token
  try {
    // Simpan data pengguna dari token ke req.user
    req.user = jwt.verify(token, config.jwtSecret);
    // Lanjut ke handler berikutnya
    return next();
  } catch (err) {
    // Token rusak atau kedaluwarsa
    return next(new AppError(401, 'INVALID_TOKEN', 'Token tidak valid atau sudah kedaluwarsa'));
  } // Akhir try/catch
} // Akhir authRequired

// Middleware pembuat aturan: hanya peran tertentu yang boleh lewat
function requireRole(...roles) {
  // Kembalikan middleware sebenarnya
  return (req, res, next) => {
    // Tolak jika peran pengguna tidak termasuk daftar yang diizinkan
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki akses untuk aksi ini'));
    } // Akhir cek peran
    // Lanjut jika diizinkan
    return next();
  }; // Akhir middleware
} // Akhir requireRole

// Ekspor kedua middleware
module.exports = { authRequired, requireRole };
