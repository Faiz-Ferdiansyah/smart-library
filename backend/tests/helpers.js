// Mengimpor pembuat database
const { createDb } = require('../src/db');

// Membuat database in-memory baru yang bersih untuk setiap test
function freshDb() {
  // ':memory:' berarti data hilang setelah test selesai
  return createDb(':memory:');
} // Akhir freshDb

// Menambah anggota dan mengembalikan ID-nya
function addMember(db, name = 'Anggota Uji', status = 'aktif') {
  // Email dibuat unik dari nama + angka acak
  const email = `${name.replace(/\s/g, '').toLowerCase()}${Math.random().toString(36).slice(2, 8)}@uji.test`;
  // Simpan anggota
  const id = db.prepare('INSERT INTO members (name, email, status) VALUES (?, ?, ?)').run(name, email, status).lastInsertRowid;
  // Isi kode anggota
  db.prepare('UPDATE members SET member_code = ? WHERE id = ?').run(`AG${String(id).padStart(4, '0')}`, id);
  // Kembalikan ID
  return Number(id);
} // Akhir addMember

// Menambah buku dengan jumlah stok tertentu dan mengembalikan ID-nya
function addBook(db, title = 'Buku Uji', stock = 5) {
  // Kode unik dari judul + angka acak
  const isbn = `T-${Math.random().toString(36).slice(2, 10)}`;
  // Simpan buku (total stok = stok awal)
  const id = db
    .prepare('INSERT INTO books (isbn, title, author, category, total_stock, stock) VALUES (?, ?, ?, ?, ?, ?)')
    .run(isbn, title, 'Penulis Uji', 'Uji', stock, stock).lastInsertRowid;
  // Kembalikan ID
  return Number(id);
} // Akhir addBook

// Mengambil stok buku saat ini
function stockOf(db, bookId) {
  // Baca kolom stock
  return db.prepare('SELECT stock FROM books WHERE id = ?').get(bookId).stock;
} // Akhir stockOf

// Ekspor semua helper
module.exports = { freshDb, addMember, addBook, stockOf };
