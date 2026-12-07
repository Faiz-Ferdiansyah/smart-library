// Mengimpor hook React
import { useEffect, useState } from 'react'; // Efek & state
// Mengimpor komponen grafik
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'; // Recharts
// Mengimpor ikon
import { AlertTriangle, ArrowLeftRight, Banknote, Library, Users } from 'lucide-react'; // Ikon kartu
// Mengimpor API dan komponen
import { api } from '../api/client.js'; // Pemanggil API
import StatCard from '../components/StatCard.jsx'; // Kartu statistik
import { bulan, rupiah, tanggal } from '../utils/format.js'; // Pemformat

// Warna potongan donut kategori
const COLORS = ['#8b5cf6', '#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#a78bfa'];

// Halaman dashboard admin
export default function Dashboard() {
  // Data dari server
  const [data, setData] = useState(null);
  // Pesan error
  const [error, setError] = useState('');

  // Ambil data saat halaman dibuka
  useEffect(() => {
    // Panggil API dashboard
    api.dashboard().then(setData).catch((e) => setError(e.message));
  }, []); // Hanya sekali

  // Tampilkan error bila gagal
  if (error) return <p className="text-rose-300">{error}</p>;
  // Tampilkan loading selagi menunggu
  if (!data) return <p className="text-slate-400">Memuat dashboard...</p>;
  // Ambil ringkasan angka
  const t = data.totals;
  // Ubah data bulanan agar label sumbu X berupa nama bulan
  const monthly = data.monthly.map((m) => ({ ...m, label: bulan(m.month) }));

  // Render dashboard
  return (
    // Susunan vertikal dengan jarak
    <div className="space-y-6">
      {/* Judul halaman */}
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-sm text-slate-400">Ringkasan aktivitas perpustakaan hari ini.</p>
      </div>
      {/* Lima kartu statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Library} label="Total Buku" value={t.books} tone="violet" />
        <StatCard icon={Users} label="Total Anggota" value={t.members} tone="sky" />
        <StatCard icon={ArrowLeftRight} label="Sedang Dipinjam" value={t.activeLoans} tone="emerald" />
        <StatCard icon={AlertTriangle} label="Buku Terlambat" value={t.overdue} tone="rose" />
        <StatCard icon={Banknote} label="Total Denda" value={rupiah(t.fines)} hint={`Belum dibayar ${rupiah(t.unpaidFines)}`} tone="amber" />
      </div>
      {/* Baris grafik dan peringkat */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Grafik area peminjaman bulanan */}
        <div className="card lg:col-span-2">
          <h2 className="font-semibold text-white mb-4">Peminjaman Bulanan</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly}>
                {/* Gradien isi area */}
                <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.5} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient></defs>
                {/* Garis bantu */}
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                {/* Sumbu X (bulan) */}
                <XAxis dataKey="label" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                {/* Sumbu Y (jumlah) */}
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                {/* Tooltip saat disorot */}
                <Tooltip contentStyle={{ background: '#171726', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} formatter={(v) => [v, 'Peminjaman']} />
                {/* Garis dan area data */}
                <Area type="monotone" dataKey="total" stroke="#a78bfa" strokeWidth={2.5} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        {/* Peringkat 5 buku teratas */}
        <div className="card">
          <h2 className="font-semibold text-white mb-4">5 Buku Terpopuler</h2>
          <ol className="space-y-3">
            {data.topBooks.map((b, i) => (
              // Satu baris peringkat
              <li key={b.id} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-md bg-brand-600/20 text-brand-400 text-xs font-bold grid place-items-center">{i + 1}</span>
                <div className="min-w-0 flex-1"><p className="text-sm text-white truncate">{b.title}</p><p className="text-xs text-slate-500 truncate">{b.author}</p></div>
                <span className="text-sm font-semibold text-slate-300">{b.total}x</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      {/* Baris aktivitas dan kategori */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Aktivitas terbaru */}
        <div className="card lg:col-span-2">
          <h2 className="font-semibold text-white mb-4">Aktivitas Terbaru</h2>
          <ul className="divide-y divide-white/5">
            {data.recent.map((l) => (
              // Satu aktivitas transaksi
              <li key={l.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-white truncate">{l.member_name} {l.status === 'dikembalikan' ? 'mengembalikan' : 'meminjam'} <span className="text-brand-400">{l.book_title}</span></p>
                  <p className="text-xs text-slate-500">{tanggal(l.return_date || l.loan_date)}</p>
                </div>
                {/* Tampilkan denda bila ada */}
                {l.estimated_fine > 0 && <span className="badge bg-amber-500/15 text-amber-300">{rupiah(l.estimated_fine)}</span>}
              </li>
            ))}
          </ul>
        </div>
        {/* Donut kategori buku */}
        <div className="card">
          <h2 className="font-semibold text-white mb-2">Buku per Kategori</h2>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.categories} dataKey="total" nameKey="category" innerRadius={48} outerRadius={72} paddingAngle={3} stroke="none">
                  {data.categories.map((c, i) => <Cell key={c.category} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#171726', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Legenda kategori */}
          <ul className="mt-2 space-y-1.5">
            {data.categories.map((c, i) => (
              <li key={c.category} className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />{c.category}</span>
                <span>{c.total}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
} // Akhir Dashboard
