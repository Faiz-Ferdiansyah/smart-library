// Mengimpor Router Express
const { Router } = require('express');
// Mengimpor error khusus
const AppError = require('../utils/AppError');
// Mengimpor validasi angka
const { requireInt } = require('../utils/validate');
// Mengimpor fungsi layanan peminjaman
const { borrowBook, returnBook, payFine, getLoan, enrichLoan, LOAN_SELECT } = require('../services/loanService');
// Mengimpor fungsi denda dan tanggal
const { calculateFine, todayString } = require('../services/fineService');

// Pabrik router peminjaman
function loansRoutes(db) {
  // Buat router baru
  const router = Router();

  // GET /api/loans?status=&memberId=&search= -> daftar transaksi
  router.get('/', (req, res) => {
    // Ambil filter dari query string
    const { status = '', memberId = '', search = '' } = req.query;
    // Susun kondisi dinamis
    const where = [];
    const params = [];
    // Filter anggota
    if (memberId) { where.push('l.member_id = ?'); params.push(Number(memberId)); }
    // Filter pencarian nama anggota atau judul buku
    if (search) { where.push('(m.name LIKE ? OR b.title LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    // Susun klausa WHERE
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    // Ambil data dan perkaya
    let rows = db.prepare(`${LOAN_SELECT} ${clause} ORDER BY l.id DESC`).all(...params).map((l) => enrichLoan(l));
    // Filter status tampilan (dipinjam/terlambat/dikembalikan)
    if (status) rows = rows.filter((l) => l.display_status === status);
    // Kirim hasil
    res.json(rows);
  }); // Akhir daftar

  // GET /api/loans/calculator?dueDate=&returnDate= -> simulasi denda tanpa menyimpan data
  router.get('/calculator', (req, res) => {
    // Ambil dua tanggal dari query
    const { dueDate, returnDate } = req.query;
    // Hitung denda; error format ditangkap menjadi 400
    try {
      res.json(calculateFine(dueDate, returnDate));
    } catch (err) {
      throw new AppError(400, 'VALIDATION_ERROR', err.message);
    } // Akhir try/catch
  }); // Akhir kalkulator

  // GET /api/loans/:id -> detail transaksi
  router.get('/:id', (req, res) => {
    // Cari transaksi lengkap
    const loan = getLoan(db, req.params.id);
    // Tolak jika tidak ada
    if (!loan) throw new AppError(404, 'LOAN_NOT_FOUND', 'Transaksi tidak ditemukan');
    // Kirim data yang sudah diperkaya
    res.json(enrichLoan(loan));
  }); // Akhir detail

  // POST /api/loans -> PEMINJAMAN (input: memberId, bookId, loanDate opsional)
  router.post('/', (req, res) => {
    // Ambil dan validasi body
    const body = req.body || {};
    const memberId = requireInt(body.memberId, 'ID anggota', 1);
    const bookId = requireInt(body.bookId, 'ID buku', 1);
    // Proses peminjaman lewat service (semua aturan bisnis ada di sana)
    const loan = borrowBook(db, { memberId, bookId, loanDate: body.loanDate });
    // 201 = data baru berhasil dibuat
    res.status(201).json(loan);
  }); // Akhir pinjam

  // POST /api/loans/:id/return -> PENGEMBALIAN (input: returnDate opsional)
  router.post('/:id/return', (req, res) => {
    // Pastikan ID berupa angka
    const id = requireInt(req.params.id, 'ID transaksi', 1);
    // Proses pengembalian dan hitung denda
    res.json(returnBook(db, id, (req.body || {}).returnDate));
  }); // Akhir kembali

  // GET /api/loans/:id/fine-preview?returnDate= -> hitung denda sebelum menyimpan pengembalian
  router.get('/:id/fine-preview', (req, res) => {
    // Cari transaksi
    const loan = getLoan(db, req.params.id);
    // Tolak jika tidak ada
    if (!loan) throw new AppError(404, 'LOAN_NOT_FOUND', 'Transaksi tidak ditemukan');
    // Gunakan tanggal dari query atau hari ini
    const date = req.query.returnDate || todayString();
    // Hitung denda; error format ditangkap menjadi 400
    try {
      res.json({ dueDate: loan.due_date, returnDate: date, ...calculateFine(loan.due_date, date) });
    } catch (err) {
      throw new AppError(400, 'VALIDATION_ERROR', err.message);
    } // Akhir try/catch
  }); // Akhir preview

  // POST /api/loans/:id/pay-fine -> bayar denda
  router.post('/:id/pay-fine', (req, res) => {
    // Pastikan ID valid
    const id = requireInt(req.params.id, 'ID transaksi', 1);
    // Tandai denda lunas
    res.json(payFine(db, id));
  }); // Akhir bayar

  // Kembalikan router
  return router;
} // Akhir loansRoutes

// Ekspor pabrik router
module.exports = loansRoutes;
