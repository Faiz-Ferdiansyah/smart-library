// Mengimpor supertest untuk memanggil API tanpa membuka port sungguhan
const request = require('supertest');
// Mengimpor pembuat aplikasi
const { createApp } = require('../src/app');
// Mengimpor pengisi data contoh (berisi akun admin & petugas)
const { seedIfEmpty } = require('../src/seed');
// Mengimpor helper database
const { freshDb } = require('./helpers');

// Variabel bersama untuk seluruh test
let app;
let adminToken;
let staffToken;

// Fungsi bantu: login dan kembalikan token
async function login(email, password) {
  // Panggil endpoint login
  const res = await request(app).post('/api/auth/login').send({ email, password });
  // Kembalikan token (undefined bila gagal)
  return res.body.token;
} // Akhir login

// Sebelum tiap test: database baru berisi data contoh, lalu login dua peran
beforeEach(async () => {
  const db = freshDb(); // Database in-memory
  seedIfEmpty(db); // Isi data contoh
  app = createApp(db); // Buat aplikasi
  adminToken = await login('admin@smartlibrary.test', 'admin123'); // Token admin
  staffToken = await login('petugas@smartlibrary.test', 'petugas123'); // Token petugas
});

// ===== AUTENTIKASI =====
describe('autentikasi', () => {
  test('login berhasil mengembalikan token', () => {
    expect(adminToken).toBeTruthy(); // Token terisi
  });
  test('password salah ditolak 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@smartlibrary.test', password: 'salah' });
    expect(res.status).toBe(401); // Harapan: tidak diizinkan
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS'); // Kode error sesuai
  });
  test('body kosong ditolak 400', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400); // Harapan: validasi gagal
  });
  test('endpoint terproteksi tanpa token ditolak 401', async () => {
    const res = await request(app).get('/api/books');
    expect(res.status).toBe(401); // Harapan: butuh login
  });
  test('token palsu ditolak 401', async () => {
    const res = await request(app).get('/api/books').set('Authorization', 'Bearer palsu');
    expect(res.status).toBe(401); // Harapan: token tidak valid
  });
});

// ===== BUKU (INPUT data buku) =====
describe('buku', () => {
  test('tambah buku valid -> 201 dan stok awal = total stok', async () => {
    const res = await request(app).post('/api/books').set('Authorization', `Bearer ${staffToken}`)
      .send({ isbn: 'X-1', title: 'Buku Baru', author: 'Penulis', category: 'Uji', total_stock: 4 });
    expect(res.status).toBe(201); // Dibuat
    expect(res.body.stock).toBe(4); // Stok tersedia = total
  });
  test('tambah buku tanpa judul -> 400', async () => {
    const res = await request(app).post('/api/books').set('Authorization', `Bearer ${staffToken}`)
      .send({ isbn: 'X-2', author: 'Penulis', category: 'Uji', total_stock: 4 });
    expect(res.status).toBe(400); // Validasi gagal
  });
  test('stok negatif -> 400', async () => {
    const res = await request(app).post('/api/books').set('Authorization', `Bearer ${staffToken}`)
      .send({ isbn: 'X-3', title: 'A', author: 'B', category: 'C', total_stock: -1 });
    expect(res.status).toBe(400); // Nilai batas bawah ditolak
  });
  test('kode/ISBN kembar -> 409', async () => {
    const res = await request(app).post('/api/books').set('Authorization', `Bearer ${staffToken}`)
      .send({ isbn: 'SL-0001', title: 'A', author: 'B', category: 'C', total_stock: 1 });
    expect(res.status).toBe(409); // Duplikat
  });
  test('filter status habis hanya mengembalikan stok 0', async () => {
    const res = await request(app).get('/api/books?status=habis').set('Authorization', `Bearer ${staffToken}`);
    expect(res.status).toBe(200); // Berhasil
    expect(res.body.length).toBeGreaterThan(0); // Ada buku habis di data contoh
    expect(res.body.every((b) => b.stock === 0)).toBe(true); // Semua stok 0
  });
  test('petugas tidak boleh menghapus buku (403), admin boleh menolak karena punya riwayat (409)', async () => {
    const forbidden = await request(app).delete('/api/books/1').set('Authorization', `Bearer ${staffToken}`);
    expect(forbidden.status).toBe(403); // Petugas dilarang
    const conflict = await request(app).delete('/api/books/1').set('Authorization', `Bearer ${adminToken}`);
    expect(conflict.status).toBe(409); // Ada riwayat pinjam
  });
});

// ===== ANGGOTA (INPUT data anggota) =====
describe('anggota', () => {
  test('tambah anggota -> 201 dengan kode anggota otomatis', async () => {
    const res = await request(app).post('/api/members').set('Authorization', `Bearer ${staffToken}`)
      .send({ name: 'Anggota Baru', email: 'baru@kampus.test' });
    expect(res.status).toBe(201); // Dibuat
    expect(res.body.member_code).toMatch(/^AG\d{4}$/); // Format kode anggota
  });
  test('email tidak valid -> 400', async () => {
    const res = await request(app).post('/api/members').set('Authorization', `Bearer ${staffToken}`)
      .send({ name: 'X', email: 'bukan-email' });
    expect(res.status).toBe(400); // Validasi email gagal
  });
});

// ===== ALUR PINJAM -> KEMBALI -> DENDA (end-to-end) =====
describe('alur peminjaman end-to-end', () => {
  test('pinjam, kembalikan terlambat, denda muncul di laporan, bayar, lalu bisa pinjam lagi', async () => {
    // Anggota 3 (Rina) dan buku 13 (Clean Code) tersedia, tapi Rina masih pinjam 1 buku di seed
    const auth = { Authorization: `Bearer ${staffToken}` }; // Header autentikasi
    // Anggota 7 (Maya) meminjam Clean Code pada tanggal tetap
    const borrow = await request(app).post('/api/loans').set(auth).send({ memberId: 7, bookId: 13, loanDate: '2026-01-01' });
    expect(borrow.status).toBe(201); // Pinjam berhasil
    expect(borrow.body.due_date).toBe('2026-01-08'); // Jatuh tempo benar
    // Kembalikan terlambat 5 hari
    const ret = await request(app).post(`/api/loans/${borrow.body.id}/return`).set(auth).send({ returnDate: '2026-01-13' });
    expect(ret.status).toBe(200); // Kembali berhasil
    expect(ret.body.fine.fine).toBe(5000); // Denda 5 hari x 1000
    // Denda belum dibayar sehingga peminjaman baru diblokir
    const blocked = await request(app).post('/api/loans').set(auth).send({ memberId: 7, bookId: 14, loanDate: '2026-01-14' });
    expect(blocked.status).toBe(422); // Ditolak
    expect(blocked.body.error.code).toBe('UNPAID_FINE'); // Karena denda
    // Laporan denda memuat transaksi tersebut
    const report = await request(app).get('/api/reports/fines').set(auth);
    expect(report.body.rows.some((r) => r.id === borrow.body.id)).toBe(true); // Ada di laporan
    // Bayar denda
    const pay = await request(app).post(`/api/loans/${borrow.body.id}/pay-fine`).set(auth);
    expect(pay.status).toBe(200); // Bayar berhasil
    // Sekarang boleh meminjam lagi
    const again = await request(app).post('/api/loans').set(auth).send({ memberId: 7, bookId: 14, loanDate: '2026-01-14' });
    expect(again.status).toBe(201); // Berhasil
  });

  test('peminjaman buku stok habis -> 422 OUT_OF_STOCK', async () => {
    const res = await request(app).post('/api/loans').set('Authorization', `Bearer ${staffToken}`)
      .send({ memberId: 1, bookId: 9, loanDate: '2026-01-01' }); // Buku 9 stok 0 di seed
    expect(res.status).toBe(422); // Ditolak
    expect(res.body.error.code).toBe('OUT_OF_STOCK'); // Karena stok habis
  });

  test('anggota yang sudah pinjam 3 buku -> 422 MAX_LOAN_REACHED', async () => {
    const res = await request(app).post('/api/loans').set('Authorization', `Bearer ${staffToken}`)
      .send({ memberId: 6, bookId: 13, loanDate: '2026-01-01' }); // Fajar (ID 6) sudah 3 pinjaman aktif di seed
    expect(res.status).toBe(422); // Ditolak
    expect(res.body.error.code).toBe('MAX_LOAN_REACHED'); // Karena batas pinjam
  });

  test('kalkulator denda: validasi dan hasil', async () => {
    const auth = { Authorization: `Bearer ${staffToken}` }; // Header autentikasi
    const ok = await request(app).get('/api/loans/calculator?dueDate=2026-01-08&returnDate=2026-01-12').set(auth);
    expect(ok.body.fine).toBe(4000); // 4 hari x 1000
    const bad = await request(app).get('/api/loans/calculator?dueDate=salah&returnDate=2026-01-12').set(auth);
    expect(bad.status).toBe(400); // Format salah ditolak
  });
});

// ===== LAPORAN (OUTPUT) =====
describe('laporan', () => {
  test('laporan stok memuat kolom dipinjam dan tersedia', async () => {
    const res = await request(app).get('/api/reports/stock').set('Authorization', `Bearer ${staffToken}`);
    expect(res.status).toBe(200); // Berhasil
    expect(res.body[0]).toHaveProperty('borrowed'); // Ada kolom dipinjam
    expect(res.body.every((b) => b.borrowed === b.total_stock - b.stock)).toBe(true); // Konsisten
  });
  test('laporan denda dapat diunduh sebagai CSV', async () => {
    const res = await request(app).get('/api/reports/fines?format=csv').set('Authorization', `Bearer ${staffToken}`);
    expect(res.headers['content-type']).toMatch(/text\/csv/); // Tipe CSV
    expect(res.text).toContain('Denda (Rp)'); // Header kolom ada
  });
  test('riwayat dapat difilter per anggota', async () => {
    const res = await request(app).get('/api/reports/history?memberId=4').set('Authorization', `Bearer ${staffToken}`);
    expect(res.body.length).toBeGreaterThan(0); // Ada data
    expect(res.body.every((r) => r.member_id === 4)).toBe(true); // Hanya anggota 4
  });
  test('dashboard mengembalikan 12 bulan dan 5 buku teratas', async () => {
    const res = await request(app).get('/api/reports/dashboard').set('Authorization', `Bearer ${staffToken}`);
    expect(res.body.monthly).toHaveLength(12); // 12 bulan
    expect(res.body.topBooks.length).toBeLessThanOrEqual(5); // Maksimal 5
    expect(res.body.totals.overdue).toBeGreaterThanOrEqual(2); // Seed punya 2 buku terlambat
  });
});
