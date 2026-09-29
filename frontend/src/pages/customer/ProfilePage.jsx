import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { useApp, getCookie } from '../../context/AppContext';
import { vite_back_url } from '../../config/appConfig';
import {
  User, Package, MapPin, BookOpen, LogOut, LogIn,
  ChevronRight, Edit3, Clock, CheckCircle2, Truck, Plus,
  X, Trash2, Check, Shield, Save, ExternalLink, Search,
  ArrowRight, Navigation, AlertCircle, Info, RotateCcw, Sparkles
} from 'lucide-react';
import { ProfilePageSkeleton } from '../../components/skeletons';
import AddressAutocomplete from '../../components/AddressAutocomplete';

export default function ProfilePage() {
  const { user, logout, showToast, accessToken, updateUser, refreshSession, authFetch } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('profile');
  const [trackOrderIdInput, setTrackOrderIdInput] = useState('');
  const [showManualFieldsPopup, setShowManualFieldsPopup] = useState(false);

  const [myOrders, setMyOrders] = useState([]);
  const [mySellingBooks, setMySellingBooks] = useState([]);
  const [mySellerOrders, setMySellerOrders] = useState([]);
  const [myAddresses, setMyAddresses] = useState([]);
  const [myReturnOrders, setMyReturnOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Return Request Modal State
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [selectedOrderForReturn, setSelectedOrderForReturn] = useState(null);
  const [returnReason, setReturnReason] = useState('Book is damaged / pages torn');
  const [returnComments, setReturnComments] = useState('');
  const [refundUpiId, setRefundUpiId] = useState('');
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);

  // Sync tab with URL search params (e.g. /profile?tab=tracking)
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['profile', 'orders', 'tracking', 'selling', 'address'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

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
  const [isLocationGpsEnabled, setIsLocationGpsEnabled] = useState(false);
  const [addressFormData, setAddressFormData] = useState({
    area: '',
    city: 'Ahmedabad',
    state: 'Gujarat',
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
    if (!user?._id && !user?.id) return;

    setIsLoading(true);
    try {
      const [ordersRes, sellerOrdersRes, booksRes, addrRes, returnsRes] = await Promise.allSettled([
        authFetch(`${vite_back_url}/api/orders/my-orders`).then(r => r.ok ? r.json() : null),
        authFetch(`${vite_back_url}/api/orders/seller-orders`).then(r => r.ok ? r.json() : null),
        authFetch(`${vite_back_url}/api/books/seller/my-listings`).then(async r => {
          if (r.ok) return r.json();
          // Fallback to query
          const fallbackRes = await authFetch(`${vite_back_url}/api/books?seller_id=${user?._id || user?.id || ''}&exclude_platform_new=true&book_type=reseller`);
          return fallbackRes.ok ? fallbackRes.json() : null;
        }),
        authFetch(`${vite_back_url}/api/addresses`).then(r => r.ok ? r.json() : null),
        authFetch(`${vite_back_url}/api/returns/my-returns`).then(r => r.ok ? r.json() : null)
      ]);

      if (ordersRes.status === 'fulfilled' && ordersRes.value?.data) {
        setMyOrders(ordersRes.value.data);
      }
      if (sellerOrdersRes.status === 'fulfilled' && sellerOrdersRes.value?.data) {
        setMySellerOrders(sellerOrdersRes.value.data);
      }
      if (booksRes.status === 'fulfilled' && booksRes.value?.data) {
        const rawList = Array.isArray(booksRes.value.data) ? booksRes.value.data : [];
        const currentUserId = String(user?._id || user?.id || '');
        // Strictly show only books listed by this specific user and not platform-dependent 'new' books
        const userOnlyBooks = rawList.filter(b => {
          const sellerId = String(b.seller_id?._id || b.seller_id || '');
          const isUserBook = !currentUserId || !sellerId || sellerId === currentUserId;
          const isNotPlatformNew = (b.book_type || '').toLowerCase() !== 'new';
          return isUserBook && isNotPlatformNew;
        });
        setMySellingBooks(userOnlyBooks.length > 0 ? userOnlyBooks : rawList);
      }
      if (addrRes.status === 'fulfilled' && addrRes.value) {
        const fetched = addrRes.value?.address || (Array.isArray(addrRes.value?.data) ? addrRes.value.data[0] : addrRes.value?.data) || null;
        setMyAddresses(fetched ? [fetched] : []);
      }
      if (returnsRes.status === 'fulfilled' && returnsRes.value?.data) {
        setMyReturnOrders(Array.isArray(returnsRes.value.data) ? returnsRes.value.data : []);
      }
    } catch (err) {
      console.warn('Profile data fetching error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitReturnRequest = async (e) => {
    e.preventDefault();
    if (!selectedOrderForReturn) return;
    if (selectedOrderForReturn.payment_method === 'COD' && (!refundUpiId || !refundUpiId.trim())) {
      showToast('Please enter your UPI ID to receive the Instant Refund', 'orange');
      return;
    }

    try {
      setIsSubmittingReturn(true);
      const res = await authFetch(`${vite_back_url}/api/returns/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: selectedOrderForReturn._id,
          reason: returnReason,
          comments: returnComments,
          refund_upi_id: refundUpiId
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to submit return request');

      showToast(`Return requested for Order <strong>#${selectedOrderForReturn.order_number}</strong>! Collection cluster assigned.`, 'teal');
      setIsReturnModalOpen(false);
      setSelectedOrderForReturn(null);
      setReturnComments('');
      setRefundUpiId('');
      await loadProfileData();
    } catch (err) {
      showToast(err.message || 'Failed to submit return request', 'orange');
    } finally {
      setIsSubmittingReturn(false);
    }
  };

  useEffect(() => {
    loadProfileData();
  }, [user, accessToken, activeTab]);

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
      const res = await authFetch(`${vite_back_url}/api/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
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
  const handleDetectGps = (forceRun = false) => {
    if (!isLocationGpsEnabled && !forceRun) {
      showToast('⚠️ Please enable the Location GPS toggle first to allow live location detection!', 'orange');
      return;
    }
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser', 'orange');
      return;
    }
    setIsDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          let resolved = {
            area: '',
            city: 'Ahmedabad',
            state: 'Gujarat',
            pincode: '',
            formatted_address: ''
          };

          // 1. Direct TomTom Reverse Geocode (1000m radius for strict street-level accuracy)
          try {
            const ttRes = await fetch(`https://api.tomtom.com/search/2/reverseGeocode/${latitude},${longitude}.json?key=7BC6eRDKdCAbrEeRDNQ9bAoBD69ONKjC&radius=1000`);
            if (ttRes.ok) {
              const ttData = await ttRes.json();
              if (ttData?.addresses?.length > 0) {
                const addr = ttData.addresses[0].address;
                const freeform = addr.freeformAddress || '';
                const parts = freeform.split(',').map(s => s.trim());
                
                // Specific area / locality detection
                let detectedArea = addr.municipalitySubdivision || addr.neighbourhood || addr.subdivision || '';
                let detectedPin = addr.postalCode || '';

                if (!detectedPin && freeform) {
                  const pinMatch = freeform.match(/\b([1-9][0-9]{5})\b/);
                  if (pinMatch) detectedPin = pinMatch[1];
                }

                if (!detectedArea && parts.length > 0) {
                  for (const p of parts) {
                    const clean = p.replace(/\b[1-9][0-9]{5}\b/g, '').replace(/India/gi, '').trim();
                    if (clean && clean.toLowerCase() !== 'ahmedabad' && clean.toLowerCase() !== 'gujarat') {
                      detectedArea = clean;
                      break;
                    }
                  }
                }

                if (!detectedArea && addr.streetName && !addr.streetName.toLowerCase().includes('highway')) {
                  detectedArea = addr.streetName;
                }

                resolved = {
                  area: detectedArea || '',
                  city: 'Ahmedabad',
                  state: 'Gujarat',
                  pincode: detectedPin || '',
                  formatted_address: freeform
                };
              }
            }
          } catch (ttErr) {
            console.warn('Direct TomTom error:', ttErr);
          }

          // 2. OpenStreetMap Nominatim Fallback if area or pincode missing
          if (!resolved.area || !resolved.pincode) {
            try {
              const nomRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`);
              if (nomRes.ok) {
                const nomData = await nomRes.json();
                if (nomData?.address) {
                  const a = nomData.address;
                  const nomArea = a.suburb || a.neighbourhood || a.residential || a.city_district || a.quarter || a.village || a.town || a.road || '';
                  if (!resolved.area && nomArea) resolved.area = nomArea;
                  if (!resolved.pincode) {
                    if (a.postcode) resolved.pincode = a.postcode.replace(/\D/g, '').slice(0, 6);
                    else if (nomData.display_name) {
                      const m = nomData.display_name.match(/\b([1-9][0-9]{5})\b/);
                      if (m) resolved.pincode = m[1];
                    }
                  }
                  if (!resolved.formatted_address && nomData.display_name) {
                    resolved.formatted_address = nomData.display_name;
                  }
                }
              }
            } catch (nomErr) {
              console.warn('Direct Nominatim error:', nomErr);
            }
          }

          // 3. Backend Geocode API Fallback
          if (!resolved.area || !resolved.pincode) {
            try {
              const geoRes = await fetch(`${vite_back_url}/api/hub/geocode/reverse`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ latitude, longitude })
              });
              if (geoRes.ok) {
                const geoData = await geoRes.json();
                if (geoData.success && geoData.data) {
                  if (!resolved.area && geoData.data.area) resolved.area = geoData.data.area;
                  if (!resolved.pincode && geoData.data.pincode) resolved.pincode = geoData.data.pincode;
                }
              }
            } catch (backendErr) {
              console.warn('Backend geocode error:', backendErr);
            }
          }

          if (resolved.area || resolved.pincode) {
            const areaName = resolved.area || '';
            const cityName = 'Ahmedabad';
            const stateName = 'Gujarat';
            const pin = resolved.pincode || '';
            const gpsFormatted = `${areaName ? areaName + ', ' : ''}${cityName}, ${stateName}${pin ? ' - ' + pin : ''} (${longitude.toFixed(4)}, ${latitude.toFixed(4)})`;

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
            showToast('📍 Live GPS location detected via TomTom!', 'teal');
            // Show alert popup informing user that house no & landmark must be entered manually
            setShowManualFieldsPopup(true);
          } else {
            showToast('Could not fetch location details. Please fill manually.', 'orange');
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
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  };

  // Address Handlers
  const handleOpenAddressModal = (existing = null) => {
    const addr = existing || (myAddresses.length > 0 ? myAddresses[0] : null);
    if (addr) {
      setAddressFormData({
        _id: addr._id || addr.id,
        area: addr.area || '',
        city: addr.city || '',
        state: addr.state || '',
        pincode: addr.pincode || '',
        address: addr.address || addr.address_line || '',
        address_line: addr.address_line && addr.address_line !== addr.address ? addr.address_line : '',
        formatted_address: addr.formatted_address || '',
        latitude: addr.latitude || null,
        longitude: addr.longitude || null,
        is_primary: true,
        is_default: true
      });
    } else {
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
        is_primary: true,
        is_default: true
      });
    }
    setIsAddressModalOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!addressFormData.address.trim() || !addressFormData.city.trim() || !addressFormData.state.trim() || !addressFormData.pincode.trim()) {
      showToast('Please fill out all required address fields', 'orange');
      return;
    }

    try {
      setIsSavingAddress(true);
      const token = accessToken || getCookie('accessToken') || getCookie('token');
      const rToken = getCookie('refreshToken');
      const geoPart = (addressFormData.longitude !== null && addressFormData.latitude !== null && addressFormData.longitude !== undefined && addressFormData.latitude !== undefined)
        ? ` (${Number(addressFormData.longitude).toFixed(4)}, ${Number(addressFormData.latitude).toFixed(4)})`
        : '';
      const formatted = `${[addressFormData.area?.trim(), addressFormData.city?.trim(), addressFormData.state?.trim()].filter(Boolean).join(', ')}${addressFormData.pincode ? ' - ' + addressFormData.pincode.trim() : ''}${geoPart}`;

      const payload = {
        area: addressFormData.area ? addressFormData.area.trim() : '',
        city: addressFormData.city.trim(),
        state: addressFormData.state.trim(),
        pincode: addressFormData.pincode.trim(),
        address: addressFormData.address.trim(),
        address_line: addressFormData.address_line ? addressFormData.address_line.trim() : addressFormData.address.trim(),
        formatted_address: formatted,
        latitude: addressFormData.latitude ? Number(addressFormData.latitude) : undefined,
        longitude: addressFormData.longitude ? Number(addressFormData.longitude) : undefined,
        is_primary: true,
        is_default: true,
        tag: 'primary'
      };

      let res = await authFetch(`${vite_back_url}/api/addresses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to save address');

      const savedAddr = data.data || data.address;
      if (savedAddr) {
        setMyAddresses([savedAddr]);
      }

      showToast('Delivery address saved successfully! 🌟', 'teal');
      setIsAddressModalOpen(false);
      
      // Refresh background profile data safely without triggering catch block
      try {
        loadProfileData();
      } catch (bgErr) {
        console.warn('Background reload notice:', bgErr);
      }
    } catch (err) {
      showToast(err.message || 'Failed to save address', 'orange'); 
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleSetPrimaryAddress = async (id) => {
    try {
      const res = await authFetch(`${vite_back_url}/api/addresses/${id}/primary`, {
        method: 'PUT'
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
      const res = await authFetch(`${vite_back_url}/api/addresses/${id}`, {
        method: 'DELETE'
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
      const res = await authFetch(`${vite_back_url}/api/books/${bookId}`, {
        method: 'DELETE'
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
              onClick={() => setActiveTab('tracking')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'tracking' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3">
                <Truck className="w-4 h-4" /> Track Order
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
                <MapPin className="w-4 h-4" /> Saved Address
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
                  {myOrders.map((order) => {
                    const isCod = order.payment_method === 'COD';
                    const isDelivered = order.order_status === 'DELIVERED';
                    const effectivePaymentStatus = isCod ? (isDelivered ? 'PAID' : 'PENDING') : 'PAID';

                    return (
                    <div key={order._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 hover:border-[#0B444C]/40 transition">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-[#0B444C]">#{order.order_number}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            order.order_status === 'CANCELLED' ? 'bg-rose-100 text-rose-800' : isDelivered ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'
                          }`}>
                            {order.order_status === 'CANCELLED' ? '❌ CANCELLED' : order.order_status}
                          </span>
                        </div>
                        <span className="text-xs font-black text-slate-900">₹{order.total_amount}</span>
                      </div>

                      {order.order_status === 'CANCELLED' && (
                        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-1">
                          <p className="font-bold flex items-center gap-1.5">
                            <span>⚠️ We are sorry &mdash; Unable to deliver</span>
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.2 rounded-full">100% Refunded</span>
                          </p>
                          <p className="text-[11px] text-rose-800">
                            The reseller sold this book outside the platform after your order was placed. Your full payment has been refunded to your account.
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>
                            Payment: <strong>{order.payment_method || 'ONLINE'}</strong> &middot;{' '}
                            <span className={`font-bold ${order.order_status === 'CANCELLED' ? 'text-rose-700' : effectivePaymentStatus === 'PAID' ? 'text-emerald-700' : 'text-amber-700'}`}>
                              {order.order_status === 'CANCELLED' ? '💸 FULLY REFUNDED' : effectivePaymentStatus === 'PAID' ? '✅ COMPLETED' : '⏳ PENDING (COD)'}
                            </span>
                          </span>
                          {order.order_status !== 'CANCELLED' && (
                            isDelivered ? (
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border bg-slate-100 text-slate-500 border-slate-200">
                                Delivery OTP: - - - - (Verified)
                              </span>
                            ) : order.order_status === 'OUT_FOR_DELIVERY' || order.delivery_otp_released ? (
                              <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded border bg-amber-100 text-amber-950 border-amber-400 shadow-2xs animate-pulse">
                                📍 Delivery OTP: <strong>{order.delivery_otp || ''}</strong> (Share with Rider)
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium px-2 py-0.5 rounded border bg-slate-100 text-slate-500 border-slate-200" title="Generated when rider is out for delivery">
                                🔒 Delivery OTP: Unlocks upon Out for Delivery
                              </span>
                            )
                          )}
                        </div>

                        {order.order_status !== 'DELIVERED' && order.order_status !== 'CANCELLED' && (
                          <button
                            onClick={() => navigate(`/order/${order.order_number}/tracking`)}
                            className="text-[#0B444C] hover:underline font-bold text-xs cursor-pointer flex items-center gap-1 shrink-0"
                          >
                            <Truck className="w-3.5 h-3.5" /> Track Shipment &rarr;
                          </button>
                        )}
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab: Track Order */}
          {activeTab === 'tracking' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-extrabold text-[#0B393E] text-xl flex items-center gap-2">
                    <Truck className="w-5 h-5 text-[#0B444C]" /> Track Order Status
                  </h2>
                  <p className="text-xs text-slate-500">
                    Real-time milestone progress, shipment statuses, and delivery updates for all your orders.
                  </p>
                </div>
              </div>

              {/* Instant Order Search Bar */}
              <div className="bg-gradient-to-r from-[#0B444C]/10 via-[#105963]/5 to-transparent p-5 rounded-2xl border border-[#0B444C]/15 space-y-3">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#0B444C]" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#0B393E]">Instant Order Tracking</h3>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!trackOrderIdInput.trim()) {
                      showToast('Please enter an Order ID or Number to track', 'orange');
                      return;
                    }
                    navigate(`/order/${encodeURIComponent(trackOrderIdInput.trim())}/tracking`);
                  }}
                  className="flex flex-col sm:flex-row items-center gap-3"
                >
                  <div className="relative flex-1 w-full">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={trackOrderIdInput}
                      onChange={(e) => setTrackOrderIdInput(e.target.value)}
                      placeholder="Enter Order ID or tracking code (e.g. ORD-FB-123456)"
                      className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:border-[#0B444C] shadow-2xs font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    Track Package <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>

              {/* Placed Orders List for 1-Click Live Tracking */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-slate-900">Your Placed Orders</h3>
                  <span className="text-xs text-slate-400 font-bold">{myOrders.length} {myOrders.length === 1 ? 'Order' : 'Orders'}</span>
                </div>

                {myOrders.length === 0 ? (
                  <div className="text-center py-12 space-y-3 bg-slate-50/70 rounded-2xl border border-slate-100">
                    <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Truck className="w-6 h-6" />
                    </div>
                    <h4 className="font-extrabold text-slate-800 text-sm">No Active Orders</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      When you place an order, live status tracking, delivery partner details, and milestone updates will appear here.
                    </p>
                    <button
                      onClick={() => navigate('/books')}
                      className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-2"
                    >
                      Browse Books Catalog
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myOrders.map((order) => {
                      const orderRef = order.order_number || order._id;
                      const items = order.items || [];
                      const statusUpper = (order.order_status || order.status || 'PROCESSING').toUpperCase();

                      let statusBadge = (
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Processing
                        </span>
                      );
                      if (statusUpper === 'SHIPPED') {
                        statusBadge = (
                          <span className="bg-sky-100 text-sky-800 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
                            <Truck className="w-3 h-3" /> Shipped
                          </span>
                        );
                      } else if (statusUpper === 'OUT_FOR_DELIVERY') {
                        statusBadge = (
                          <span className="bg-purple-100 text-purple-800 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 animate-pulse">
                            <Navigation className="w-3 h-3" /> Out for Delivery
                          </span>
                        );
                      } else if (statusUpper === 'DELIVERED') {
                        statusBadge = (
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Delivered
                          </span>
                        );
                      }

                      const isDelivered = statusUpper === 'DELIVERED' || order.status === 'COMPLETED';
                      const hasNewBooks = items.some(it => (it.book_type || '').toLowerCase() === 'new');
                      const deliveryDate = new Date(order.delivered_at || order.updatedAt || order.createdAt);
                      const diffInDays = (Date.now() - deliveryDate.getTime()) / (1000 * 60 * 60 * 24);
                      const daysLeftForReturn = Math.max(0, Math.ceil(7 - diffInDays));
                      const matchedReturn = myReturnOrders.find(ro => String(ro.order_id) === String(order._id) || String(ro.order_number) === String(order.order_number));

                      return (
                        <div
                          key={order._id}
                          className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-[#0B444C]/40 shadow-xs transition space-y-4"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-black text-sm text-[#0B444C]">
                                  #{orderRef}
                                </span>
                                {statusBadge}
                              </div>
                              <p className="text-[11px] text-slate-400">
                                Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </p>
                            </div>
                            <div className="text-left sm:text-right">
                              <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">Total</span>
                              <span className="text-base font-black text-slate-900">₹{order.total_amount || 0}</span>
                            </div>
                          </div>

                          {/* Items Preview */}
                          <div className="flex items-center gap-3 overflow-x-auto py-1">
                            {items.slice(0, 4).map((it, idx) => (
                              <div key={idx} className="flex items-center gap-2 bg-slate-50 border border-slate-150 rounded-xl p-1.5 pr-3 text-xs shrink-0 max-w-xs">
                                {it.image_front_url && (
                                  <img
                                    src={it.image_front_url}
                                    alt={it.title}
                                    className="w-9 h-11 object-cover rounded-lg shadow-2xs shrink-0"
                                  />
                                )}
                                <div className="overflow-hidden">
                                  <div className="font-bold text-slate-800 truncate text-[11px]">{it.title}</div>
                                  <div className="text-[10px] text-slate-500">
                                    Qty: {it.quantity || 1} &middot; ₹{it.price || 0} &middot; <span className="uppercase font-bold text-slate-600">{it.book_type || 'new'}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                            {items.length > 4 && (
                              <span className="text-[11px] text-slate-400 font-bold shrink-0">
                                +{items.length - 4} more
                              </span>
                            )}
                          </div>

                          {/* Active Return Status / OTP Card */}
                          {matchedReturn && (
                            <div className="bg-purple-50/80 border border-purple-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5 font-extrabold text-purple-950">
                                  <RotateCcw className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                  <span>Return Status: <strong className="text-purple-700">{matchedReturn.return_status}</strong></span>
                                </div>
                                <p className="text-[11px] text-purple-900">
                                  Reason: {matchedReturn.return_reason} &bull; Refund: ₹{matchedReturn.refund_amount} ({matchedReturn.refund_method === 'INSTANT_UPI' ? `Instant UPI to ${matchedReturn.refund_upi_id}` : 'Original Payment Source'})
                                </p>
                              </div>

                              {/* Reveal Return OTP when driver arrived */}
                              {matchedReturn.return_otp_released && matchedReturn.return_status === 'DRIVER_ARRIVED' && (
                                <div className="bg-white border-2 border-purple-500 shadow-sm rounded-xl px-3 py-1.5 text-center">
                                  <span className="text-[9px] font-black uppercase text-purple-600 block">Driver Arrived! Return OTP</span>
                                  <span className="font-mono font-black text-base text-purple-900 tracking-wider">{matchedReturn.return_otp}</span>
                                </div>
                              )}

                              {matchedReturn.return_status === 'COLLECTED' && (
                                <span className="bg-emerald-600 text-white font-bold px-2.5 py-1 rounded-lg text-[10px] shrink-0">
                                  Refund Completed ✓
                                </span>
                              )}
                            </div>
                          )}

                          {/* Address & Actions */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                            <div className="flex items-start gap-2 text-xs text-slate-600">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                              <span className="line-clamp-1">
                                {order.shipping_address?.address || order.shipping_address?.formatted_address || [order.shipping_address?.area, order.shipping_address?.city].filter(Boolean).join(', ') || 'Delivery Address'}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {/* 7-Day Return Button for New Books */}
                              {isDelivered && !matchedReturn && (
                                <>
                                  {!hasNewBooks ? (
                                    <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-xl border border-amber-200/80">
                                      Resell (Final Sale)
                                    </span>
                                  ) : diffInDays <= 7 ? (
                                    <button
                                      onClick={() => {
                                        setSelectedOrderForReturn(order);
                                        setRefundUpiId('');
                                        setIsReturnModalOpen(true);
                                      }}
                                      className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      <span>Request Return ({daysLeftForReturn}d left)</span>
                                    </button>
                                  ) : (
                                    <span className="text-[10px] text-slate-400 font-bold px-2 py-1 bg-slate-100 rounded-lg">
                                      Return Window Closed
                                    </span>
                                  )}
                                </>
                              )}

                              {!isDelivered && order.order_status !== 'CANCELLED' && (
                                <button
                                  onClick={() => navigate(`/order/${orderRef}/tracking`)}
                                  className="px-4 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
                                >
                                  <Truck className="w-3.5 h-3.5" /> Track <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 4: Books Selling */}
          {activeTab === 'selling' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-8">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-extrabold text-[#0B393E] text-xl">My Selling Dashboard</h2>
                  <p className="text-xs text-slate-500">
                    Manage your active listings, sold books pickup OTPs, and payout earnings.
                  </p>
                </div>
                <button onClick={() => navigate('/sell-books')} className="px-4 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-xl shadow-xs transition cursor-pointer">
                  + Sell New Book
                </button>
              </div>

              {/* Section 1: Sold Books Awaiting Collection & Payouts */}
              {mySellerOrders && mySellerOrders.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-sm text-[#0B393E] flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        Purchased Books &amp; Pickup Collection ({mySellerOrders.length})
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Deletion is locked because these books have been purchased by customers.
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400">Locked for Fulfillment</span>
                  </div>

                  <div className="space-y-3">
                    {mySellerOrders.map((so) => {
                      const isPickedUp = ['PICKED_UP', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(so.order_status);
                      const isPayoutDone = so.seller_payout_status === 'COMPLETED' || isPickedUp;

                      return (
                        <div
                          key={so._id}
                          className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3 shadow-2xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200/60 pb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-bold text-xs text-[#0B444C]">
                                #{so.order_number}
                              </span>
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded ${
                                isPickedUp ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-100 text-amber-900'
                              }`}>
                                {isPickedUp ? `✅ ${so.order_status}` : '⏳ AWAITING PICKUP'}
                              </span>
                            </div>

                            <div className="text-left sm:text-right">
                              <span className="text-[10px] text-slate-500 font-bold block uppercase">
                                {so.collection_issue?.penalty_charged_to_seller > 0 ? 'Penalty Fee' : 'Seller Payout (85%)'}
                              </span>
                              <span className={`text-sm font-black ${
                                so.collection_issue?.penalty_charged_to_seller > 0 ? 'text-rose-700' : 'text-emerald-800'
                              }`}>
                                {so.collection_issue?.penalty_charged_to_seller > 0 
                                  ? `-₹${so.collection_issue.penalty_charged_to_seller}` 
                                  : `₹${Math.round(so.seller_payout_amount || 0)}`}
                              </span>
                            </div>
                          </div>

                          {/* Purchase & ETA Notice */}
                          <div className="p-2.5 bg-teal-50/80 border border-teal-200 rounded-xl text-xs text-teal-950 flex items-start gap-2">
                            <span className="text-base shrink-0">🚚</span>
                            <div className="space-y-0.5">
                              <span className="font-extrabold text-teal-900 block">
                                Book Purchased by Customer &bull; Pickup within 1&ndash;2 Days
                              </span>
                              <p className="text-[11px] text-teal-800 leading-snug">
                                Your book has been purchased by a customer and will be picked up by our delivery partner shortly. Please keep your physical book ready for collection.
                              </p>
                            </div>
                          </div>

                          {/* Items List */}
                          <div className="space-y-1">
                            {(so.items || []).map((it, idx) => (
                              <div key={idx} className="flex items-center justify-between text-xs text-slate-800 font-semibold">
                                <span>📖 {it.title}</span>
                                <span className="text-slate-500 font-mono text-[11px]">₹{it.price} (Qty: {it.quantity || 1})</span>
                              </div>
                            ))}
                          </div>

                          {/* Collection Issue Penalty Warning */}
                          {so.collection_issue?.penalty_charged_to_seller > 0 && (
                            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-0.5">
                              <div className="font-bold flex items-center gap-1">
                                ⚠️ 15% Policy Penalty Debited: ₹{so.collection_issue.penalty_charged_to_seller}
                              </div>
                              <p className="text-[11px] text-rose-700">
                                {so.collection_issue.issue_reason || 'Book was sold outside after customer order was placed on FINDBOOKS.'}
                              </p>
                            </div>
                          )}

                          {/* Pickup OTP Banner & Payout Notification */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-emerald-200/60">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-700 font-bold">Reseller Pickup OTP:</span>
                              {isPayoutDone || so.order_status === 'CANCELLED' ? (
                                <span className="font-mono font-black text-sm px-2.5 py-0.5 rounded-md tracking-wider shadow-xs bg-slate-200 text-slate-600 border border-slate-300">
                                  - - - -
                                </span>
                              ) : so.pickup_otp_released ? (
                                <span className="font-mono font-black text-sm px-3 py-1 rounded-md tracking-wider shadow-xs bg-emerald-900 text-white animate-pulse ring-2 ring-emerald-500">
                                  {so.pickup_otp || '4821'}
                                </span>
                              ) : (
                                <span className="font-mono font-bold text-xs px-2.5 py-0.5 rounded-md tracking-wider bg-slate-100 text-slate-500 border border-slate-200">
                                  🔒 LOCKED
                                </span>
                              )}
                            </div>

                            <div className="text-xs">
                              {so.order_status === 'CANCELLED' ? (
                                <span className="text-rose-700 font-bold flex items-center gap-1">
                                  ❌ Order Cancelled &middot; 15% Penalty Charged
                                </span>
                              ) : isPayoutDone ? (
                                <span className="text-emerald-700 font-bold flex items-center gap-1">
                                  ✅ Payout (85%) debited from platform &amp; credited to seller
                                </span>
                              ) : so.pickup_otp_released ? (
                                <span className="text-emerald-900 font-black text-xs flex items-center gap-1">
                                  📍 Delivery agent arrived! Share this OTP to receive 85% payout
                                </span>
                              ) : (
                                <span className="text-slate-500 font-medium text-[11px]">
                                  🔒 OTP unlocks automatically when driver clicks "I Arrived at Pickup"
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Section 2: Active Listed Books (Unsold - Delete allowed) */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">
                      Active Listings ({mySellingBooks.length})
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      You are able to delete any listed book as long as no customer has purchased it.
                    </p>
                  </div>
                  <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 w-fit">
                    Unsold &bull; Editable / Deletable
                  </span>
                </div>

                {mySellingBooks.length === 0 ? (
                  <div className="text-center py-10 space-y-3 bg-slate-50/60 rounded-xl border border-slate-100">
                    <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <BookOpen className="w-6 h-6" />
                    </div>
                    <h4 className="font-bold text-slate-800 text-sm">No Active Listings</h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Turn your used books and bestsellers into instant cash by creating a listing.
                    </p>
                    <button onClick={() => navigate('/sell-books')} className="px-4 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-1">
                      List a Book Now
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {mySellingBooks.map((bk) => (
                      <div key={bk._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 flex flex-col justify-between hover:border-slate-300 transition">
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-bold text-sm text-slate-900 line-clamp-1">{bk.title}</h4>
                            <button
                              onClick={() => handleDeleteBook(bk._id, bk.title)}
                              className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition cursor-pointer"
                              title="Delete Listing (Allowed before purchase)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-slate-500">{bk.author_or_publisher}</p>
                          <div className="text-[10px] text-slate-400 italic">
                            Unsold &bull; Click trash icon to remove listing
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                          <div>
                            <span className="text-[10px] text-slate-400 block font-bold uppercase">Listing Price</span>
                            <span className="font-black text-slate-900 text-base">₹{bk.expected_price}</span>
                          </div>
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
            </div>
          )}

          {/* Tab 4: Address (Single Address per user) */}
          {activeTab === 'address' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-extrabold text-[#0B393E] text-xl">Saved Delivery Address</h2>
                  <p className="text-xs text-slate-500">Your registered address for swift doorstep delivery</p>
                </div>
                {user && myAddresses.length === 0 && (
                  <button
                    onClick={() => handleOpenAddressModal()}
                    className="px-3.5 py-1.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Delivery Address
                  </button>
                )}
              </div>

              {myAddresses.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-base">No saved address</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Save your address with 1-click GPS auto-detection for seamless 1-click checkout.
                  </p>
                  {user && (
                    <button
                      onClick={() => handleOpenAddressModal()}
                      className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-2"
                    >
                      + Add Delivery Address
                    </button>
                  )}
                </div>
              ) : (
                (() => {
                  const addr = myAddresses[0];
                  return (
                    <div className="p-5 rounded-2xl border-2 border-[#0B444C]/30 bg-[#0B444C]/5 space-y-3 relative">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-white text-[10px] bg-[#0B444C] px-3 py-1 rounded-full uppercase tracking-wider">
                            PRIMARY DELIVERY ADDRESS
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenAddressModal(addr)}
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-[#0B444C] border border-slate-200 hover:border-[#0B444C] font-bold text-xs rounded-xl transition flex items-center gap-1 cursor-pointer shadow-2xs"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit Address
                          </button>
                          <button
                            onClick={() => handleDeleteAddress(addr._id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 transition cursor-pointer rounded-lg hover:bg-rose-50"
                            title="Delete Address"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs space-y-1.5 pt-1">
                        <div className="font-bold text-slate-900 text-sm">{addr.address || addr.address_line}</div>
                        {addr.address_line && addr.address && addr.address_line !== addr.address && (
                          <div className="text-slate-600">{addr.address_line}</div>
                        )}
                        <div className="text-slate-700 font-medium">
                          {[addr.area, addr.city, addr.state].filter(Boolean).join(', ')} &ndash; <span className="font-extrabold text-slate-900">{addr.pincode}</span>
                        </div>
                        {(Boolean(addr.latitude && addr.longitude) || addr.formatted_address) && (
                          <div className="text-[11px] text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200/80 flex items-center gap-1.5 font-mono mt-2 w-fit">
                            <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                            <span>
                              {Boolean(addr.latitude && addr.longitude) 
                                ? `${[addr.area, addr.city, addr.state].filter(Boolean).join(', ')} - ${addr.pincode} (${Number(addr.longitude).toFixed(4)}, ${Number(addr.latitude).toFixed(4)})`
                                : addr.formatted_address
                              }
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()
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
                <h3 className="font-extrabold text-base text-slate-900">
                  {myAddresses.length > 0 ? 'Edit Delivery Address' : 'Add Delivery Address'}
                </h3>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                {/* Location GPS Enable / Disable Toggle Switch */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !isLocationGpsEnabled;
                    setIsLocationGpsEnabled(next);
                    if (next) {
                      showToast('📍 Location GPS Enabled! Detecting live location...', 'teal');
                      setTimeout(() => handleDetectGps(true), 100);
                    } else {
                      showToast('Location GPS Disabled', 'orange');
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-xl border transition cursor-pointer shadow-2xs ${
                    isLocationGpsEnabled
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 ring-2 ring-emerald-400/20'
                      : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                  }`}
                  title="Enable or disable live GPS device access"
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${isLocationGpsEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                  <span>{isLocationGpsEnabled ? 'Location GPS: Enabled' : 'Location GPS: Disabled'}</span>
                </button>

                {/* GPS Trigger Button */}
                <button
                  type="button"
                  onClick={() => handleDetectGps(false)}
                  disabled={isDetectingGps}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl transition cursor-pointer shadow-2xs ${
                    isLocationGpsEnabled
                      ? 'bg-teal-50 text-[#0B444C] border border-teal-200 hover:bg-teal-100'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 hover:bg-slate-200 cursor-not-allowed'
                  }`}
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
              {/* TomTom Search Autocomplete Bar */}
              <div className="space-y-1.5 bg-teal-50/50 p-3 rounded-2xl border border-teal-200/60">
                <label className="text-xs font-black text-[#0B444C] flex items-center justify-between">
                  <span>Search Address</span>
                  <span className="text-[10px] text-teal-700 font-bold">Instant Fill</span>
                </label>
                <AddressAutocomplete
                  placeholder="Type apartment, street, area, or landmark..."
                  onSelect={(selected) => {
                    setAddressFormData(prev => ({
                      ...prev,
                      addressLine1: selected.addressLine1 || prev.addressLine1,
                      addressLine2: selected.addressLine2 || selected.city || prev.addressLine2,
                      area: selected.addressLine2 || selected.city || prev.area,
                      city: selected.city || prev.city || 'Ahmedabad',
                      state: selected.state || prev.state || 'Gujarat',
                      pincode: selected.pincode || prev.pincode,
                      latitude: selected.latitude,
                      longitude: selected.longitude,
                      formatted_address: selected.fullAddress
                    }));
                    showToast(`📍 Address selected: <strong>${selected.fullAddress}</strong>`, 'teal');
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Area / Locality *</label>
                <input
                  type="text"
                  value={addressFormData.area}
                  onChange={(e) => setAddressFormData({ ...addressFormData, area: e.target.value })}
                  placeholder="e.g. Satellite / Vastrapur / Bopal"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Pincode *</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={addressFormData.pincode}
                    onChange={(e) => setAddressFormData({ ...addressFormData, pincode: e.target.value.replace(/\D/g, '') })}
                    placeholder="e.g. 380015"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">City *</label>
                  <input
                    type="text"
                    value="Ahmedabad"
                    readOnly
                    className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-not-allowed"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">State *</label>
                  <input
                    type="text"
                    value="Gujarat"
                    readOnly
                    className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">House No., Flat, Building, Street *</label>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200/60">
                    ✍️ Write Manually
                  </span>
                </div>
                <input
                  id="profile-house-no-input"
                  type="text"
                  value={addressFormData.address}
                  onChange={(e) => setAddressFormData({ ...addressFormData, address: e.target.value })}
                  placeholder="e.g. Flat 301, Silver Tower, Block B"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                  required
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Road name, Colony, Landmark</label>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200/60">
                    ✍️ Write Manually
                  </span>
                </div>
                <input
                  id="profile-landmark-input"
                  type="text"
                  value={addressFormData.address_line}
                  onChange={(e) => setAddressFormData({ ...addressFormData, address_line: e.target.value })}
                  placeholder="e.g. Near City Center Metro / Opposite Garden"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C] focus:bg-white font-medium"
                />
              </div>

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
                  {isSavingAddress ? 'Saving...' : (myAddresses.length > 0 ? 'Update Address' : 'Save Address')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= GPS MANUAL FIELDS POPUP ================= */}
      {showManualFieldsPopup && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 text-center space-y-4 relative">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto shadow-inner">
              <AlertCircle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="font-black text-lg text-slate-900">
                Action Required: Manual Input
              </h3>
              <div className="p-4 bg-amber-50 border border-amber-200/90 rounded-2xl text-xs text-amber-950 font-bold leading-relaxed">
                &ldquo;House no and landmark fields need to write by you manually because they cannot be detected via GPS.&rdquo;
              </div>
              <p className="text-[11px] text-slate-500 leading-normal">
                Your Area/Locality, City, State, and Pincode were fetched via live GPS. Please enter your House No. / Flat and Landmark manually.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowManualFieldsPopup(false);
                setTimeout(() => {
                  const inputEl = document.getElementById('profile-house-no-input');
                  if (inputEl) inputEl.focus();
                }, 100);
              }}
              className="w-full py-3 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" /> Got It, I'll Enter Them
            </button>
          </div>
        </div>
      )}

      {/* ================= 7-DAY RETURN REQUEST MODAL ================= */}
      {isReturnModalOpen && selectedOrderForReturn && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5 relative">
            <button
              onClick={() => setIsReturnModalOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-black">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  Request 7-Day Return &amp; Refund
                </h3>
                <p className="text-xs text-slate-500">
                  Order #{selectedOrderForReturn.order_number} &bull; Refund Amount: <strong className="text-emerald-700 font-black">₹{selectedOrderForReturn.total_amount}</strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitReturnRequest} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Select Return Reason *
                </label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-hidden focus:border-[#0B444C] focus:bg-white"
                  required
                >
                  <option value="Book is damaged / pages torn">📕 Book is damaged / pages torn</option>
                  <option value="Wrong book received / title mismatch">📦 Wrong book received / title mismatch</option>
                  <option value="Misprint / missing pages / defect">🖨️ Misprint / missing pages / defect</option>
                  <option value="Binding damaged in transit">🚚 Binding damaged in transit</option>
                  <option value="Other reason">❓ Other reason</option>
                </select>
              </div>

              {/* Instant UPI Refund Field for COD Orders */}
              {selectedOrderForReturn.payment_method === 'COD' ? (
                <div className="space-y-1.5 p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Enter UPI ID for Instant Refund *
                    </label>
                    <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                      Instant Payout
                    </span>
                  </div>
                  <input
                    type="text"
                    value={refundUpiId}
                    onChange={(e) => setRefundUpiId(e.target.value)}
                    placeholder="e.g. mobile@okaxis, user@paytm, user@upi"
                    className="w-full px-3.5 py-2 text-xs bg-white border border-emerald-300 rounded-xl font-bold text-emerald-950 focus:outline-hidden focus:border-emerald-600 shadow-2xs"
                    required
                  />
                  <p className="text-[11px] text-emerald-800 leading-normal">
                    Since this was a Cash on Delivery (COD) order, <strong>₹{selectedOrderForReturn.total_amount}</strong> will be refunded directly to your UPI ID immediately once our collection partner collects the book.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-900 leading-relaxed">
                  <strong>Online Prepaid Refund:</strong> ₹{selectedOrderForReturn.total_amount} will be automatically reversed to your original payment method upon return collection.
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Additional Comments (Optional)
                </label>
                <textarea
                  value={returnComments}
                  onChange={(e) => setReturnComments(e.target.value)}
                  placeholder="Describe the issue with the book..."
                  rows={2}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-hidden focus:border-[#0B444C] focus:bg-white resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsReturnModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReturn}
                  className="px-5 py-2.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {isSubmittingReturn ? 'Submitting...' : 'Confirm Return Request'}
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

