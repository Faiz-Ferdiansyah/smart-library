// Mengimpor aturan bisnis
const { rules } = require('../config');
// Mengimpor error khusus
const AppError = require('../utils/AppError');
// Mengimpor fungsi tanggal dan denda
const { addDays, todayString, calculateFine, toDayNumber } = require('./fineService');

// Memastikan string tanggal valid; mengubah error biasa menjadi error validasi 400
function assertDate(value, field) {
  // Coba ubah menjadi nomor hari untuk memvalidasi format dan keberadaan tanggal
  try {
    toDayNumber(value); // Lempar error bila tidak valid
  } catch (err) {
    // Bungkus pesan error ke dalam AppError 400
    throw new AppError(400, 'VALIDATION_ERROR', `${field}: ${err.message}`);
  } // Akhir try/catch
} // Akhir assertDate

// Menambahkan informasi turunan (keterlambatan, estimasi denda, status tampilan) pada satu baris loan
function enrichLoan(loan, today = todayString()) {
  // Jika sudah dikembalikan, denda tercatat sudah final
  if (loan.status === 'dikembalikan') {
    // Hitung hari terlambat berdasarkan tanggal kembali sebenarnya
    const info = calculateFine(loan.due_date, loan.return_date);
    // Kembalikan data asli + info tambahan
    return { ...loan, late_days: info.daysLate, estimated_fine: loan.fine_amount, display_status: 'dikembalikan' };
  } // Akhir cabang dikembalikan
  // Untuk pinjaman aktif, hitung denda berjalan sampai hari ini
  const info = calculateFine(loan.due_date, today);
  // Tentukan apakah sudah lewat jatuh tempo
  const overdue = info.daysLate > 0;
  // Kembalikan data asli + info tambahan
  return { ...loan, late_days: info.daysLate, estimated_fine: info.fine, display_status: overdue ? 'terlambat' : 'dipinjam' };
} // Akhir enrichLoan

// Query dasar yang menggabungkan loan dengan nama anggota dan judul buku
const LOAN_SELECT = `
  SELECT l.*, m.name AS member_name, m.member_code AS member_code, b.title AS book_title
  FROM loans l
  JOIN members m ON m.id = l.member_id
  JOIN books b ON b.id = l.book_id
`;

// Mengambil satu loan lengkap (dengan join) berdasarkan ID
function getLoan(db, id) {
  // Jalankan query dan ambil satu baris
  return db.prepare(`${LOAN_SELECT} WHERE l.id = ?`).get(id);
} // Akhir getLoan

// PROSES INPUT: meminjam buku dengan semua validasi aturan bisnis
function borrowBook(db, { memberId, bookId, loanDate }) {
  // Pakai tanggal hari ini bila tanggal pinjam tidak dikirim
  const date = loanDate || todayString();
  // Validasi format tanggal pinjam
  assertDate(date, 'Tanggal pinjam');
  // Cari anggota
  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(memberId);
  // Tolak jika anggota tidak ditemukan
  if (!member) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Anggota tidak ditemukan');
  // Tolak jika anggota nonaktif
  if (member.status !== 'aktif') throw new AppError(422, 'MEMBER_INACTIVE', 'Anggota tidak aktif');
  // Cari buku
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
  // Tolak jika buku tidak ditemukan
  if (!book) throw new AppError(404, 'BOOK_NOT_FOUND', 'Buku tidak ditemukan');
  // Hitung total denda yang belum dibayar anggota ini
  const unpaid = db
    .prepare('SELECT COALESCE(SUM(fine_amount), 0) AS total FROM loans WHERE member_id = ? AND fine_amount > 0 AND fine_paid = 0')
    .get(memberId).total;
  // Tolak jika masih ada denda yang belum lunas
  if (unpaid > 0) throw new AppError(422, 'UNPAID_FINE', `Masih ada denda belum dibayar Rp${unpaid}`);
  // Hitung jumlah pinjaman aktif anggota
  const active = db
    .prepare("SELECT COUNT(*) AS n FROM loans WHERE member_id = ? AND status = 'dipinjam'")
    .get(memberId).n;
  // Tolak jika sudah mencapai batas maksimal pinjam
  if (active >= rules.maxActiveLoans) {
    // Pesan menyebutkan batas agar jelas bagi petugas
    throw new AppError(422, 'MAX_LOAN_REACHED', `Batas maksimal ${rules.maxActiveLoans} buku sudah tercapai`);
  } // Akhir cek batas pinjam
  // Cek apakah anggota sedang meminjam judul yang sama
  const dup = db
    .prepare("SELECT id FROM loans WHERE member_id = ? AND book_id = ? AND status = 'dipinjam'")
    .get(memberId, bookId);
  // Tolak peminjaman ganda untuk buku yang sama
  if (dup) throw new AppError(422, 'DUPLICATE_LOAN', 'Anggota sedang meminjam buku yang sama');
  // Tolak jika stok habis
  if (book.stock <= 0) throw new AppError(422, 'OUT_OF_STOCK', 'Stok buku habis');
  // Hitung tanggal jatuh tempo = tanggal pinjam + lama pinjam
  const dueDate = addDays(date, rules.loanDays);
  // Bungkus perubahan data dalam transaksi agar atomik (semua berhasil atau batal)
  const run = db.transaction(() => {
    // Simpan data peminjaman
    const info = db
      .prepare('INSERT INTO loans (member_id, book_id, loan_date, due_date) VALUES (?, ?, ?, ?)')
      .run(memberId, bookId, date, dueDate);
    // Kurangi stok buku tersedia
    db.prepare('UPDATE books SET stock = stock - 1 WHERE id = ?').run(bookId);
    // Kembalikan ID peminjaman baru
    return info.lastInsertRowid;
  }); // Akhir definisi transaksi
  // Jalankan transaksi
  const id = run();
  // Ambil data lengkap untuk respon
  return enrichLoan(getLoan(db, id), date);
} // Akhir borrowBook

// PROSES INPUT: mengembalikan buku dan menghitung denda keterlambatan
function returnBook(db, loanId, returnDate) {
  // Pakai tanggal hari ini bila tanggal kembali tidak dikirim
  const date = returnDate || todayString();
  // Validasi format tanggal kembali
  assertDate(date, 'Tanggal kembali');
  // Cari transaksi
  const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(loanId);
  // Tolak jika transaksi tidak ada
  if (!loan) throw new AppError(404, 'LOAN_NOT_FOUND', 'Transaksi tidak ditemukan');
  // Tolak jika buku sudah pernah dikembalikan
  if (loan.status === 'dikembalikan') throw new AppError(409, 'ALREADY_RETURNED', 'Buku sudah dikembalikan');
  // Tolak jika tanggal kembali lebih awal dari tanggal pinjam
  if (toDayNumber(date) < toDayNumber(loan.loan_date)) {
    // Tanggal kembali tidak masuk akal
    throw new AppError(422, 'INVALID_RETURN_DATE', 'Tanggal kembali tidak boleh sebelum tanggal pinjam');
  } // Akhir cek tanggal
  // Hitung denda memakai aturan bisnis
  const result = calculateFine(loan.due_date, date);
  // Bungkus perubahan dalam transaksi
  const run = db.transaction(() => {
    // Tandai dikembalikan, simpan tanggal, denda, dan status pembayaran (lunas otomatis jika denda 0)
    db.prepare("UPDATE loans SET status = 'dikembalikan', return_date = ?, fine_amount = ?, fine_paid = ? WHERE id = ?")
      .run(date, result.fine, result.fine === 0 ? 1 : 0, loanId);
    // Tambah kembali stok buku
    db.prepare('UPDATE books SET stock = stock + 1 WHERE id = ?').run(loan.book_id);
  }); // Akhir definisi transaksi
  // Jalankan transaksi
  run();
  // Kembalikan data loan terbaru beserta rincian denda
  return { loan: enrichLoan(getLoan(db, loanId), date), fine: result };
} // Akhir returnBook

// Menandai denda sebuah transaksi sebagai sudah dibayar
function payFine(db, loanId) {
  // Cari transaksi
  const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(loanId);
  // Tolak jika tidak ada
  if (!loan) throw new AppError(404, 'LOAN_NOT_FOUND', 'Transaksi tidak ditemukan');
  // Denda baru final setelah buku dikembalikan
  if (loan.status !== 'dikembalikan') throw new AppError(422, 'NOT_RETURNED', 'Buku belum dikembalikan');
  // Tolak jika tidak ada denda
  if (loan.fine_amount <= 0) throw new AppError(422, 'NO_FINE', 'Transaksi ini tidak memiliki denda');
  // Tolak jika sudah lunas
  if (loan.fine_paid === 1) throw new AppError(409, 'ALREADY_PAID', 'Denda sudah dibayar');
  // Tandai lunas
  db.prepare('UPDATE loans SET fine_paid = 1 WHERE id = ?').run(loanId);
  // Kembalikan data terbaru
  return enrichLoan(getLoan(db, loanId));
} // Akhir payFine

// Ekspor fungsi yang dipakai route dan test
module.exports = { borrowBook, returnBook, payFine, getLoan, enrichLoan, LOAN_SELECT };
