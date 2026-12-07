// Mengimpor hook state
import { useState } from 'react'; // Untuk menyimpan isian form
// Mengimpor ikon
import { BookOpen, Loader2, Sparkles } from 'lucide-react'; // Ikon halaman login
// Mengimpor hook login
import { useAuth } from '../context/AuthContext.jsx'; // Fungsi login

// Halaman login bergaya "Smart" dengan panel hero dan kartu kaca
export default function Login() {
  // Ambil fungsi login
  const { login } = useAuth();
  // State isian form
  const [email, setEmail] = useState(''); // Isian email
  const [password, setPassword] = useState(''); // Isian password
  const [error, setError] = useState(''); // Pesan error
  const [loading, setLoading] = useState(false); // Status sedang memproses

  // Menangani pengiriman form
  async function handleSubmit(e) {
    e.preventDefault(); // Cegah reload halaman
    setError(''); // Bersihkan error lama
    setLoading(true); // Tandai sedang memproses
    try {
      await login(email, password); // Panggil API login
    } catch (err) {
      setError(err.message); // Tampilkan pesan dari server
    } finally {
      setLoading(false); // Selesai memproses
    } // Akhir try/catch/finally
  } // Akhir handleSubmit

  // Render halaman
  return (
    // Latar gradien biru-ungu gelap
    <div className="min-h-screen grid lg:grid-cols-2 bg-gradient-to-br from-ink-950 via-[#1a1050] to-[#2b2a8f]">
      {/* Panel kiri: hero (disembunyikan di layar kecil) */}
      <section className="relative hidden lg:flex flex-col justify-center px-16 overflow-hidden">
        {/* Cahaya ungu dekoratif */}
        <div className="absolute -bottom-32 -left-20 w-[520px] h-[520px] rounded-full bg-brand-600/30 blur-3xl" />
        {/* Logo */}
        <div className="relative flex items-center gap-2.5 mb-10">
          <div className="w-10 h-10 rounded-xl bg-brand-600 grid place-items-center shadow-glow"><BookOpen className="w-5 h-5 text-white" /></div>
          <span className="text-xl font-bold text-white">Smart Library</span>
        </div>
        {/* Judul sambutan */}
        <h1 className="relative text-5xl font-bold text-white leading-tight">Selamat Datang<br />Kembali!</h1>
        {/* Deskripsi singkat */}
        <p className="relative mt-4 max-w-sm text-slate-300">Kelola buku, anggota, peminjaman, dan denda dalam satu sistem perpustakaan digital yang cerdas.</p>
        {/* Poin fitur */}
        <ul className="relative mt-8 space-y-3 text-sm text-slate-300">
          {['Denda keterlambatan dihitung otomatis', 'Batas pinjam & stok divalidasi real-time', 'Laporan denda, stok, dan riwayat siap unduh'].map((t) => (
            <li key={t} className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-brand-400" />{t}</li>
          ))}
        </ul>
      </section>
      {/* Panel kanan: formulir */}
      <section className="flex items-center justify-center p-6">
        {/* Kartu kaca (glassmorphism) */}
        <form onSubmit={handleSubmit} className="w-full max-w-md rounded-3xl border border-white/15 bg-white/10 backdrop-blur-xl p-8 shadow-2xl">
          {/* Judul formulir */}
          <h2 className="text-2xl font-bold text-white">Masuk ke Akun Anda</h2>
          <p className="text-sm text-slate-300 mt-1 mb-6">Gunakan akun petugas atau admin perpustakaan.</p>
          {/* Pesan error */}
          {error && <div role="alert" className="mb-4 rounded-xl bg-rose-500/20 border border-rose-400/30 px-4 py-2.5 text-sm text-rose-100">{error}</div>}
          {/* Kolom email */}
          <label className="label text-slate-200" htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="username" className="input mb-4" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          {/* Kolom password */}
          <label className="label text-slate-200" htmlFor="password">Password</label>
          <input id="password" type="password" required autoComplete="current-password" className="input mb-6" placeholder="Masukkan password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {/* Tombol masuk */}
          <button type="submit" disabled={loading} className="btn-primary w-full">{loading && <Loader2 className="w-4 h-4 animate-spin" />}Masuk</button>
          {/* Tombol isi akun demo untuk mempermudah presentasi */}
          <button type="button" className="btn-ghost w-full mt-3" onClick={() => { setEmail('admin@smartlibrary.test'); setPassword('admin123'); }}>Isi akun demo (admin)</button>
        </form>
      </section>
    </div>
  );
} // Akhir Login
