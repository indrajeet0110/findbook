import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { useApp, getCookie } from '../../context/AppContext';
import {
  User, Package, MapPin, BookOpen, LogOut, LogIn,
  ChevronRight, Edit3, Clock, CheckCircle2, Truck, Plus,
  X, Trash2, Check, Shield, Save, ExternalLink
} from 'lucide-react';
import { ProfilePageSkeleton } from '../../components/skeletons';

export default function ProfilePage() {
  const { user, logout, showToast, accessToken, updateUser } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');

  const [myOrders, setMyOrders] = useState([]);
  const [mySellingBooks, setMySellingBooks] = useState([]);
  const [myAddresses, setMyAddresses] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Edit Profile Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileFormData, setProfileFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    password: ''
  });

  // Add Address Modal State
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [addressFormData, setAddressFormData] = useState({
    area: '',
    city: '',
    state: '',
    pincode: '',
    address: '',
    address_line: '',
    formatted_address: '',
    latitude: null,
    longitude: null,
    is_primary: false,
    is_default: false
  });

  const defaultUser = {
    firstName: 'Guest',
    lastName: 'User',
    email: 'Not Logged In',
    phone: 'Not provided',
    role: 'Guest',
    createdAt: null
  };

  const currentUser = user || defaultUser;
  const fullName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'Guest User';
  const initial = (currentUser.firstName?.[0] || 'G').toUpperCase();

  // Load live user data from MongoDB
  const loadProfileData = async () => {
    if (!user?._id && !accessToken) return;

    const tokenToUse = accessToken || getCookie('accessToken') || getCookie('token');
    const headers = tokenToUse ? { Authorization: `Bearer ${tokenToUse}` } : {};

    setIsLoading(true);
    try {
      const [ordersRes, booksRes, addrRes] = await Promise.allSettled([
        fetch('http://localhost:5000/api/orders/my-orders', { headers }).then(r => r.ok ? r.json() : null),
        fetch(`http://localhost:5000/api/books?seller_id=${user?._id || ''}`).then(r => r.ok ? r.json() : null),
        fetch('http://localhost:5000/api/addresses', { headers }).then(r => r.ok ? r.json() : null)
      ]);

      if (ordersRes.status === 'fulfilled' && ordersRes.value?.data) {
        setMyOrders(ordersRes.value.data);
      }
      if (booksRes.status === 'fulfilled' && booksRes.value?.data) {
        setMySellingBooks(booksRes.value.data);
      }
      if (addrRes.status === 'fulfilled' && addrRes.value?.data) {
        setMyAddresses(addrRes.value.data);
      }
    } catch (err) {
      console.warn('Profile data fetching error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfileData();
  }, [user, accessToken]);

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const handleOpenEditModal = () => {
    if (!user) {
      showToast('Please log in to edit your profile', 'orange');
      navigate('/auth');
      return;
    }
    setProfileFormData({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || '',
      email: user.email || '',
      password: ''
    });
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileFormData.firstName.trim()) {
      showToast('First name is required', 'orange');
      return;
    }
    if (!profileFormData.email.trim()) {
      showToast('Email address is required', 'orange');
      return;
    }

    try {
      setIsSavingProfile(true);
      const token = accessToken || getCookie('accessToken') || getCookie('token');
      const res = await fetch('http://localhost:5000/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          firstName: profileFormData.firstName.trim(),
          lastName: profileFormData.lastName.trim(),
          phone: profileFormData.phone.trim(),
          email: profileFormData.email.trim(),
          password: profileFormData.password ? profileFormData.password : undefined
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update profile');

      if (data.user) {
        updateUser(data.user);
      }

      showToast('🎉 Profile updated successfully!', 'teal');
      setIsEditModalOpen(false);
    } catch (err) {
      showToast(err.message || 'Failed to update profile', 'orange');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Live GPS Reverse Geocoding via TomTom API
  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser', 'orange');
      return;
    }
    setIsDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const geoRes = await fetch('http://localhost:5000/api/hub/geocode/reverse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ latitude, longitude })
          });
          const geoData = await geoRes.json();

          if (geoData.success && geoData.data) {
            const resolved = geoData.data;
            const areaName = resolved.area || '';
            const cityName = resolved.city || '';
            const stateName = resolved.state || '';
            const pin = resolved.pincode || '';
            const gpsFormatted = `${areaName ? areaName + ', ' : ''}${cityName} - ${pin} (${longitude.toFixed(4)}, ${latitude.toFixed(4)})`;

            setAddressFormData(prev => ({
              ...prev,
              latitude,
              longitude,
              area: areaName,
              city: cityName,
              state: stateName,
              pincode: pin,
              address: prev.address || '',
              address_line: prev.address_line || '',
              formatted_address: gpsFormatted
            }));
            showToast('📍 Location details filled', 'teal');
          }
        } catch (e) {
          showToast('Failed to reverse geocode live location', 'orange');
        } finally {
          setIsDetectingGps(false);
        }
      },
      () => {
        setIsDetectingGps(false);
        showToast('Location permission denied or unavailable', 'orange');
      },
      { timeout: 10000 }
    );
  };

  // Address Handlers
  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!addressFormData.address.trim() || !addressFormData.city.trim() || !addressFormData.state.trim() || !addressFormData.pincode.trim()) {
      showToast('Please fill out all required address fields', 'orange');
      return;
    }

    try {
      setIsSavingAddress(true);
      const token = accessToken || getCookie('accessToken') || getCookie('token');
      const isFirst = myAddresses.length === 0;
      const geoPart = (addressFormData.longitude !== null && addressFormData.latitude !== null && addressFormData.longitude !== undefined && addressFormData.latitude !== undefined)
        ? ` (${Number(addressFormData.longitude).toFixed(4)}, ${Number(addressFormData.latitude).toFixed(4)})`
        : '';
      const formatted = addressFormData.formatted_address || `${addressFormData.area ? addressFormData.area.trim() + ', ' : ''}${addressFormData.city.trim()} - ${addressFormData.pincode.trim()}${geoPart}`;

      const res = await fetch('http://localhost:5000/api/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          area: addressFormData.area ? addressFormData.area.trim() : '',
          city: addressFormData.city.trim(),
          state: addressFormData.state.trim(),
          pincode: addressFormData.pincode.trim(),
          address: addressFormData.address.trim(),
          address_line: addressFormData.address_line ? addressFormData.address_line.trim() : addressFormData.address.trim(),
          formatted_address: formatted,
          latitude: addressFormData.latitude ? Number(addressFormData.latitude) : undefined,
          longitude: addressFormData.longitude ? Number(addressFormData.longitude) : undefined,
          is_primary: isFirst,
          is_default: isFirst,
          tag: isFirst ? 'primary' : ''
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to add address');

      showToast(isFirst ? '🌟 Primary address saved successfully!' : 'New address saved successfully!', 'teal');
      setIsAddressModalOpen(false);
      setAddressFormData({
        area: '',
        city: '',
        state: '',
        pincode: '',
        address: '',
        address_line: '',
        formatted_address: '',
        latitude: null,
        longitude: null,
        is_primary: false,
        is_default: false
      });
      loadProfileData();
    } catch (err) {
      showToast(err.message || 'Failed to add address', 'orange');
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleSetPrimaryAddress = async (id) => {
    try {
      const token = accessToken || getCookie('accessToken') || getCookie('token');
      const res = await fetch(`http://localhost:5000/api/addresses/${id}/primary`, {
        method: 'PUT',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (!res.ok) throw new Error('Failed to update primary address');
      showToast('Set as Primary address! 🌟', 'teal');
      loadProfileData();
    } catch (err) {
      showToast(err.message || 'Failed to update primary address', 'orange');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      const token = accessToken || getCookie('accessToken') || getCookie('token');
      const res = await fetch(`http://localhost:5000/api/addresses/${id}`, {
        method: 'DELETE',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (!res.ok) throw new Error('Failed to delete address');
      showToast('Address removed', 'orange');
      loadProfileData();
    } catch (err) {
      showToast('Failed to delete address', 'orange');
    }
  };

  const handleDeleteBook = async (bookId, title) => {
    if (!window.confirm(`Are you sure you want to remove "${title}" from your listings?`)) return;
    try {
      const token = accessToken || getCookie('accessToken') || getCookie('token');
      const res = await fetch(`http://localhost:5000/api/books/${bookId}`, {
        method: 'DELETE',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (!res.ok) throw new Error('Failed to remove listing');
      showToast(`Book listing <strong>"${title}"</strong> removed`, 'orange');
      loadProfileData();
    } catch (err) {
      showToast('Failed to remove book listing', 'orange');
    }
  };

  if (isLoading && myOrders.length === 0 && myAddresses.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0 font-sans">
        <Header />
        <ProfilePageSkeleton />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0 font-sans">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">My Profile</span>
        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-12 gap-8">

        {/* Sidebar */}
        <div className="md:col-span-3 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs text-center space-y-3">
            <div className="w-20 h-20 mx-auto rounded-full bg-[#105963] text-white font-black text-2xl flex items-center justify-center shadow-lg relative">
              {initial}
            </div>
            <div>
              <h2 className="font-extrabold text-lg text-slate-900">{fullName}</h2>
              <p className="text-xs text-slate-500 font-mono">{currentUser.email}</p>
            </div>

            {user ? (
              <button
                onClick={handleOpenEditModal}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Profile Details
              </button>
            ) : (
              <button
                onClick={() => navigate('/auth')}
                className="w-full py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In / Register
              </button>
            )}
          </div>

          <nav className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'profile' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3"><User className="w-4 h-4" /> Personal Info</div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'orders' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3">
                <Package className="w-4 h-4" /> My Orders {myOrders.length > 0 && `(${myOrders.length})`}
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => setActiveTab('selling')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'selling' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-4 h-4" /> Books I'm Selling {mySellingBooks.length > 0 && `(${mySellingBooks.length})`}
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => setActiveTab('address')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'address' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4" /> Saved Addresses {myAddresses.length > 0 && `(${myAddresses.length})`}
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            {user ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 p-4 text-sm font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer border-l-4 border-l-transparent"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            ) : (
              <button
                onClick={() => navigate('/auth')}
                className="w-full flex items-center gap-3 p-4 text-sm font-bold text-[#0B444C] hover:bg-[#0B444C]/5 transition cursor-pointer border-l-4 border-l-transparent"
              >
                <LogIn className="w-4 h-4" /> Log In
              </button>
            )}
          </nav>
        </div>

        {/* Content Area */}
        <div className="md:col-span-9 space-y-6">

          {/* Tab 1: Personal Profile */}
          {activeTab === 'profile' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-extrabold text-[#0B393E] text-xl">Personal Information</h2>
                  <p className="text-xs text-slate-500">Manage your name, contact details, and account security.</p>
                </div>
                {user ? (
                  <button
                    onClick={handleOpenEditModal}
                    className="px-4 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Profile
                  </button>
                ) : (
                  <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-1 rounded-full">
                    Guest User
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50 p-5 rounded-2xl border border-slate-100">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">First Name</label>
                  <p className="font-bold text-slate-900 text-base">{currentUser.firstName || 'Not specified'}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Last Name</label>
                  <p className="font-bold text-slate-900 text-base">{currentUser.lastName || 'Not specified'}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Email Address</label>
                  <p className="font-bold text-slate-900 font-mono text-sm">{currentUser.email}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Phone Number</label>
                  <p className="font-bold text-slate-900 text-sm">{currentUser.phone || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Member Since</label>
                  <p className="font-bold text-slate-700 text-xs">
                    {currentUser.createdAt ? new Date(currentUser.createdAt).toLocaleDateString() : 'Active Member'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Orders */}
          {activeTab === 'orders' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-[#0B393E] text-xl">My Orders ({myOrders.length})</h2>
                <button onClick={() => navigate('/books')} className="text-xs text-[#0B444C] hover:underline font-bold">
                  Explore Books &rarr;
                </button>
              </div>

              {myOrders.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Package className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-base">No orders yet</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    {user ? "You haven't placed any book orders yet." : "Please log in to view your live orders."}
                  </p>
                  <button onClick={() => navigate('/books')} className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-2">
                    Browse Books
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {myOrders.map((order) => (
                    <div key={order._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 hover:border-[#0B444C]/40 transition">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-[#0B444C]">#{order.order_number}</span>
                          <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-2 py-0.5 rounded">
                            {order.order_status}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-slate-900">₹{order.total_amount}</span>
                      </div>

                      <div className="text-xs text-slate-600 flex items-center justify-between">
                        <span>Payment: <strong>{order.payment_method}</strong> ({order.payment_status})</span>
                        <button
                          onClick={() => navigate(`/order/${order.order_number}/tracking`)}
                          className="text-[#0B444C] hover:underline font-bold text-xs cursor-pointer flex items-center gap-1"
                        >
                          <Truck className="w-3.5 h-3.5" /> Track Shipment &rarr;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Books Selling */}
          {activeTab === 'selling' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-[#0B393E] text-xl">Books I'm Selling ({mySellingBooks.length})</h2>
                <button onClick={() => navigate('/sell-books')} className="px-4 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-xl shadow-xs transition cursor-pointer">
                  + Sell New Book
                </button>
              </div>

              {mySellingBooks.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-base">No books listed</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Turn your used books and bestsellers into instant cash.
                  </p>
                  <button onClick={() => navigate('/sell-books')} className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-2">
                    List a Book Now
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {mySellingBooks.map((bk) => (
                    <div key={bk._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-sm text-slate-900 line-clamp-1">{bk.title}</h4>
                          <button
                            onClick={() => handleDeleteBook(bk._id, bk.title)}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded transition"
                            title="Delete Listing"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-500">{bk.author_or_publisher}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                        <span className="font-black text-slate-900">₹{bk.expected_price}</span>
                        <div className="flex items-center gap-2">
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">
                            {bk.status || 'Active'}
                          </span>
                          <button
                            onClick={() => navigate(`/product/${bk._id}`)}
                            className="text-xs text-[#0B444C] hover:underline font-bold flex items-center gap-1"
                          >
                            View <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Addresses */}
          {activeTab === 'address' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-[#0B393E] text-xl">Saved Addresses ({myAddresses.length})</h2>
                {user && (
                  <button
                    onClick={() => setIsAddressModalOpen(true)}
                    className="px-3.5 py-1.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add New Address
                  </button>
                )}
              </div>

              {myAddresses.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-base">No saved addresses</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Save your delivery addresses for seamless 1-click checkout.
                  </p>
                  {user && (
                    <button
                      onClick={() => setIsAddressModalOpen(true)}
                      className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-2"
                    >
                      + Add Address Now
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {myAddresses.map((addr) => {
                    const isPrimary = Boolean(addr.is_primary || addr.is_default || addr.tag === 'primary');
                    return (
                      <div key={addr._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs relative flex flex-col justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            {isPrimary ? (
                              <span className="font-black text-white text-[10px] bg-[#0B444C] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                                PRIMARY
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetPrimaryAddress(addr._id)}
                                className="text-[11px] font-bold text-slate-500 hover:text-[#0B444C] hover:underline cursor-pointer"
                              >
                                Set as Primary
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteAddress(addr._id)}
                              className="text-slate-400 hover:text-rose-600 transition p-1 cursor-pointer"
                              title="Delete Address"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="font-bold text-slate-800 pt-1">{addr.address || addr.address_line}</div>
                          <div className="text-slate-500 font-medium">{[addr.area, addr.city, addr.state].filter(Boolean).join(', ')} &ndash; <span className="font-bold text-slate-700">{addr.pincode}</span></div>
                          {addr.formatted_address && (
                            <div className="text-[10px] text-teal-800 bg-teal-50 px-2 py-1 rounded-md border border-teal-100 flex items-center gap-1 font-mono">
                              <MapPin className="w-3 h-3 text-teal-600 shrink-0" />
                              <span className="truncate">{addr.formatted_address}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>
      </main>

      {/* ================= EDIT PROFILE MODAL ================= */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#0B444C]" />
                <h3 className="font-extrabold text-base text-slate-900">Edit Profile Details</h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">First Name *</label>
                  <input
                    type="text"
                    value={profileFormData.firstName}
                    onChange={(e) => setProfileFormData({ ...profileFormData, firstName: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Last Name</label>
                  <input
                    type="text"
                    value={profileFormData.lastName}
                    onChange={(e) => setProfileFormData({ ...profileFormData, lastName: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Email Address *</label>
                <input
                  type="email"
                  value={profileFormData.email}
                  onChange={(e) => setProfileFormData({ ...profileFormData, email: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Phone Number</label>
                <input
                  type="text"
                  value={profileFormData.phone}
                  onChange={(e) => setProfileFormData({ ...profileFormData, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                />
              </div>

              <div className="space-y-1 pt-1">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Change Password</span>
                  <span className="text-[10px] text-slate-400">(Leave blank to keep current)</span>
                </label>
                <input
                  type="password"
                  value={profileFormData.password}
                  onChange={(e) => setProfileFormData({ ...profileFormData, password: e.target.value })}
                  placeholder="Enter new password (min 6 characters)"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= ADD ADDRESS MODAL ================= */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#0B444C]" />
                <h3 className="font-extrabold text-base text-slate-900">Add New Saved Address</h3>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleDetectGps}
                  disabled={isDetectingGps}
                  className="inline-flex items-center gap-1.5 text-xs font-bold bg-teal-50 text-[#0B444C] border border-teal-200 hover:bg-teal-100 px-3 py-1.5 rounded-xl transition cursor-pointer disabled:opacity-50 shadow-2xs"
                >
                  <Truck className="w-3.5 h-3.5 text-teal-600 animate-bounce" />
                  {isDetectingGps ? 'Detecting GPS...' : '📍 Use Current Location (GPS)'}
                </button>
                <button
                  onClick={() => setIsAddressModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>


            <form onSubmit={handleSaveAddress} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Area / Locality</label>
                  <input
                    type="text"
                    value={addressFormData.area}
                    onChange={(e) => setAddressFormData({ ...addressFormData, area: e.target.value })}
                    placeholder="e.g. Navrangpura"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Pincode *</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={addressFormData.pincode}
                    onChange={(e) => setAddressFormData({ ...addressFormData, pincode: e.target.value.replace(/\D/g, '') })}
                    placeholder="e.g. 380009"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">City *</label>
                  <input
                    type="text"
                    value={addressFormData.city}
                    onChange={(e) => setAddressFormData({ ...addressFormData, city: e.target.value })}
                    placeholder="e.g. Ahmedabad"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">State *</label>
                  <input
                    type="text"
                    value={addressFormData.state}
                    onChange={(e) => setAddressFormData({ ...addressFormData, state: e.target.value })}
                    placeholder="e.g. Gujarat"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">House No., Flat, Building, Street *</label>
                <input
                  type="text"
                  value={addressFormData.address}
                  onChange={(e) => setAddressFormData({ ...addressFormData, address: e.target.value })}
                  placeholder="e.g. Flat 301, Silver Tower"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Road name, Colony, Landmark</label>
                <input
                  type="text"
                  value={addressFormData.address_line}
                  onChange={(e) => setAddressFormData({ ...addressFormData, address_line: e.target.value })}
                  placeholder="e.g. Near City Center Metro"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                />
              </div>

              {myAddresses.length === 0 && (
                <div className="text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200/90 rounded-xl px-3 py-2 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-teal-600 shrink-0"></span>
                  <span>⭐ First Address: This will automatically be saved as your <strong>Primary Address</strong> (is_default: true).</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAddress}
                  className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingAddress ? 'Saving...' : 'Save Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

