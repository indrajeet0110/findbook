import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

/**
 * ProtectedRoute Guard with Role-Based Redirection
 * @param {Object} props
 * @param {Array<string>} [props.allowedRoles] - Permitted roles (e.g. ['admin', 'deliveryboy', 'user'])
 * @param {boolean} [props.requireAuth=true] - Whether authentication is required
 * @param {React.ReactNode} [props.children] - Child elements to render if authorized
 */
export default function ProtectedRoute({ allowedRoles = [], requireAuth = true, children }) {
  const { user, token, showToast } = useApp();
  const location = useLocation();

  // 1. Check Authentication
  const isAuth = Boolean(user && (token || localStorage.getItem('user')));

  if (requireAuth && !isAuth) {
    // Redirect to appropriate login page if unauthenticated
    if (location.pathname.startsWith('/admin')) {
      return <Navigate to="/admin/login" state={{ from: location }} replace />;
    }
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // 2. Check Role Permissions & Navigate to Role's Home/Dashboard
  if (allowedRoles.length > 0) {
    const userRole = (user?.role || 'user').toLowerCase();
    // Admin has superuser access to all routes and pages
    const hasPermission = userRole === 'admin' || allowedRoles.map(r => r.toLowerCase()).includes(userRole);

    if (!hasPermission) {
      // Determine destination based on user's active role:
      // - Users/Customers -> Home Page ('/')
      // - Admins -> Admin Dashboard ('/admin')
      // - Riders/Delivery Partners -> Delivery Portal ('/delivery-portal')
      let targetPath = '/';
      let roleLabel = 'Home page';

      if (userRole === 'admin') {
        targetPath = '/admin';
        roleLabel = 'Admin Dashboard';
      } else if (userRole === 'deliveryboy' || userRole === 'rider' || userRole === 'delivery') {
        targetPath = '/delivery-portal';
        roleLabel = 'Delivery Partner Dashboard';
      } else {
        targetPath = '/';
        roleLabel = 'Home';
      }

      // Avoid looping if user is already on that path
      if (location.pathname !== targetPath) {
        showToast(
          `Access restricted: Redirected to your <strong>${roleLabel}</strong>`,
          'orange'
        );
        return <Navigate to={targetPath} replace />;
      }
    }
  }

  // 3. User is authorized
  return children ? <>{children}</> : null;
}
