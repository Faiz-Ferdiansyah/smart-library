# Smart Library - Sistem Perpustakaan Sekolah/Kampus

Proyek fullstack untuk mata kuliah **Testing dan Implementasi Sistem Informasi**.

- **Frontend:** React + Vite + Tailwind CSS (tema gelap ungu, Bahasa Indonesia)
- **Backend:** Node.js + Express + SQLite (better-sqlite3) + JWT
- **Testing:** Jest + Supertest (64 test otomatis)

## Alur Input -> Proses -> Output

| Tahap | Fitur |
|---|---|
| **Input** | Data buku, data anggota, peminjaman, pengembalian, pembayaran denda |
| **Proses** | Validasi aturan bisnis, hitung jatuh tempo, hitung denda, update stok |
| **Output** | Laporan denda, laporan stok buku, riwayat pinjam (tampil di layar + unduh CSV), dashboard |

## Cara Menjalankan

Butuh **Node.js 18+** (diuji di Node 22).

```bash
# Terminal 1 - Backend (port 4000)
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm start                 # database + data contoh dibuat otomatis

# Terminal 2 - Frontend (port 5173)
cd frontend
npm install
npm run dev
```

Buka **http://localhost:5173**

| Akun | Email | Password | Hak akses |
|---|---|---|---|
| Admin | admin@smartlibrary.test | admin123 | Semua, termasuk hapus data |
| Petugas | petugas@smartlibrary.test | petugas123 | Semua kecuali hapus buku/anggota |

> Hapus file `backend/data/library.db` lalu jalankan ulang untuk mereset data contoh.

## Menjalankan Test

```bash
cd backend
npm test                  # semua test
npm run test:coverage     # beserta laporan coverage
```

## Aturan Bisnis (ubah di `backend/src/config.js`)

| Aturan | Nilai |
|---|---|
| Lama pinjam | 7 hari |
| Tarif denda | Rp1.000 / hari terlambat |
| Denda maksimal | Rp20.000 per transaksi |
| Maksimal pinjam bersamaan | 3 buku per anggota |
| Diblokir meminjam | stok 0, anggota nonaktif, ada denda belum lunas, judul sama sedang dipinjam |

Urutan validasi saat meminjam: anggota ada -> anggota aktif -> buku ada -> denda belum lunas -> batas 3 buku -> judul ganda -> stok.

## Rancangan Kasus Uji (untuk laporan)

### 1. Analisis Nilai Batas - Denda (jatuh tempo tetap)

| No | Tanggal kembali | Hari terlambat | Denda diharapkan |
|---|---|---|---|
| 1 | 1 hari sebelum jatuh tempo | 0 | Rp0 |
| 2 | Tepat jatuh tempo | 0 | Rp0 |
| 3 | +1 hari | 1 | Rp1.000 |
| 4 | +19 hari | 19 | Rp19.000 |
| 5 | +20 hari | 20 | Rp20.000 |
| 6 | +21 hari | 21 | Rp20.000 (dipotong batas) |

### 2. Analisis Nilai Batas - Maksimal Pinjam

| Pinjaman aktif sebelum | Hasil |
|---|---|
| 0 / 1 / 2 | Berhasil |
| 3 | Ditolak `MAX_LOAN_REACHED` |

### 3. Analisis Nilai Batas - Stok

| Stok buku | Hasil |
|---|---|
| 2 / 1 | Berhasil (stok berkurang) |
| 0 | Ditolak `OUT_OF_STOCK` |

### 4. Partisi Ekuivalensi - Input Tidak Valid
Format tanggal salah, tanggal tidak ada (30 Februari), bulan 13, string kosong, null, stok negatif, email tidak valid, body login kosong, token palsu.

### 5. Tabel Keputusan - Peminjaman

| Anggota aktif | Ada denda | Pinjaman < 3 | Stok > 0 | Hasil |
|---|---|---|---|---|
| Ya | Tidak | Ya | Ya | **Berhasil** |
| Tidak | - | - | - | Ditolak `MEMBER_INACTIVE` |
| Ya | Ya | - | - | Ditolak `UNPAID_FINE` |
| Ya | Tidak | Tidak | - | Ditolak `MAX_LOAN_REACHED` |
| Ya | Tidak | Ya | Tidak | Ditolak `OUT_OF_STOCK` |

### Jenis pengujian yang tercakup
- **Unit test:** `tests/fineService.test.js`, `tests/loanService.test.js`
- **Integrasi/API test:** `tests/api.test.js` (alur pinjam -> kembali -> denda -> bayar -> pinjam lagi)
- **Black-box:** nilai batas, partisi ekuivalensi, tabel keputusan
- **Pengujian UI manual:** gunakan halaman Peminjaman, tanggal pinjam/kembali bisa diisi manual untuk mensimulasikan keterlambatan, dan tersedia **Simulator Denda**.

## Struktur Proyek

```
smart-library/
├── backend/
│   ├── src/
│   │   ├── config.js            # aturan bisnis & konfigurasi
│   │   ├── db.js                # skema tabel SQLite
│   │   ├── seed.js              # data contoh
│   │   ├── app.js / server.js   # aplikasi Express & titik masuk
│   │   ├── services/            # fineService, loanService, reportService (logika bisnis)
│   │   ├── routes/              # auth, books, members, loans, reports
│   │   ├── middleware/          # auth JWT, error handler
│   │   └── utils/               # validasi, CSV, AppError
│   └── tests/                   # Jest + Supertest
└── frontend/
    └── src/
        ├── pages/               # Login, Dashboard, Books, Members, Loans, Reports
        ├── components/          # Layout, Modal, Toast, BookCover, StatCard
        ├── context/             # AuthContext
        ├── api/                 # pemanggil API
        └── utils/               # format Rupiah & tanggal
```

## Ringkasan Endpoint API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/auth/login` | Login, mengembalikan token JWT |
| GET/POST/PUT/DELETE | `/api/books` | CRUD buku (`?search=&category=&status=`) |
| GET/POST/PUT/DELETE | `/api/members` | CRUD anggota |
| GET/POST | `/api/loans` | Daftar transaksi / **pinjam buku** |
| POST | `/api/loans/:id/return` | **Kembalikan buku** + hitung denda |
| POST | `/api/loans/:id/pay-fine` | Bayar denda |
| GET | `/api/loans/calculator` | Simulasi denda |
| GET | `/api/reports/fines\|stock\|history` | Laporan (`?format=csv` untuk unduh) |
| GET | `/api/reports/dashboard` | Data dashboard |

> Catatan: `loanDate` pada pinjam dan `returnDate` pada kembali bersifat opsional (default hari ini) dan sengaja dibuka agar skenario keterlambatan mudah diuji tanpa menunggu berhari-hari.

## Ide Pengembangan Lanjutan
- Pengujian UI otomatis dengan Playwright atau Cypress
- Fitur reservasi buku dan notifikasi jatuh tempo
- Ekspor laporan ke PDF/Excel
- Pindah database ke MySQL/PostgreSQL
