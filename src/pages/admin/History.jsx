import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Calendar, User, CreditCard, ChevronDown, ChevronRight, ShoppingBag, Clock, Folder, FolderOpen } from 'lucide-react';

const History = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Track which dates are expanded
  const [expandedDates, setExpandedDates] = useState({});
  // Track which months are expanded
  const [expandedMonths, setExpandedMonths] = useState({});
  // Track which transaction IDs are expanded
  const [expandedTrxId, setExpandedTrxId] = useState(null);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await api.get('/transactions');
      setTransactions(response.data);
      
      // Auto-expand today's date if available
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      setExpandedDates({ [todayStr]: true });
    } catch (error) {
      toast.error('Gagal mengambil riwayat transaksi');
    } finally {
      setLoading(false);
    }
  };

  // Helper to get Indonesian day and date formatting
  const getDateLabel = (dateStr) => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    
    const formatDateKey = (d) => {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    
    const todayStr = formatDateKey(today);
    const yesterdayStr = formatDateKey(yesterday);
    
    if (dateStr === todayStr) {
      return 'Hari Ini';
    } else if (dateStr === yesterdayStr) {
      return 'Kemarin';
    } else {
      const dateObj = new Date(dateStr);
      return dateObj.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    }
  };

  // Helper to generate all dates of a month in descending order
  const getDatesInMonth = (year, month, maxDay = null) => {
    const dates = [];
    // If maxDay is provided (e.g. today), we stop at today's date
    const lastDay = maxDay !== null ? maxDay : new Date(year, month + 1, 0).getDate();
    for (let d = lastDay; d >= 1; d--) {
      const dayStr = String(d).padStart(2, '0');
      const monthStr = String(month + 1).padStart(2, '0');
      dates.push(`${year}-${monthStr}-${dayStr}`);
    }
    return dates;
  };

  const toggleMonthExpand = (monthKey) => {
    setExpandedMonths(prev => ({
      ...prev,
      [monthKey]: !prev[monthKey]
    }));
  };

  const toggleDateExpand = (dateStr) => {
    setExpandedDates(prev => ({
      ...prev,
      [dateStr]: !prev[dateStr]
    }));
  };

  const toggleTrxExpand = (id) => {
    setExpandedTrxId(prev => (prev === id ? null : id));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Organize transactions by date key 'YYYY-MM-DD'
  const transactionsByDate = {};
  transactions.forEach(trx => {
    const dateObj = new Date(trx.dibuatPada);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    if (!transactionsByDate[dateStr]) {
      transactionsByDate[dateStr] = [];
    }
    transactionsByDate[dateStr].push(trx);
  });

  // Date constraints
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed
  const currentDay = now.getDate();

  // Generate current month's dates up to today
  const currentMonthDates = getDatesInMonth(currentYear, currentMonth, currentDay);

  // Find other months with transactions
  const otherMonthsMap = {};
  transactions.forEach(trx => {
    const dateObj = new Date(trx.dibuatPada);
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth();
    
    if (year !== currentYear || month !== currentMonth) {
      const monthKey = `${year}-${String(month).padStart(2, '0')}`;
      otherMonthsMap[monthKey] = { year, month, key: monthKey };
    }
  });

  const otherMonths = Object.values(otherMonthsMap).sort((a, b) => b.key.localeCompare(a.key));

  const getMonthNameLabel = (year, month) => {
    const dateObj = new Date(year, month, 1);
    return dateObj.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  };

  const renderDateItem = (dateStr) => {
    const dayTrxs = transactionsByDate[dateStr] || [];
    const isDateExpanded = !!expandedDates[dateStr];
    const totalSalesOfDay = dayTrxs.reduce((sum, t) => sum + t.totalBelanja, 0);

    return (
      <div key={dateStr} className="bg-white rounded-2xl shadow-sm border border-gray-150 overflow-hidden mb-4">
        {/* Header Tanggal */}
        <div 
          onClick={() => toggleDateExpand(dateStr)}
          className="bg-brand-dark/5 p-5 flex items-center justify-between cursor-pointer hover:bg-brand-dark/10 transition-colors select-none"
        >
          <div className="flex items-center gap-3">
            <div className={`transition-transform duration-200 ${isDateExpanded ? 'rotate-90' : ''}`}>
              <ChevronRight className="text-gray-600" size={20} />
            </div>
            <div>
              <h3 className="font-serif text-lg text-brand-dark font-bold">
                {getDateLabel(dateStr)}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {dayTrxs.length} Transaksi
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs text-gray-400 uppercase font-bold block">Total Penjualan</span>
            <span className="text-lg font-bold text-brand-primary">
              Rp {totalSalesOfDay.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {/* Daftar Transaksi Hari Tersebut */}
        {isDateExpanded && (
          <div className="p-4 bg-white divide-y divide-gray-100 animate-fade-in">
            {dayTrxs.length > 0 ? (
              dayTrxs.map((trx) => {
                const isTrxExpanded = expandedTrxId === trx.id;
                return (
                  <div key={trx.id} className="py-4 first:pt-2 last:pb-2">
                    {/* Summary Transaksi */}
                    <div 
                      onClick={() => toggleTrxExpand(trx.id)}
                      className="flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-gray-50/80 p-3 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary font-bold text-sm">
                          #{trx.id}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-brand-dark">{trx.namaPelanggan}</h4>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              trx.metodePembayaran === 'QRIS' ? 'bg-purple-100 text-purple-600' : 'bg-emerald-100 text-emerald-600'
                            }`}>
                              {trx.metodePembayaran}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              {new Date(trx.dibuatPada).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className="flex items-center gap-1">
                              <User size={12} />
                              Kasir: {trx.pengguna?.nama || 'Unknown'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-bold text-brand-primary">
                            Rp {trx.totalBelanja.toLocaleString('id-ID')}
                          </p>
                        </div>
                        <div className={`transition-transform duration-200 ${isTrxExpanded ? 'rotate-180' : ''}`}>
                          <ChevronDown className="text-gray-400" size={16} />
                        </div>
                      </div>
                    </div>

                    {/* Detail Item Transaksi (Dropdown) */}
                    {isTrxExpanded && (
                      <div className="mt-2 ml-14 mr-4 bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-3 animate-fade-in">
                        <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                          <ShoppingBag size={12} />
                          Detail Menu Pesanan
                        </h5>
                        <div className="space-y-2">
                          {trx.detail.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-gray-150">
                              <div>
                                <p className="font-medium text-sm text-brand-dark">{item.produk?.nama || 'Menu Kopi'}</p>
                                <p className="text-xs text-gray-400">{item.jumlah} x Rp {item.hargaJualSaatTransaksi.toLocaleString('id-ID')}</p>
                              </div>
                              <span className="font-bold text-sm text-brand-dark">
                                Rp {(item.jumlah * item.hargaJualSaatTransaksi).toLocaleString('id-ID')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-gray-400">
                <p className="text-sm">Tidak ada transaksi pada tanggal ini.</p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <p className="text-gray-500">Riwayat transaksi penjualan Pirate Coffee dikelompokkan per hari.</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Bulan Ini: Tampilkan seluruh tanggal secara terbuka */}
        <div>
          <h2 className="text-base font-bold uppercase tracking-wider text-brand-secondary mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse"></span>
            Bulan Ini ({getMonthNameLabel(currentYear, currentMonth)})
          </h2>
          {currentMonthDates.map(dateStr => renderDateItem(dateStr))}
        </div>

        {/* Bulan-bulan Sebelumnya: Dikelompokkan dalam folder nama bulannya */}
        {otherMonths.length > 0 && (
          <div className="pt-6 border-t border-gray-200">
            <h2 className="text-base font-bold uppercase tracking-wider text-gray-500 mb-4">
              Arsip Bulan Sebelumnya
            </h2>
            <div className="space-y-4">
              {otherMonths.map((m) => {
                const isMonthExpanded = !!expandedMonths[m.key];
                const monthDates = getDatesInMonth(m.year, m.month);
                
                // Hitung total transaksi di bulan tersebut
                const monthTransactions = transactions.filter(t => {
                  const d = new Date(t.dibuatPada);
                  return d.getFullYear() === m.year && d.getMonth() === m.month;
                });
                const totalSalesOfMonth = monthTransactions.reduce((sum, t) => sum + t.totalBelanja, 0);

                return (
                  <div key={m.key} className="bg-gray-50 rounded-2xl border border-gray-200 overflow-hidden">
                    {/* Header Bulan */}
                    <div 
                      onClick={() => toggleMonthExpand(m.key)}
                      className="p-5 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors select-none"
                    >
                      <div className="flex items-center gap-3">
                        {isMonthExpanded ? (
                          <FolderOpen className="text-brand-primary" size={24} />
                        ) : (
                          <Folder className="text-gray-400" size={24} />
                        )}
                        <div>
                          <h3 className="font-serif text-lg text-brand-dark font-bold">
                            {getMonthNameLabel(m.year, m.month)}
                          </h3>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {monthTransactions.length} Transaksi
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-xs text-gray-400 uppercase font-bold block">Omset Bulanan</span>
                          <span className="text-base font-bold text-brand-dark">
                            Rp {totalSalesOfMonth.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div className={`transition-transform duration-200 ${isMonthExpanded ? 'rotate-180' : ''}`}>
                          <ChevronDown className="text-gray-400" size={20} />
                        </div>
                      </div>
                    </div>

                    {/* Daftar Tanggal di Bulan Tersebut */}
                    {isMonthExpanded && (
                      <div className="p-4 bg-gray-100/50 border-t border-gray-200">
                        {monthDates.map(dateStr => renderDateItem(dateStr))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {transactions.length === 0 && (
          <div className="card p-20 text-center text-gray-400">
            <Calendar size={64} className="mx-auto mb-4 opacity-20" />
            <p>Belum ada riwayat transaksi penjualan.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;
