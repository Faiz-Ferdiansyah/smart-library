// Mengimpor hook React
import { useCallback, useEffect, useState } from 'react'; // Efek, callback, state
// Mengimpor ikon
import { Calculator, RotateCcw, Wallet } from 'lucide-react'; // Ikon aksi
// Mengimpor API, komponen, dan hook
import { api } from '../api/client.js'; // Pemanggil API
import Modal from '../components/Modal.jsx'; // Dialog
import { useToast } from '../components/Toast.jsx'; // Notifikasi
import { STATUS_BADGE, hariIni, rupiah, tanggal } from '../utils/format.js'; // Pemformat

// Tab filter status transaksi
const TABS = [['', 'Semua'], ['dipinjam', 'Dipinjam'], ['terlambat', 'Terlambat'], ['dikembalikan', 'Dikembalikan']];

// Halaman peminjaman & pengembalian + simulator denda
export default function Loans() {
  // Notifikasi
  const notify = useToast();
  // State data
  const [loans, setLoans] = useState([]); // Daftar transaksi
  const [members, setMembers] = useState([]); // Daftar anggota
  const [books, setBooks] = useState([]); // Daftar buku
  const [tab, setTab] = useState(''); // Tab aktif
  // State form peminjaman
  const [memberId, setMemberId] = useState(''); // Anggota terpilih
  const [bookId, setBookId] = useState(''); // Buku terpilih
  const [loanDate, setLoanDate] = useState(''); // Tanggal pinjam opsional (untuk simulasi uji)
  const [submitting, setSubmitting] = useState(false); // Sedang mengirim
  const [formError, setFormError] = useState(''); // Pesan validasi dari server
  // State dialog pengembalian
  const [returning, setReturning] = useState(null); // Transaksi yang akan dikembalikan
  const [returnDate, setReturnDate] = useState(hariIni()); // Tanggal kembali
  const [preview, setPreview] = useState(null); // Pratinjau denda
  // State simulator denda
  const [sim, setSim] = useState({ dueDate: hariIni(), returnDate: hariIni() }); // Dua tanggal simulasi
  const [simResult, setSimResult] = useState(null); // Hasil simulasi

  // Memuat semua data yang dibutuhkan halaman
  const load = useCallback(() => {
    api.loans(tab ? { status: tab } : {}).then(setLoans).catch((e) => notify('error', e.message)); // Transaksi
    api.members().then(setMembers).catch(() => {}); // Anggota
    api.books().then(setBooks).catch(() => {}); // Buku
  }, [tab, notify]); // Muat ulang saat tab berubah

  // Muat data saat halaman dibuka atau tab berubah
  useEffect(() => { load(); }, [load]);

  // Anggota terpilih (untuk menampilkan info batas & denda)
  const selectedMember = members.find((m) => String(m.id) === String(memberId));
  // Buku terpilih (untuk menampilkan stok)
  const selectedBook = books.find((b) => String(b.id) === String(bookId));

  // Mengirim form peminjaman
  async function borrow(e) {
    e.preventDefault(); // Cegah reload
    setFormError(''); // Bersihkan error
    setSubmitting(true); // Tandai mengirim
    try {
      // Kirim data; tanggal pinjam hanya disertakan bila diisi
      const body = { memberId: Number(memberId), bookId: Number(bookId) };
      if (loanDate) body.loanDate = loanDate;
      const loan = await api.borrow(body); // Panggil API
      notify('success', `Berhasil. Jatuh tempo ${tanggal(loan.due_date)}`); // Kabar sukses
      setBookId(''); // Kosongkan pilihan buku
      load(); // Muat ulang data
    } catch (err) {
      setFormError(err.message); // Tampilkan aturan bisnis yang dilanggar
    } finally {
      setSubmitting(false); // Selesai
    } // Akhir try/catch/finally
  } // Akhir borrow

  // Membuka dialog pengembalian dan memuat pratinjau denda
  function openReturn(loan) {
    setReturning(loan); // Simpan transaksi
    setReturnDate(hariIni()); // Reset tanggal ke hari ini
  } // Akhir openReturn

  // Perbarui pratinjau denda setiap tanggal kembali berubah
  useEffect(() => {
    // Tidak ada dialog = tidak perlu pratinjau
    if (!returning) { setPreview(null); return; }
    // Minta perhitungan denda ke server
    api.finePreview(returning.id, returnDate).then(setPreview).catch(() => setPreview(null));
  }, [returning, returnDate]);

  // Mengonfirmasi pengembalian buku
  async function confirmReturn() {
    try {
      const res = await api.giveBack(returning.id, returnDate); // Proses di server
      // Pesan berbeda bila ada denda
      notify('success', res.fine.fine > 0 ? `Dikembalikan. Denda ${rupiah(res.fine.fine)}` : 'Dikembalikan tanpa denda');
      setReturning(null); // Tutup dialog
      load(); // Muat ulang
    } catch (err) {
      notify('error', err.message); // Contoh: tanggal kembali tidak valid
    } // Akhir try/catch
  } // Akhir confirmReturn

  // Membayar denda sebuah transaksi
  async function pay(loan) {
    try {
      await api.payFine(loan.id); // Tandai lunas
      notify('success', 'Denda ditandai lunas'); // Kabar sukses
      load(); // Muat ulang
    } catch (err) {
      notify('error', err.message); // Tampilkan error
    } // Akhir try/catch
  } // Akhir pay

  // Menjalankan simulator denda
  async function simulate(e) {
    e.preventDefault(); // Cegah reload
    try {
      setSimResult(await api.calculator(sim.dueDate, sim.returnDate)); // Hitung di server
    } catch (err) {
      notify('error', err.message); // Tanggal tidak valid
      setSimResult(null); // Kosongkan hasil
    } // Akhir try/catch
  } // Akhir simulate

  // Render halaman
  return (
    <div className="space-y-6">
      {/* Judul halaman */}
      <div><h1 className="text-2xl font-bold text-white">Peminjaman</h1><p className="text-sm text-slate-400">Catat peminjaman, pengembalian, dan denda.</p></div>
      {/* Dua kolom: form di kiri, simulator di kanan */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Formulir peminjaman */}
        <form onSubmit={borrow} className="card space-y-4">
          <h2 className="font-semibold text-white">Pinjam Buku</h2>
          {/* Pesan aturan bisnis dari server (stok habis, batas pinjam, denda, dst.) */}
          {formError && <div role="alert" className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-4 py-2.5 text-sm text-rose-200">{formError}</div>}
          {/* Pilih anggota */}
          <div><label className="label" htmlFor="member">Anggota</label>
            <select id="member" className="input" required value={memberId} onChange={(e) => { setMemberId(e.target.value); setFormError(''); }}>
              <option value="">Pilih anggota...</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.member_code} - {m.name}{m.status !== 'aktif' ? ' (nonaktif)' : ''}</option>)}
            </select>
            {/* Info anggota terpilih */}
            {selectedMember && <p className="mt-1.5 text-xs text-slate-400">Pinjaman aktif {selectedMember.active_loans}/3{selectedMember.unpaid_fine > 0 && <span className="text-amber-300"> · Denda belum lunas {rupiah(selectedMember.unpaid_fine)}</span>}</p>}
          </div>
          {/* Pilih buku */}
          <div><label className="label" htmlFor="book">Buku</label>
            <select id="book" className="input" required value={bookId} onChange={(e) => { setBookId(e.target.value); setFormError(''); }}>
              <option value="">Pilih buku...</option>
              {books.map((b) => <option key={b.id} value={b.id}>{b.title} (stok {b.stock})</option>)}
            </select>
            {/* Peringatan stok habis */}
            {selectedBook && selectedBook.stock === 0 && <p className="mt-1.5 text-xs text-rose-300">Stok buku ini habis.</p>}
          </div>
          {/* Tanggal pinjam opsional */}
          <div><label className="label" htmlFor="loanDate">Tanggal pinjam (opsional, kosongkan = hari ini)</label><input id="loanDate" type="date" className="input" value={loanDate} onChange={(e) => setLoanDate(e.target.value)} /></div>
          {/* Tombol kirim */}
          <button className="btn-primary w-full" disabled={submitting}>{submitting ? 'Memproses...' : 'Pinjamkan Buku'}</button>
        </form>
        {/* Simulator perhitungan denda */}
        <form onSubmit={simulate} className="card space-y-4">
          <h2 className="font-semibold text-white flex items-center gap-2"><Calculator className="w-4 h-4 text-brand-400" />Simulator Denda</h2>
          <p className="text-sm text-slate-400">Tarif Rp1.000/hari, maksimal Rp20.000. Berguna untuk mencoba nilai batas saat pengujian.</p>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="sdue">Jatuh tempo</label><input id="sdue" type="date" required className="input" value={sim.dueDate} onChange={(e) => setSim({ ...sim, dueDate: e.target.value })} /></div>
            <div><label className="label" htmlFor="sret">Tanggal kembali</label><input id="sret" type="date" required className="input" value={sim.returnDate} onChange={(e) => setSim({ ...sim, returnDate: e.target.value })} /></div>
          </div>
          <button className="btn-ghost w-full">Hitung Denda</button>
          {/* Hasil simulasi */}
          {simResult && (
            <div className="rounded-xl bg-ink-900 p-4 text-sm space-y-1">
              <p>Terlambat: <b className="text-white">{simResult.daysLate} hari</b></p>
              <p>Denda: <b className="text-amber-300 text-lg">{rupiah(simResult.fine)}</b></p>
              {simResult.capped && <p className="text-xs text-slate-400">Dibatasi denda maksimal (tanpa batas: {rupiah(simResult.rawFine)}).</p>}
            </div>
          )}
        </form>
      </div>
      {/* Tab filter status */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(([value, label]) => (
          <button key={label} onClick={() => setTab(value)} className={`btn ${tab === value ? 'bg-brand-600 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}>{label}</button>
        ))}
      </div>
      {/* Tabel transaksi */}
      <div className="card p-0 overflow-x-auto">
        <table className="w-full min-w-[820px]">
          <thead className="border-b border-white/5"><tr>
            <th className="th">Anggota</th><th className="th">Buku</th><th className="th">Pinjam</th><th className="th">Jatuh Tempo</th><th className="th">Kembali</th><th className="th">Status</th><th className="th">Denda</th><th className="th" />
          </tr></thead>
          <tbody className="divide-y divide-white/5">
            {loans.map((l) => (
              // Satu baris transaksi
              <tr key={l.id} className="hover:bg-white/[0.03]">
                <td className="td text-white">{l.member_name}</td>
                <td className="td">{l.book_title}</td>
                <td className="td text-slate-400">{tanggal(l.loan_date)}</td>
                <td className="td text-slate-400">{tanggal(l.due_date)}</td>
                <td className="td text-slate-400">{tanggal(l.return_date)}</td>
                <td className="td"><span className={`badge ${STATUS_BADGE[l.display_status].cls}`}>{STATUS_BADGE[l.display_status].label}{l.late_days > 0 && l.display_status === 'terlambat' ? ` ${l.late_days}h` : ''}</span></td>
                <td className="td">{l.estimated_fine > 0 ? <span className="text-amber-300 font-medium">{rupiah(l.estimated_fine)}{l.status === 'dikembalikan' && (l.fine_paid ? ' ✓' : '')}</span> : '-'}</td>
                <td className="td text-right whitespace-nowrap">
                  {/* Tombol kembalikan untuk transaksi aktif */}
                  {l.status === 'dipinjam' && <button className="btn-ghost !py-1.5" onClick={() => openReturn(l)}><RotateCcw className="w-3.5 h-3.5" />Kembalikan</button>}
                  {/* Tombol bayar untuk denda yang belum lunas */}
                  {l.status === 'dikembalikan' && l.fine_amount > 0 && !l.fine_paid && <button className="btn-primary !py-1.5" onClick={() => pay(l)}><Wallet className="w-3.5 h-3.5" />Bayar Denda</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* Keadaan kosong */}
        {loans.length === 0 && <p className="p-6 text-sm text-slate-500">Belum ada transaksi.</p>}
      </div>
      {/* Dialog pengembalian */}
      <Modal open={!!returning} title="Kembalikan Buku" onClose={() => setReturning(null)}>
        {returning && (
          <div className="space-y-4">
            {/* Ringkasan transaksi */}
            <p className="text-sm text-slate-300"><b className="text-white">{returning.book_title}</b> dipinjam oleh {returning.member_name}. Jatuh tempo <b>{tanggal(returning.due_date)}</b>.</p>
            {/* Tanggal kembali */}
            <div><label className="label" htmlFor="rdate">Tanggal kembali</label><input id="rdate" type="date" className="input" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} /></div>
            {/* Pratinjau denda hasil perhitungan server */}
            {preview && (
              <div className="rounded-xl bg-ink-900 p-4 text-sm space-y-1">
                <p>Terlambat: <b className="text-white">{preview.daysLate} hari</b></p>
                <p>Denda: <b className="text-amber-300 text-lg">{rupiah(preview.fine)}</b>{preview.capped && <span className="text-xs text-slate-400"> (batas maksimal)</span>}</p>
              </div>
            )}
            {/* Tombol konfirmasi */}
            <button className="btn-primary w-full" onClick={confirmReturn}>Konfirmasi Pengembalian</button>
          </div>
        )}
      </Modal>
    </div>
  );
} // Akhir Loans
