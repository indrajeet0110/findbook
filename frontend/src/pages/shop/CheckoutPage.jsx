import React, { useState, useEffect } from 'react';
import { useApp, getCookie } from '../../context/AppContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import {
  Check, ShieldCheck, Tag, CreditCard, Smartphone, Building2,
  CircleDollarSign, Truck, Plus, Minus, Trash2, ArrowLeft,
  Lock, ShoppingBag, AlertCircle, MapPin
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CheckoutPageSkeleton } from '../../components/skeletons';

// Distance-Based Delivery Matrix
const DELIVERY_ZONES = [
  { id: 'zone_local', name: 'Local / Campus', range: '0 – 5 km', baseFee: 35, eta: '1-2 Days' },
  { id: 'zone_city', name: 'City Mid-Range', range: '5 – 12 km', baseFee: 50, eta: '2-3 Days' },
  { id: 'zone_outer', name: 'Outer City / Suburbs', range: '12 – 25 km', baseFee: 85, eta: '2-4 Days' },
  { id: 'zone_intercity', name: 'National / Courier', range: '> 25 km', baseFee: 70, eta: '3-5 Days' },
];

export default function CheckoutPage() {
  const {
    cart,
    updateCartQty,
    removeFromCart,
    clearCart,
    paymentMethod,
    setPaymentMethod,
    showToast,
    user,
    accessToken
  } = useApp();

  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedZone, setSelectedZone] = useState('zone_city');

  // Blank Card Details State (No Dummy Data)
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '',
    cardHolder: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '',
    expiry: '',
    cvv: '',
    saveCard: false
  });

  // Blank Address Details State (No Dummy Data)
  const [addressFormData, setAddressFormData] = useState({
    pincode: '',
    state: '',
    city: '',
    area: '',
    addressLine1: '',
    addressLine2: '',
    formatted_address: '',
    latitude: null,
    longitude: null,
    is_primary: false
  });
  const [addressErrors, setAddressErrors] = useState({});
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [calculatedDistanceKm, setCalculatedDistanceKm] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  // Backend Distance Calculation based on destination address/pincode/GPS
  const calculateBackendDistance = async ({ dest_lat, dest_lon, dest_pincode }) => {
    try {
      const distRes = await fetch('http://localhost:5000/api/hub/calculate-distance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dest_lat, dest_lon, dest_pincode })
      });
      const distData = await distRes.json();
      if (distData.success && distData.data) {
        setCalculatedDistanceKm(distData.data.distance_km);
        if (distData.data.recommended_zone) {
          setSelectedZone(distData.data.recommended_zone);
        }
      }
    } catch (e) {
      console.warn('Backend distance calculation error:', e);
    }
  };

  // Select an address and trigger backend distance calculation
  const applySelectedAddress = (addr) => {
    if (!addr) return;
    setSelectedAddressId(addr._id || addr.id);
    setAddressFormData({
      _id: addr._id || addr.id,
      pincode: addr.pincode || '',
      state: addr.state || '',
      city: addr.city || '',
      area: addr.area || '',
      addressLine1: addr.address || addr.address_line || '',
      addressLine2: addr.address_line && addr.address_line !== addr.address ? addr.address_line : '',
      formatted_address: addr.formatted_address || '',
      latitude: addr.latitude || null,
      longitude: addr.longitude || null,
      is_primary: Boolean(addr.is_primary || addr.is_default || addr.tag === 'primary')
    });
    setAddressErrors({});

    calculateBackendDistance({
      dest_lat: addr.latitude,
      dest_lon: addr.longitude,
      dest_pincode: addr.pincode
    });
  };

  // Set selected address as Primary address
  const handleSetPrimaryAddress = async (addrId, e) => {
    if (e) e.stopPropagation();
    try {
      const token = accessToken || getCookie('accessToken') || getCookie('token');
      if (!token) return;
      const res = await fetch(`http://localhost:5000/api/addresses/${addrId}/primary`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Set as Primary delivery address! 🌟', 'teal');
        setSavedAddresses(prev =>
          prev.map(a => {
            const isMatch = (a._id || a.id) === addrId;
            return {
              ...a,
              is_primary: isMatch,
              is_default: isMatch,
              tag: isMatch ? 'primary' : ''
            };
          })
        );
        setAddressFormData(prev => ({
          ...prev,
          is_primary: prev._id === addrId
        }));
      } else {
        showToast(data.message || 'Failed to update primary address', 'rose');
      }
    } catch (err) {
      showToast('Error updating primary address', 'rose');
    }
  };

  // TomTom GPS Live Geocoding & Distance Calculation from Central Shop Hub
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
          // 1. Reverse Geocode via TomTom API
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
              formatted_address: gpsFormatted,
              addressLine1: prev.addressLine1 || '',
              addressLine2: prev.addressLine2 || ''
            }));

            // 2. Calculate Distance from Central Shop Hub via backend
            calculateBackendDistance({
              dest_lat: latitude,
              dest_lon: longitude,
              dest_pincode: pin
            });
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

  const [upiId, setUpiId] = useState(user ? `${user.firstName?.toLowerCase() || 'user'}@upi` : '');
  const [isUpiVerified, setIsUpiVerified] = useState(false);
  const [isLoadingAddress, setIsLoadingAddress] = useState(Boolean(user));

  // Load saved addresses from database for logged in user
  useEffect(() => {
    if (!user) {
      setIsLoadingAddress(false);
      setIsAddingNewAddress(true);
      return;
    }
    const token = accessToken || getCookie('accessToken') || getCookie('token');
    if (token) {
      setIsLoadingAddress(true);
      fetch('http://localhost:5000/api/addresses', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data?.data && Array.isArray(data.data) && data.data.length > 0) {
            setSavedAddresses(data.data);
            const defaultAddr = data.data.find(a => a.is_primary || a.is_default) || data.data[0];
            applySelectedAddress(defaultAddr);
            setIsAddingNewAddress(false);
          } else {
            setSavedAddresses([]);
            setIsAddingNewAddress(true);
          }
        })
        .catch(() => {
          setIsAddingNewAddress(true);
        })
        .finally(() => {
          setIsLoadingAddress(false);
        });
    } else {
      setIsLoadingAddress(false);
      setIsAddingNewAddress(true);
    }
  }, [user, accessToken]);

  // Dynamic Price Calculations based on live cart items & distance matrix
  const subtotal = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (item.qty || 1)), 0);
  const origTotal = cart.reduce((sum, item) => sum + ((Number(item.origPrice || item.price) || 0) * (item.qty || 1)), 0);
  const totalItemsCount = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
  const savings = origTotal > subtotal ? origTotal - subtotal : 0;

  const currentZone = DELIVERY_ZONES.find(z => z.id === selectedZone) || DELIVERY_ZONES[1];
  // Delivery charges calculated strictly based on destination distance (only added on payment step 3)
  const deliveryFee = subtotal === 0 ? 0 : currentZone.baseFee;
  const finalTotal = subtotal > 0 ? (step === 3 ? subtotal + deliveryFee : subtotal) : 0;

  // Card Formatters
  const handleCardNumberChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardDetails(prev => ({ ...prev, cardNumber: formatted }));
  };

  const handleExpiryChange = (e) => {
    let val = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (val.length >= 2) {
      val = `${val.slice(0, 2)}/${val.slice(2)}`;
    }
    setCardDetails(prev => ({ ...prev, expiry: val }));
  };

  const handleCvvChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCardDetails(prev => ({ ...prev, cvv: val }));
  };

  const validateAddressForm = () => {
    let errors = {};
    if (!/^\d{6}$/.test(addressFormData.pincode)) errors.pincode = 'Valid 6-digit pincode required';
    if (!addressFormData.state.trim()) errors.state = 'State is required';
    if (!addressFormData.city.trim()) errors.city = 'City is required';
    if (!addressFormData.addressLine1.trim()) errors.addressLine1 = 'House No., Building Name is required';
    if (!addressFormData.addressLine2.trim()) errors.addressLine2 = 'Road name, Area, Colony is required';

    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save new address to database and select it
  const handleSaveNewAddress = async () => {
    if (!validateAddressForm()) {
      showToast('Please fill in all required address fields', 'orange');
      return false;
    }

    try {
      setIsSavingAddress(true);
      const token = accessToken || getCookie('accessToken') || getCookie('token');
      const isFirst = savedAddresses.length === 0;
      const geoPart = (addressFormData.longitude !== null && addressFormData.latitude !== null && addressFormData.longitude !== undefined && addressFormData.latitude !== undefined)
        ? ` (${Number(addressFormData.longitude).toFixed(4)}, ${Number(addressFormData.latitude).toFixed(4)})`
        : '';
      const formatted = addressFormData.formatted_address || `${addressFormData.area ? addressFormData.area.trim() + ', ' : ''}${addressFormData.city.trim()} - ${addressFormData.pincode.trim()}${geoPart}`;

      const payload = {
        pincode: addressFormData.pincode.trim(),
        state: addressFormData.state.trim(),
        city: addressFormData.city.trim(),
        area: addressFormData.area ? addressFormData.area.trim() : '',
        address: addressFormData.addressLine1.trim(),
        address_line: addressFormData.addressLine2 ? addressFormData.addressLine2.trim() : addressFormData.addressLine1.trim(),
        formatted_address: formatted,
        latitude: addressFormData.latitude ? Number(addressFormData.latitude) : undefined,
        longitude: addressFormData.longitude ? Number(addressFormData.longitude) : undefined,
        is_primary: isFirst,
        is_default: isFirst,
        tag: isFirst ? 'primary' : ''
      };

      if (token) {
        const res = await fetch('http://localhost:5000/api/addresses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok && data?.data) {
          showToast(isFirst ? '🌟 Primary address saved to your account!' : 'New address saved to your account!', 'teal');
          setSavedAddresses(prev => [data.data, ...prev]);
          applySelectedAddress(data.data);
          setIsAddingNewAddress(false);
          return true;
        }
      }

      // Guest / local selection fallback
      setIsAddingNewAddress(false);
      calculateBackendDistance({
        dest_lat: addressFormData.latitude,
        dest_lon: addressFormData.longitude,
        dest_pincode: addressFormData.pincode
      });
      return true;
    } catch (err) {
      showToast('Failed to save address', 'orange');
      return false;
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (isAddingNewAddress) {
      const saved = await handleSaveNewAddress();
      if (!saved) return;
    }

    if (!addressFormData.addressLine1 || !addressFormData.city || !addressFormData.pincode) {
      showToast('Please select or fill in a delivery address', 'orange');
      return;
    }

    setStep(3);
    showToast('Delivery address selected!', 'teal');
  };

  const handleVerifyUpi = () => {
    if (upiId.includes('@')) {
      setIsUpiVerified(true);
      showToast(`UPI ID <strong>Verified &middot; ${upiId}</strong>`, 'teal');
    } else {
      showToast('Please enter a valid UPI ID (e.g. yourname@upi)', 'orange');
    }
  };

  const handlePayNow = async () => {
    if (cart.length === 0) {
      showToast('Your shopping cart is empty! Please add books first.', 'orange');
      return;
    }

    if (paymentMethod === 'card') {
      if (!cardDetails.cardNumber || cardDetails.cardNumber.replace(/\s/g, '').length < 15) {
        showToast('Please enter a valid 16-digit Card Number', 'orange');
        return;
      }
      if (!cardDetails.expiry || cardDetails.expiry.length < 5) {
        showToast('Please enter valid Expiry MM/YY', 'orange');
        return;
      }
      if (!cardDetails.cvv || cardDetails.cvv.length < 3) {
        showToast('Please enter 3-digit CVV', 'orange');
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const token = accessToken || getCookie('accessToken') || getCookie('token');
      
      const payload = {
        items: cart.map(c => ({
          book_id: c._id || c.id,
          price: c.price,
          qty: c.qty || 1
        })),
        total_amount: subtotal + deliveryFee,
        payment_method: paymentMethod.toUpperCase(),
        buyer_id: user?._id || user?.id
      };

      const res = await fetch('http://localhost:5000/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to place order');
      }

      const createdOrder = data?.data?.order;
      const orderNumber = createdOrder?.order_number || `ORD-${Math.floor(10000 + Math.random() * 90000)}`;

      // Save latest order info for tracking
      localStorage.setItem('findbooks_last_order', JSON.stringify({
        order_number: orderNumber,
        total_amount: subtotal + deliveryFee,
        payment_method: paymentMethod.toUpperCase(),
        items: cart,
        address: `${addressFormData.addressLine1}, ${addressFormData.addressLine2 ? addressFormData.addressLine2 + ', ' : ''}${addressFormData.city}, ${addressFormData.state} - ${addressFormData.pincode}`,
        createdAt: new Date().toISOString()
      }));

      // ONLY empty cart when order successfully creates
      clearCart();
      showToast(`Order <strong>#${orderNumber}</strong> placed successfully! 🚚`, 'teal');
      navigate(`/order/${orderNumber}/tracking`);
    } catch (err) {
      showToast(err.message || 'Failed to place order. Please try again.', 'rose');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingAddress) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0">
        <Header />
        <CheckoutPageSkeleton />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <button onClick={() => navigate('/books')} className="hover:text-slate-900 cursor-pointer">Books</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Checkout</span>
        </div>
      </div>

      {/* Stepper Bar */}
      <div className="bg-slate-100 border-b border-slate-200 py-3 px-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between text-xs font-bold">

          <button
            onClick={() => setStep(1)}
            className={`flex items-center gap-2 transition cursor-pointer ${step >= 1 ? 'text-[#0B444C]' : 'text-slate-400'}`}
          >
            <span className={`w-5 h-5 rounded-full text-white flex items-center justify-center text-[10px] ${step > 1 ? 'bg-emerald-600' : 'bg-[#0B444C]'}`}>
              {step > 1 ? '✓' : '1'}
            </span>
            <span className={step === 1 ? "underline font-extrabold" : "hover:text-slate-900"}>Cart</span>
          </button>

          <div className={`h-0.5 flex-1 mx-3 ${step > 1 ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>

          <button
            onClick={() => { if (cart.length > 0) setStep(2); }}
            className={`flex items-center gap-2 transition cursor-pointer ${step >= 2 ? 'text-[#0B444C]' : 'text-slate-400'}`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step > 2 ? 'bg-emerald-600 text-white' : (step === 2 ? 'bg-[#0B444C] text-white' : 'bg-slate-200 text-slate-500')}`}>
              {step > 2 ? '✓' : '2'}
            </span>
            <span className={step === 2 ? "underline font-extrabold" : "hover:text-slate-900"}>Address</span>
          </button>

          <div className={`h-0.5 flex-1 mx-3 ${step > 2 ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>

          <button
            onClick={() => { if (validateAddressForm()) setStep(3); }}
            className={`flex items-center gap-2 transition cursor-pointer ${step >= 3 ? 'text-[#0B444C]' : 'text-slate-400'}`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 3 ? 'bg-[#0B444C] text-white' : 'bg-slate-200 text-slate-500'}`}>
              3
            </span>
            <span className={step === 3 ? "underline font-extrabold" : "hover:text-slate-900"}>Payment</span>
          </button>

          <div className="h-0.5 flex-1 bg-slate-300 mx-3"></div>

          <div className="flex items-center gap-2 text-slate-400">
            <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-[10px]">4</span>
            <span>Confirmation</span>
          </div>

        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Column: Cart / Address / Payment Forms (7 cols) */}
        <div className="lg:col-span-7 space-y-6">

          {/* STEP 1: SHOPPING CART */}
          {step === 1 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-lg text-[#0B393E]">
                  Shopping Cart ({cart.length} {cart.length === 1 ? 'Item' : 'Items'})
                </h2>
                {cart.length > 0 && (
                  <button
                    onClick={() => {
                      clearCart();
                      showToast('Cleared all items from cart', 'orange');
                    }}
                    className="text-xs text-rose-600 hover:text-rose-700 font-bold transition cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear Cart
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                    <ShoppingBag className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-800">Your shopping cart is empty</h3>
                    <p className="text-xs text-slate-500">Explore verified books and second-hand editions to get started.</p>
                  </div>
                  <button
                    onClick={() => navigate('/books')}
                    className="px-6 py-2.5 bg-[#0B444C] hover:bg-[#08343A] text-white text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Browse Books &rarr;
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {cart.map((item, idx) => (
                    <div
                      key={item._id || item.id || idx}
                      className={`flex items-start gap-4 ${idx > 0 ? 'pt-6 border-t border-slate-100' : ''}`}
                    >
                      {/* Book Cover Image Tag */}
                      <div className="w-16 h-22 sm:w-20 sm:h-26 bg-slate-100 rounded-lg overflow-hidden border border-slate-200 shrink-0 flex items-center justify-center p-1 shadow-xs">
                        {item.image_front_url || item.image ? (
                          <img
                            src={item.image_front_url || item.image}
                            alt={item.title || 'Book cover'}
                            className="w-full h-full object-contain rounded"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              if (e.target.parentElement) {
                                e.target.parentElement.classList.add('bg-[#0B393E]', 'text-white', 'p-1', 'text-[10px]', 'font-bold');
                                e.target.parentElement.innerText = (item.title || 'Book').slice(0, 12);
                              }
                            }}
                          />
                        ) : (
                          <div className="w-full h-full bg-[#0B393E] text-white p-1 text-[10px] font-bold flex items-center justify-center text-center rounded">
                            {(item.title || 'Book').slice(0, 12)}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-base text-slate-900 truncate">{item.title}</h4>
                          <button
                            onClick={() => removeFromCart(item._id || item.id)}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded-lg transition cursor-pointer shrink-0"
                            title="Remove from Cart"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Omit seller info if book is new; only show for reseller editions */}
                        {(item.book_type || 'reseller').toLowerCase() !== 'new' && (
                          <p className="text-xs text-slate-500 mt-0.5">
                            Seller: {item.seller && item.seller !== 'Verified Seller' ? item.seller : 'Student Reseller'}
                          </p>
                        )}

                        <div className="mt-3 flex items-center gap-4 flex-wrap">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                            (item.book_type || 'reseller').toLowerCase() === 'new'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {(item.book_type || 'reseller').toLowerCase() === 'new' ? 'new' : 'resell'}
                          </span>

                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <span className="font-medium">Qty:</span>
                            <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                              <button
                                onClick={() => updateCartQty(item._id || item.id, (item.qty || 1) - 1)}
                                className="px-2.5 py-1 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                              >
                                {item.qty === 1 ? <Trash2 className="w-3 h-3 text-rose-500" /> : <Minus className="w-3 h-3" />}
                              </button>
                              <span className="px-3 font-bold text-slate-900 text-xs">{item.qty || 1}</span>
                              <button
                                onClick={() => updateCartQty(item._id || item.id, (item.qty || 1) + 1)}
                                className="px-2.5 py-1 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-black text-lg text-slate-900">₹{(item.price || 0) * (item.qty || 1)}</div>
                        {item.origPrice > item.price && (
                          <div className="text-slate-400 line-through text-xs font-semibold">₹{item.origPrice * (item.qty || 1)}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: DELIVERY ADDRESS */}
          {step === 2 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-3">
                <div>
                  <h2 className="font-extrabold text-lg text-[#0B393E]">Delivery Address</h2>
                  <p className="text-xs text-slate-500">
                    {savedAddresses.length > 0 && !isAddingNewAddress
                      ? 'Select an address for doorstep delivery or add a new one'
                      : 'Provide destination address for doorstep delivery'}
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                  {/* If user has saved addresses and not currently adding a new one, show Add New Address button */}
                  {savedAddresses.length > 0 && !isAddingNewAddress ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingNewAddress(true);
                        setAddressFormData({
                          pincode: '',
                          state: '',
                          city: '',
                          area: '',
                          addressLine1: '',
                          addressLine2: '',
                          formatted_address: '',
                          latitude: null,
                          longitude: null,
                          is_primary: false
                        });
                        setAddressErrors({});
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#0B444C] text-white hover:bg-[#08343A] px-3.5 py-1.5 rounded-xl transition cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add New Address
                    </button>
                  ) : (
                    /* GPS Detection Button */
                    <button
                      type="button"
                      onClick={handleDetectGps}
                      disabled={isDetectingGps}
                      className="inline-flex items-center gap-1.5 text-xs font-bold bg-teal-50 text-[#0B444C] border border-teal-200/90 hover:bg-teal-100 px-3.5 py-1.5 rounded-xl transition cursor-pointer disabled:opacity-50 shadow-xs"
                    >
                      <Truck className="w-3.5 h-3.5 text-teal-600 animate-bounce" />
                      {isDetectingGps ? 'Detecting GPS...' : '📍 Use Current Location (GPS)'}
                    </button>
                  )}

                  {/* Cancel button if adding new address and saved addresses exist */}
                  {isAddingNewAddress && savedAddresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingNewAddress(false);
                        const current = savedAddresses.find(a => (a._id || a.id) === selectedAddressId) || savedAddresses[0];
                        applySelectedAddress(current);
                      }}
                      className="text-xs text-slate-600 hover:text-slate-900 font-bold border border-slate-200 hover:border-slate-300 px-3 py-1.5 rounded-xl transition cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    onClick={() => setStep(1)}
                    className="text-xs text-slate-500 hover:text-slate-900 font-bold flex items-center gap-1 transition cursor-pointer px-2 py-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Cart
                  </button>
                </div>
              </div>

              {/* VIEW 1: USER HAS SAVED ADDRESSES */}
              {savedAddresses.length > 0 && !isAddingNewAddress ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Saved Addresses ({savedAddresses.length})
                    </span>
                    <span className="text-[11px] text-teal-700 font-semibold flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5" />
                      Delivery distance calculated automatically by Shop Hub
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {savedAddresses.map((addr) => {
                      const addrId = addr._id || addr.id;
                      const isSelected = selectedAddressId === addrId;
                      const isPrimary = Boolean(addr.is_primary || addr.is_default || addr.tag === 'primary');

                      return (
                        <div
                          key={addrId}
                          onClick={() => applySelectedAddress(addr)}
                          className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between gap-3 relative ${
                            isSelected
                              ? 'border-[#0B444C] bg-[#0B444C]/5 ring-1 ring-[#0B444C] shadow-xs'
                              : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${isSelected ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                                {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                              </div>
                              <span className="text-xs font-extrabold text-slate-900">
                                {isPrimary ? 'Primary Address' : 'Delivery Address'}
                              </span>
                              {isPrimary && (
                                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#0B444C] text-white shadow-2xs tracking-wider">
                                  PRIMARY
                                </span>
                              )}
                            </div>

                            {/* Option to switch Primary address to this one */}
                            {!isPrimary && (
                              <button
                                type="button"
                                onClick={(e) => handleSetPrimaryAddress(addrId, e)}
                                className="text-[11px] font-bold text-slate-500 hover:text-[#0B444C] transition cursor-pointer hover:underline px-2 py-0.5 rounded hover:bg-slate-100"
                              >
                                Set as Primary
                              </button>
                            )}
                          </div>

                          <div className="text-xs space-y-1">
                            <p className="font-bold text-slate-800 line-clamp-2">
                              {addr.address || addr.address_line}
                            </p>
                            {addr.address_line && addr.address && addr.address_line !== addr.address && (
                              <p className="text-slate-600 text-[11px] truncate">
                                {addr.address_line}
                              </p>
                            )}
                            <p className="text-slate-600 text-[11px]">
                              {[addr.area, addr.city, addr.state].filter(Boolean).join(', ')} &ndash; <span className="font-bold text-slate-800">{addr.pincode}</span>
                            </p>
                          </div>

                          {isSelected && calculatedDistanceKm && (
                            <div className="pt-2 border-t border-teal-200/50 flex items-center justify-between text-[11px] text-teal-800 font-bold">
                              <span className="flex items-center gap-1">
                                <Truck className="w-3.5 h-3.5 text-teal-600" />
                                Hub Distance: ~{calculatedDistanceKm} km
                              </span>
                              <span className="text-[10px] bg-teal-100/80 px-2 py-0.5 rounded-full text-teal-900">
                                {currentZone.name}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Add New Address Card in Grid */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingNewAddress(true);
                        setAddressFormData({
                          pincode: '',
                          state: '',
                          city: '',
                          area: '',
                          addressLine1: '',
                          addressLine2: '',
                          formatted_address: '',
                          latitude: null,
                          longitude: null,
                          is_primary: false
                        });
                        setAddressErrors({});
                      }}
                      className="p-4 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#0B444C] hover:bg-slate-50 transition cursor-pointer flex flex-col items-center justify-center gap-2 min-h-[140px] text-slate-600 hover:text-[#0B444C]"
                    >
                      <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-[#0B444C]">
                        <Plus className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-extrabold">+ Add New Address</span>
                      <span className="text-[10px] text-slate-400">Save a new location for delivery</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* VIEW 2: FORM FOR NEW ADDRESS OR USER HAS NO SAVED ADDRESSES */
                <div className="space-y-5">
                  {/* Banner when adding new address with saved ones existing */}
                  {savedAddresses.length > 0 && (
                    <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <div className="text-xs">
                        <span className="font-extrabold text-slate-900">Adding a New Delivery Address</span>
                        <p className="text-[11px] text-slate-500">Fill in details below or auto-detect with GPS</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingNewAddress(false);
                          const current = savedAddresses.find(a => (a._id || a.id) === selectedAddressId) || savedAddresses[0];
                          applySelectedAddress(current);
                        }}
                        className="text-xs font-bold text-[#0B444C] hover:underline cursor-pointer"
                      >
                        &larr; Choose from Saved Addresses
                      </button>
                    </div>
                  )}

                  {/* Banner when user has NO saved addresses */}
                  {savedAddresses.length === 0 && (
                    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
                      <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">No saved addresses found</p>
                        <p className="text-amber-800 text-[11px]">Enter your delivery address below or click &quot;Use Current Location (GPS)&quot; to autofill. (This first address will be set as your Primary Address)</p>
                      </div>
                    </div>
                  )}


                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Pincode *</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={addressFormData.pincode}
                          onChange={(e) => {
                            const pin = e.target.value.replace(/\D/g, '').slice(0, 6);
                            setAddressFormData(prev => ({ ...prev, pincode: pin }));
                            if (pin.length === 6) {
                              calculateBackendDistance({ dest_pincode: pin });
                            }
                          }}
                          className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.pincode ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                          placeholder="e.g. 380009"
                        />
                        {addressErrors.pincode && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.pincode}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Area *</label>
                        <input
                          type="text"
                          value={addressFormData.area}
                          onChange={(e) => setAddressFormData(prev => ({ ...prev, area: e.target.value }))}
                          className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C]"
                          placeholder="e.g. Navrangpura"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">City *</label>
                        <input
                          type="text"
                          value={addressFormData.city}
                          onChange={(e) => setAddressFormData(prev => ({ ...prev, city: e.target.value }))}
                          className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.city ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                          placeholder="e.g. Ahmedabad"
                        />
                        {addressErrors.city && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.city}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">State *</label>
                        <input
                          type="text"
                          value={addressFormData.state}
                          onChange={(e) => setAddressFormData(prev => ({ ...prev, state: e.target.value }))}
                          className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.state ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                          placeholder="e.g. Gujarat"
                        />
                        {addressErrors.state && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.state}</p>}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">House No., Flat, Building Name *</label>
                        <input
                          type="text"
                          value={addressFormData.addressLine1}
                          onChange={(e) => setAddressFormData(prev => ({ ...prev, addressLine1: e.target.value }))}
                          className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.addressLine1 ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                          placeholder="e.g. Flat 104, Green Heights"
                        />
                        {addressErrors.addressLine1 && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.addressLine1}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Road name, Area, Colony, Landmark *</label>
                        <input
                          type="text"
                          value={addressFormData.addressLine2}
                          onChange={(e) => setAddressFormData(prev => ({ ...prev, addressLine2: e.target.value }))}
                          className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.addressLine2 ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                          placeholder="e.g. Near City Center Metro"
                        />
                        {addressErrors.addressLine2 && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.addressLine2}</p>}
                      </div>
                    </div>

                    {/* Auto-Calculated Distance Info (No manual radius selector!) */}
                    {calculatedDistanceKm && (
                      <div className="bg-teal-50/70 border border-teal-200/90 rounded-xl p-3 flex items-center justify-between text-xs text-teal-900">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-teal-700 shrink-0" />
                          <span>
                            Delivery Distance: <strong>~{calculatedDistanceKm} km</strong> from Shop Hub &middot; Zone: {currentZone.name}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                          Auto-Calculated by Backend
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                      {savedAddresses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingNewAddress(false);
                            const current = savedAddresses.find(a => (a._id || a.id) === selectedAddressId) || savedAddresses[0];
                            applySelectedAddress(current);
                          }}
                          className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold transition cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isSavingAddress}
                        onClick={async () => {
                          const success = await handleSaveNewAddress();
                          if (success) {
                            showToast('Address saved successfully!', 'teal');
                          }
                        }}
                        className="px-5 py-2.5 bg-[#0B444C] hover:bg-[#08343A] text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 shadow-xs disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        {isSavingAddress ? 'Saving Address...' : 'Save & Select Address'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: PAYMENT METHOD */}
          {step === 3 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-extrabold text-base text-[#0B393E]">Choose Payment Method</h2>
                  <p className="text-xs text-slate-500">All transactions are encrypted with 256-bit SSL</p>
                </div>
                <button
                  onClick={() => setStep(2)}
                  className="text-xs text-slate-500 hover:text-slate-900 font-bold flex items-center gap-1 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Address
                </button>
              </div>

              {/* Selected Delivery Address Summary */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#0B444C]" />
                    <span className="text-xs font-black uppercase text-[#0B444C]">
                      Delivering to:
                    </span>
                    {addressFormData.is_primary && (
                      <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#0B444C] text-white shadow-2xs tracking-wider">
                        PRIMARY
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    {addressFormData.addressLine1}{addressFormData.addressLine2 ? `, ${addressFormData.addressLine2}` : ''}, {addressFormData.city}, {addressFormData.state} &ndash; {addressFormData.pincode}
                  </p>
                  {calculatedDistanceKm ? (
                    <p className="text-[11px] text-teal-700 font-semibold">
                      🚚 Distance: ~{calculatedDistanceKm} km from Hub &middot; Zone: {currentZone.name}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      🚚 Delivery Radius: {currentZone.range} ({currentZone.eta})
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:border-[#0B444C] text-[#0B444C] rounded-xl text-xs font-bold transition cursor-pointer self-start sm:self-auto shrink-0 shadow-2xs hover:bg-slate-50"
                >
                  Change Address
                </button>
              </div>

              <div className="space-y-3.5">

                {/* Option 1: Credit / Debit Card */}
                <div
                  onClick={() => setPaymentMethod('card')}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer space-y-4 ${paymentMethod === 'card' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-xs' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'card' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                        {paymentMethod === 'card' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">Credit / Debit Card</span>
                          <span className="bg-sky-100 text-sky-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded">FAST PAY</span>
                        </div>
                        <p className="text-xs text-slate-500">Visa, MasterCard, RuPay, Maestro</p>
                      </div>
                    </div>
                  </div>

                  {paymentMethod === 'card' && (
                    <div className="pt-3 border-t border-slate-200/80 space-y-3.5 bg-white p-4 rounded-xl border border-slate-200 shadow-xs" onClick={(e) => e.stopPropagation()}>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                          <span>Card Number *</span>
                          <span className="text-[10px] text-slate-400 font-mono">16-Digit Number</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={cardDetails.cardNumber}
                            onChange={handleCardNumberChange}
                            placeholder="e.g. 4532 0000 0000 0000"
                            maxLength={19}
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono text-slate-900 focus:outline-hidden focus:border-[#0B444C] focus:bg-white"
                          />
                          <CreditCard className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Cardholder Name *</label>
                        <input
                          type="text"
                          value={cardDetails.cardHolder}
                          onChange={(e) => setCardDetails({ ...cardDetails, cardHolder: e.target.value })}
                          placeholder="Name as printed on card"
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 focus:outline-hidden focus:border-[#0B444C] focus:bg-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700">Valid Thru (MM/YY) *</label>
                          <input
                            type="text"
                            value={cardDetails.expiry}
                            onChange={handleExpiryChange}
                            placeholder="MM/YY"
                            maxLength={5}
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono text-slate-900 text-center focus:outline-hidden focus:border-[#0B444C] focus:bg-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                            <span>CVV / CVC *</span>
                            <span className="text-[10px] text-slate-400">3 digits</span>
                          </label>
                          <div className="relative">
                            <input
                              type="password"
                              value={cardDetails.cvv}
                              onChange={handleCvvChange}
                              placeholder="•••"
                              maxLength={4}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono text-slate-900 text-center focus:outline-hidden focus:border-[#0B444C] focus:bg-white"
                            />
                            <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
                          </div>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 pt-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cardDetails.saveCard}
                          onChange={(e) => setCardDetails({ ...cardDetails, saveCard: e.target.checked })}
                          className="rounded-sm border-slate-300 text-[#0B444C] focus:ring-[#0B444C] accent-[#0B444C]"
                        />
                        <span className="text-xs text-slate-600 font-medium">Save card securely for 1-click checkout next time</span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Option 2: UPI */}
                <div
                  onClick={() => setPaymentMethod('upi')}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer space-y-3 ${paymentMethod === 'upi' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-xs' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'upi' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                        {paymentMethod === 'upi' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">UPI (Google Pay, PhonePe, Paytm)</span>
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded">INSTANT</span>
                        </div>
                        <p className="text-xs text-slate-500">Pay directly from your linked bank account</p>
                      </div>
                    </div>
                  </div>

                  {paymentMethod === 'upi' && (
                    <div className="pt-3 border-t border-slate-200/60 space-y-2" onClick={(e) => e.stopPropagation()}>
                      <label className="text-xs font-bold text-slate-700">Enter UPI ID (VPA)</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono focus:outline-hidden focus:border-[#0B444C]"
                          placeholder="e.g. mobile@upi"
                        />
                        <button
                          onClick={handleVerifyUpi}
                          className="px-4 py-2 bg-[#0B444C] text-white text-xs font-bold rounded-xl hover:bg-[#08343A] transition cursor-pointer"
                        >
                          Verify
                        </button>
                      </div>

                      {isUpiVerified && (
                        <p className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Verified &middot; {upiId}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Option 3: Cash on Delivery */}
                <div
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer ${paymentMethod === 'cod' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-xs' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'cod' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                        {paymentMethod === 'cod' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">Cash on Delivery (COD)</span>
                          <span className="bg-amber-100 text-amber-900 text-[10px] font-extrabold px-1.5 py-0.5 rounded">PAY AT DOORSTEP</span>
                        </div>
                        <p className="text-xs text-slate-500">Pay cash directly to courier partner at delivery</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-600">No Extra Charge</span>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* Right Column: Order Summary (5 cols) */}
        <div className="lg:col-span-5 space-y-6">

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-lg space-y-6 sticky top-24">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-extrabold text-base text-[#0B393E]">
                Order Summary ({totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'})
              </h2>
              {step > 1 && (
                <button
                  onClick={() => setStep(1)}
                  className="text-xs text-[#0B444C] hover:underline font-bold transition cursor-pointer"
                >
                  Edit Cart
                </button>
              )}
            </div>

            {/* Cart Items List in Sidebar */}
            {step > 1 && (
              <div className="space-y-3.5 border-b border-slate-100 pb-4 max-h-56 overflow-y-auto">
                {cart.map((item, idx) => (
                  <div key={item._id || item.id || idx} className="flex items-center justify-between text-xs gap-3">
                    <div className="w-9 h-11 bg-slate-100 rounded-md overflow-hidden border border-slate-200 shrink-0 flex items-center justify-center p-0.5">
                      {item.image_front_url || item.image ? (
                        <img
                          src={item.image_front_url || item.image}
                          alt={item.title || 'Book cover'}
                          className="w-full h-full object-contain rounded-xs"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            if (e.target.parentElement) {
                              e.target.parentElement.classList.add('bg-[#0B393E]', 'text-white', 'text-[8px]', 'font-bold');
                              e.target.parentElement.innerText = (item.title || 'Book').slice(0, 8);
                            }
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-[#0B393E] text-white text-[8px] font-bold flex items-center justify-center text-center">
                          {(item.title || 'Book').slice(0, 8)}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 truncate">{item.title}</h4>
                      <p className="text-slate-500 text-[11px]">
                        Qty {item.qty || 1}
                        {(item.book_type || 'reseller').toLowerCase() !== 'new' && item.seller && item.seller !== 'Verified Seller' ? ` · ${item.seller}` : ''}
                      </p>
                    </div>
                    <div className="text-right font-bold shrink-0">
                      <div>₹{(item.price || 0) * (item.qty || 1)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Price Breakdown */}
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal</span>
                <span className="font-bold text-slate-900">₹{subtotal}</span>
              </div>

              {/* Delivery fee is ONLY shown on Payment tab (step 3) based on destination distance */}
              {step === 3 ? (
                <div className="flex justify-between text-slate-600">
                  <span>Delivery ({calculatedDistanceKm ? `${calculatedDistanceKm} km` : currentZone.range})</span>
                  <span className="font-bold text-slate-900">₹{deliveryFee}</span>
                </div>
              ) : (
                <div className="flex justify-between text-slate-400 italic text-[11px]">
                  <span>Delivery Charges</span>
                  <span>Calculated at payment</span>
                </div>
              )}

              {savings > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Total Discount</span>
                  <span>-₹{savings}</span>
                </div>
              )}

              <div className="flex justify-between text-base font-black text-slate-900 pt-3 border-t border-slate-100">
                <span>Total Payable</span>
                <span className="text-[#0B393E] text-xl">
                  ₹{step === 3 ? (subtotal + deliveryFee) : subtotal}
                </span>
              </div>
            </div>

            {/* Return Policy Notice */}
            <div className="p-3 bg-amber-50/90 border border-amber-200/90 rounded-xl text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <span>🛡️</span>
                <span>Return Policy Notice</span>
              </div>
              <p className="text-amber-800 text-[11px] leading-relaxed">
                {cart.some(it => (it.book_type || it.type || '').toLowerCase() === 'reseller' || (it.book_type || it.type || '').toLowerCase() === 'resell') ? (
                  <span><strong>Resell Books:</strong> Final Sale &mdash; No return policy applies to pre-owned books. Brand new books have a 7-day return guarantee.</span>
                ) : (
                  <span><strong>Brand New Books:</strong> Covered by FINDBOOKS 7-Day Replacement / Return Guarantee.</span>
                )}
              </p>
            </div>

            {/* Stepper Forward Buttons */}
            {step === 1 && (
              <button
                disabled={cart.length === 0}
                onClick={() => setStep(2)}
                className="w-full py-4 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-lg transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Proceed to Address ({totalItemsCount} items) &rarr;
              </button>
            )}

            {step === 2 && (
              <button
                onClick={handleProceedToPayment}
                className="w-full py-4 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-lg transition cursor-pointer"
              >
                Proceed to Payment &rarr;
              </button>
            )}

            {step === 3 && (
              <button
                disabled={isSubmitting || cart.length === 0}
                onClick={handlePayNow}
                className="w-full py-4 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-lg transition cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Processing Order...' : `Pay ₹${finalTotal} via ${paymentMethod.toUpperCase()} →`}
              </button>
            )}

          </div>

        </div>

      </main>

      {/* Sticky Mobile Pay Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-3 z-40 lg:hidden shadow-2xl">
        {step === 1 && (
          <button
            disabled={cart.length === 0}
            onClick={() => setStep(2)}
            className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition disabled:opacity-50"
          >
            Proceed to Address &rarr;
          </button>
        )}
        {step === 2 && (
          <button onClick={handleProceedToPayment} className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition">
            Proceed to Payment &rarr;
          </button>
        )}
        {step === 3 && (
          <button disabled={isSubmitting || cart.length === 0} onClick={handlePayNow} className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition disabled:opacity-50">
            {isSubmitting ? 'Processing...' : `Pay ₹${finalTotal} via ${paymentMethod.toUpperCase()} →`}
          </button>
        )}
      </div>

      <Footer />
    </div>
  );
}
