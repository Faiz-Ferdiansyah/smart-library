// Mengimpor hook React
import { createContext, useCallback, useContext, useState } from 'react'; // Context, callback, state
// Mengimpor ikon
import { CheckCircle2, XCircle } from 'lucide-react'; // Ikon sukses dan gagal

// Context notifikasi
const ToastContext = createContext(() => {});

// Penyedia notifikasi: menampilkan pesan singkat di pojok kanan atas
export function ToastProvider({ children }) {
  // Daftar notifikasi yang sedang tampil
  const [items, setItems] = useState([]);

  // Fungsi menampilkan notifikasi; type = 'success' | 'error'
  const notify = useCallback((type, message) => {
    // ID unik berdasarkan waktu
    const id = Date.now() + Math.random();
    // Tambahkan ke daftar
    setItems((list) => [...list, { id, type, message }]);
    // Hapus otomatis setelah 4 detik
    setTimeout(() => setItems((list) => list.filter((i) => i.id !== id)), 4000);
  }, []); // Akhir notify

  // Render anak + tumpukan notifikasi
  return (
    <ToastContext.Provider value={notify}>
      {children}
      {/* Wadah notifikasi tetap di pojok kanan atas */}
      <div className="fixed top-4 right-4 z-[100] space-y-2 w-[min(92vw,360px)]">
        {items.map((t) => (
          // Satu notifikasi; warna sesuai jenis
          <div key={t.id} role="status" className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl backdrop-blur ${t.type === 'error' ? 'bg-rose-950/90 border-rose-500/30 text-rose-100' : 'bg-emerald-950/90 border-emerald-500/30 text-emerald-100'}`}>
            {/* Ikon sesuai jenis */}
            {t.type === 'error' ? <XCircle className="w-5 h-5 shrink-0 text-rose-400" /> : <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />}
            {/* Isi pesan */}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
} // Akhir ToastProvider

// Hook untuk memanggil notify dari komponen mana pun
export function useToast() {
  // Kembalikan fungsi notify
  return useContext(ToastContext);
} // Akhir useToast
