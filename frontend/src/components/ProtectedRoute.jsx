import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

/**
 * ProtectedRoute Guard with Strict Role Separation
 * @param {Object} props
 * @param {Array<string>} [props.allowedRoles] - Permitted roles (e.g. ['admin'], ['deliveryboy'], ['user'])
 * @param {boolean} [props.requireAuth=true] - Whether authentication is required
 * @param {boolean} [props.allowGuest=false] - Whether unauthenticated guests are allowed
 * @param {React.ReactNode} [props.children] - Child elements to render if authorized
 */
export default function ProtectedRoute({ 
  allowedRoles = [], 
  requireAuth = true, 
  allowGuest = false,
  children 
}) {
  const { user, token, showToast } = useApp();
  const location = useLocation();

  const isAuth = Boolean(user && token);
  const userRole = (user?.role || 'guest').toLowerCase();

  // 1. Unauthenticated Guest Handling
  if (!isAuth) {
    if (allowGuest) {
      return children ? <>{children}</> : null;
    }
    if (requireAuth) {
      if (location.pathname.startsWith('/admin')) {
        return <Navigate to="/admin/login" state={{ from: location }} replace />;
      }
      return <Navigate to="/auth" state={{ from: location }} replace />;
    }
  }

  // 2. Strict Role Permissions Check
  if (allowedRoles.length > 0) {
    const isAllowed = allowedRoles.map(r => r.toLowerCase()).includes(userRole);

    if (!isAllowed) {
      let targetPath = '/';
      let roleLabel = 'Home page';

      if (userRole === 'admin') {
        targetPath = '/admin';
        roleLabel = 'Admin Dashboard';
      } else if (userRole === 'deliveryboy' || userRole === 'rider' || userRole === 'delivery') {
        targetPath = '/delivery-portal';
        roleLabel = 'Delivery Partner Portal';
      } else {
        targetPath = '/';
        roleLabel = 'Marketplace';
      }

      // Avoid loop if already on target path
      if (location.pathname !== targetPath) {
        setTimeout(() => {
          showToast(
            `Access restricted: Redirected to your <strong>${roleLabel}</strong>`,
            'orange'
          );
        }, 0);
        return <Navigate to={targetPath} replace />;
      }
    }
  }

  // 3. User is authorized
  return children ? <>{children}</> : null;
}
