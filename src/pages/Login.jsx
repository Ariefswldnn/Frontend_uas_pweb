import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Coffee, Lock, User, Ship, ShieldAlert } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetRole = searchParams.get('role'); // 'ADMIN' atau 'KASIR'

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { username, password });
      const loggedInUser = response.data.user;

      // Validasi peran jika perpindahan peran dilakukan
      if (targetRole && loggedInUser.peran !== targetRole) {
        toast.error(`Akun yang dimasukkan bukan akun ${targetRole === 'ADMIN' ? 'Admin' : 'Kasir'}!`);
        setLoading(false);
        return;
      }

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(loggedInUser));

      toast.success('Selamat Datang, ' + loggedInUser.nama + '!');

      if (loggedInUser.peran === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/kasir');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login gagal. Cek kembali username & password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[url('https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&q=80&w=2070')] bg-cover bg-center">
      <div className="absolute inset-0 bg-brand-dark/60 backdrop-blur-sm"></div>

      <div className="glass-card w-full max-relative max-w-md p-8 animate-fade-in z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-brand-accent mb-4 shadow-lg ring-4 ring-brand-primary/20">
            <Ship className="w-10 h-10 text-brand-dark" />
          </div>
          <h1 className="text-3xl text-brand-dark mb-2">Pirate Coffee</h1>
          {targetRole ? (
            <div className={`mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border ${
              targetRole === 'ADMIN' 
                ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' 
                : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
            }`}>
              <ShieldAlert size={16} />
              <span>Akses {targetRole === 'ADMIN' ? 'Admin' : 'Kasir'} Diperlukan</span>
            </div>
          ) : (
            <p className="text-gray-600">Silakan login untuk mengelola pesanan</p>
          )}
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <User size={18} />
              </span>
              <input
                type="text"
                className="input-field pl-10"
                placeholder="Masukkan username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <Lock size={18} />
              </span>
              <input
                type="password"
                className="input-field pl-10"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-4 flex items-center justify-center gap-2 text-lg shadow-xl shadow-brand-primary/20"
          >
            {loading ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Ship size={20} />
                Berlabuh
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
          <p className="text-sm text-gray-500">
            &copy; 2024 Pirate Coffee - All Rights Reserved
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
