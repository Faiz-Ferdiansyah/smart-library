// Mengimpor hook React
import { useCallback, useEffect, useState } from 'react'; // Efek, callback, state
// Mengimpor ikon
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'; // Ikon aksi
// Mengimpor API, komponen, dan hook
import { api } from '../api/client.js'; // Pemanggil API
import Modal from '../components/Modal.jsx'; // Dialog
import { useToast } from '../components/Toast.jsx'; // Notifikasi
import { useAuth } from '../context/AuthContext.jsx'; // Data user
import { rupiah } from '../utils/format.js'; // Format Rupiah

// Nilai awal formulir anggota
const EMPTY = { name: '', email: '', phone: '', status: 'aktif' };

// Halaman data anggota
export default function Members() {
  // Notifikasi dan user
  const notify = useToast();
  const { user } = useAuth();
  // State data dan form
  const [members, setMembers] = useState([]); // Daftar anggota
  const [search, setSearch] = useState(''); // Kata kunci
  const [editing, setEditing] = useState(null); // Formulir terbuka?
  const [saving, setSaving] = useState(false); // Sedang menyimpan

  // Memuat daftar anggota
  const load = useCallback(() => {
    api.members(search).then(setMembers).catch((e) => notify('error', e.message));
  }, [search, notify]); // Muat ulang bila kata kunci berubah

  // Muat dengan jeda singkat saat mengetik
  useEffect(() => {
    const t = setTimeout(load, 250); // Debounce 250 ms
    return () => clearTimeout(t); // Batalkan jika berubah lagi
  }, [load]);

  // Menyimpan anggota baru atau perubahan
  async function save(e) {
    e.preventDefault(); // Cegah reload
    setSaving(true); // Tandai menyimpan
    try {
      // Ubah bila ada id, tambah bila tidak
      if (editing.id) await api.updateMember(editing.id, editing);
      else await api.createMember(editing);
      notify('success', editing.id ? 'Anggota diperbarui' : 'Anggota ditambahkan'); // Kabar sukses
      setEditing(null); // Tutup dialog
      load(); // Muat ulang
    } catch (err) {
      notify('error', err.message); // Contoh: email sudah terdaftar
    } finally {
      setSaving(false); // Selesai
    } // Akhir try/catch/finally
  } // Akhir save

  // Menghapus anggota setelah konfirmasi
  async function remove(m) {
    if (!window.confirm(`Hapus anggota "${m.name}"?`)) return; // Konfirmasi
    try {
      await api.deleteMember(m.id); // Hapus di server
      notify('success', 'Anggota dihapus'); // Kabar sukses
      load(); // Muat ulang
    } catch (err) {
      notify('error', err.message); // Contoh: anggota punya riwayat
    } // Akhir try/catch
  } // Akhir remove

  // Render halaman
  return (
    <div className="space-y-6">
      {/* Judul dan tombol tambah */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-white">Anggota</h1><p className="text-sm text-slate-400">Data anggota perpustakaan.</p></div>
        <button className="btn-primary" onClick={() => setEditing({ ...EMPTY })}><Plus className="w-4 h-4" />Tambah Anggota</button>
      </div>
      {/* Kolom pencarian */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
        <input className="input pl-10" placeholder="Cari nama, email, atau kode..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Cari anggota" />
      </div>
      {/* Tabel anggota (bisa digulir horizontal di layar kecil) */}
      <div className="card p-0 overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead className="border-b border-white/5"><tr>
            <th className="th">Kode</th><th className="th">Nama</th><th className="th">Email</th><th className="th">Status</th><th className="th">Pinjaman Aktif</th><th className="th">Denda Belum Lunas</th><th className="th" />
          </tr></thead>
          <tbody className="divide-y divide-white/5">
            {members.map((m) => (
              // Satu baris anggota
              <tr key={m.id} className="hover:bg-white/[0.03]">
                <td className="td text-slate-400">{m.member_code}</td>
                <td className="td font-medium text-white">{m.name}</td>
                <td className="td text-slate-400">{m.email}</td>
                <td className="td"><span className={`badge ${m.status === 'aktif' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-500/20 text-slate-400'}`}>{m.status}</span></td>
                <td className="td">{m.active_loans} / 3</td>
                <td className="td">{m.unpaid_fine > 0 ? <span className="text-amber-300 font-medium">{rupiah(m.unpaid_fine)}</span> : <span className="text-slate-500">-</span>}</td>
                <td className="td text-right whitespace-nowrap">
                  <button aria-label={`Ubah ${m.name}`} className="p-2 rounded-lg hover:bg-white/10" onClick={() => setEditing({ ...m, phone: m.phone || '' })}><Pencil className="w-4 h-4" /></button>
                  {/* Hapus hanya untuk admin */}
                  {user?.role === 'admin' && <button aria-label={`Hapus ${m.name}`} className="p-2 rounded-lg hover:bg-rose-500/20 text-rose-300" onClick={() => remove(m)}><Trash2 className="w-4 h-4" /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* Keadaan kosong */}
        {members.length === 0 && <p className="p-6 text-sm text-slate-500">Tidak ada anggota yang cocok.</p>}
      </div>
      {/* Dialog tambah/ubah anggota */}
      <Modal open={!!editing} title={editing?.id ? 'Ubah Anggota' : 'Tambah Anggota'} onClose={() => setEditing(null)}>
        {editing && (
          <form onSubmit={save} className="space-y-4">
            <div><label className="label" htmlFor="name">Nama</label><input id="name" className="input" required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="input" required value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></div>
            <div><label className="label" htmlFor="phone">Telepon</label><input id="phone" className="input" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></div>
            <div><label className="label" htmlFor="status">Status</label>
              <select id="status" className="input" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option></select>
            </div>
            <button className="btn-primary w-full" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
          </form>
        )}
      </Modal>
    </div>
  );
} // Akhir Members
