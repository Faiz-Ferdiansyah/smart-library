// Mengimpor fungsi yang akan diuji
const { addDays, daysLate, calculateFine, toDayNumber } = require('../src/services/fineService');

// Kelompok uji: perhitungan tanggal jatuh tempo
describe('addDays (tanggal jatuh tempo)', () => {
  // Kasus normal: pinjam 1 Jan + 7 hari = 8 Jan
  test('menambah 7 hari dalam bulan yang sama', () => {
    expect(addDays('2026-01-01', 7)).toBe('2026-01-08'); // Harapan: 8 Januari
  });
  // Kasus batas: pergantian bulan
  test('melewati pergantian bulan', () => {
    expect(addDays('2026-01-28', 7)).toBe('2026-02-04'); // Harapan: 4 Februari
  });
  // Kasus batas: pergantian tahun
  test('melewati pergantian tahun', () => {
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04'); // Harapan: 4 Januari tahun depan
  });
  // Kasus batas: tahun kabisat 2028 (Februari 29 hari)
  test('menangani tahun kabisat', () => {
    expect(addDays('2028-02-28', 7)).toBe('2028-03-06'); // Harapan: 6 Maret
  });
});

// Kelompok uji: validasi format tanggal (partisi ekuivalensi input tidak valid)
describe('validasi tanggal', () => {
  // Tabel input salah yang harus ditolak
  test.each([
    ['format salah', '07-11-2026'], // Urutan dd-mm-yyyy
    ['teks acak', 'kemarin'], // Bukan tanggal
    ['bulan 13', '2026-13-01'], // Bulan tidak ada
    ['30 Februari', '2026-02-30'], // Hari tidak ada
    ['kosong', ''], // String kosong
  ])('menolak %s', (_nama, input) => {
    expect(() => toDayNumber(input)).toThrow(); // Harapan: melempar error
  });
  // Input bukan string
  test('menolak nilai null', () => {
    expect(() => toDayNumber(null)).toThrow(); // Harapan: melempar error
  });
});

// Kelompok uji: hari terlambat
describe('daysLate', () => {
  test('0 hari bila dikembalikan lebih awal', () => {
    expect(daysLate('2026-01-08', '2026-01-05')).toBe(0); // Lebih awal 3 hari
  });
  test('0 hari bila dikembalikan tepat di jatuh tempo', () => {
    expect(daysLate('2026-01-08', '2026-01-08')).toBe(0); // Tepat waktu
  });
  test('1 hari bila terlambat sehari', () => {
    expect(daysLate('2026-01-08', '2026-01-09')).toBe(1); // Terlambat 1 hari
  });
});

// Kelompok uji: BOUNDARY VALUE ANALYSIS untuk denda (tarif 1000/hari, maksimal 20000)
describe('calculateFine - analisis nilai batas', () => {
  // Jatuh tempo tetap 2026-01-08; hanya tanggal kembali yang divariasikan
  const due = '2026-01-08';
  // Tabel: [deskripsi, tanggal kembali, hari terlambat, denda, kena batas?]
  test.each([
    ['1 hari sebelum jatuh tempo', '2026-01-07', 0, 0, false], // Batas bawah - 1
    ['tepat jatuh tempo (hari ke-7)', '2026-01-08', 0, 0, false], // Batas bawah
    ['terlambat 1 hari (hari ke-8)', '2026-01-09', 1, 1000, false], // Batas bawah + 1
    ['terlambat 10 hari', '2026-01-18', 10, 10000, false], // Nilai tengah
    ['terlambat 19 hari', '2026-01-27', 19, 19000, false], // Batas atas - 1
    ['terlambat 20 hari', '2026-01-28', 20, 20000, false], // Tepat di batas atas (belum dipotong)
    ['terlambat 21 hari', '2026-01-29', 21, 20000, true], // Batas atas + 1 (dipotong)
    ['terlambat 100 hari', '2026-04-18', 100, 20000, true], // Jauh melewati batas
  ])('%s', (_nama, returnDate, late, fine, capped) => {
    const result = calculateFine(due, returnDate); // Hitung denda
    expect(result.daysLate).toBe(late); // Cek hari terlambat
    expect(result.fine).toBe(fine); // Cek nominal denda
    expect(result.capped).toBe(capped); // Cek apakah dipotong batas maksimal
  });

  // Uji dengan aturan kustom untuk membuktikan fungsi tidak "hard-coded"
  test('memakai tarif dan batas dari parameter options', () => {
    const result = calculateFine(due, '2026-01-12', { finePerDay: 500, maxFine: 1500 }); // 4 hari x 500 = 2000 -> batas 1500
    expect(result.fine).toBe(1500); // Harapan: dipotong 1500
    expect(result.capped).toBe(true); // Harapan: ditandai terpotong
  });
});
