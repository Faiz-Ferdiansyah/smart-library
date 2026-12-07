// Mengimpor driver SQLite sinkron (sederhana dan cepat untuk proyek kuliah)
const Database = require('better-sqlite3');
// Modul bawaan Node.js untuk operasi file dan folder
const fs = require('fs');
// Modul bawaan Node.js untuk menyusun path
const path = require('path');

// Membuat koneksi database sekaligus tabel-tabelnya; ':memory:' dipakai saat testing
function createDb(filename = ':memory:') {
  // Jika memakai file, pastikan foldernya sudah ada
  if (filename !== ':memory:') {
    // Buat folder induk bila belum ada
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  } // Akhir pembuatan folder
  // Buka (atau buat) database
  const db = new Database(filename);
  // Aktifkan foreign key agar relasi antar tabel dijaga SQLite
  db.pragma('foreign_keys = ON');
  // Jalankan semua perintah pembuatan tabel sekaligus
  db.exec(`
    -- Tabel pengguna sistem (admin/petugas)
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,            -- ID otomatis
      name TEXT NOT NULL,                              -- Nama pengguna
      email TEXT NOT NULL UNIQUE,                      -- Email unik untuk login
      password_hash TEXT NOT NULL,                     -- Hash bcrypt, bukan password asli
      role TEXT NOT NULL DEFAULT 'petugas'             -- Peran: admin atau petugas
    );
    -- Tabel buku beserta stok
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,            -- ID otomatis
      isbn TEXT NOT NULL UNIQUE,                       -- Kode/ISBN unik
      title TEXT NOT NULL,                             -- Judul buku
      author TEXT NOT NULL,                            -- Penulis
      category TEXT NOT NULL,                          -- Kategori buku
      total_stock INTEGER NOT NULL CHECK (total_stock >= 0), -- Jumlah eksemplar total
      stock INTEGER NOT NULL CHECK (stock >= 0),       -- Jumlah eksemplar tersedia
      created_at TEXT NOT NULL DEFAULT (date('now'))   -- Tanggal data dibuat
    );
    -- Tabel anggota perpustakaan
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,            -- ID otomatis
      member_code TEXT UNIQUE,                         -- Kode anggota (AG0001, dst.)
      name TEXT NOT NULL,                              -- Nama anggota
      email TEXT NOT NULL UNIQUE,                      -- Email unik
      phone TEXT,                                      -- Nomor telepon (opsional)
      status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'nonaktif')), -- Status keanggotaan
      created_at TEXT NOT NULL DEFAULT (date('now'))   -- Tanggal bergabung
    );
    -- Tabel transaksi peminjaman dan pengembalian
    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,            -- ID otomatis
      member_id INTEGER NOT NULL REFERENCES members(id), -- Peminjam
      book_id INTEGER NOT NULL REFERENCES books(id),   -- Buku yang dipinjam
      loan_date TEXT NOT NULL,                         -- Tanggal pinjam (YYYY-MM-DD)
      due_date TEXT NOT NULL,                          -- Batas kembali (YYYY-MM-DD)
      return_date TEXT,                                -- Tanggal kembali (NULL = belum kembali)
      fine_amount INTEGER NOT NULL DEFAULT 0,          -- Denda dalam Rupiah
      fine_paid INTEGER NOT NULL DEFAULT 0,            -- 0 = belum dibayar, 1 = lunas
      status TEXT NOT NULL DEFAULT 'dipinjam' CHECK (status IN ('dipinjam', 'dikembalikan')) -- Status transaksi
    );
  `); // Akhir pembuatan tabel
  // Kembalikan koneksi siap pakai
  return db;
} // Akhir createDb

// Ekspor fungsi pembuat database
module.exports = { createDb };
