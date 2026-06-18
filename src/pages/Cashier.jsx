import { useState, useEffect, useRef } from 'react';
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
  Filter,
  Camera,
  RefreshCw,
  Printer,
  X,
  CheckCircle,
  ShieldAlert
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
  
  // State untuk Absensi Karyawan
  const [isAbsenModalOpen, setIsAbsenModalOpen] = useState(false);
  const [namaKaryawan, setNamaKaryawan] = useState('');
  const [tipeAbsen, setTipeAbsen] = useState('MASUK'); // MASUK atau PULANG
  const [tipeShift, setTipeShift] = useState('SHIFT_1'); // SHIFT_1 atau SHIFT_2
  const [webcamActive, setWebcamActive] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [webcamStream, setWebcamStream] = useState(null);
  const [absenLoading, setAbsenLoading] = useState(false);
  const videoRef = useRef(null);

  // State untuk Struk Transaksi Selesai
  const [completedTransaction, setCompletedTransaction] = useState(null);
  const [isQrisModalOpen, setIsQrisModalOpen] = useState(false);

  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [selectedCategory, searchQuery, products]);

  // Kelola state saat modal dibuka/ditutup
  useEffect(() => {
    if (isAbsenModalOpen) {
      if (user?.nama) {
        setNamaKaryawan(user.nama);
      }
      setTipeAbsen('MASUK');
      setTipeShift('SHIFT_1');
    } else {
      stopWebcam();
    }
  }, [isAbsenModalOpen]);

  // Lampirkan video stream ke element video saat aktif
  useEffect(() => {
    if (webcamActive && webcamStream && videoRef.current) {
      videoRef.current.srcObject = webcamStream;
    }
  }, [webcamActive, webcamStream]);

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

  // FUNGSI 1: Menambahkan produk ke keranjang belanja (cart)
  const addToCart = (product) => {
    // Mencari apakah produk yang diklik sudah ada di keranjang
    const existingItem = cart.find(item => item.produkId === product.id);
    if (existingItem) {
      // Jika sudah ada, kuantitas item (jumlah) bertambah 1
      setCart(cart.map(item => 
        item.produkId === product.id 
          ? { ...item, jumlah: item.jumlah + 1 } 
          : item
      ));
    } else {
      // Jika belum ada, tambahkan produk baru ke dalam array keranjang belanja
      setCart([...cart, { 
        produkId: product.id, 
        nama: product.nama, 
        hargaJualSaatTransaksi: product.hargaJual, 
        jumlah: 1 
      }]);
    }
  };

  // FUNGSI 2: Mengubah kuantitas barang (+1 atau -1) dari tombol keranjang belanja
  const updateQuantity = (id, delta) => {
    setCart(cart.map(item => {
      if (item.produkId === id) {
        const newQty = item.jumlah + delta;
        // Pastikan jumlah item belanja minimal bernilai 1
        return newQty > 0 ? { ...item, jumlah: newQty } : item;
      }
      return item;
    }));
  };

  // FUNGSI 3: Menghapus produk dari daftar keranjang belanja
  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.produkId !== id));
  };

  // FUNGSI 4: Menghitung total harga belanjaan seluruh item di keranjang
  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + (item.hargaJualSaatTransaksi * item.jumlah), 0);
  };

  // FUNGSI 5: Menangani pembayaran / checkout pesanan ke database backend
  const handleCheckout = async (e) => {
    if (e) e.preventDefault();
    if (cart.length === 0) return toast.error('Keranjang masih kosong!');
    if (!customerName) return toast.error('Masukkan nama pelanggan!');

    // Jika memilih QRIS dan modal QRIS belum terbuka, tampilkan modal QRIS terlebih dahulu
    if (paymentMethod === 'QRIS' && !isQrisModalOpen) {
      setIsQrisModalOpen(true);
      return;
    }

    setLoading(true);
    try {
      // Mengirimkan request POST ke API backend /api/transactions
      const response = await api.post('/transactions', {
        namaPelanggan: customerName,
        metodePembayaran: paymentMethod,
        items: cart.map(({ produkId, jumlah, hargaJualSaatTransaksi }) => ({
          produkId,
          jumlah,
          hargaJualSaatTransaksi
        }))
      });
      toast.success('Transaksi Berhasil!');
      setCart([]); // Kosongkan keranjang belanja setelah checkout sukses
      setCustomerName(''); // Kosongkan input nama pelanggan
      // Mengeset data transaksi sukses untuk ditampilkan di modal cetak struk
      setCompletedTransaction(response.data.data);
      setIsQrisModalOpen(false); // Tutup modal QRIS jika sebelumnya terbuka
    } catch (error) {
      toast.error('Gagal memproses transaksi');
    } finally {
      setLoading(false);
    }
  };

  // FUNGSI 6: Logout kasir
  const handleLogout = () => {
    localStorage.clear(); // Bersihkan token JWT dan info user dari local storage browser
    navigate('/login'); // Alihkan tampilan kembali ke halaman login
  };

  // FUNGSI 7: Mengakses dan mengaktifkan webcam kamera laptop kasir
  const startWebcam = async () => {
    setCapturedPhoto(null);
    try {
      // Meminta izin akses kamera webcam melalui browser (HTML5 MediaDevices API)
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480 } 
      });
      setWebcamStream(stream); // Simpan streaming video ke state
      setWebcamActive(true); // Ubah status webcam menjadi aktif
    } catch (err) {
      toast.error('Gagal mengakses kamera. Mohon berikan izin kamera.');
      console.error(err);
    }
  };

  // FUNGSI 8: Mematikan koneksi webcam kamera laptop kasir
  const stopWebcam = () => {
    if (webcamStream) {
      // Mematikan semua track video streaming kamera agar hemat daya/tidak merekam
      webcamStream.getTracks().forEach(track => track.stop());
      setWebcamStream(null);
    }
    setWebcamActive(false);
  };

  // FUNGSI 9: Menangkap/meng-capture foto dari streaming webcam
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas'); // Buat canvas virtual di memori
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    // Menggambar gambar dari frame video webcam ke atas canvas virtual
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    // Mengonversi gambar canvas tersebut menjadi string teks Base64 berformat dataURL
    const dataUrl = canvas.toDataURL('image/jpeg');
    setCapturedPhoto(dataUrl); // Simpan string Base64 ke state untuk di-upload
    stopWebcam(); // Matikan kamera setelah foto berhasil didapatkan
  };

  // FUNGSI 10: Mengirim data formulir absensi & foto selfie ke backend API
  const handleAbsenSubmit = async (e) => {
    e.preventDefault();
    if (!namaKaryawan.trim()) return toast.error('Nama karyawan harus diisi!');
    if (!capturedPhoto) return toast.error('Silakan ambil foto selfie terlebih dahulu!');

    setAbsenLoading(true);
    try {
      // Mengirim POST request ke API backend /api/absensi dengan string Base64 foto selfie
      await api.post('/absensi', {
        namaKaryawan,
        fotoSelfie: capturedPhoto, // String base64 foto selfie dikirim di body request JSON
        tipeAbsen, // MASUK atau PULANG
        shift: tipeShift // SHIFT_1 atau SHIFT_2
      });
      toast.success('Absensi berhasil dicatat!');
      setNamaKaryawan('');
      setCapturedPhoto(null);
      setIsAbsenModalOpen(false); // Tutup modal absensi
    } catch (error) {
      toast.error(error.response?.data?.message || 'Gagal mencatat absensi.');
    } finally {
      setAbsenLoading(false);
    }
  };

  // Fungsi Cetak Struk POS
  const printReceipt = (transaksi) => {
    const printWindow = window.open('', '_blank', 'width=350,height=600');
    if (!printWindow) {
      toast.error('Popup terblokir oleh browser. Harap izinkan popup.');
      return;
    }
    
    const itemsHtml = transaksi.detail.map(item => {
      const productName = products.find(p => p.id === item.produkId)?.nama || 'Menu Kopi';
      return `
        <tr>
          <td colspan="2" style="font-weight: bold;">${productName}</td>
        </tr>
        <tr>
          <td style="color:#555;">${item.jumlah} x Rp ${item.hargaJualSaatTransaksi.toLocaleString('id-ID')}</td>
          <td style="text-align: right;">Rp ${(item.jumlah * item.hargaJualSaatTransaksi).toLocaleString('id-ID')}</td>
        </tr>
      `;
    }).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Cetak Struk - Pirate Coffee</title>
          <style>
            body {
              font-family: 'Courier New', Courier, monospace;
              width: 280px;
              margin: 0 auto;
              padding: 10px;
              font-size: 12px;
              color: #000;
            }
            .text-center { text-align: center; }
            .line { border-bottom: 1px dashed #000; margin: 10px 0; }
            .bold { font-weight: bold; }
            .flex-justify { display: flex; justify-content: space-between; }
            table { width: 100%; border-collapse: collapse; }
            td { padding: 3px 0; vertical-align: top; }
            .header { margin-bottom: 15px; }
            .footer { margin-top: 25px; font-size: 10px; }
          </style>
        </head>
        <body>
          <div class="header text-center">
            <h3 style="margin: 0; font-size: 16px;">PIRATE COFFEE</h3>
            <p style="margin: 4px 0;">Jl. Samudera No. 11, Port Royal</p>
            <p style="margin: 0;">Telp: 0812-3456-7890</p>
          </div>
          <div class="line"></div>
          <div class="info">
            <div class="flex-justify"><span>No. Transaksi:</span><span>#${transaksi.id}</span></div>
            <div class="flex-justify"><span>Tanggal:</span><span>${new Date(transaksi.dibuatPada).toLocaleString('id-ID')}</span></div>
            <div class="flex-justify"><span>Kasir:</span><span>${user?.nama || 'Kasir'}</span></div>
            <div class="flex-justify"><span>Pelanggan:</span><span>${transaksi.namaPelanggan}</span></div>
            <div class="flex-justify"><span>Metode Bayar:</span><span>${transaksi.metodePembayaran}</span></div>
          </div>
          <div class="line"></div>
          <table>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          <div class="line"></div>
          <div class="flex-justify bold" style="font-size: 13px;">
            <span>TOTAL BELANJA:</span>
            <span>Rp ${transaksi.totalBelanja.toLocaleString('id-ID')}</span>
          </div>
          <div class="line"></div>
          <div class="footer text-center">
            <p class="bold">TERIMA KASIH ATAS KUNJUNGAN ANDA</p>
            <p>Semoga Selamat Sampai di Pelabuhan Berikutnya!</p>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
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
        
        <div className="flex items-center gap-3">
          {/* Tombol Absen Karyawan */}
          <button 
            onClick={() => setIsAbsenModalOpen(true)}
            className="flex items-center gap-2 bg-brand-primary hover:bg-brand-secondary text-white px-3 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer"
          >
            <Camera size={16} />
            <span>Absen Karyawan</span>
          </button>

          {/* Tombol Pindah Role */}
          <button 
            onClick={() => {
              localStorage.clear();
              navigate('/login?role=ADMIN');
            }} 
            className="text-sm font-medium text-brand-accent hover:text-white transition-colors border border-brand-accent/20 px-3 py-1.5 rounded-lg hover:border-brand-accent cursor-pointer"
          >
            Panel Admin
          </button>
          
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500 text-red-100 px-4 py-2 rounded-lg transition-all cursor-pointer"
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
                      src={`${import.meta.env.VITE_IMAGE_BASE_URL || 'http://localhost:5000'}${product.gambar}`}                      alt={product.nama} 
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
                        src={`${import.meta.env.VITE_IMAGE_BASE_URL || 'http://localhost:5000'}${products.find(p => p.id === item.produkId).gambar}`}                        alt={item.nama} 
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

      {/* MODAL ABSENSI KARYAWAN */}
      {isAbsenModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-fade-in border border-gray-100">
            <div className="bg-brand-dark p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Camera className="text-brand-accent" />
                <h3 className="text-xl font-serif">Absen Karyawan</h3>
              </div>
              <button 
                onClick={() => setIsAbsenModalOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAbsenSubmit} className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nama Karyawan</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="text"
                    required
                    placeholder="Masukkan nama Anda..."
                    className="input-field pl-10"
                    value={namaKaryawan}
                    onChange={(e) => setNamaKaryawan(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tipe Absen</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTipeAbsen('MASUK')}
                    className={`py-2.5 rounded-xl text-sm font-semibold transition-all border ${
                      tipeAbsen === 'MASUK' 
                        ? 'bg-brand-primary text-white border-brand-primary font-bold' 
                        : 'bg-white border-gray-205 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    Absen Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipeAbsen('PULANG')}
                    className={`py-2.5 rounded-xl text-sm font-semibold transition-all border ${
                      tipeAbsen === 'PULANG' 
                        ? 'bg-brand-primary text-white border-brand-primary font-bold' 
                        : 'bg-white border-gray-205 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    Absen Pulang
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Pilih Shift</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTipeShift('SHIFT_1')}
                    className={`py-2.5 rounded-xl text-sm font-semibold transition-all border ${
                      tipeShift === 'SHIFT_1' 
                        ? 'bg-brand-secondary text-white border-brand-secondary font-bold' 
                        : 'bg-white border-gray-205 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    Shift 1 (08:00 - 16:00)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipeShift('SHIFT_2')}
                    className={`py-2.5 rounded-xl text-sm font-semibold transition-all border ${
                      tipeShift === 'SHIFT_2' 
                        ? 'bg-brand-secondary text-white border-brand-secondary font-bold' 
                        : 'bg-white border-gray-205 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    Shift 2 (16:00 - 00:00)
                  </button>
                </div>
              </div>

              {/* Kamera / Selfie View */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ambil Selfie</label>
                <div className="h-64 bg-gray-100 rounded-2xl overflow-hidden border border-dashed border-gray-300 flex flex-col items-center justify-center relative">
                  {capturedPhoto ? (
                    <img 
                      src={capturedPhoto} 
                      alt="Selfie" 
                      className="w-full h-full object-cover" 
                    />
                  ) : webcamActive ? (
                    <video 
                      ref={videoRef} 
                      autoPlay 
                      playsInline 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-4">
                      <Camera size={48} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-sm text-gray-500 mb-4">Kamera belum diaktifkan</p>
                      <button 
                        type="button" 
                        onClick={startWebcam}
                        className="btn-primary py-2 text-sm flex items-center gap-2 mx-auto"
                      >
                        <RefreshCw size={16} />
                        Aktifkan Kamera
                      </button>
                    </div>
                  )}

                  {/* Overlay Action Buttons */}
                  {webcamActive && (
                    <button 
                      type="button" 
                      onClick={capturePhoto}
                      className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-brand-accent text-brand-dark px-6 py-2 rounded-full font-bold shadow-lg flex items-center gap-2 hover:scale-105 transition-transform"
                    >
                      <Camera size={18} />
                      Ambil Foto
                    </button>
                  )}

                  {capturedPhoto && (
                    <button 
                      type="button" 
                      onClick={startWebcam}
                      className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-2 rounded-full font-bold shadow-lg flex items-center gap-2 hover:scale-105 transition-transform"
                    >
                      <RefreshCw size={18} />
                      Foto Ulang
                    </button>
                  )}
                </div>
              </div>

              <div className="flex gap-4 pt-4 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setIsAbsenModalOpen(false)}
                  className="flex-1 border border-gray-300 py-3 rounded-xl font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={absenLoading}
                  className="flex-1 btn-primary py-3 flex items-center justify-center gap-2"
                >
                  {absenLoading ? 'Mengirim...' : 'Kirim Absen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL STRUK PEMBELIAN */}
      {completedTransaction && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-gray-100 animate-fade-in">
            <div className="bg-emerald-600 p-6 text-white text-center">
              <CheckCircle size={48} className="mx-auto mb-3 text-emerald-200" />
              <h3 className="text-2xl font-serif font-bold">Transaksi Sukses!</h3>
              <p className="text-sm text-emerald-100/90 mt-1">Struk pembelian siap dicetak</p>
            </div>

            <div className="p-6 space-y-4">
              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50/50 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">No. Transaksi</span>
                  <span className="font-bold text-gray-800">#{completedTransaction.id}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Pelanggan</span>
                  <span className="font-medium text-gray-800">{completedTransaction.namaPelanggan}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Metode Bayar</span>
                  <span className="font-medium text-gray-800">{completedTransaction.metodePembayaran}</span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-dashed border-gray-300">
                  <span className="text-gray-500 font-bold">Total Pembayaran</span>
                  <span className="font-bold text-brand-primary">Rp {completedTransaction.totalBelanja.toLocaleString('id-ID')}</span>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  onClick={() => setCompletedTransaction(null)}
                  className="flex-1 border border-gray-300 py-3 rounded-xl font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Tutup
                </button>
                <button 
                  onClick={() => printReceipt(completedTransaction)}
                  className="flex-1 btn-accent py-3 flex items-center justify-center gap-2"
                >
                  <Printer size={18} />
                  Cetak Struk
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PEMBAYARAN QRIS */}
      {isQrisModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl border border-gray-100 animate-fade-in">
            {/* QRIS Header */}
            <div className="bg-gradient-to-r from-blue-900 to-indigo-850 p-6 text-white text-center">
              <h3 className="text-xl font-bold font-serif tracking-wide">PEMBAYARAN QRIS</h3>
              <p className="text-xs text-blue-200 mt-1">Scan kode QR di bawah ini untuk membayar</p>
            </div>

            {/* QRIS Body */}
            <div className="p-6 flex flex-col items-center space-y-6">
              {/* Total Tagihan */}
              <div className="text-center">
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider block">Total Tagihan</span>
                <span className="text-2xl font-black text-brand-dark font-mono mt-1 block">
                  Rp {calculateTotal().toLocaleString('id-ID')}
                </span>
              </div>

              {/* QR Code Barcode Wrapper */}
              <div className="bg-white p-4 rounded-2xl border border-gray-150 shadow-inner flex items-center justify-center w-60 h-60 relative overflow-hidden">
                {/* QR Code Image using free api.qrserver.com */}
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=qris://pirate-coffee?amount=${calculateTotal()}`}
                  alt="QRIS Barcode" 
                  className="w-48 h-48 object-contain"
                />
              </div>

              {/* Merchant Name / Footer info */}
              <div className="text-center space-y-1">
                <h4 className="font-bold text-sm text-brand-dark font-serif">PIRATE COFFEE POS</h4>
                <p className="text-[10px] text-gray-400 uppercase font-semibold">NMID: ID102030405060</p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 w-full pt-2">
                <button 
                  onClick={() => setIsQrisModalOpen(false)}
                  className="flex-1 border border-gray-300 py-3 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button 
                  onClick={() => handleCheckout(null)}
                  disabled={loading}
                  className="flex-1 btn-primary py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5"
                >
                  {loading ? 'Memproses...' : 'Konfirmasi Bayar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cashier;
