// Kartu statistik kecil untuk dashboard
export default function StatCard({ icon: Icon, label, value, hint, tone = 'violet' }) {
  // Peta warna ikon berdasarkan jenis kartu
  const tones = {
    violet: 'bg-violet-500/15 text-violet-300', // Ungu
    sky: 'bg-sky-500/15 text-sky-300', // Biru
    amber: 'bg-amber-500/15 text-amber-300', // Kuning
    rose: 'bg-rose-500/15 text-rose-300', // Merah
    emerald: 'bg-emerald-500/15 text-emerald-300', // Hijau
  }; // Akhir peta warna
  // Render kartu
  return (
    // Panel kartu
    <div className="card">
      {/* Kotak ikon berwarna */}
      <div className={`w-10 h-10 rounded-xl grid place-items-center mb-3 ${tones[tone]}`}><Icon className="w-5 h-5" /></div>
      {/* Label metrik */}
      <p className="text-sm text-slate-400">{label}</p>
      {/* Nilai metrik */}
      <p className="text-2xl font-bold text-white mt-0.5">{value}</p>
      {/* Keterangan tambahan (opsional) */}
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
} // Akhir StatCard
