// Mengimpor query dasar loan dan fungsi pengayaan data
const { LOAN_SELECT, enrichLoan } = require('./loanService');
// Mengimpor fungsi tanggal
const { todayString } = require('./fineService');

// LAPORAN DENDA: denda tercatat (sudah kembali) + estimasi denda berjalan (belum kembali tapi terlambat)
function finesReport(db, today = todayString()) {
  // Ambil semua transaksi lalu perkaya dengan info keterlambatan
  const all = db.prepare(`${LOAN_SELECT} ORDER BY l.id DESC`).all().map((l) => enrichLoan(l, today));
  // Simpan hanya transaksi yang memiliki denda (final atau estimasi)
  const rows = all.filter((l) => l.estimated_fine > 0);
  // Total denda yang sudah dibayar
  const paid = rows.filter((l) => l.status === 'dikembalikan' && l.fine_paid === 1).reduce((s, l) => s + l.fine_amount, 0);
  // Total denda final yang belum dibayar
  const unpaid = rows.filter((l) => l.status === 'dikembalikan' && l.fine_paid === 0).reduce((s, l) => s + l.fine_amount, 0);
  // Total estimasi denda dari buku yang masih dipinjam dan terlambat
  const running = rows.filter((l) => l.status === 'dipinjam').reduce((s, l) => s + l.estimated_fine, 0);
  // Kembalikan baris dan ringkasan
  return { rows, totals: { paid, unpaid, running, all: paid + unpaid + running } };
} // Akhir finesReport

// LAPORAN STOK: stok tersedia, dipinjam, dan total tiap buku
function stockReport(db) {
  // Hitung jumlah sedang dipinjam sebagai total - tersedia
  return db
    .prepare('SELECT id, isbn, title, author, category, total_stock, stock, (total_stock - stock) AS borrowed FROM books ORDER BY title')
    .all();
} // Akhir stockReport

// LAPORAN RIWAYAT: semua transaksi, bisa difilter per anggota dan status tampilan
function historyReport(db, { memberId, status } = {}, today = todayString()) {
  // Susun kondisi WHERE secara dinamis
  const where = []; // Daftar kondisi
  const params = []; // Daftar parameter untuk kondisi
  // Filter anggota bila ada
  if (memberId) { where.push('l.member_id = ?'); params.push(Number(memberId)); }
  // Susun klausa WHERE final
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  // Ambil dan perkaya data
  let rows = db.prepare(`${LOAN_SELECT} ${clause} ORDER BY l.id DESC`).all(...params).map((l) => enrichLoan(l, today));
  // Filter status tampilan (dipinjam/terlambat/dikembalikan) setelah pengayaan
  if (status) rows = rows.filter((l) => l.display_status === status);
  // Kembalikan hasil
  return rows;
} // Akhir historyReport

// DASHBOARD: ringkasan angka, grafik bulanan, buku terpopuler, aktivitas, dan distribusi kategori
function dashboardStats(db, today = todayString()) {
  // Hitung total judul buku
  const totalBooks = db.prepare('SELECT COUNT(*) AS n FROM books').get().n;
  // Hitung total anggota
  const totalMembers = db.prepare('SELECT COUNT(*) AS n FROM members').get().n;
  // Hitung peminjaman aktif
  const activeLoans = db.prepare("SELECT COUNT(*) AS n FROM loans WHERE status = 'dipinjam'").get().n;
  // Ambil laporan denda untuk jumlah terlambat dan total denda
  const fines = finesReport(db, today);
  // Hitung jumlah buku terlambat (belum kembali & lewat jatuh tempo)
  const overdue = fines.rows.filter((l) => l.status === 'dipinjam').length;
  // Siapkan 12 bulan terakhir (termasuk bulan ini) sebagai kerangka grafik
  const months = []; // Daftar 'YYYY-MM'
  const [ty, tm] = today.split('-').map(Number); // Tahun dan bulan hari ini
  // Mundur dari 11 bulan lalu sampai bulan ini
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(ty, tm - 1 - i, 1)); // Tanggal awal bulan ke-i mundur
    months.push(d.toISOString().slice(0, 7)); // Simpan 'YYYY-MM'
  } // Akhir loop bulan
  // Hitung jumlah peminjaman per bulan dari database
  const perMonth = Object.fromEntries(
    db.prepare("SELECT substr(loan_date, 1, 7) AS month, COUNT(*) AS total FROM loans GROUP BY month").all().map((r) => [r.month, r.total])
  );
  // Gabungkan kerangka bulan dengan data (default 0)
  const monthly = months.map((m) => ({ month: m, total: perMonth[m] || 0 }));
  // Ambil 5 buku paling sering dipinjam
  const topBooks = db
    .prepare(`SELECT b.id, b.title, b.author, b.category, COUNT(l.id) AS total
              FROM books b JOIN loans l ON l.book_id = b.id
              GROUP BY b.id ORDER BY total DESC, b.title LIMIT 5`)
    .all();
  // Ambil 6 aktivitas terakhir
  const recent = db.prepare(`${LOAN_SELECT} ORDER BY l.id DESC LIMIT 6`).all().map((l) => enrichLoan(l, today));
  // Hitung jumlah buku per kategori untuk donut chart
  const categories = db.prepare('SELECT category, COUNT(*) AS total FROM books GROUP BY category ORDER BY total DESC').all();
  // Kembalikan semua data dashboard
  return {
    totals: { books: totalBooks, members: totalMembers, activeLoans, overdue, fines: fines.totals.all, unpaidFines: fines.totals.unpaid },
    monthly, topBooks, recent, categories,
  };
} // Akhir dashboardStats

// Ekspor fungsi laporan
module.exports = { finesReport, stockReport, historyReport, dashboardStats };
