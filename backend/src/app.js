// Mengimpor framework web Express
const express = require('express');
// Modul bawaan Node.js untuk path dan file
const path = require('path');
const fs = require('fs');
// Mengimpor CORS agar frontend (port berbeda) boleh memanggil API
const cors = require('cors');
// Mengimpor middleware autentikasi
const { authRequired } = require('./middleware/auth');
// Mengimpor penangan error dan 404
const { notFound, errorHandler } = require('./middleware/errorHandler');
// Mengimpor semua router
const authRoutes = require('./routes/auth');
const booksRoutes = require('./routes/books');
const membersRoutes = require('./routes/members');
const loansRoutes = require('./routes/loans');
const reportsRoutes = require('./routes/reports');

// Pabrik aplikasi: menerima db sehingga test bisa memakai database in-memory
function createApp(db) {
  // Buat instance Express
  const app = express();
  // Izinkan permintaan lintas origin
  app.use(cors());
  // Baca body JSON otomatis
  app.use(express.json());
  // Endpoint cek kesehatan server (tanpa login)
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  // Rute login (publik)
  app.use('/api/auth', authRoutes(db));
  // Semua rute di bawah ini wajib login
  app.use('/api/books', authRequired, booksRoutes(db));
  app.use('/api/members', authRequired, membersRoutes(db));
  app.use('/api/loans', authRequired, loansRoutes(db));
  app.use('/api/reports', authRequired, reportsRoutes(db));
  // Endpoint tidak dikenal -> 404
  app.use('/api', notFound);
  // Sajikan hasil build frontend (jika ada) agar cukup satu layanan saat hosting
  const dist = path.join(__dirname, '../../frontend/dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist)); // File statis frontend
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html'))); // Semua halaman lain -> React
  }
  // Penangan error terpusat (harus paling akhir)
  app.use(errorHandler);
  // Kembalikan aplikasi
  return app;
} // Akhir createApp

// Ekspor pabrik aplikasi
module.exports = { createApp };
