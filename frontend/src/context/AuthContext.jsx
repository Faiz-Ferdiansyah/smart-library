// Mengimpor hook React yang diperlukan
import { createContext, useContext, useState } from 'react'; // Context & state
// Mengimpor fungsi API dan penyimpan token
import { api, getToken, setToken } from '../api/client.js'; // Lapisan API

// Membuat context kosong yang akan diisi provider
const AuthContext = createContext(null);

// Kunci penyimpanan data user
const USER_KEY = 'smartlibrary_user';

// Membaca user tersimpan (bila ada token)
function loadUser() {
  // Tanpa token berarti belum login
  if (!getToken()) return null;
  // Coba parse JSON user dari localStorage
  try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
} // Akhir loadUser

// Penyedia state login untuk seluruh aplikasi
export function AuthProvider({ children }) {
  // State user saat ini
  const [user, setUser] = useState(loadUser);

  // Fungsi login: panggil API lalu simpan token dan user
  async function login(email, password) {
    // Minta token ke server
    const data = await api.login(email, password);
    // Simpan token
    setToken(data.token);
    // Simpan user agar tetap login setelah refresh
    try { localStorage.setItem(USER_KEY, JSON.stringify(data.user)); } catch { /* abaikan */ }
    // Perbarui state
    setUser(data.user);
  } // Akhir login

  // Fungsi logout: hapus token dan user
  function logout() {
    setToken(null); // Hapus token
    try { localStorage.removeItem(USER_KEY); } catch { /* abaikan */ }
    setUser(null); // Kosongkan state
  } // Akhir logout

  // Sediakan nilai ke seluruh komponen anak
  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
} // Akhir AuthProvider

// Hook pintas untuk memakai context login
export function useAuth() {
  // Kembalikan nilai context
  return useContext(AuthContext);
} // Akhir useAuth
