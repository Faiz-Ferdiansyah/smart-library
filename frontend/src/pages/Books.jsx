// Mengimpor hook React
import { useCallback, useEffect, useState } from 'react'; // Efek, callback, state
// Mengimpor ikon
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'; // Ikon aksi
// Mengimpor API, komponen, dan hook
import { api } from '../api/client.js'; // Pemanggil API
import BookCover from '../components/BookCover.jsx'; // Sampul buku
import Modal from '../components/Modal.jsx'; // Dialog
import { useToast } from '../components/Toast.jsx'; // Notifikasi
import { useAuth } from '../context/AuthContext.jsx'; // Data user (peran)

// Nilai awal formulir buku
const EMPTY = { isbn: '', title: '', author: '', category: '', total_stock: 1 };

// Halaman katalog buku (cari, filter, tambah, ubah, hapus)
export default function Books() {
  // Notifikasi dan user
  const notify = useToast();
  const { user } = useAuth();
  // State data
  const [books, setBooks] = useState([]); // Daftar buku
  const [categories, setCategories] = useState([]); // Daftar kategori
  const [popular, setPopular] = useState([]); // Pencarian populer
  // State filter
  const [search, setSearch] = useState(''); // Kata kunci
  const [category, setCategory] = useState(''); // Kategori terpilih
  const [status, setStatus] = useState(''); // Filter stok
  const [focus, setFocus] = useState(false); // Apakah kolom cari sedang fokus
  // State dialog
  const [editing, setEditing] = useState(null); // null = tertutup, objek = formulir terbuka
  const [saving, setSaving] = useState(false); // Sedang menyimpan

  // Memuat daftar buku sesuai filter aktif
  const load = useCallback(() => {
    // Hanya kirim parameter yang terisi
    const params = {};
    if (search) params.search = search;
    if (category) params.category = category;
    if (status) params.status = status;
    // Panggil API
    api.books(params).then(setBooks).catch((e) => notify('error', e.message));
  }, [search, category, status, notify]); // Muat ulang bila filter berubah

  // Muat buku dengan jeda singkat (debounce) agar tidak memanggil API di tiap ketikan
  useEffect(() => {
    const t = setTimeout(load, 250); // Tunggu 250 ms
    return () => clearTimeout(t); // Batalkan bila filter berubah lagi
  }, [load]);

  // Muat kategori dan pencarian populer sekali
  useEffect(() => {
    api.categories().then(setCategories).catch(() => {}); // Daftar kategori
    api.popular().then(setPopular).catch(() => {}); // Judul populer
  }, []);

  // Menyimpan buku baru atau perubahan
  async function save(e) {
    e.preventDefault(); // Cegah reload
    setSaving(true); // Tandai menyimpan
    try {
      // Susun data dengan total stok bertipe angka
      const payload = { ...editing, total_stock: Number(editing.total_stock) };
      // Ubah bila ada id, tambah bila tidak
      if (editing.id) await api.updateBook(editing.id, payload);
      else await api.createBook(payload);
      notify('success', editing.id ? 'Buku diperbarui' : 'Buku ditambahkan'); // Beri kabar
      setEditing(null); // Tutup dialog
      load(); // Muat ulang daftar
      api.categories().then(setCategories); // Perbarui kategori
    } catch (err) {
      notify('error', err.message); // Tampilkan pesan error server
    } finally {
      setSaving(false); // Selesai
    } // Akhir try/catch/finally
  } // Akhir save

  // Menghapus buku setelah konfirmasi
  async function remove(book) {
    // Minta konfirmasi pengguna
    if (!window.confirm(`Hapus buku "${book.title}"?`)) return;
    try {
      await api.deleteBook(book.id); // Hapus di server
      notify('success', 'Buku dihapus'); // Beri kabar
      load(); // Muat ulang
    } catch (err) {
      notify('error', err.message); // Contoh: buku punya riwayat pinjam
    } // Akhir try/catch
  } // Akhir remove

  // Render halaman
  return (
    <div className="space-y-6">
      {/* Judul dan tombol tambah */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-white">Semua Buku</h1><p className="text-sm text-slate-400">Temukan dan kelola koleksi perpustakaan.</p></div>
        <button className="btn-primary" onClick={() => setEditing({ ...EMPTY })}><Plus className="w-4 h-4" />Tambah Buku</button>
      </div>
      {/* Baris pencarian dan filter */}
      <div className="flex flex-wrap gap-3">
        {/* Kolom cari dengan saran pencarian populer */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
          <input className="input pl-10" placeholder="Cari judul, penulis, atau kode..." value={search} onChange={(e) => setSearch(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)} aria-label="Cari buku" />
          {/* Dropdown pencarian populer saat kolom kosong dan fokus */}
          {focus && !search && popular.length > 0 && (
            <div className="absolute z-20 mt-2 w-full card p-2 shadow-2xl">
              <p className="px-2 py-1 text-xs text-slate-500">Pencarian Populer</p>
              {popular.map((p) => <button key={p} type="button" className="block w-full text-left rounded-lg px-2 py-1.5 text-sm hover:bg-white/10" onMouseDown={() => setSearch(p)}>{p}</button>)}
            </div>
          )}
        </div>
        {/* Filter kategori */}
        <select className="input w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter kategori">
          <option value="">Semua Kategori</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        {/* Filter ketersediaan */}
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
          <option value="">Semua Status</option>
          <option value="tersedia">Tersedia</option>
          <option value="habis">Tidak Tersedia</option>
        </select>
      </div>
      {/* Keadaan kosong */}
      {books.length === 0 && <p className="text-slate-500">Tidak ada buku yang cocok.</p>}
      {/* Grid kartu buku */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-5">
        {books.map((b) => (
          // Satu kartu buku
          <div key={b.id} className="group">
            {/* Sampul dengan tombol aksi saat disorot */}
            <div className="relative">
              <BookCover book={b} />
              <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                <button aria-label={`Ubah ${b.title}`} className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80" onClick={() => setEditing({ ...b })}><Pencil className="w-3.5 h-3.5" /></button>
                {/* Hapus hanya untuk admin */}
                {user?.role === 'admin' && <button aria-label={`Hapus ${b.title}`} className="p-1.5 rounded-lg bg-black/60 hover:bg-rose-600" onClick={() => remove(b)}><Trash2 className="w-3.5 h-3.5" /></button>}
              </div>
            </div>
            {/* Judul dan penulis */}
            <p className="mt-2 text-sm font-medium text-white truncate">{b.title}</p>
            <p className="text-xs text-slate-500 truncate">{b.author}</p>
            {/* Lencana ketersediaan stok */}
            <span className={`badge mt-1.5 ${b.stock > 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>{b.stock > 0 ? `Tersedia (${b.stock})` : 'Tidak Tersedia'}</span>
          </div>
        ))}
      </div>
      {/* Dialog tambah/ubah buku */}
      <Modal open={!!editing} title={editing?.id ? 'Ubah Buku' : 'Tambah Buku'} onClose={() => setEditing(null)}>
        {editing && (
          <form onSubmit={save} className="space-y-4">
            {/* Kolom-kolom formulir */}
            {[['isbn', 'Kode / ISBN'], ['title', 'Judul'], ['author', 'Penulis'], ['category', 'Kategori']].map(([key, label]) => (
              <div key={key}><label className="label" htmlFor={key}>{label}</label><input id={key} className="input" required value={editing[key]} onChange={(e) => setEditing({ ...editing, [key]: e.target.value })} /></div>
            ))}
            {/* Kolom total stok */}
            <div><label className="label" htmlFor="total_stock">Total Stok</label><input id="total_stock" type="number" min="0" className="input" required value={editing.total_stock} onChange={(e) => setEditing({ ...editing, total_stock: e.target.value })} /></div>
            {/* Tombol simpan */}
            <button className="btn-primary w-full" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
          </form>
        )}
      </Modal>
    </div>
  );
} // Akhir Books
