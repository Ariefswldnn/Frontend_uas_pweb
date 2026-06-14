import { useState, useEffect } from 'react';
import api from '../../utils/api';
import { 
  TrendingUp, 
  ShoppingBag, 
  Users, 
  Coffee,
  ArrowUpRight,
  Ship
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalSales: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalCategories: 0
  });
  const [recentSales, setRecentSales] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [trxRes, prodRes, catRes] = await Promise.all([
        api.get('/transactions'),
        api.get('/products'),
        api.get('/categories')
      ]);

      const transactions = trxRes.data;
      const totalSales = transactions.reduce((sum, t) => sum + t.totalBelanja, 0);
      
      setStats({
        totalSales,
        totalOrders: transactions.length,
        totalProducts: prodRes.data.length,
        totalCategories: catRes.data.length
      });

      setRecentSales(transactions.slice(0, 5));
    } catch (error) {
      console.error('Failed to fetch stats');
    }
  };

  const statCards = [
    { name: 'Total Penjualan', value: `Rp ${stats.totalSales.toLocaleString('id-ID')}`, icon: TrendingUp, color: 'bg-green-500' },
    { name: 'Total Pesanan', value: stats.totalOrders, icon: ShoppingBag, color: 'bg-blue-500' },
    { name: 'Total Menu', value: stats.totalProducts, icon: Coffee, color: 'bg-brand-primary' },
    { name: 'Kategori', value: stats.totalCategories, icon: Ship, color: 'bg-brand-accent' },
  ];

  // Dummy chart data based on stats
  const chartData = [
    { name: 'Sen', sales: 4000 },
    { name: 'Sel', sales: 3000 },
    { name: 'Rab', sales: 2000 },
    { name: 'Kam', sales: 2780 },
    { name: 'Jum', sales: 1890 },
    { name: 'Sab', sales: 2390 },
    { name: 'Min', sales: 3490 },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => (
          <div key={i} className="card p-6 flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl ${stat.color} flex items-center justify-center text-white shadow-lg`}>
              <stat.icon size={28} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{stat.name}</p>
              <h3 className="text-2xl font-bold text-brand-dark">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 card p-8">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-bold">Grafik Penjualan</h3>
            <select className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm outline-none">
              <option>7 Hari Terakhir</option>
              <option>30 Hari Terakhir</option>
            </select>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B4513" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#8B4513" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#9CA3AF', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Area type="monotone" dataKey="sales" stroke="#8B4513" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-8">
          <h3 className="text-xl font-bold mb-6">Penjualan Terakhir</h3>
          <div className="space-y-6">
            {recentSales.map((sale) => (
              <div key={sale.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-500 text-xs">
                    {sale.namaPelanggan.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-brand-dark">{sale.namaPelanggan}</p>
                    <p className="text-xs text-gray-500">{new Date(sale.dibuatPada).toLocaleTimeString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm text-brand-primary">Rp {sale.totalBelanja.toLocaleString('id-ID')}</p>
                  <p className="text-[10px] text-gray-400 uppercase font-bold">{sale.metodePembayaran}</p>
                </div>
              </div>
            ))}
            {recentSales.length === 0 && (
              <p className="text-center text-gray-400 py-10">Belum ada data penjualan.</p>
            )}
          </div>
          <button className="w-full mt-8 py-3 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">
            Lihat Semua Transaksi
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
