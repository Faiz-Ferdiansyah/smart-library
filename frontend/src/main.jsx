// Mengimpor React
import React from 'react'; // Pustaka inti UI
// Mengimpor fungsi untuk memasang aplikasi ke DOM
import { createRoot } from 'react-dom/client'; // API React 18
// Mengimpor router berbasis URL
import { BrowserRouter } from 'react-router-dom'; // Navigasi antar halaman
// Mengimpor komponen utama
import App from './App.jsx'; // Komponen akar
// Mengimpor penyedia state login
import { AuthProvider } from './context/AuthContext.jsx'; // Menyimpan user & token
// Mengimpor penyedia notifikasi
import { ToastProvider } from './components/Toast.jsx'; // Menampilkan pesan sukses/gagal
// Mengimpor CSS global (Tailwind)
import './index.css'; // Gaya global

// Pasang aplikasi ke elemen #root
createRoot(document.getElementById('root')).render(
  // StrictMode membantu menemukan bug saat pengembangan
  <React.StrictMode>
    {/* Router membungkus seluruh aplikasi */}
    <BrowserRouter>
      {/* Notifikasi tersedia di semua halaman */}
      <ToastProvider>
        {/* Status login tersedia di semua halaman */}
        <AuthProvider>
          {/* Aplikasi utama */}
          <App />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
); // Akhir render
