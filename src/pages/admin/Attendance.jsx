import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Calendar, User, Clock, ChevronDown, ChevronRight, Eye, Camera, X, DollarSign, List, FileText, Info, Folder, FolderOpen } from 'lucide-react';

const Attendance = () => {
  const [records, setRecords] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState('absensi'); // 'absensi' atau 'gaji'
  
  // Track which dates are expanded
  const [expandedDates, setExpandedDates] = useState({});
  // Track which months are expanded
  const [expandedMonths, setExpandedMonths] = useState({});
  const [previewPhoto, setPreviewPhoto] = useState(null);

  // Track salary report month selection
  const now = new Date();
  const [selectedSalaryMonth, setSelectedSalaryMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [selectedEmployeeDetail, setSelectedEmployeeDetail] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [absRes, trxRes] = await Promise.all([
        api.get('/absensi'),
        api.get('/transactions')
      ]);
      setRecords(absRes.data);
      setTransactions(trxRes.data);
      
      // Auto-expand today's date if available
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      setExpandedDates({ [todayStr]: true });
    } catch (error) {
      toast.error('Gagal mengambil data absensi');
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

  // Organize attendance by date key 'YYYY-MM-DD'
  const absRecordsByDate = {};
  records.forEach(rec => {
    const dateObj = new Date(rec.waktuAbsen);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    if (!absRecordsByDate[dateStr]) {
      absRecordsByDate[dateStr] = [];
    }
    absRecordsByDate[dateStr].push(rec);
  });

  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed
  const currentDay = now.getDate();

  // Generate current month's dates up to today
  const currentMonthDates = getDatesInMonth(currentYear, currentMonth, currentDay);

  // Find other months with attendance records
  const otherMonthsMap = {};
  records.forEach(rec => {
    const dateObj = new Date(rec.waktuAbsen);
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

  // Salary calculation logic
  const getSalaryReport = (monthYear) => {
    const uniqueEmployees = Array.from(new Set(records.map(r => r.namaKaryawan)));
    
    return uniqueEmployees.map(empName => {
      // Filter records for this employee and month
      const empRecords = records.filter(rec => {
        if (rec.namaKaryawan.toLowerCase() !== empName.toLowerCase()) return false;
        const recDate = new Date(rec.waktuAbsen);
        const y = recDate.getFullYear();
        const m = String(recDate.getMonth() + 1).padStart(2, '0');
        return `${y}-${m}` === monthYear;
      });

      // Group records by date (YYYY-MM-DD)
      const recordsByDay = {};
      empRecords.forEach(rec => {
        const dateObj = new Date(rec.waktuAbsen);
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${d}`;
        if (!recordsByDay[dateStr]) {
          recordsByDay[dateStr] = [];
        }
        recordsByDay[dateStr].push(rec);
      });

      let workingDays = 0;
      let totalLateMinutes = 0;
      let totalLateDeduction = 0;
      let totalOvertimeMinutes = 0;
      let totalOvertimeBonus = 0;
      const dailyDetails = [];

      const sortedDays = Object.keys(recordsByDay).sort((a, b) => b.localeCompare(a));
      
      sortedDays.forEach(dayStr => {
        const dayRecs = recordsByDay[dayStr];
        const masukRec = dayRecs.find(r => r.tipeAbsen === 'MASUK');
        const pulangRec = dayRecs.find(r => r.tipeAbsen === 'PULANG');

        let dayBase = 0;
        let dayLateMin = 0;
        let dayLateDed = 0;
        let dayOvtMin = 0;
        let dayOvtBon = 0;
        const activeShift = masukRec?.shift || pulangRec?.shift || 'SHIFT_1';

        if (masukRec) {
          workingDays++;
          dayBase = 150000; // Gaji pokok 150.000 per hari kerja

          const checkInTime = new Date(masukRec.waktuAbsen);
          const inHours = checkInTime.getHours();
          const inMinutes = checkInTime.getMinutes();
          const inSeconds = checkInTime.getSeconds();
          // Tambahkan detik agar keterlambatan sekecil apapun (lewat 1 detik) bisa terdeteksi
          const totalInMin = inHours * 60 + inMinutes + (inSeconds / 60);
          
          // Penentuan batas masuk sesuai Shift
          let standardStartMinutes = 8 * 60; // Shift 1: 08:00 AM
          if (activeShift === 'SHIFT_2') {
            standardStartMinutes = 16 * 60; // Shift 2: 16:00 PM (4:00 PM)
          }

          if (totalInMin > standardStartMinutes) {
            dayLateMin = totalInMin - standardStartMinutes;
            // Logika Baru: Terlambat > 0 langsung kena potong Rp 10.000 + tambahan Rp 20.000 per kelipatan 30 menit
            dayLateDed = 10000 + Math.floor(dayLateMin / 30) * 20000;
          }
        }

        if (pulangRec) {
          const checkOutTime = new Date(pulangRec.waktuAbsen);
          const outHours = checkOutTime.getHours();
          const outMinutes = checkOutTime.getMinutes();
          let totalOutMin = outHours * 60 + outMinutes;
          
          // Penentuan batas pulang sesuai Shift
          let standardEndMinutes = 16 * 60; // Shift 1: 16:00 PM
          if (activeShift === 'SHIFT_2') {
            // Shift 2: 00:00 (tengah malam). Jika absen pulang setelah jam 12 malam (misal 00:30)
            if (outHours < 6) {
              totalOutMin += 24 * 60; // tambahkan 24 jam untuk perhitungan rollover hari berikutnya
            }
            standardEndMinutes = 24 * 60; // 00:00 adalah menit ke-1440
          }

          if (totalOutMin > standardEndMinutes) {
            dayOvtMin = totalOutMin - standardEndMinutes;
            dayOvtBon = Math.floor(dayOvtMin / 30) * 10000; // lembur 10.000 per 30 menit
          }
        }

        totalLateMinutes += dayLateMin;
        totalLateDeduction += dayLateDed;
        totalOvertimeMinutes += dayOvtMin;
        totalOvertimeBonus += dayOvtBon;

        dailyDetails.push({
          tanggal: dayStr,
          shift: activeShift === 'SHIFT_2' ? 'Shift 2' : 'Shift 1',
          masuk: masukRec ? new Date(masukRec.waktuAbsen).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-',
          pulang: pulangRec ? new Date(pulangRec.waktuAbsen).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-',
          baseGaji: masukRec ? dayBase : 0,
          potonganTerlambat: dayLateDed,
          menitTerlambat: dayLateMin,
          bonusLembur: dayOvtBon,
          menitLembur: dayOvtMin
        });
      });

      // Sales Bonus: 10,000 IDR per transaction where total items in details is >= 50
      const employeeTrxs = transactions.filter(trx => {
        if (!trx.pengguna?.nama) return false;
        const trxDate = new Date(trx.dibuatPada);
        const y = trxDate.getFullYear();
        const m = String(trxDate.getMonth() + 1).padStart(2, '0');
        const trxMonthYear = `${y}-${m}`;
        
        return trxMonthYear === monthYear && trx.pengguna.nama.toLowerCase() === empName.toLowerCase();
      });

      let largeSalesCount = 0;
      employeeTrxs.forEach(trx => {
        const totalItems = trx.detail.reduce((sum, item) => sum + item.jumlah, 0);
        if (totalItems >= 50) {
          largeSalesCount++;
        }
      });

      const totalSalesBonus = largeSalesCount * 10000;
      const baseSalary = workingDays * 150000; // Gaji pokok baru
      const netSalary = baseSalary - totalLateDeduction + totalOvertimeBonus + totalSalesBonus;

      // Explanation sentence
      let explanationParts = [];
      explanationParts.push(`total absen ${workingDays} hari kerja`);
      
      if (totalLateDeduction > 0) {
        explanationParts.push(`terlambat masuk ${totalLateMinutes} menit (potongan Rp ${totalLateDeduction.toLocaleString('id-ID')})`);
      } else {
        explanationParts.push('tidak ada terlambat masuk');
      }

      if (totalSalesBonus > 0) {
        explanationParts.push(`bonus penjualan ${largeSalesCount} transaksi (Rp ${totalSalesBonus.toLocaleString('id-ID')})`);
      } else {
        explanationParts.push('tidak ada bonus penjualan');
      }

      if (totalOvertimeBonus > 0) {
        explanationParts.push(`lembur ${totalOvertimeMinutes} menit (bonus Rp ${totalOvertimeBonus.toLocaleString('id-ID')})`);
      } else {
        explanationParts.push('tidak ada lembur');
      }

      const explanation = `karena ${explanationParts.join(', ')}.`;

      return {
        namaKaryawan: empName,
        workingDays,
        baseSalary,
        totalLateMinutes,
        totalLateDeduction,
        totalOvertimeMinutes,
        totalOvertimeBonus,
        largeSalesCount,
        totalSalesBonus,
        netSalary,
        explanation,
        dailyDetails
      };
    });
  };

  const currentSalaryReport = getSalaryReport(selectedSalaryMonth);
  const baseUrl = import.meta.env.VITE_IMAGE_BASE_URL || 'http://localhost:5000';

  const renderAttendanceDateItem = (dateStr) => {
    const dayRecords = absRecordsByDate[dateStr] || [];
    const isDateExpanded = !!expandedDates[dateStr];

    return (
      <div key={dateStr} className="bg-white rounded-2xl shadow-sm border border-gray-150 overflow-hidden mb-4 animate-fade-in">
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
                {dayRecords.length} Catatan Absensi
              </p>
            </div>
          </div>
          
          <div className="bg-brand-primary/10 text-brand-primary px-3 py-1 rounded-full text-xs font-semibold">
            Absensi Harian
          </div>
        </div>

        {/* Daftar Karyawan Absen */}
        {isDateExpanded && (
          <div className="p-6 bg-white grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {dayRecords.length > 0 ? (
              dayRecords.map((rec) => {
                const timeStr = new Date(rec.waktuAbsen).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit'
                });
                
                const imgUrl = `${baseUrl}${rec.fotoSelfie}`;
                const isPulang = rec.tipeAbsen === 'PULANG';

                return (
                  <div key={rec.id} className="border border-gray-100 rounded-2xl bg-gray-55/50 overflow-hidden group shadow-sm flex flex-col hover:shadow-md transition-shadow">
                    {/* Selfie Card Container */}
                    <div className="relative h-48 bg-gray-100 overflow-hidden flex items-center justify-center">
                      <img 
                        src={imgUrl} 
                        alt={rec.namaKaryawan} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div 
                        onClick={() => setPreviewPhoto(imgUrl)}
                        className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                      >
                        <span className="bg-white/90 text-brand-dark px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5">
                          <Eye size={14} />
                          Lihat Foto
                        </span>
                      </div>
                    </div>

                    {/* Detail Absen */}
                    <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                            <User size={16} />
                          </div>
                          <div>
                            <h4 className="font-bold text-brand-dark text-base truncate">{rec.namaKaryawan}</h4>
                            <span className="text-[10px] text-gray-400 font-semibold block">
                              {rec.shift === 'SHIFT_2' ? 'Shift 2' : 'Shift 1'}
                            </span>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isPulang ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {isPulang ? 'PULANG' : 'MASUK'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100/60">
                        <span className="flex items-center gap-1">
                          <Clock size={12} />
                          Jam Absen:
                        </span>
                        <span className="font-bold text-brand-secondary text-sm">{timeStr} WIB</span>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full text-center py-8 text-gray-400">
                <p className="text-sm">Tidak ada absensi tercatat pada tanggal ini.</p>
              </div>
            )}
          </div>
        )}
      </div>
    );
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
      {/* Header and Tab Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <p className="text-gray-500">
            {activeTab === 'absensi' 
              ? 'Lihat data absensi dan foto selfie kehadiran karyawan.' 
              : 'Perhitungan gaji otomatis berdasarkan kehadiran, jam kerja, lembur, dan bonus penjualan.'}
          </p>
        </div>

        <div className="flex bg-gray-100 p-1.5 rounded-xl border border-gray-200 select-none">
          <button
            onClick={() => setActiveTab('absensi')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'absensi' 
                ? 'bg-white text-brand-dark shadow-sm' 
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <List size={16} />
            Riwayat Absensi
          </button>
          <button
            onClick={() => setActiveTab('gaji')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'gaji' 
                ? 'bg-white text-brand-dark shadow-sm' 
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <DollarSign size={16} />
            Laporan Gaji Karyawan
          </button>
        </div>
      </div>

      {/* Tab: Riwayat Absensi */}
      {activeTab === 'absensi' && (
        <div className="space-y-6">
          {/* Bulan Ini: Tampilkan seluruh tanggal secara terbuka */}
          <div>
            <h2 className="text-base font-bold uppercase tracking-wider text-brand-secondary mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse"></span>
              Bulan Ini ({getMonthNameLabel(currentYear, currentMonth)})
            </h2>
            {currentMonthDates.map(dateStr => renderAttendanceDateItem(dateStr))}
          </div>

          {/* Bulan-bulan Sebelumnya: Dikelompokkan dalam folder nama bulannya */}
          {otherMonths.length > 0 && (
            <div className="pt-6 border-t border-gray-200">
              <h2 className="text-base font-bold uppercase tracking-wider text-gray-500 mb-4">
                Arsip Absensi Bulanan
              </h2>
              <div className="space-y-4">
                {otherMonths.map((m) => {
                  const isMonthExpanded = !!expandedMonths[m.key];
                  const monthDates = getDatesInMonth(m.year, m.month);
                  
                  const monthRecords = records.filter(r => {
                    const d = new Date(r.waktuAbsen);
                    return d.getFullYear() === m.year && d.getMonth() === m.month;
                  });

                  return (
                    <div key={m.key} className="bg-gray-55/30 rounded-2xl border border-gray-200 overflow-hidden">
                      {/* Header Bulan */}
                      <div 
                        onClick={() => toggleMonthExpand(m.key)}
                        className="p-5 flex items-center justify-between cursor-pointer hover:bg-gray-100/60 transition-colors select-none"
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
                              {monthRecords.length} Catatan Absensi
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className={`transition-transform duration-200 ${isMonthExpanded ? 'rotate-180' : ''}`}>
                            <ChevronDown className="text-gray-400" size={20} />
                          </div>
                        </div>
                      </div>

                      {/* Daftar Tanggal di Bulan Tersebut */}
                      {isMonthExpanded && (
                        <div className="p-4 bg-gray-100/40 border-t border-gray-200">
                          {monthDates.map(dateStr => renderAttendanceDateItem(dateStr))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {records.length === 0 && (
            <div className="card p-20 text-center text-gray-400">
              <Camera size={64} className="mx-auto mb-4 opacity-20" />
              <p>Belum ada data absensi karyawan.</p>
            </div>
          )}
        </div>
      )}

      {/* Tab: Laporan Gaji */}
      {activeTab === 'gaji' && (
        <div className="space-y-6 animate-fade-in">
          {/* Controls */}
          <div className="bg-white p-5 rounded-2xl border border-gray-150 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-brand-dark font-serif flex items-center gap-2">
              <FileText className="text-brand-primary" size={20} />
              Laporan Gaji Karyawan
            </h2>
            <div className="flex items-center gap-3">
              <label className="text-sm text-gray-500 font-medium">Bulan Laporan:</label>
              <input
                type="month"
                className="input-field py-2 px-3 text-sm"
                value={selectedSalaryMonth}
                onChange={(e) => setSelectedSalaryMonth(e.target.value)}
              />
            </div>
          </div>

          {/* Salary List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {currentSalaryReport.length > 0 ? (
              currentSalaryReport.map((rep, idx) => (
                <div key={idx} className="bg-white rounded-3xl p-6 border border-gray-150 shadow-sm flex flex-col justify-between space-y-6">
                  {/* Employee Name and Total */}
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xl font-bold font-serif text-brand-dark">{rep.namaKaryawan}</h3>
                      <p className="text-xs text-gray-450 uppercase tracking-wider font-bold mt-1">Estimasi Gaji Bulan Ini</p>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-black text-brand-primary font-mono block">
                        Rp {rep.netSalary.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  {/* Summary Breakdown Grid */}
                  <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-2xl border border-gray-100 text-sm">
                    <div>
                      <span className="text-gray-400 block text-xs">Total Absen (Masuk)</span>
                      <span className="font-bold text-brand-dark text-base">{rep.workingDays} Hari Kerja</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-xs">Terlambat Masuk</span>
                      <span className={`font-bold text-base ${rep.totalLateDeduction > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                        {rep.totalLateMinutes} Menit (-Rp {rep.totalLateDeduction.toLocaleString('id-ID')})
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-xs">Lembur (Overtime)</span>
                      <span className={`font-bold text-base ${rep.totalOvertimeBonus > 0 ? 'text-brand-secondary' : 'text-gray-550'}`}>
                        {rep.totalOvertimeMinutes} Menit (+Rp {rep.totalOvertimeBonus.toLocaleString('id-ID')})
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-xs">Bonus Penjualan (&gt;= 50 item)</span>
                      <span className={`font-bold text-base ${rep.totalSalesBonus > 0 ? 'text-brand-secondary' : 'text-gray-550'}`}>
                        {rep.largeSalesCount} Transaksi (+Rp {rep.totalSalesBonus.toLocaleString('id-ID')})
                      </span>
                    </div>
                  </div>

                  {/* Explanation box */}
                  <div className="bg-brand-primary/5 p-4 rounded-xl border border-brand-primary/10 flex items-start gap-2.5 text-xs text-brand-dark/95">
                    <Info className="text-brand-primary shrink-0" size={16} />
                    <p className="leading-relaxed">
                      Gaji sementara pada bulan ini adalah <strong className="font-bold">Rp {rep.netSalary.toLocaleString('id-ID')}</strong> {rep.explanation}
                    </p>
                  </div>

                  {/* Details Trigger */}
                  <button
                    onClick={() => setSelectedEmployeeDetail(rep)}
                    className="btn-primary py-2.5 text-sm w-full flex items-center justify-center gap-2"
                  >
                    <FileText size={16} />
                    Lihat Rincian Harian
                  </button>
                </div>
              ))
            ) : (
              <div className="col-span-full card p-20 text-center text-gray-400 bg-white">
                <DollarSign size={64} className="mx-auto mb-4 opacity-20" />
                <p>Belum ada data karyawan yang melakukan absensi pada bulan ini.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* LIGHTBOX MODAL PREVIEW FOTO */}
      {previewPhoto && (
        <div className="fixed inset-0 bg-black/95 z-55 flex items-center justify-center p-4">
          <button 
            onClick={() => setPreviewPhoto(null)}
            className="absolute top-6 right-6 text-white hover:text-gray-300 bg-white/10 hover:bg-white/20 p-2.5 rounded-full transition-colors cursor-pointer"
          >
            <X size={24} />
          </button>
          <div className="max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
            <img 
              src={previewPhoto} 
              alt="Selfie Preview" 
              className="max-w-full max-h-[85vh] object-contain"
            />
          </div>
        </div>
      )}

      {/* DETAIL RINCIAN GAJI MODAL */}
      {selectedEmployeeDetail && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl animate-fade-in border border-gray-100 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-brand-dark p-6 text-white flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-xl font-serif font-bold">Rincian Gaji Harian</h3>
                <p className="text-xs text-brand-accent/80 mt-0.5">Karyawan: {selectedEmployeeDetail.namaKaryawan} | Periode: {selectedSalaryMonth}</p>
              </div>
              <button 
                onClick={() => setSelectedEmployeeDetail(null)}
                className="text-gray-400 hover:text-white transition-colors cursor-pointer p-1 rounded-full hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Summary Card */}
              <div className="bg-gray-55/60 border border-gray-200 p-5 rounded-2xl grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="text-center sm:text-left">
                  <span className="text-xs text-gray-450 block font-medium">Gaji Pokok</span>
                  <span className="text-base font-bold text-brand-dark font-mono">Rp {selectedEmployeeDetail.baseSalary.toLocaleString('id-ID')}</span>
                </div>
                <div className="text-center sm:text-left">
                  <span className="text-xs text-gray-450 block font-medium text-red-500 font-bold">Potongan Lateness</span>
                  <span className="text-base font-bold text-red-500 font-mono">-Rp {selectedEmployeeDetail.totalLateDeduction.toLocaleString('id-ID')}</span>
                </div>
                <div className="text-center sm:text-left">
                  <span className="text-xs text-gray-450 block font-medium text-brand-secondary font-bold">Bonus Overtime</span>
                  <span className="text-base font-bold text-brand-secondary font-mono">+Rp {selectedEmployeeDetail.totalOvertimeBonus.toLocaleString('id-ID')}</span>
                </div>
                <div className="text-center sm:text-left">
                  <span className="text-xs text-gray-450 block font-medium text-brand-secondary font-bold">Bonus Penjualan</span>
                  <span className="text-base font-bold text-brand-secondary font-mono">+Rp {selectedEmployeeDetail.totalSalesBonus.toLocaleString('id-ID')}</span>
                </div>
              </div>

              {/* Table */}
              <div className="border border-gray-150 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-100 text-gray-600 text-xs font-bold uppercase border-b border-gray-150">
                      <tr>
                        <th className="px-4 py-3.5">Tanggal</th>
                        <th className="px-4 py-3.5">Shift</th>
                        <th className="px-4 py-3.5">Absen Masuk</th>
                        <th className="px-4 py-3.5">Absen Pulang</th>
                        <th className="px-4 py-3.5 text-right">Gaji Pokok</th>
                        <th className="px-4 py-3.5 text-right text-red-500">Potongan</th>
                        <th className="px-4 py-3.5 text-right text-emerald-600">Bonus Lembur</th>
                        <th className="px-4 py-3.5 text-right font-bold text-brand-primary border-l border-gray-150 bg-gray-50">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-150">
                      {selectedEmployeeDetail.dailyDetails.map((det, idx) => {
                        const daySubtotal = det.baseGaji - det.potonganTerlambat + det.bonusLembur;
                        return (
                          <tr key={idx} className="hover:bg-gray-50/50">
                            <td className="px-4 py-3.5 font-medium text-brand-dark">
                              {new Date(det.tanggal).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="text-xs bg-gray-100 text-gray-750 px-2 py-0.5 rounded font-semibold">
                                {det.shift}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="flex items-center gap-1">
                                {det.masuk}
                                {det.menitTerlambat > 0 && (
                                  <span className="text-[10px] bg-red-150 text-red-650 px-1.5 py-0.5 rounded font-bold">
                                    +{det.menitTerlambat}m
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="flex items-center gap-1">
                                {det.pulang}
                                {det.menitLembur > 0 && (
                                  <span className="text-[10px] bg-emerald-150 text-emerald-650 px-1.5 py-0.5 rounded font-bold">
                                    +{det.menitLembur}m
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono">Rp {det.baseGaji.toLocaleString('id-ID')}</td>
                            <td className="px-4 py-3.5 text-right font-mono text-red-500">
                              {det.potonganTerlambat > 0 ? `-Rp ${det.potonganTerlambat.toLocaleString('id-ID')}` : 'Rp 0'}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono text-emerald-650">
                              {det.bonusLembur > 0 ? `+Rp ${det.bonusLembur.toLocaleString('id-ID')}` : 'Rp 0'}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono font-bold text-brand-primary border-l border-gray-150 bg-gray-50">
                              Rp {daySubtotal.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 p-4 border-t border-gray-200 flex justify-between items-center shrink-0">
              <div className="text-sm text-gray-500">
                Total Gaji Bersih: <strong className="font-bold text-brand-dark text-base">Rp {selectedEmployeeDetail.netSalary.toLocaleString('id-ID')}</strong>
              </div>
              <button 
                onClick={() => setSelectedEmployeeDetail(null)}
                className="btn-primary px-6 py-2.5 text-sm"
              >
                Tutup Rincian
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
