// Mengimpor komponen routing
import { Navigate, Route, Routes } from 'react-router-dom'; // Definisi rute
// Mengimpor hook login
import { useAuth } from './context/AuthContext.jsx'; // Status login
// Mengimpor kerangka dan halaman
import Layout from './components/Layout.jsx'; // Sidebar + konten
import Login from './pages/Login.jsx'; // Halaman login
import Dashboard from './pages/Dashboard.jsx'; // Dashboard
import Books from './pages/Books.jsx'; // Katalog buku
import Members from './pages/Members.jsx'; // Data anggota
import Loans from './pages/Loans.jsx'; // Peminjaman
import Reports from './pages/Reports.jsx'; // Laporan

// Pembungkus: hanya pengguna yang sudah login boleh melihat halaman di dalamnya
function Protected({ children }) {
  // Ambil user
  const { user } = useAuth();
  // Belum login -> arahkan ke /login
  return user ? children : <Navigate to="/login" replace />;
} // Akhir Protected

// Komponen akar: daftar semua rute aplikasi
export default function App() {
  // Ambil user untuk rute login
  const { user } = useAuth();
  // Render rute
  return (
    <Routes>
      {/* Halaman login; bila sudah login langsung ke dashboard */}
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      {/* Semua halaman admin memakai Layout dan wajib login */}
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="buku" element={<Books />} />
        <Route path="anggota" element={<Members />} />
        <Route path="peminjaman" element={<Loans />} />
        <Route path="laporan" element={<Reports />} />
      </Route>
      {/* Alamat lain dialihkan ke beranda */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
} // Akhir App
