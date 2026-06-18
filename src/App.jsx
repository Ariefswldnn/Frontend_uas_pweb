import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Login from './pages/Login';
import Register from './pages/Register';
import Cashier from './pages/Cashier';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './components/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import Categories from './pages/admin/Categories';
import Products from './pages/admin/Products';
import History from './pages/admin/History';
import Attendance from './pages/admin/Attendance';

function App() {
  return (
    <Router>
      <Toaster position="top-right" reverseOrder={false} />
      <Routes>
        {/* Public Route */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Cashier Routes (Hanya KASIR) */}
        <Route element={<ProtectedRoute allowedRoles={['KASIR']} />}>
          <Route path="/kasir" element={<Cashier />} />
        </Route>

        {/* Admin Routes (Hanya ADMIN) */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="kategori" element={<Categories />} />
            <Route path="produk" element={<Products />} />
            <Route path="riwayat" element={<History />} />
            <Route path="absensi" element={<Attendance />} />
          </Route>
        </Route>

        {/* Default Redirects */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
