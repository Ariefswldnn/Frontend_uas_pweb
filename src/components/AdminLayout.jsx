import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Coffee, 
  Tags, 
  History, 
  LogOut, 
  ChevronRight,
  Ship,
  Camera
} from 'lucide-react';

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user'));

  const menuItems = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { name: 'Kategori', path: '/admin/kategori', icon: Tags },
    { name: 'Produk Menu', path: '/admin/produk', icon: Coffee },
    { name: 'Riwayat Transaksi', path: '/admin/riwayat', icon: History },
    { name: 'Absensi Karyawan', path: '/admin/absensi', icon: Camera },
  ];

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-brand-dark text-white flex flex-col shadow-2xl z-30">
        <div className="p-6 flex items-center gap-3 border-b border-white/10">
          <div className="bg-brand-accent p-2 rounded-xl">
            <Ship className="text-brand-dark" size={24} />
          </div>
          <h1 className="text-xl font-serif tracking-tight">Pirate POS</h1>
        </div>

        <nav className="flex-1 p-4 space-y-2 mt-4">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center justify-between p-3 rounded-xl transition-all group ${
                location.pathname === item.path 
                  ? 'bg-brand-primary text-white shadow-lg' 
                  : 'hover:bg-white/5 text-gray-400 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon size={20} />
                <span className="font-medium">{item.name}</span>
              </div>
              <ChevronRight size={16} className={`transition-transform ${location.pathname === item.path ? 'rotate-90' : 'opacity-0 group-hover:opacity-100'}`} />
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="p-4 rounded-2xl bg-white/5 mb-4">
            <p className="text-xs text-gray-500 uppercase font-bold mb-1">Signed in as</p>
            <p className="font-medium text-brand-accent">{user?.nama}</p>
            <p className="text-[10px] text-gray-400">{user?.peran}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full p-3 text-red-400 hover:bg-red-500 hover:text-white rounded-xl transition-all"
          >
            <LogOut size={20} />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8">
          <h2 className="text-xl font-bold text-gray-800">
            {menuItems.find(m => m.path === location.pathname)?.name || 'Admin Panel'}
          </h2>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => {
                localStorage.clear();
                navigate('/login?role=KASIR');
              }}
              className="btn-accent py-2 px-4 rounded-xl text-sm font-semibold transition-all"
            >
              Buka Kasir
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
