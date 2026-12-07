// Mengimpor hook state
import { useState } from 'react'; // Untuk membuka/menutup sidebar mobile
// Mengimpor komponen router
import { NavLink, Outlet, useNavigate } from 'react-router-dom'; // Tautan aktif, tempat halaman, navigasi
// Mengimpor ikon
import { BookOpen, LayoutDashboard, Library, Users, ArrowLeftRight, FileBarChart, LogOut, Menu } from 'lucide-react'; // Ikon menu
// Mengimpor hook login
import { useAuth } from '../context/AuthContext.jsx'; // Data user & logout

// Daftar menu sidebar
const MENU = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }, // Ringkasan
  { to: '/buku', label: 'Buku', icon: Library }, // Katalog buku
  { to: '/anggota', label: 'Anggota', icon: Users }, // Data anggota
  { to: '/peminjaman', label: 'Peminjaman', icon: ArrowLeftRight }, // Pinjam & kembali
  { to: '/laporan', label: 'Laporan', icon: FileBarChart }, // Laporan
]; // Akhir menu

// Kerangka halaman: sidebar kiri + konten kanan
export default function Layout() {
  // Ambil user dan fungsi logout
  const { user, logout } = useAuth();
  // State sidebar mobile
  const [open, setOpen] = useState(false);
  // Fungsi pindah halaman
  const navigate = useNavigate();

  // Keluar akun lalu kembali ke halaman login
  function handleLogout() {
    logout(); // Hapus sesi
    navigate('/login'); // Pindah ke login
  } // Akhir handleLogout

  // Render kerangka
  return (
    // Wadah penuh layar
    <div className="min-h-screen flex">
      {/* Lapisan gelap di belakang sidebar saat mobile */}
      {open && <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={() => setOpen(false)} />}
      {/* Sidebar: tetap di desktop, geser di mobile */}
      <aside className={`fixed lg:sticky top-0 z-40 h-screen w-64 shrink-0 bg-ink-900 border-r border-white/5 p-4 flex flex-col transition-transform ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        {/* Logo aplikasi */}
        <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
          <div className="w-9 h-9 rounded-xl bg-brand-600 grid place-items-center shadow-glow"><BookOpen className="w-5 h-5 text-white" /></div>
          <span className="text-lg font-bold text-white">Smart Library</span>
        </div>
        {/* Kartu profil pengguna */}
        <div className="flex items-center gap-3 px-3 py-3 mb-4 rounded-xl bg-white/5">
          {/* Avatar inisial */}
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500 to-sky-500 grid place-items-center text-sm font-bold text-white">{user?.name?.[0] || 'A'}</div>
          {/* Nama dan peran */}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
          </div>
        </div>
        {/* Daftar menu */}
        <nav className="flex-1 space-y-1">
          {MENU.map(({ to, label, icon: Icon, end }) => (
            // Tautan menu; kelas berubah saat aktif
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-600 text-white shadow-glow' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
              <Icon className="w-[18px] h-[18px]" />{label}
            </NavLink>
          ))}
        </nav>
        {/* Tombol keluar */}
        <button onClick={handleLogout} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white">
          <LogOut className="w-[18px] h-[18px]" />Keluar
        </button>
      </aside>
      {/* Area konten */}
      <div className="flex-1 min-w-0">
        {/* Bilah atas khusus mobile */}
        <header className="lg:hidden flex items-center gap-3 p-4 border-b border-white/5 bg-ink-900">
          <button onClick={() => setOpen(true)} aria-label="Buka menu" className="p-2 rounded-lg hover:bg-white/10"><Menu className="w-5 h-5" /></button>
          <span className="font-bold text-white">Smart Library</span>
        </header>
        {/* Tempat halaman aktif dirender */}
        <main className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto"><Outlet /></main>
      </div>
    </div>
  );
} // Akhir Layout
