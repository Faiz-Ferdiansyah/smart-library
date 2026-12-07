// Membungkus satu sel CSV: beri tanda kutip bila mengandung koma, kutip, atau baris baru
function escapeCell(value) {
  // Ubah null/undefined menjadi string kosong, lainnya menjadi string
  const text = value === null || value === undefined ? '' : String(value);
  // Jika ada karakter khusus, bungkus dengan kutip dan gandakan kutip di dalamnya
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
} // Akhir escapeCell

// Mengubah array objek menjadi teks CSV berdasarkan daftar kolom {key, label}
function toCsv(rows, columns) {
  // Baris header berisi label kolom
  const header = columns.map((c) => escapeCell(c.label)).join(',');
  // Setiap baris data diambil sesuai urutan kolom
  const body = rows.map((row) => columns.map((c) => escapeCell(row[c.key])).join(','));
  // Gabungkan header dan isi dengan newline; tambahkan BOM agar Excel membaca UTF-8
  return '﻿' + [header, ...body].join('\n');
} // Akhir toCsv

// Ekspor fungsi
module.exports = { toCsv };
