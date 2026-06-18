import { Navigate, Outlet } from 'react-router-dom';

const ProtectedRoute = ({ allowedRoles }) => {
  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.peran)) {
    localStorage.clear();
    return <Navigate to={`/login?role=${allowedRoles[0]}`} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
