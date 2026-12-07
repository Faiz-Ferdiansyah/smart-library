// Mengimpor hook efek
import { useEffect } from 'react'; // Untuk menangani tombol Escape
// Mengimpor ikon tutup
import { X } from 'lucide-react'; // Ikon silang

// Jendela dialog sederhana; open=false berarti tidak dirender
export default function Modal({ open, title, onClose, children }) {
  // Tutup dialog saat tombol Escape ditekan
  useEffect(() => {
    // Hentikan bila dialog tertutup
    if (!open) return undefined;
    // Handler tombol keyboard
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    // Pasang listener
    window.addEventListener('keydown', onKey);
    // Lepas listener saat dialog ditutup
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]); // Jalankan ulang bila open/onClose berubah

  // Jangan render apa pun saat tertutup
  if (!open) return null;
  // Render dialog
  return (
    // Lapisan gelap menutupi layar; klik di luar menutup dialog
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      {/* Kotak dialog; klik di dalam tidak menutup */}
      <div role="dialog" aria-modal="true" aria-label={title} className="card w-full max-w-lg max-h-[90vh] overflow-y-auto bg-ink-800" onClick={(e) => e.stopPropagation()}>
        {/* Header dialog */}
        <div className="flex items-center justify-between mb-4">
          {/* Judul dialog */}
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          {/* Tombol tutup */}
          <button onClick={onClose} aria-label="Tutup" className="p-1.5 rounded-lg hover:bg-white/10"><X className="w-5 h-5" /></button>
        </div>
        {/* Isi dialog */}
        {children}
      </div>
    </div>
  );
} // Akhir Modal
