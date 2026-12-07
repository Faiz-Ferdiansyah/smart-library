// Mengimpor bcrypt untuk meng-hash password akun contoh
const bcrypt = require('bcryptjs');
// Mengimpor fungsi tanggal dan denda
const { addDays, todayString, calculateFine } = require('./services/fineService');
// Mengimpor aturan bisnis
const { rules } = require('./config');

// Daftar buku contoh: [kode, judul, penulis, kategori, total stok, stok tersedia]
const BOOKS = [
  ['SL-0001', 'Atomic Habits', 'James Clear', 'Pengembangan Diri', 5, 3],
  ['SL-0002', 'Sapiens', 'Yuval Noah Harari', 'Sejarah', 4, 3],
  ['SL-0003', 'The Psychology of Money', 'Morgan Housel', 'Keuangan', 4, 4],
  ['SL-0004', 'Laut Bercerita', 'Leila S. Chudori', 'Fiksi', 2, 0],
  ['SL-0005', 'The 5 AM Club', 'Robin Sharma', 'Pengembangan Diri', 3, 3],
  ['SL-0006', 'Rich Dad Poor Dad', 'Robert T. Kiyosaki', 'Keuangan', 4, 4],
  ['SL-0007', 'Thinking, Fast and Slow', 'Daniel Kahneman', 'Psikologi', 3, 3],
  ['SL-0008', 'Ikigai', 'Hector Garcia', 'Pengembangan Diri', 3, 2],
  ['SL-0009', 'The Subtle Art of Not Giving a F*ck', 'Mark Manson', 'Pengembangan Diri', 1, 0],
  ['SL-0010', 'Deep Work', 'Cal Newport', 'Pengembangan Diri', 3, 2],
  ['SL-0011', 'Educated', 'Tara Westover', 'Biografi', 3, 2],
  ['SL-0012', 'Bumi Manusia', 'Pramoedya Ananta Toer', 'Fiksi', 4, 4],
  ['SL-0013', 'Clean Code', 'Robert C. Martin', 'Teknologi', 3, 3],
  ['SL-0014', 'The Pragmatic Programmer', 'Andrew Hunt & David Thomas', 'Teknologi', 2, 2],
]; // Akhir daftar buku

// Daftar anggota contoh: [nama, email, telepon, status]
const MEMBERS = [
  ['Budi Santoso', 'budi@kampus.test', '081200000001', 'aktif'],
  ['Siti Aisyah', 'siti@kampus.test', '081200000002', 'aktif'],
  ['Rina Marlina', 'rina@kampus.test', '081200000003', 'aktif'],
  ['Andi Pratama', 'andi@kampus.test', '081200000004', 'aktif'],
  ['Dewi Lestari', 'dewi@kampus.test', '081200000005', 'aktif'],
  ['Fajar Nugroho', 'fajar@kampus.test', '081200000006', 'aktif'],
  ['Maya Putri', 'maya@kampus.test', '081200000007', 'aktif'],
  ['Rudi Hartono', 'rudi@kampus.test', '081200000008', 'nonaktif'],
]; // Akhir daftar anggota

// Mengubah objek Date menjadi 'YYYY-MM-DD' (zona UTC agar konsisten)
function fmt(d) {
  // Ambil 10 karakter pertama format ISO
  return d.toISOString().slice(0, 10);
} // Akhir fmt

// Mengisi database dengan data contoh jika masih kosong
function seedIfEmpty(db, today = todayString()) {
  // Jika sudah ada pengguna, anggap database sudah terisi
  if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0) return false;
  // Bungkus seluruh pengisian dalam satu transaksi agar cepat dan konsisten
  const run = db.transaction(() => {
    // Siapkan statement insert pengguna
    const insUser = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
    // Akun admin (password: admin123)
    insUser.run('Admin Library', 'admin@smartlibrary.test', bcrypt.hashSync('admin123', 10), 'admin');
    // Akun petugas (password: petugas123)
    insUser.run('Petugas Perpus', 'petugas@smartlibrary.test', bcrypt.hashSync('petugas123', 10), 'petugas');
    // Siapkan statement insert buku
    const insBook = db.prepare('INSERT INTO books (isbn, title, author, category, total_stock, stock) VALUES (?, ?, ?, ?, ?, ?)');
    // Masukkan semua buku contoh
    BOOKS.forEach((b) => insBook.run(...b));
    // Siapkan statement insert anggota
    const insMember = db.prepare('INSERT INTO members (name, email, phone, status) VALUES (?, ?, ?, ?)');
    // Masukkan anggota lalu isi kode anggota berdasarkan ID
    MEMBERS.forEach((m) => {
      const id = insMember.run(...m).lastInsertRowid; // ID baru
      db.prepare('UPDATE members SET member_code = ? WHERE id = ?').run(`AG${String(id).padStart(4, '0')}`, id);
    }); // Akhir loop anggota
    // Statement insert transaksi lengkap
    const insLoan = db.prepare(
      'INSERT INTO loans (member_id, book_id, loan_date, due_date, return_date, fine_amount, fine_paid, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    // Helper: pinjaman aktif yang dipinjam sekian hari lalu
    const active = (member, book, daysAgo) => {
      const loanDate = addDays(today, -daysAgo); // Tanggal pinjam
      insLoan.run(member, book, loanDate, addDays(loanDate, rules.loanDays), null, 0, 0, 'dipinjam');
    }; // Akhir helper aktif
    // ----- Skenario uji yang sengaja dibuat -----
    active(1, 4, 3); // Budi pinjam Laut Bercerita (masih aman)
    active(2, 4, 10); // Siti pinjam Laut Bercerita (terlambat 3 hari)
    active(3, 9, 12); // Rina pinjam Subtle Art (terlambat 5 hari)
    active(4, 1, 2); // Andi pinjam Atomic Habits
    active(4, 2, 2); // Andi pinjam Sapiens
    active(6, 8, 1); // Fajar pinjam Ikigai
    active(6, 10, 1); // Fajar pinjam Deep Work
    active(6, 11, 1); // Fajar pinjam Educated (Fajar sudah mencapai batas 3 buku)
    active(7, 1, 4); // Maya pinjam Atomic Habits
    // Dewi (ID 5) punya denda belum dibayar dari pengembalian terlambat: tidak bisa meminjam lagi
    const lateLoan = addDays(today, -20); // Tanggal pinjam 20 hari lalu
    const lateDue = addDays(lateLoan, rules.loanDays); // Jatuh tempo
    const lateRet = addDays(today, -9); // Dikembalikan terlambat 4 hari
    insLoan.run(5, 3, lateLoan, lateDue, lateRet, calculateFine(lateDue, lateRet).fine, 0, 'dikembalikan');
    // ----- Riwayat historis 11 bulan ke belakang untuk grafik -----
    let seed = 42; // Seed pseudo-random agar hasil selalu sama
    const rand = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; }; // Generator sederhana
    const [ty, tm] = today.split('-').map(Number); // Tahun dan bulan sekarang
    for (let back = 11; back >= 1; back -= 1) {
      const count = 6 + rand(14); // 6-19 transaksi per bulan
      for (let i = 0; i < count; i += 1) {
        const day = 1 + rand(24); // Tanggal 1-24
        const loanDate = fmt(new Date(Date.UTC(ty, tm - 1 - back, day))); // Tanggal pinjam
        const dueDate = addDays(loanDate, rules.loanDays); // Jatuh tempo
        const retDate = addDays(dueDate, rand(5) === 0 ? 1 + rand(6) : -rand(3)); // 20% terlambat
        const fine = calculateFine(dueDate, retDate).fine; // Denda historis
        // Simpan transaksi historis (denda historis dianggap sudah lunas)
        insLoan.run(1 + rand(7), 1 + rand(BOOKS.length), loanDate, dueDate, retDate, fine, 1, 'dikembalikan');
      } // Akhir loop transaksi
    } // Akhir loop bulan
  }); // Akhir transaksi
  // Jalankan pengisian data
  run();
  // Beri tahu pemanggil bahwa seed berjalan
  return true;
} // Akhir seedIfEmpty

// Ekspor fungsi seed
module.exports = { seedIfEmpty };
