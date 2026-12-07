// Mengimpor hook React
import { useEffect, useState } from 'react'; // Efek & state
// Mengimpor ikon
import { Download } from 'lucide-react'; // Ikon unduh
// Mengimpor API, komponen, dan pemformat
import { api, downloadCsv } from '../api/client.js'; // Pemanggil API & unduhan
import { useToast } from '../components/Toast.jsx'; // Notifikasi
import { STATUS_BADGE, rupiah, tanggal } from '../utils/format.js'; // Pemformat

// Daftar tab laporan: [kunci, label, path CSV, nama file]
const TABS = [
  ['fines', 'Laporan Denda', '/reports/fines?format=csv', 'laporan-denda.csv'],
  ['stock', 'Stok Buku', '/reports/stock?format=csv', 'laporan-stok.csv'],
  ['history', 'Riwayat Pinjam', '/reports/history?format=csv', 'riwayat-pinjam.csv'],
]; // Akhir daftar tab

// Halaman laporan (OUTPUT sistem)
export default function Reports() {
  // Notifikasi
  const notify = useToast();
  // State tab dan data
  const [tab, setTab] = useState('fines'); // Tab aktif
  const [data, setData] = useState(null); // Data laporan aktif
  const [loading, setLoading] = useState(false); // Sedang memuat

  // Muat data setiap tab berubah
  useEffect(() => {
    setLoading(true); // Tandai memuat
    setData(null); // Kosongkan data lama
    // Pilih API sesuai tab
    const request = tab === 'fines' ? api.fines() : tab === 'stock' ? api.stock() : api.history();
    request.then(setData).catch((e) => notify('error', e.message)).finally(() => setLoading(false));
  }, [tab, notify]); // Jalankan ulang saat tab berubah

  // Mengunduh CSV tab aktif
  async function exportCsv() {
    // Cari konfigurasi tab aktif
    const t = TABS.find((x) => x[0] === tab);
    try {
      await downloadCsv(t[2], t[3]); // Unduh file
    } catch {
      notify('error', 'Gagal mengunduh laporan'); // Beri tahu bila gagal
    } // Akhir try/catch
  } // Akhir exportCsv

  // Render halaman
  return (
    <div className="space-y-6">
      {/* Judul dan tombol unduh */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-white">Laporan</h1><p className="text-sm text-slate-400">Denda, stok buku, dan riwayat peminjaman.</p></div>
        <button className="btn-ghost" onClick={exportCsv}><Download className="w-4 h-4" />Unduh CSV</button>
      </div>
      {/* Tab laporan */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`btn ${tab === key ? 'bg-brand-600 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{label}</button>
        ))}
      </div>
      {/* Status memuat */}
      {loading && <p className="text-slate-400">Memuat laporan...</p>}
      {/* ===== Laporan denda ===== */}
      {tab === 'fines' && data && (
        <>
          {/* Ringkasan denda */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[['Sudah dibayar', data.totals.paid, 'text-emerald-300'], ['Belum dibayar', data.totals.unpaid, 'text-amber-300'], ['Berjalan (terlambat)', data.totals.running, 'text-rose-300'], ['Total', data.totals.all, 'text-white']].map(([label, value, cls]) => (
              <div key={label} className="card"><p className="text-sm text-slate-400">{label}</p><p className={`text-xl font-bold mt-1 ${cls}`}>{rupiah(value)}</p></div>
            ))}
          </div>
          {/* Tabel denda */}
          <Table head={['Anggota', 'Buku', 'Jatuh Tempo', 'Kembali', 'Terlambat', 'Denda', 'Status']} empty={data.rows.length === 0}>
            {data.rows.map((r) => (
              <tr key={r.id}><td className="td text-white">{r.member_name}</td><td className="td">{r.book_title}</td><td className="td text-slate-400">{tanggal(r.due_date)}</td><td className="td text-slate-400">{tanggal(r.return_date)}</td><td className="td">{r.late_days} hari</td><td className="td text-amber-300 font-medium">{rupiah(r.estimated_fine)}</td>
                <td className="td">{r.status === 'dipinjam' ? <span className="badge bg-rose-500/15 text-rose-300">Berjalan</span> : r.fine_paid ? <span className="badge bg-emerald-500/15 text-emerald-300">Lunas</span> : <span className="badge bg-amber-500/15 text-amber-300">Belum lunas</span>}</td></tr>
            ))}
          </Table>
        </>
      )}
      {/* ===== Laporan stok ===== */}
      {tab === 'stock' && data && (
        <Table head={['Kode', 'Judul', 'Kategori', 'Total', 'Dipinjam', 'Tersedia']} empty={data.length === 0}>
          {data.map((b) => (
            <tr key={b.id}><td className="td text-slate-400">{b.isbn}</td><td className="td text-white">{b.title}</td><td className="td text-slate-400">{b.category}</td><td className="td">{b.total_stock}</td><td className="td">{b.borrowed}</td>
              <td className="td"><span className={`badge ${b.stock > 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>{b.stock}</span></td></tr>
          ))}
        </Table>
      )}
      {/* ===== Riwayat pinjam ===== */}
      {tab === 'history' && data && (
        <Table head={['Anggota', 'Buku', 'Pinjam', 'Jatuh Tempo', 'Kembali', 'Status', 'Denda']} empty={data.length === 0}>
          {data.map((l) => (
            <tr key={l.id}><td className="td text-white">{l.member_name}</td><td className="td">{l.book_title}</td><td className="td text-slate-400">{tanggal(l.loan_date)}</td><td className="td text-slate-400">{tanggal(l.due_date)}</td><td className="td text-slate-400">{tanggal(l.return_date)}</td>
              <td className="td"><span className={`badge ${STATUS_BADGE[l.display_status].cls}`}>{STATUS_BADGE[l.display_status].label}</span></td><td className="td">{l.estimated_fine > 0 ? rupiah(l.estimated_fine) : '-'}</td></tr>
          ))}
        </Table>
      )}
    </div>
  );
} // Akhir Reports

// Komponen tabel kecil yang dipakai ulang oleh tiga laporan
function Table({ head, empty, children }) {
  // Render tabel dengan header dan isi
  return (
    <div className="card p-0 overflow-x-auto">
      <table className="w-full min-w-[720px]">
        <thead className="border-b border-white/5"><tr>{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/5">{children}</tbody>
      </table>
      {/* Keadaan kosong */}
      {empty && <p className="p-6 text-sm text-slate-500">Tidak ada data.</p>}
    </div>
  );
} // Akhir Table
