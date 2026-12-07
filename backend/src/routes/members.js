// Mengimpor Router Express
const { Router } = require('express');
// Mengimpor error khusus
const AppError = require('../utils/AppError');
// Mengimpor validasi input
const { requireString, requireEmail } = require('../utils/validate');
// Mengimpor middleware peran
const { requireRole } = require('../middleware/auth');

// Query anggota beserta jumlah pinjaman aktif dan denda belum dibayar
const MEMBER_SELECT = `
  SELECT m.*,
    (SELECT COUNT(*) FROM loans l WHERE l.member_id = m.id AND l.status = 'dipinjam') AS active_loans,
    (SELECT COALESCE(SUM(fine_amount), 0) FROM loans l WHERE l.member_id = m.id AND l.fine_amount > 0 AND l.fine_paid = 0) AS unpaid_fine
  FROM members m
`;

// Memvalidasi status keanggotaan
function parseStatus(value) {
  // Default aktif bila tidak dikirim
  const status = value || 'aktif';
  // Hanya dua nilai yang diizinkan
  if (!['aktif', 'nonaktif'].includes(status)) throw new AppError(400, 'VALIDATION_ERROR', 'Status harus aktif atau nonaktif');
  // Kembalikan status valid
  return status;
} // Akhir parseStatus

// Pabrik router anggota
function membersRoutes(db) {
  // Buat router baru
  const router = Router();

  // GET /api/members?search= -> daftar anggota
  router.get('/', (req, res) => {
    // Ambil kata kunci pencarian
    const search = req.query.search || '';
    // Tanpa pencarian: kirim semua
    if (!search) return res.json(db.prepare(`${MEMBER_SELECT} ORDER BY m.name`).all());
    // Dengan pencarian: cocokkan nama, email, atau kode anggota
    const like = `%${search}%`;
    return res.json(db.prepare(`${MEMBER_SELECT} WHERE m.name LIKE ? OR m.email LIKE ? OR m.member_code LIKE ? ORDER BY m.name`).all(like, like, like));
  }); // Akhir daftar

  // GET /api/members/:id -> detail anggota
  router.get('/:id', (req, res) => {
    // Cari anggota
    const member = db.prepare(`${MEMBER_SELECT} WHERE m.id = ?`).get(req.params.id);
    // Tolak jika tidak ada
    if (!member) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Anggota tidak ditemukan');
    // Kirim data
    res.json(member);
  }); // Akhir detail

  // POST /api/members -> tambah anggota (INPUT data anggota)
  router.post('/', (req, res) => {
    // Validasi field
    const body = req.body || {};
    const name = requireString(body.name, 'Nama', 120);
    const email = requireEmail(body.email);
    const phone = body.phone ? requireString(String(body.phone), 'Telepon', 20) : null;
    const status = parseStatus(body.status);
    // Simpan dalam transaksi agar kode anggota ikut terisi
    const create = db.transaction(() => {
      const info = db.prepare('INSERT INTO members (name, email, phone, status) VALUES (?, ?, ?, ?)').run(name, email, phone, status);
      const id = info.lastInsertRowid; // ID baru
      db.prepare('UPDATE members SET member_code = ? WHERE id = ?').run(`AG${String(id).padStart(4, '0')}`, id);
      return id;
    }); // Akhir transaksi
    // Jalankan dan kirim data anggota baru
    res.status(201).json(db.prepare(`${MEMBER_SELECT} WHERE m.id = ?`).get(create()));
  }); // Akhir tambah

  // PUT /api/members/:id -> ubah anggota
  router.put('/:id', (req, res) => {
    // Pastikan anggota ada
    const old = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!old) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Anggota tidak ditemukan');
    // Validasi field baru
    const body = req.body || {};
    const name = requireString(body.name, 'Nama', 120);
    const email = requireEmail(body.email);
    const phone = body.phone ? requireString(String(body.phone), 'Telepon', 20) : null;
    const status = parseStatus(body.status);
    // Simpan perubahan
    db.prepare('UPDATE members SET name = ?, email = ?, phone = ?, status = ? WHERE id = ?').run(name, email, phone, status, old.id);
    // Kirim data terbaru
    res.json(db.prepare(`${MEMBER_SELECT} WHERE m.id = ?`).get(old.id));
  }); // Akhir ubah

  // DELETE /api/members/:id -> hapus anggota (khusus admin)
  router.delete('/:id', requireRole('admin'), (req, res) => {
    // Pastikan anggota ada
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if (!member) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Anggota tidak ditemukan');
    // Tolak jika punya riwayat transaksi
    const used = db.prepare('SELECT COUNT(*) AS n FROM loans WHERE member_id = ?').get(member.id).n;
    if (used > 0) throw new AppError(409, 'MEMBER_HAS_LOANS', 'Anggota memiliki riwayat peminjaman. Ubah status menjadi nonaktif saja');
    // Hapus anggota
    db.prepare('DELETE FROM members WHERE id = ?').run(member.id);
    // 204 = berhasil tanpa isi
    res.status(204).end();
  }); // Akhir hapus

  // Kembalikan router
  return router;
} // Akhir membersRoutes

// Ekspor pabrik router
module.exports = membersRoutes;
