// Mengimpor Router Express
const { Router } = require('express');
// Mengimpor bcrypt untuk membandingkan password
const bcrypt = require('bcryptjs');
// Mengimpor JWT untuk membuat token
const jwt = require('jsonwebtoken');
// Mengimpor konfigurasi
const config = require('../config');
// Mengimpor error khusus
const AppError = require('../utils/AppError');
// Mengimpor middleware login
const { authRequired } = require('../middleware/auth');

// Pabrik router auth; db di-inject agar mudah diganti saat testing
function authRoutes(db) {
  // Buat router baru
  const router = Router();

  // POST /api/auth/login  -> input: email, password  -> output: token + data user
  router.post('/login', (req, res) => {
    // Ambil email dan password dari body
    const { email, password } = req.body || {};
    // Tolak jika ada yang kosong
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Email dan password wajib diisi');
    } // Akhir validasi
    // Cari pengguna berdasarkan email (huruf kecil)
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
    // Jika pengguna tidak ada atau password salah, beri pesan yang sama (hindari bocor info)
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email atau password salah');
    } // Akhir cek kredensial
    // Susun data publik pengguna (tanpa hash password)
    const publicUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    // Tanda tangani token JWT
    const token = jwt.sign(publicUser, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
    // Kirim token dan data pengguna
    res.json({ token, user: publicUser });
  }); // Akhir route login

  // GET /api/auth/me -> data pengguna dari token
  router.get('/me', authRequired, (req, res) => {
    // Kirim data pengguna yang sudah didekode middleware
    res.json({ id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role });
  }); // Akhir route me

  // Kembalikan router
  return router;
} // Akhir authRoutes

// Ekspor pabrik router
module.exports = authRoutes;
