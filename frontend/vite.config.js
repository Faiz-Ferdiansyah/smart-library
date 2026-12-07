// Mengimpor fungsi konfigurasi Vite
import { defineConfig } from 'vite'; // Helper agar konfigurasi punya autocomplete
// Mengimpor plugin React (JSX, fast refresh)
import react from '@vitejs/plugin-react'; // Plugin resmi React untuk Vite

// Ekspor konfigurasi
export default defineConfig({
  // Aktifkan plugin React
  plugins: [react()],
  // Pengaturan server pengembangan
  server: {
    // Port frontend
    port: 5173,
    // Teruskan semua permintaan /api ke backend agar tidak kena masalah CORS
    proxy: { '/api': 'http://localhost:4000' },
  },
}); // Akhir konfigurasi
