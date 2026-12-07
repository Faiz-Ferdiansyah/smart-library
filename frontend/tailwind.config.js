// Konfigurasi Tailwind CSS
/** @type {import('tailwindcss').Config} */
export default {
  // File yang dipindai Tailwind untuk menemukan nama class
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // Perluasan tema bawaan
  theme: {
    extend: {
      // Palet warna Smart Library (tema gelap dengan aksen ungu)
      colors: {
        ink: { 950: '#0a0a12', 900: '#10101b', 800: '#171726', 700: '#1f1f33', 600: '#2a2a42' }, // Latar gelap bertingkat
        brand: { 400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9' }, // Ungu aksen
      },
      // Font utama
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      // Bayangan lembut berwarna ungu untuk efek "glow"
      boxShadow: { glow: '0 0 40px -10px rgba(139, 92, 246, 0.55)' },
    },
  },
  // Tidak memakai plugin tambahan
  plugins: [],
}; // Akhir konfigurasi
