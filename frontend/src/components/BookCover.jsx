// Palet gradien sampul buku (dipilih berdasarkan ID agar konsisten)
const PALETTES = [
  'from-violet-600 to-indigo-900', // Ungu-nila
  'from-orange-500 to-rose-700', // Oranye-merah
  'from-emerald-500 to-teal-900', // Hijau-teal
  'from-sky-500 to-blue-900', // Biru
  'from-amber-400 to-orange-700', // Kuning-oranye
  'from-fuchsia-500 to-purple-900', // Magenta
]; // Akhir palet

// Sampul buku buatan CSS (tidak butuh file gambar)
export default function BookCover({ book, className = '' }) {
  // Pilih warna dari ID buku
  const palette = PALETTES[book.id % PALETTES.length];
  // Render sampul rasio 2:3
  return (
    // Kotak sampul dengan gradien dan bayangan
    <div className={`relative aspect-[2/3] rounded-lg bg-gradient-to-br ${palette} p-3 flex flex-col justify-between overflow-hidden shadow-lg ${className}`}>
      {/* Garis tulang buku di sisi kiri */}
      <div className="absolute inset-y-0 left-2 w-px bg-white/25" />
      {/* Judul di bagian atas sampul */}
      <p className="pl-2 text-sm font-bold leading-tight text-white line-clamp-4">{book.title}</p>
      {/* Penulis di bagian bawah sampul */}
      <p className="pl-2 text-[10px] uppercase tracking-wide text-white/70 line-clamp-2">{book.author}</p>
    </div>
  );
} // Akhir BookCover
