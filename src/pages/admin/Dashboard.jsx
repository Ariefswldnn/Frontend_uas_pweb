import { useState, useEffect } from 'react';
import api from '../../utils/api';
import { 
  TrendingUp, 
  ShoppingBag, 
  Users, 
  Coffee,
  ArrowUpRight,
  Ship,
  Calendar
} from 'lucide-react';
import { 
  CartesianGrid, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const Dashboard = () => {
  const [allTransactions, setAllTransactions] = useState([]);
  const [staticStats, setStaticStats] = useState({
    totalProducts: 0,
    totalCategories: 0
  });
  const [recentSales, setRecentSales] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [filterType, setFilterType] = useState('LAST_7_DAYS'); // 'TODAY', 'CUSTOM_DATE', 'LAST_7_DAYS', 'THIS_MONTH', 'ALL'
  const todayStr = new Date().toISOString().split('T')[0];
  const [customDate, setCustomDate] = useState(todayStr);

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

      setAllTransactions(trxRes.data);
      setRecentSales(trxRes.data.slice(0, 5));
      setStaticStats({
        totalProducts: prodRes.data.length,
        totalCategories: catRes.data.length
      });
    } catch (error) {
      console.error('Failed to fetch stats');
    } finally {
      setLoading(false);
    }
  };

  // Helper to filter transactions
  const getFilteredTransactions = () => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return allTransactions.filter(t => {
      const tDate = new Date(t.dibuatPada);

      if (filterType === 'TODAY') {
        return tDate >= startOfToday;
      }

      if (filterType === 'CUSTOM_DATE') {
        if (!customDate) return false;
        const cDate = new Date(customDate);
        const startOfCustom = new Date(cDate.getFullYear(), cDate.getMonth(), cDate.getDate());
        const endOfCustom = new Date(cDate.getFullYear(), cDate.getMonth(), cDate.getDate() + 1);
        return tDate >= startOfCustom && tDate < endOfCustom;
      }

      if (filterType === 'LAST_7_DAYS') {
        const sevenDaysAgo = new Date(startOfToday);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return tDate >= sevenDaysAgo;
      }

      if (filterType === 'THIS_MONTH') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        return tDate >= startOfMonth;
      }

      return true; // 'ALL'
    });
  };

  const filteredTransactions = getFilteredTransactions();

  // Metrics Calculation
  const totalSales = filteredTransactions.reduce((sum, t) => sum + t.totalBelanja, 0);
  const totalOrders = filteredTransactions.length;
  const totalItemsSold = filteredTransactions.reduce((sum, t) => {
    const itemsCount = t.detail?.reduce((iSum, item) => iSum + item.jumlah, 0) || 0;
    return sum + itemsCount;
  }, 0);
  const avgPurchase = totalOrders > 0 ? totalSales / totalOrders : 0;

  const statCards = [
    { 
      name: 'Uang Masuk (Revenue)', 
      value: `Rp ${totalSales.toLocaleString('id-ID')}`, 
      sub: 'Berdasarkan filter aktif',
      icon: TrendingUp, 
      color: 'bg-emerald-500 text-white' 
    },
    { 
      name: 'Item Terjual', 
      value: `${totalItemsSold.toLocaleString('id-ID')} Pcs`, 
      sub: 'Total kuantitas produk',
      icon: Coffee, 
      color: 'bg-amber-600 text-white' 
    },
    { 
      name: 'Jumlah Transaksi', 
      value: `${totalOrders.toLocaleString('id-ID')} Pesanan`, 
      sub: 'Total antrean struk',
      icon: ShoppingBag, 
      color: 'bg-blue-600 text-white' 
    },
    { 
      name: 'Rata-rata Belanja', 
      value: `Rp ${Math.round(avgPurchase).toLocaleString('id-ID')}`, 
      sub: 'Nilai per transaksi',
      icon: Users, 
      color: 'bg-brand-primary text-white' 
    },
  ];

  // Dynamic Chart Data Generation
  const getChartData = () => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (filterType === 'TODAY' || filterType === 'CUSTOM_DATE') {
      // Group by Hour
      const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0') + ':00');
      const hourlyData = hours.map(h => ({ name: h, sales: 0 }));
      
      filteredTransactions.forEach(t => {
        const hr = new Date(t.dibuatPada).getHours();
        hourlyData[hr].sales += t.totalBelanja;
      });

      // Filter to show active business hours (08:00 - 23:00) or hours with sales
      return hourlyData.filter((d, idx) => idx >= 8 || d.sales > 0);
    }

    if (filterType === 'LAST_7_DAYS') {
      // Group by Day (last 7 days)
      const chartData = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(startOfToday);
        d.setDate(d.getDate() - i);
        const dayLabel = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
        
        const daySales = filteredTransactions
          .filter(t => {
            const tDate = new Date(t.dibuatPada);
            return tDate.getDate() === d.getDate() && tDate.getMonth() === d.getMonth() && tDate.getFullYear() === d.getFullYear();
          })
          .reduce((sum, t) => sum + t.totalBelanja, 0);

        chartData.push({ name: dayLabel, sales: daySales });
      }
      return chartData;
    }

    if (filterType === 'THIS_MONTH') {
      // Group by Date of the current month
      const chartData = [];
      const endDay = now.getDate();
      for (let i = 1; i <= endDay; i++) {
        const d = new Date(now.getFullYear(), now.getMonth(), i);
        const dayLabel = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
        
        const daySales = filteredTransactions
          .filter(t => {
            const tDate = new Date(t.dibuatPada);
            return tDate.getDate() === i && tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear();
          })
          .reduce((sum, t) => sum + t.totalBelanja, 0);

        chartData.push({ name: dayLabel, sales: daySales });
      }
      return chartData;
    }

    // 'ALL' - Group by Month
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return months.map((m, idx) => {
      const monthSales = filteredTransactions
        .filter(t => {
          const tDate = new Date(t.dibuatPada);
          return tDate.getMonth() === idx && tDate.getFullYear() === now.getFullYear();
        })
        .reduce((sum, t) => sum + t.totalBelanja, 0);

      return { name: m, sales: monthSales };
    });
  };

  const chartData = getChartData();

  // Premium Custom Tooltip Component
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-brand-dark text-white p-4 border border-brand-primary/10 rounded-2xl shadow-xl select-none font-sans">
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">{label}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-primary inline-block"></span>
            <span className="text-sm font-black font-mono">
              Rp {payload[0].value.toLocaleString('id-ID')}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header and Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h2 className="text-2xl font-bold font-serif text-brand-dark">Statistik Penjualan</h2>
          <p className="text-sm text-gray-500 mt-1">Kelola dan pantau kinerja finansial kedai kopi Anda.</p>
        </div>

        {/* Dynamic Period Dropdowns */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-1.5">
            <Calendar size={16} className="text-gray-500" />
            <select 
              value={filterType} 
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-transparent text-sm outline-none font-semibold text-gray-700 cursor-pointer"
            >
              <option value="TODAY">Hari Ini</option>
              <option value="CUSTOM_DATE">Pilih Hari Tertentu</option>
              <option value="LAST_7_DAYS">7 Hari Terakhir</option>
              <option value="THIS_MONTH">1 Bulan Ini</option>
              <option value="ALL">Semua Bulan</option>
            </select>
          </div>
          
          {filterType === 'CUSTOM_DATE' && (
            <input 
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm outline-none font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
            />
          )}
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => (
          <div key={i} className="card p-6 flex items-center gap-4 border border-gray-150 hover:shadow-md transition-shadow">
            <div className={`w-14 h-14 rounded-2xl ${stat.color} flex items-center justify-center shadow-md`}>
              <stat.icon size={26} />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">{stat.name}</p>
              <h3 className="text-2xl font-black text-brand-dark mt-0.5 font-mono">{stat.value}</h3>
              <p className="text-[10px] text-gray-500 mt-0.5">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts & Recent Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sales Chart Container */}
        <div className="lg:col-span-2 card p-8 border border-gray-150 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-xl font-bold font-serif text-brand-dark">Tren Penjualan</h3>
              <p className="text-xs text-gray-500 mt-0.5">Grafik grafik omset real-time</p>
            </div>
            <span className="text-xs bg-brand-primary/10 text-brand-primary px-3 py-1.5 rounded-full font-bold">
              IDR (Rupiah)
            </span>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B4513" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#8B4513" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f2f2f2" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#9CA3AF', fontSize: 11, fontWeight: 'bold'}} 
                  dy={10} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tickFormatter={(val) => val >= 1000000 ? `${val / 1000000}M` : val >= 1000 ? `${val / 1000}K` : val}
                  tick={{fill: '#9CA3AF', fontSize: 11, fontWeight: 'bold'}} 
                />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#8B4513', strokeWidth: 1, strokeDasharray: '4 4' }} />
                <Area 
                  type="monotone" 
                  dataKey="sales" 
                  stroke="#8B4513" 
                  strokeWidth={3} 
                  fillOpacity={1} 
                  fill="url(#colorSales)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Transactions List */}
        <div className="card p-8 border border-gray-150 flex flex-col justify-between">
          <div>
            <h3 className="text-xl font-bold font-serif text-brand-dark mb-6">Penjualan Terakhir</h3>
            <div className="space-y-6">
              {recentSales.map((sale) => (
                <div key={sale.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center font-bold text-brand-primary text-sm">
                      {sale.namaPelanggan.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-brand-dark">{sale.namaPelanggan}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(sale.dibuatPada).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-sm text-brand-primary font-mono">Rp {sale.totalBelanja.toLocaleString('id-ID')}</p>
                    <span className="inline-block text-[9px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider mt-0.5">
                      {sale.metodePembayaran}
                    </span>
                  </div>
                </div>
              ))}
              {recentSales.length === 0 && (
                <p className="text-center text-gray-400 py-10">Belum ada data penjualan.</p>
              )}
            </div>
          </div>
          <div className="pt-6 mt-6 border-t border-gray-100">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-[10px] text-gray-400 block font-bold uppercase">Total Menu</span>
                <span className="text-lg font-black text-brand-dark font-mono">{staticStats.totalProducts}</span>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-[10px] text-gray-400 block font-bold uppercase">Kategori</span>
                <span className="text-lg font-black text-brand-dark font-mono">{staticStats.totalCategories}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
