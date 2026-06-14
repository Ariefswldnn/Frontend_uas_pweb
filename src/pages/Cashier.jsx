import { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { 
  Search, 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  User, 
  LogOut,
  Coffee,
  Filter
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Cashier = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [selectedCategory, searchQuery, products]);

  const fetchData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories')
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
    } catch (error) {
      toast.error('Gagal mengambil data produk');
    }
  };

  const filterProducts = () => {
    let filtered = products;
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(p => p.kategoriId === parseInt(selectedCategory));
    }
    if (searchQuery) {
      filtered = filtered.filter(p => p.nama.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    setFilteredProducts(filtered);
  };

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.produkId === product.id);
    if (existingItem) {
      setCart(cart.map(item => 
        item.produkId === product.id 
          ? { ...item, jumlah: item.jumlah + 1 } 
          : item
      ));
    } else {
      setCart([...cart, { 
        produkId: product.id, 
        nama: product.nama, 
        hargaJualSaatTransaksi: product.hargaJual, 
        jumlah: 1 
      }]);
    }
  };

  const updateQuantity = (id, delta) => {
    setCart(cart.map(item => {
      if (item.produkId === id) {
        const newQty = item.jumlah + delta;
        return newQty > 0 ? { ...item, jumlah: newQty } : item;
      }
      return item;
    }));
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.produkId !== id));
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + (item.hargaJualSaatTransaksi * item.jumlah), 0);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return toast.error('Keranjang masih kosong!');
    if (!customerName) return toast.error('Masukkan nama pelanggan!');

    setLoading(true);
    try {
      await api.post('/transactions', {
        namaPelanggan: customerName,
        metodePembayaran: paymentMethod,
        items: cart.map(({ produkId, jumlah, hargaJualSaatTransaksi }) => ({
          produkId,
          jumlah,
          hargaJualSaatTransaksi
        }))
      });
      toast.success('Transaksi Berhasil!');
      setCart([]);
      setCustomerName('');
    } catch (error) {
      toast.error('Gagal memproses transaksi');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-brand-dark text-white p-4 flex justify-between items-center shadow-lg sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="bg-brand-accent p-2 rounded-lg">
            <Coffee className="text-brand-dark" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-serif">Pirate Coffee POS</h1>
            <p className="text-xs text-brand-accent/80">Kasir: {user?.nama}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {user?.peran === 'ADMIN' && (
            <button onClick={() => navigate('/admin')} className="text-sm font-medium hover:text-brand-accent transition-colors">
              Admin Panel
            </button>
          )}
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500 text-red-100 px-4 py-2 rounded-lg transition-all"
          >
            <LogOut size={18} />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {/* Product Section */}
        <div className="flex-1 flex flex-col p-6 overflow-y-auto">
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                placeholder="Cari menu favorit..."
                className="input-field pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
              <button 
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-2 rounded-full whitespace-nowrap transition-all ${selectedCategory === 'all' ? 'bg-brand-primary text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
              >
                Semua
              </button>
              {categories.map(cat => (
                <button 
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-full whitespace-nowrap transition-all ${selectedCategory === cat.id ? 'bg-brand-primary text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
                >
                  {cat.nama}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map(product => (
              <div 
                key={product.id} 
                onClick={() => addToCart(product)}
                className="card group cursor-pointer active:scale-95 overflow-hidden"
              >
                <div className="h-40 bg-brand-primary/10 flex items-center justify-center group-hover:bg-brand-primary/20 transition-colors overflow-hidden">
                  {product.gambar ? (
                    <img 
                      src={`${import.meta.env.VITE_IMAGE_BASE_URL || 'http://localhost:5000'}${product.gambar}`} 
                      alt={product.nama} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                    />
                  ) : (
                    <Coffee size={48} className="text-brand-primary opacity-50" />
                  )}
                </div>
                <div className="p-4">
                  <span className="text-[10px] uppercase tracking-wider text-brand-secondary font-bold">
                    {product.kategori?.nama}
                  </span>
                  <h3 className="text-lg text-brand-dark mb-1 truncate">{product.nama}</h3>
                  <p className="text-brand-primary font-bold">
                    Rp {product.hargaJual.toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cart Section */}
        <div className="w-96 bg-white border-l border-gray-200 flex flex-col shadow-2xl">
          <div className="p-6 border-b border-gray-100 flex items-center gap-3">
            <ShoppingCart className="text-brand-primary" />
            <h2 className="text-xl font-bold">Pesanan Baru</h2>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-50">
                <ShoppingCart size={64} className="mb-4" />
                <p>Keranjang masih kosong</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.produkId} className="flex gap-4 p-3 rounded-xl bg-gray-50 border border-gray-100 items-center">
                  <div className="w-12 h-12 rounded-lg bg-white overflow-hidden border border-gray-200 flex-shrink-0">
                    {products.find(p => p.id === item.produkId)?.gambar ? (
                      <img 
                        src={`${import.meta.env.VITE_IMAGE_BASE_URL || 'http://localhost:5000'}${products.find(p => p.id === item.produkId).gambar}`} 
                        alt={item.nama} 
                        className="w-full h-full object-cover" 
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-brand-primary/30">
                        <Coffee size={16} />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-brand-dark truncate">{item.nama}</h4>
                    <p className="text-sm text-gray-500">Rp {item.hargaJualSaatTransaksi.toLocaleString('id-ID')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-white rounded-lg border border-gray-200">
                      <button 
                        onClick={() => updateQuantity(item.produkId, -1)}
                        className="p-1 hover:text-brand-primary"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="w-8 text-center font-bold text-sm">{item.jumlah}</span>
                      <button 
                        onClick={() => updateQuantity(item.produkId, 1)}
                        className="p-1 hover:text-brand-primary"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <button 
                      onClick={() => removeFromCart(item.produkId)}
                      className="text-red-400 hover:text-red-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-6 bg-gray-50 border-t border-gray-200 space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Nama Pelanggan</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input 
                  type="text" 
                  className="input-field pl-9 py-2 text-sm"
                  placeholder="Nama pembeli..."
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Metode Bayar</label>
              <div className="grid grid-cols-2 gap-2">
                {['CASH', 'QRIS'].map(m => (
                  <button
                    key={m}
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2 rounded-lg text-sm font-semibold transition-all ${paymentMethod === m ? 'bg-brand-primary text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <span className="text-gray-500">Total Tagihan</span>
                <span className="text-2xl font-bold text-brand-dark">Rp {calculateTotal().toLocaleString('id-ID')}</span>
              </div>
              <button 
                onClick={handleCheckout}
                disabled={loading || cart.length === 0}
                className="btn-primary w-full py-4 flex items-center justify-center gap-2"
              >
                <CreditCard size={20} />
                {loading ? 'Memproses...' : 'Proses Pembayaran'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Cashier;
