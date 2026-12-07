// Mengimpor Router Express
const { Router } = require('express');
// Mengimpor error khusus
const AppError = require('../utils/AppError');
// Mengimpor validasi input
const { requireString, requireInt } = require('../utils/validate');
// Mengimpor middleware peran
const { requireRole } = require('../middleware/auth');

// Pabrik router buku
function booksRoutes(db) {
  // Buat router baru
  const router = Router();

  // GET /api/books?search=&category=&status=tersedia|habis -> daftar buku
  router.get('/', (req, res) => {
    // Ambil parameter filter dengan nilai default kosong
    const { search = '', category = '', status = '' } = req.query;
    // Kumpulan kondisi WHERE dan parameternya
    const where = [];
    const params = [];
    // Filter pencarian pada judul, penulis, atau kode
    if (search) {
      where.push('(title LIKE ? OR author LIKE ? OR isbn LIKE ?)'); // Kondisi LIKE
      const like = `%${search}%`; // Pola pencarian
      params.push(like, like, like); // Tiga parameter untuk tiga kolom
    } // Akhir filter pencarian
    // Filter kategori
    if (category) { where.push('category = ?'); params.push(category); }
    // Filter ketersediaan stok
    if (status === 'tersedia') where.push('stock > 0');
    else if (status === 'habis') where.push('stock = 0');
    // Susun query akhir
    const sql = `SELECT * FROM books ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY title`;
    // Kirim hasil
    res.json(db.prepare(sql).all(...params));
  }); // Akhir daftar buku

  // GET /api/books/categories -> daftar kategori unik
  router.get('/categories', (req, res) => {
    // Ambil kategori berbeda dan ubah menjadi array string
    res.json(db.prepare('SELECT DISTINCT category FROM books ORDER BY category').all().map((r) => r.category));
  }); // Akhir kategori

  // GET /api/books/popular -> judul terpopuler untuk "Pencarian Populer"
  router.get('/popular', (req, res) => {
    // Urutkan berdasarkan jumlah peminjaman terbanyak
    res.json(
      db.prepare(`SELECT b.title FROM books b LEFT JOIN loans l ON l.book_id = b.id
                  GROUP BY b.id ORDER BY COUNT(l.id) DESC, b.title LIMIT 5`).all().map((r) => r.title)
    );
  }); // Akhir populer

  // GET /api/books/:id -> detail satu buku
  router.get('/:id', (req, res) => {
    // Cari buku
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    // Tolak jika tidak ada
    if (!book) throw new AppError(404, 'BOOK_NOT_FOUND', 'Buku tidak ditemukan');
    // Kirim buku
    res.json(book);
  }); // Akhir detail

  // POST /api/books -> tambah buku (INPUT data buku)
  router.post('/', (req, res) => {
    // Validasi seluruh field
    const body = req.body || {};
    const isbn = requireString(body.isbn, 'Kode/ISBN', 40);
    const title = requireString(body.title, 'Judul', 200);
    const author = requireString(body.author, 'Penulis', 150);
    const category = requireString(body.category, 'Kategori', 60);
    const totalStock = requireInt(body.total_stock, 'Total stok', 0);
    // Simpan; stok tersedia awal = total stok
    const info = db
      .prepare('INSERT INTO books (isbn, title, author, category, total_stock, stock) VALUES (?, ?, ?, ?, ?, ?)')
      .run(isbn, title, author, category, totalStock, totalStock);
    // Kirim buku yang baru dibuat dengan status 201
    res.status(201).json(db.prepare('SELECT * FROM books WHERE id = ?').get(info.lastInsertRowid));
  }); // Akhir tambah

  // PUT /api/books/:id -> ubah buku
  router.put('/:id', (req, res) => {
    // Cari buku lama
    const old = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    // Tolak jika tidak ada
    if (!old) throw new AppError(404, 'BOOK_NOT_FOUND', 'Buku tidak ditemukan');
    // Validasi field baru
    const body = req.body || {};
    const isbn = requireString(body.isbn, 'Kode/ISBN', 40);
    const title = requireString(body.title, 'Judul', 200);
    const author = requireString(body.author, 'Penulis', 150);
    const category = requireString(body.category, 'Kategori', 60);
    const totalStock = requireInt(body.total_stock, 'Total stok', 0);
    // Selisih total stok diterapkan juga ke stok tersedia
    const newStock = old.stock + (totalStock - old.total_stock);
    // Total stok tidak boleh lebih kecil dari jumlah buku yang sedang dipinjam
    if (newStock < 0) throw new AppError(422, 'STOCK_BELOW_BORROWED', 'Total stok lebih kecil dari jumlah buku yang sedang dipinjam');
    // Simpan perubahan
    db.prepare('UPDATE books SET isbn = ?, title = ?, author = ?, category = ?, total_stock = ?, stock = ? WHERE id = ?')
      .run(isbn, title, author, category, totalStock, newStock, old.id);
    // Kirim data terbaru
    res.json(db.prepare('SELECT * FROM books WHERE id = ?').get(old.id));
  }); // Akhir ubah

  // DELETE /api/books/:id -> hapus buku (khusus admin)
  router.delete('/:id', requireRole('admin'), (req, res) => {
    // Cari buku
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    // Tolak jika tidak ada
    if (!book) throw new AppError(404, 'BOOK_NOT_FOUND', 'Buku tidak ditemukan');
    // Tolak jika punya riwayat transaksi agar data laporan tetap utuh
    const used = db.prepare('SELECT COUNT(*) AS n FROM loans WHERE book_id = ?').get(book.id).n;
    if (used > 0) throw new AppError(409, 'BOOK_HAS_LOANS', 'Buku memiliki riwayat peminjaman dan tidak bisa dihapus');
    // Hapus buku
    db.prepare('DELETE FROM books WHERE id = ?').run(book.id);
    // 204 = berhasil tanpa isi
    res.status(204).end();
  }); // Akhir hapus

  // Kembalikan router
  return router;
} // Akhir booksRoutes

// Ekspor pabrik router
module.exports = booksRoutes;
