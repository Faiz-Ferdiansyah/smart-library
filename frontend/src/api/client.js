// Kunci penyimpanan token di localStorage
const TOKEN_KEY = 'smartlibrary_token'; // Nama kunci

// Mengambil token tersimpan
export function getToken() {
  // Bungkus try/catch karena localStorage bisa diblokir browser
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
} // Akhir getToken

// Menyimpan atau menghapus token (null = hapus)
export function setToken(token) {
  // Bungkus try/catch agar aplikasi tidak crash bila storage diblokir
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token); // Simpan token
    else localStorage.removeItem(TOKEN_KEY); // Hapus token
  } catch { /* abaikan */ }
} // Akhir setToken

// Fungsi dasar pemanggil API; mengembalikan JSON atau melempar Error berisi pesan dari server
async function request(path, { method = 'GET', body } = {}) {
  // Siapkan header dasar
  const headers = { 'Content-Type': 'application/json' };
  // Sertakan token bila ada
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  // Kirim permintaan ke server
  const res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  // 204 berarti sukses tanpa isi
  if (res.status === 204) return null;
  // Baca isi respon sebagai JSON (bisa gagal bila kosong)
  const data = await res.json().catch(() => ({}));
  // Jika gagal, lempar Error dengan pesan server
  if (!res.ok) {
    // Token kedaluwarsa: hapus dan paksa login ulang (kecuali sedang di endpoint login)
    if (res.status === 401 && !path.startsWith('/auth/login')) {
      setToken(null); // Bersihkan token
      window.location.href = '/login'; // Arahkan ke halaman login
    } // Akhir cek 401
    const err = new Error(data?.error?.message || 'Terjadi kesalahan'); // Buat error
    err.code = data?.error?.code; // Simpan kode error
    throw err; // Lempar ke pemanggil
  } // Akhir cek gagal
  // Kembalikan data sukses
  return data;
} // Akhir request

// Mengunduh laporan CSV dengan token (tautan biasa tidak bisa membawa header Authorization)
export async function downloadCsv(path, filename) {
  // Minta file ke server
  const res = await fetch(`/api${path}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  // Ubah respon menjadi Blob
  const blob = await res.blob();
  // Buat URL sementara untuk blob
  const url = URL.createObjectURL(blob);
  // Buat tautan tersembunyi untuk memicu unduhan
  const a = document.createElement('a');
  a.href = url; // Alamat file
  a.download = filename; // Nama file hasil unduhan
  a.click(); // Klik otomatis
  URL.revokeObjectURL(url); // Bebaskan memori
} // Akhir downloadCsv

// Kumpulan fungsi API yang dipakai halaman
export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }), // Login
  dashboard: () => request('/reports/dashboard'), // Data dashboard
  books: (params = {}) => request(`/books?${new URLSearchParams(params)}`), // Daftar buku
  categories: () => request('/books/categories'), // Kategori buku
  popular: () => request('/books/popular'), // Pencarian populer
  createBook: (b) => request('/books', { method: 'POST', body: b }), // Tambah buku
  updateBook: (id, b) => request(`/books/${id}`, { method: 'PUT', body: b }), // Ubah buku
  deleteBook: (id) => request(`/books/${id}`, { method: 'DELETE' }), // Hapus buku
  members: (search = '') => request(`/members?${new URLSearchParams({ search })}`), // Daftar anggota
  createMember: (m) => request('/members', { method: 'POST', body: m }), // Tambah anggota
  updateMember: (id, m) => request(`/members/${id}`, { method: 'PUT', body: m }), // Ubah anggota
  deleteMember: (id) => request(`/members/${id}`, { method: 'DELETE' }), // Hapus anggota
  loans: (params = {}) => request(`/loans?${new URLSearchParams(params)}`), // Daftar transaksi
  borrow: (b) => request('/loans', { method: 'POST', body: b }), // Pinjam buku
  giveBack: (id, returnDate) => request(`/loans/${id}/return`, { method: 'POST', body: returnDate ? { returnDate } : {} }), // Kembalikan buku
  finePreview: (id, returnDate) => request(`/loans/${id}/fine-preview?${new URLSearchParams(returnDate ? { returnDate } : {})}`), // Pratinjau denda
  payFine: (id) => request(`/loans/${id}/pay-fine`, { method: 'POST' }), // Bayar denda
  calculator: (dueDate, returnDate) => request(`/loans/calculator?${new URLSearchParams({ dueDate, returnDate })}`), // Simulator denda
  fines: () => request('/reports/fines'), // Laporan denda
  stock: () => request('/reports/stock'), // Laporan stok
  history: (params = {}) => request(`/reports/history?${new URLSearchParams(params)}`), // Riwayat pinjam
}; // Akhir objek api
