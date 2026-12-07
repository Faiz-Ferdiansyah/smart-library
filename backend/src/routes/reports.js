// Mengimpor Router Express
const { Router } = require('express');
// Mengimpor fungsi laporan
const { finesReport, stockReport, historyReport, dashboardStats } = require('../services/reportService');
// Mengimpor pembuat CSV
const { toCsv } = require('../utils/csv');

// Mengirim data sebagai JSON atau CSV (unduhan) tergantung parameter ?format=csv
function send(res, format, filename, rows, columns) {
  // Jika diminta CSV, kirim sebagai file unduhan
  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8'); // Tipe konten CSV
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`); // Nama file unduhan
    return res.send(toCsv(rows, columns)); // Kirim isi CSV
  } // Akhir cabang CSV
  // Default: kirim JSON
  return res.json(rows);
} // Akhir send

// Pabrik router laporan dan dashboard
function reportsRoutes(db) {
  // Buat router baru
  const router = Router();

  // GET /api/reports/dashboard -> angka ringkasan dan grafik
  router.get('/dashboard', (req, res) => {
    // Kirim statistik dashboard
    res.json(dashboardStats(db));
  }); // Akhir dashboard

  // GET /api/reports/fines -> OUTPUT laporan denda
  router.get('/fines', (req, res) => {
    // Ambil laporan denda
    const report = finesReport(db);
    // Untuk CSV hanya baris; untuk JSON sertakan total
    if (req.query.format === 'csv') {
      return send(res, 'csv', 'laporan-denda', report.rows, [
        { key: 'member_code', label: 'Kode Anggota' }, { key: 'member_name', label: 'Anggota' },
        { key: 'book_title', label: 'Buku' }, { key: 'due_date', label: 'Jatuh Tempo' },
        { key: 'return_date', label: 'Tgl Kembali' }, { key: 'late_days', label: 'Hari Terlambat' },
        { key: 'estimated_fine', label: 'Denda (Rp)' }, { key: 'fine_paid', label: 'Lunas (1=ya)' },
      ]);
    } // Akhir cabang CSV
    // Kirim JSON lengkap
    return res.json(report);
  }); // Akhir denda

  // GET /api/reports/stock -> OUTPUT laporan stok buku
  router.get('/stock', (req, res) => {
    // Kirim JSON atau CSV
    send(res, req.query.format, 'laporan-stok', stockReport(db), [
      { key: 'isbn', label: 'Kode' }, { key: 'title', label: 'Judul' }, { key: 'author', label: 'Penulis' },
      { key: 'category', label: 'Kategori' }, { key: 'total_stock', label: 'Total' },
      { key: 'borrowed', label: 'Dipinjam' }, { key: 'stock', label: 'Tersedia' },
    ]);
  }); // Akhir stok

  // GET /api/reports/history?memberId=&status= -> OUTPUT riwayat pinjam
  router.get('/history', (req, res) => {
    // Kirim JSON atau CSV
    send(res, req.query.format, 'riwayat-pinjam', historyReport(db, req.query), [
      { key: 'id', label: 'ID' }, { key: 'member_name', label: 'Anggota' }, { key: 'book_title', label: 'Buku' },
      { key: 'loan_date', label: 'Tgl Pinjam' }, { key: 'due_date', label: 'Jatuh Tempo' },
      { key: 'return_date', label: 'Tgl Kembali' }, { key: 'display_status', label: 'Status' },
      { key: 'estimated_fine', label: 'Denda (Rp)' },
    ]);
  }); // Akhir riwayat

  // Kembalikan router
  return router;
} // Akhir reportsRoutes

// Ekspor pabrik router
module.exports = reportsRoutes;
