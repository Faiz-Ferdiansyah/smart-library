// Mengimpor service yang diuji
const { borrowBook, returnBook, payFine } = require('../src/services/loanService');
// Mengimpor helper pembuat data uji
const { freshDb, addMember, addBook, stockOf } = require('./helpers');

// Fungsi bantu: jalankan fungsi dan kembalikan kode error AppError-nya (atau null bila sukses)
function errorCode(fn) {
  // Coba jalankan
  try {
    fn(); // Bila tidak error, berarti sukses
    return null; // Tidak ada kode error
  } catch (err) {
    return err.code; // Kembalikan kode error bisnis
  } // Akhir try/catch
} // Akhir errorCode

// Database dan data dasar yang diperbarui sebelum setiap test
let db;
let memberId;
let bookId;
// Sebelum tiap test: database bersih, 1 anggota aktif, 1 buku stok 5
beforeEach(() => {
  db = freshDb(); // Database baru
  memberId = addMember(db, 'Budi'); // Anggota uji
  bookId = addBook(db, 'Atomic Habits', 5); // Buku uji
});

// ===== PEMINJAMAN =====
describe('borrowBook - peminjaman', () => {
  test('berhasil: stok berkurang 1 dan jatuh tempo = pinjam + 7 hari', () => {
    const loan = borrowBook(db, { memberId, bookId, loanDate: '2026-01-01' }); // Pinjam 1 Jan
    expect(loan.due_date).toBe('2026-01-08'); // Jatuh tempo 8 Jan
    expect(loan.status).toBe('dipinjam'); // Status awal dipinjam
    expect(stockOf(db, bookId)).toBe(4); // Stok 5 -> 4
  });

  test('menolak anggota yang tidak ada', () => {
    expect(errorCode(() => borrowBook(db, { memberId: 999, bookId, loanDate: '2026-01-01' }))).toBe('MEMBER_NOT_FOUND');
  });

  test('menolak anggota nonaktif', () => {
    const inactive = addMember(db, 'Rudi', 'nonaktif'); // Anggota nonaktif
    expect(errorCode(() => borrowBook(db, { memberId: inactive, bookId, loanDate: '2026-01-01' }))).toBe('MEMBER_INACTIVE');
  });

  test('menolak buku yang tidak ada', () => {
    expect(errorCode(() => borrowBook(db, { memberId, bookId: 999, loanDate: '2026-01-01' }))).toBe('BOOK_NOT_FOUND');
  });

  test('menolak tanggal pinjam dengan format salah', () => {
    expect(errorCode(() => borrowBook(db, { memberId, bookId, loanDate: '01/01/2026' }))).toBe('VALIDATION_ERROR');
  });

  test('menolak meminjam judul yang sama dua kali', () => {
    borrowBook(db, { memberId, bookId, loanDate: '2026-01-01' }); // Pinjam pertama
    expect(errorCode(() => borrowBook(db, { memberId, bookId, loanDate: '2026-01-02' }))).toBe('DUPLICATE_LOAN');
  });
});

// ===== BATAS MAKSIMAL PINJAM (analisis nilai batas: 2, 3, 4 buku) =====
describe('batas maksimal 3 buku', () => {
  test('buku ke-2 dan ke-3 masih boleh, buku ke-4 ditolak', () => {
    const books = [1, 2, 3, 4].map((n) => addBook(db, `Buku ${n}`, 5)); // Siapkan 4 buku berbeda
    // Buku ke-1 sampai ke-3 harus berhasil
    for (let i = 0; i < 3; i += 1) {
      expect(errorCode(() => borrowBook(db, { memberId, bookId: books[i], loanDate: '2026-01-01' }))).toBeNull();
    } // Akhir loop
    // Buku ke-4 harus ditolak karena melewati batas
    expect(errorCode(() => borrowBook(db, { memberId, bookId: books[3], loanDate: '2026-01-01' }))).toBe('MAX_LOAN_REACHED');
    expect(stockOf(db, books[3])).toBe(5); // Stok buku ke-4 tidak berubah
  });

  test('setelah mengembalikan 1 buku, anggota boleh meminjam lagi', () => {
    const books = [1, 2, 3, 4].map((n) => addBook(db, `Buku ${n}`, 5)); // Siapkan 4 buku
    const loans = books.slice(0, 3).map((b) => borrowBook(db, { memberId, bookId: b, loanDate: '2026-01-01' })); // Pinjam 3
    returnBook(db, loans[0].id, '2026-01-05'); // Kembalikan satu tepat waktu
    expect(errorCode(() => borrowBook(db, { memberId, bookId: books[3], loanDate: '2026-01-06' }))).toBeNull(); // Boleh pinjam lagi
  });
});

// ===== STOK HABIS (analisis nilai batas: stok 2, 1, 0) =====
describe('stok habis', () => {
  test('stok 1 masih bisa dipinjam, setelah itu stok 0 ditolak', () => {
    const rare = addBook(db, 'Buku Langka', 1); // Hanya 1 eksemplar
    const other = addMember(db, 'Siti'); // Anggota kedua
    expect(errorCode(() => borrowBook(db, { memberId, bookId: rare, loanDate: '2026-01-01' }))).toBeNull(); // Stok 1 -> 0
    expect(stockOf(db, rare)).toBe(0); // Stok kini 0
    expect(errorCode(() => borrowBook(db, { memberId: other, bookId: rare, loanDate: '2026-01-01' }))).toBe('OUT_OF_STOCK');
  });

  test('stok kembali tersedia setelah buku dikembalikan', () => {
    const rare = addBook(db, 'Buku Langka', 1); // Hanya 1 eksemplar
    const other = addMember(db, 'Siti'); // Anggota kedua
    const loan = borrowBook(db, { memberId, bookId: rare, loanDate: '2026-01-01' }); // Pinjam
    returnBook(db, loan.id, '2026-01-03'); // Kembalikan
    expect(errorCode(() => borrowBook(db, { memberId: other, bookId: rare, loanDate: '2026-01-04' }))).toBeNull(); // Kini bisa
  });
});

// ===== PENGEMBALIAN & DENDA =====
describe('returnBook - pengembalian dan denda', () => {
  // Pinjam 1 Jan -> jatuh tempo 8 Jan; tabel hari kembali dan denda yang diharapkan
  test.each([
    ['hari ke-7 (sebelum jatuh tempo)', '2026-01-07', 0], // Tanpa denda
    ['hari ke-8 / tepat jatuh tempo', '2026-01-08', 0], // Tanpa denda
    ['terlambat 1 hari', '2026-01-09', 1000], // Denda 1 hari
    ['terlambat 5 hari', '2026-01-13', 5000], // Denda 5 hari
    ['terlambat 20 hari (batas)', '2026-01-28', 20000], // Tepat batas maksimal
    ['terlambat 30 hari (dipotong)', '2026-02-07', 20000], // Dipotong batas maksimal
  ])('%s', (_nama, returnDate, expectedFine) => {
    const loan = borrowBook(db, { memberId, bookId, loanDate: '2026-01-01' }); // Pinjam
    const result = returnBook(db, loan.id, returnDate); // Kembalikan
    expect(result.loan.fine_amount).toBe(expectedFine); // Cek denda tersimpan
    expect(result.loan.status).toBe('dikembalikan'); // Status berubah
    expect(result.loan.fine_paid).toBe(expectedFine === 0 ? 1 : 0); // Tanpa denda = otomatis lunas
    expect(stockOf(db, bookId)).toBe(5); // Stok pulih seperti awal
  });

  test('menolak pengembalian ganda', () => {
    const loan = borrowBook(db, { memberId, bookId, loanDate: '2026-01-01' }); // Pinjam
    returnBook(db, loan.id, '2026-01-05'); // Kembalikan pertama kali
    expect(errorCode(() => returnBook(db, loan.id, '2026-01-06'))).toBe('ALREADY_RETURNED'); // Kedua kali ditolak
    expect(stockOf(db, bookId)).toBe(5); // Stok tidak bertambah dua kali
  });

  test('menolak tanggal kembali sebelum tanggal pinjam', () => {
    const loan = borrowBook(db, { memberId, bookId, loanDate: '2026-01-10' }); // Pinjam 10 Jan
    expect(errorCode(() => returnBook(db, loan.id, '2026-01-09'))).toBe('INVALID_RETURN_DATE'); // Kembali 9 Jan = tidak valid
  });

  test('menolak transaksi yang tidak ada', () => {
    expect(errorCode(() => returnBook(db, 999, '2026-01-09'))).toBe('LOAN_NOT_FOUND');
  });
});

// ===== DENDA BELUM DIBAYAR MEMBLOKIR PEMINJAMAN =====
describe('denda belum dibayar', () => {
  test('anggota dengan denda tidak bisa meminjam sampai denda dibayar', () => {
    const loan = borrowBook(db, { memberId, bookId, loanDate: '2026-01-01' }); // Pinjam
    returnBook(db, loan.id, '2026-01-11'); // Terlambat 3 hari = Rp3.000
    const other = addBook(db, 'Buku Lain', 3); // Buku lain
    expect(errorCode(() => borrowBook(db, { memberId, bookId: other, loanDate: '2026-01-12' }))).toBe('UNPAID_FINE'); // Diblokir
    payFine(db, loan.id); // Bayar denda
    expect(errorCode(() => borrowBook(db, { memberId, bookId: other, loanDate: '2026-01-12' }))).toBeNull(); // Kini boleh
  });

  test('payFine menolak transaksi tanpa denda, belum kembali, dan sudah lunas', () => {
    const ok = borrowBook(db, { memberId, bookId, loanDate: '2026-01-01' }); // Pinjam
    expect(errorCode(() => payFine(db, ok.id))).toBe('NOT_RETURNED'); // Belum dikembalikan
    returnBook(db, ok.id, '2026-01-05'); // Kembali tepat waktu
    expect(errorCode(() => payFine(db, ok.id))).toBe('NO_FINE'); // Tidak ada denda
    const late = borrowBook(db, { memberId, bookId, loanDate: '2026-02-01' }); // Pinjam lagi
    returnBook(db, late.id, '2026-02-10'); // Terlambat
    payFine(db, late.id); // Bayar pertama berhasil
    expect(errorCode(() => payFine(db, late.id))).toBe('ALREADY_PAID'); // Bayar kedua ditolak
  });
});
