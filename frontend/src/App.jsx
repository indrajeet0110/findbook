import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import ToastNotification from './components/ToastNotification';
import ProtectedRoute from './components/ProtectedRoute';

// Core Pages
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import AuthPage from './pages/AuthPage';
import AdminAuthPage from './pages/AdminAuthPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import DeliveryPartnerPage from './pages/DeliveryPartnerPage';
import ContactPage from './pages/ContactPage';
import AboutPage from './pages/AboutPage';
import TrackOrderPage from './pages/TrackOrderPage';
import NotificationsPage from './pages/NotificationsPage';
import SellBookPage from './pages/SellBookPage';
import ProfilePage from './pages/ProfilePage';

// Additional Informational Pages
import HowItWorksPage from './pages/HowItWorksPage';
import HelpCenterPage from './pages/HelpCenterPage';
import ReturnsPolicyPage from './pages/ReturnsPolicyPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsOfUsePage from './pages/TermsOfUsePage';
import ResellerProgramPage from './pages/ResellerProgramPage';
import WishlistPage from './pages/WishlistPage';
import NotFoundPage from './pages/NotFoundPage';

function MainApp() {
  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Routes>
        {/* ================= PUBLIC ACCESS ROUTES ================= */}
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/product" element={<ProductDetailsPage />} />
        <Route path="/product/:id" element={<ProductDetailsPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/admin/login" element={<AdminAuthPage initialMode="login" />} />
        <Route path="/admin/signup" element={<AdminAuthPage initialMode="signup" />} />
        <Route path="/order/:orderId/tracking" element={<OrderTrackingPage />} />
        <Route path="/tracking" element={<OrderTrackingPage />} />
        <Route path="/tracking/:orderId" element={<OrderTrackingPage />} />
        <Route path="/order-tracking" element={<OrderTrackingPage />} />
        <Route path="/order-tracking/:orderId" element={<OrderTrackingPage />} />
        <Route path="/track-order" element={<TrackOrderPage />} />
        <Route path="/contact-us" element={<ContactPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/help" element={<HelpCenterPage />} />
        <Route path="/help-center" element={<HelpCenterPage />} />
        <Route path="/returns" element={<ReturnsPolicyPage />} />
        <Route path="/returns-policy" element={<ReturnsPolicyPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsOfUsePage />} />
        <Route path="/terms-of-use" element={<TermsOfUsePage />} />
        <Route path="/reseller-program" element={<ResellerProgramPage />} />
        <Route path="/upi-payouts" element={<ResellerProgramPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />

        {/* ================= USER / CUSTOMER PROTECTED ROUTES ================= */}
        <Route
          path="/checkout"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sell-books"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <SellBookPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/wishlist"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <WishlistPage />
            </ProtectedRoute>
          }
        />

        {/* ================= DELIVERY BOY / FLEET RESTRICTED ROUTES ================= */}
        <Route
          path="/delivery"
          element={
            <ProtectedRoute allowedRoles={['deliveryboy', 'admin']}>
              <DeliveryPartnerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/delivery-portal"
          element={
            <ProtectedRoute allowedRoles={['deliveryboy', 'admin']}>
              <DeliveryPartnerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/delivery-dashboard"
          element={
            <ProtectedRoute allowedRoles={['deliveryboy', 'admin']}>
              <DeliveryPartnerPage />
            </ProtectedRoute>
          }
        />

        {/* ================= ADMIN ONLY RESTRICTED ROUTES ================= */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/:tab"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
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
