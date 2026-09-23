import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import ToastNotification from './components/ToastNotification';
import ProtectedRoute from './components/ProtectedRoute';

// Admin Pages
import AdminAuthPage from './pages/admin/AdminAuthPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

// Auth Pages
import AuthPage from './pages/auth/AuthPage';

// Shop Pages
import HomePage from './pages/shop/HomePage';
import BooksPage from './pages/shop/BooksPage';
import ProductDetailsPage from './pages/shop/ProductDetailsPage';
import CheckoutPage from './pages/shop/CheckoutPage';
import SellBookPage from './pages/shop/SellBookPage';

// Customer & Tracking Pages
import ProfilePage from './pages/customer/ProfilePage';
import OrderTrackingPage from './pages/customer/OrderTrackingPage';
import TrackOrderPage from './pages/customer/TrackOrderPage';
import NotificationsPage from './pages/customer/NotificationsPage';

// Delivery Pages
import DeliveryPartnerPage from './pages/delivery/DeliveryPartnerPage';

// Information & Policy Pages
import AboutPage from './pages/info/AboutPage';
import ContactPage from './pages/info/ContactPage';
import HowItWorksPage from './pages/info/HowItWorksPage';
import HelpCenterPage from './pages/info/HelpCenterPage';
import ReturnsPolicyPage from './pages/info/ReturnsPolicyPage';
import PrivacyPolicyPage from './pages/info/PrivacyPolicyPage';
import TermsOfUsePage from './pages/info/TermsOfUsePage';
import NotFoundPage from './pages/info/NotFoundPage';

function MainApp() {
  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Routes>
        {/* ================= PUBLIC / CUSTOMER MARKETPLACE ACCESS ROUTES ================= */}
        <Route path="/" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><HomePage /></ProtectedRoute>} />
        <Route path="/books" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><BooksPage /></ProtectedRoute>} />
        <Route path="/catalog" element={<Navigate to="/books" replace />} />
        <Route path="/product" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><ProductDetailsPage /></ProtectedRoute>} />
        <Route path="/product/:id" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><ProductDetailsPage /></ProtectedRoute>} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/admin/login" element={<AdminAuthPage initialMode="login" />} />
        <Route path="/admin/signup" element={<AdminAuthPage initialMode="signup" />} />
        <Route path="/order/:orderId/tracking" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><OrderTrackingPage /></ProtectedRoute>} />
        <Route path="/tracking" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><OrderTrackingPage /></ProtectedRoute>} />
        <Route path="/tracking/:orderId" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><OrderTrackingPage /></ProtectedRoute>} />
        <Route path="/order-tracking" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><OrderTrackingPage /></ProtectedRoute>} />
        <Route path="/order-tracking/:orderId" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><OrderTrackingPage /></ProtectedRoute>} />
        <Route path="/track-order" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><TrackOrderPage /></ProtectedRoute>} />
        <Route path="/contact-us" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><ContactPage /></ProtectedRoute>} />
        <Route path="/about" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><AboutPage /></ProtectedRoute>} />
        <Route path="/how-it-works" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><HowItWorksPage /></ProtectedRoute>} />
        <Route path="/help" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><HelpCenterPage /></ProtectedRoute>} />
        <Route path="/help-center" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><HelpCenterPage /></ProtectedRoute>} />
        <Route path="/returns" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><ReturnsPolicyPage /></ProtectedRoute>} />
        <Route path="/returns-policy" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><ReturnsPolicyPage /></ProtectedRoute>} />
        <Route path="/privacy" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><PrivacyPolicyPage /></ProtectedRoute>} />
        <Route path="/privacy-policy" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><PrivacyPolicyPage /></ProtectedRoute>} />
        <Route path="/terms" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><TermsOfUsePage /></ProtectedRoute>} />
        <Route path="/terms-of-use" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><TermsOfUsePage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute allowedRoles={['user']} allowGuest={true} requireAuth={false}><NotificationsPage /></ProtectedRoute>} />

        {/* ================= USER / CUSTOMER PROTECTED ROUTES ================= */}
        <Route
          path="/checkout"
          element={
            <ProtectedRoute allowedRoles={['user']} requireAuth={true}>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sell-books"
          element={
            <ProtectedRoute allowedRoles={['user']} requireAuth={true}>
              <SellBookPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['user']} requireAuth={true}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* ================= DELIVERY BOY / FLEET RESTRICTED ROUTES ================= */}
        <Route
          path="/delivery"
          element={
            <ProtectedRoute allowedRoles={['deliveryboy']} requireAuth={true}>
              <DeliveryPartnerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/delivery-portal"
          element={
            <ProtectedRoute allowedRoles={['deliveryboy']} requireAuth={true}>
              <DeliveryPartnerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/delivery-dashboard"
          element={
            <ProtectedRoute allowedRoles={['deliveryboy']} requireAuth={true}>
              <DeliveryPartnerPage />
            </ProtectedRoute>
          }
        />

        {/* ================= ADMIN ONLY RESTRICTED ROUTES ================= */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']} requireAuth={true}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/:tab"
          element={
            <ProtectedRoute allowedRoles={['admin']} requireAuth={true}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <ToastNotification />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <MainApp />
      </BrowserRouter>
    </AppProvider>
  );
}
