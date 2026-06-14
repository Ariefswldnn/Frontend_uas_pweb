import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Search, Calendar, User, CreditCard, ChevronDown, ChevronUp } from 'lucide-react';

const History = () => {
  const [transactions, setTransactions] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await api.get('/transactions');
      setTransactions(response.data);
    } catch (error) {
      toast.error('Gagal mengambil riwayat transaksi');
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center mb-4">
        <p className="text-gray-500">Pantau semua laporan penjualan Pirate Coffee</p>
      </div>

      <div className="space-y-4">
        {transactions.map((trx) => (
          <div key={trx.id} className="card">
            <div
              className="p-6 cursor-pointer flex flex-wrap items-center justify-between gap-4"
              onClick={() => toggleExpand(trx.id)}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                  <span className="font-bold">#{trx.id}</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg text-brand-dark">{trx.namaPelanggan}</h3>
                  <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                    <span className="flex items-center gap-1">
                      <Calendar size={14} />
                      {new Date(trx.dibuatPada).toLocaleDateString('id-ID', {
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </span>
                    <span className="flex items-center gap-1">
                      <User size={14} />
                      Kasir: {trx.pengguna?.nama}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-8">
                <div className="text-right">
                  <p className="text-xs text-gray-400 uppercase font-bold mb-1">Total Belanja</p>
                  <p className="text-xl font-bold text-brand-primary">
                    Rp {trx.totalBelanja.toLocaleString('id-ID')}
                  </p>
                </div>
                <div className="hidden md:block">
                  <span className={`px-4 py-2 rounded-full text-xs font-bold ${trx.metodePembayaran === 'QRIS' ? 'bg-purple-100 text-purple-600' : 'bg-green-100 text-green-600'
                    }`}>
                    {trx.metodePembayaran}
                  </span>
                </div>
                {expandedId === trx.id ? <ChevronUp className="text-gray-400" /> : <ChevronDown className="text-gray-400" />}
              </div>
            </div>

            {expandedId === trx.id && (
              <div className="px-6 pb-6 pt-2 border-t border-gray-100 animate-fade-in">
                <h4 className="text-xs font-bold text-gray-400 uppercase mb-4 tracking-wider">Detail Item</h4>
                <div className="space-y-3">
                  {trx.detail.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 flex items-center justify-center bg-white rounded-lg border border-gray-200 text-xs font-bold text-gray-500">
                          {item.jumlah}x
                        </span>
                        <span className="font-medium text-brand-dark">{item.produk.nama}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-brand-dark">Rp {(item.jumlah * item.hargaJualSaatTransaksi).toLocaleString('id-ID')}</p>
                        <p className="text-[10px] text-gray-400">@ Rp {item.hargaJualSaatTransaksi.toLocaleString('id-ID')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        {transactions.length === 0 && (
          <div className="card p-20 text-center text-gray-400">
            <History size={64} className="mx-auto mb-4 opacity-20" />
            <p>Belum ada riwayat transaksi.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;
