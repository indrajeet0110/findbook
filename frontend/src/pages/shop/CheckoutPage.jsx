import React, { useState, useEffect } from 'react';
import { useApp, getCookie } from '../../context/AppContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import {
  Check, ShieldCheck, Tag, CreditCard, Smartphone, Building2,
  CircleDollarSign, Truck, Plus, Minus, Trash2, ArrowLeft,
  Lock, ShoppingBag, AlertCircle, MapPin, Edit3
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CheckoutPageSkeleton } from '../../components/skeletons';
import { clientCache } from '../../utils/cache';
import AddressAutocomplete from '../../components/AddressAutocomplete';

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
    accessToken,
    refreshSession,
    vite_back_url,
    authFetch
  } = useApp();

  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deliveryFee, setDeliveryFee] = useState(35);
  const [deliveryEta, setDeliveryEta] = useState('1-2 Days');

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
    state: 'Gujarat',
    city: 'Ahmedabad',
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
  const [isLocationGpsEnabled, setIsLocationGpsEnabled] = useState(false);
  const [calculatedDistanceKm, setCalculatedDistanceKm] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [showManualFieldsPopup, setShowManualFieldsPopup] = useState(false);

  // Backend Distance Calculation based on TomTom Routing API from destination address/pincode/GPS
  const calculateBackendDistance = async ({ dest_lat, dest_lon, dest_pincode }) => {
    try {
      const distRes = await fetch(`${vite_back_url}/api/hub/calculate-distance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dest_lat, dest_lon, dest_pincode })
      });
      const distData = await distRes.json();
      if (distData.success && distData.data) {
        setCalculatedDistanceKm(distData.data.distance_km);
        if (distData.data.delivery_fee !== undefined) {
          setDeliveryFee(distData.data.delivery_fee);
        }
        if (distData.data.eta) {
          setDeliveryEta(distData.data.eta);
        }
      }
    } catch (e) {
      console.warn('TomTom route distance calculation error:', e);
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
      const res = await authFetch(`${vite_back_url}/api/addresses/${addrId}/primary`, {
        method: 'PUT'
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
            console.warn('Direct TomTom error in checkout:', ttErr);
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
              console.warn('Direct Nominatim error in checkout:', nomErr);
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
            } catch (e) {
              console.warn('Backend geocode error in checkout:', e);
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
              formatted_address: gpsFormatted,
              addressLine1: prev.addressLine1 || '',
              addressLine2: prev.addressLine2 || ''
            }));

            // Calculate Distance from Central Shop Hub via backend
            calculateBackendDistance({
              dest_lat: latitude,
              dest_lon: longitude,
              dest_pincode: pin
            });
            showToast('📍 Live GPS location detected via TomTom!', 'teal');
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
    if (user) {
      setIsLoadingAddress(true);
      authFetch(`${vite_back_url}/api/addresses`)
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

  // Ensure a default payment method is always pre-selected upon checkout load
  useEffect(() => {
    if (!paymentMethod) {
      setPaymentMethod('razorpay');
    }
  }, [paymentMethod, setPaymentMethod]);

  // Dynamic Price Calculations based on live cart items & TomTom driving distance
  const subtotal = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (item.qty || 1)), 0);
  const origTotal = cart.reduce((sum, item) => sum + ((Number(item.origPrice || item.price) || 0) * (item.qty || 1)), 0);
  const totalItemsCount = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
  const savings = origTotal > subtotal ? origTotal - subtotal : 0;

  // Delivery charges calculated strictly based on TomTom driving distance (only added on payment step 3)
  const currentDeliveryFee = subtotal === 0 ? 0 : (calculatedDistanceKm !== null ? Math.max(30, Math.round(35 + Math.max(0, calculatedDistanceKm - 3) * 4)) : deliveryFee);
  const finalTotal = subtotal > 0 ? (step === 3 ? subtotal + currentDeliveryFee : subtotal) : 0;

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
      const formatted = `${[addressFormData.area?.trim(), addressFormData.city?.trim(), addressFormData.state?.trim()].filter(Boolean).join(', ')}${addressFormData.pincode ? ' - ' + addressFormData.pincode.trim() : ''}${geoPart}`;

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

      const res = await authFetch(`${vite_back_url}/api/addresses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data?.data) {
        showToast('Delivery address saved to your account! 🌟', 'teal');
        setSavedAddresses([data.data]);
        applySelectedAddress(data.data);
        setIsAddingNewAddress(false);
        return true;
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

  // Helper to dynamically load Razorpay checkout.js script
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayNow = async () => {
    if (cart.length === 0) {
      showToast('Your shopping cart is empty! Please add books first.', 'orange');
      return;
    }

    if (!addressFormData.addressLine1 || !addressFormData.city || !addressFormData.pincode) {
      showToast('Please provide a valid delivery address.', 'orange');
      setStep(2);
      return;
    }

    setIsSubmitting(true);

    // OPTION 1: CASH ON DELIVERY (COD)
    if (paymentMethod === 'cod') {
      try {
        const payload = {
          items: cart.map(c => ({
            book_id: c._id || c.id,
            price: c.price,
            qty: c.qty || 1
          })),
          delivery_address_id: selectedAddressId || addressFormData._id || null,
          total_amount: subtotal + currentDeliveryFee,
          payment_method: 'COD',
          buyer_id: user?._id || user?.id
        };

        const res = await authFetch(`${vite_back_url}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to place COD order');
        }

        const createdOrder = data?.data?.order;
        const orderNumber = createdOrder?.order_number || `ORD-${Math.floor(10000 + Math.random() * 90000)}`;

        localStorage.setItem('findbooks_last_order', JSON.stringify({
          order_number: orderNumber,
          total_amount: subtotal + currentDeliveryFee,
          payment_method: 'COD',
          items: cart,
          address: `${addressFormData.addressLine1}, ${addressFormData.addressLine2 ? addressFormData.addressLine2 + ', ' : ''}${addressFormData.city}, ${addressFormData.state} - ${addressFormData.pincode}`,
          createdAt: new Date().toISOString()
        }));

        clientCache.invalidate('books');
        clearCart();
        showToast(`Order <strong>#${orderNumber}</strong> placed successfully via Cash on Delivery! 🚚`, 'teal');
        navigate(`/order/${orderNumber}/tracking`);
      } catch (err) {
        showToast(err.message || 'Failed to place COD order. Please try again.', 'rose');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // OPTION 2: RAZORPAY ONLINE PAYMENT (UPI, Cards, NetBanking, Wallets)
    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded || !window.Razorpay) {
        showToast('Razorpay payment gateway script could not load. Please disable ad-blockers or check your connection.', 'rose');
        setIsSubmitting(false);
        return;
      }

      const payableTotal = subtotal + currentDeliveryFee;

      // 1. Create order on backend
      const rzpOrderRes = await authFetch(`${vite_back_url}/api/orders/razorpay/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: payableTotal })
      });

      const rzpOrderData = await rzpOrderRes.json();
      if (!rzpOrderRes.ok || !rzpOrderData.success) {
        throw new Error(rzpOrderData.message || 'Could not initiate Razorpay payment session');
      }

      const activeRazorpayKey = rzpOrderData.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_SjHTjX5NoJEx9v';

      const options = {
        key: activeRazorpayKey,
        amount: rzpOrderData.amount || Math.round(payableTotal * 100),
        currency: rzpOrderData.currency || 'INR',
        name: 'FINDBOOKS Marketplace',
        description: `Order for ${totalItemsCount} book(s) - ₹${payableTotal}`,
        image: 'https://cdn-icons-png.flaticon.com/512/3389/3389081.png',
        handler: async (response) => {
          try {
            showToast('Verifying online payment with Razorpay...', 'teal');

            // 2. Verify signature & record order in database
            const verifyRes = await authFetch(`${vite_back_url}/api/orders/razorpay/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response?.razorpay_order_id || rzpOrderData.order_id || '',
                razorpay_payment_id: response?.razorpay_payment_id || `pay_${Date.now()}`,
                razorpay_signature: response?.razorpay_signature || '',
                items: cart.map(c => ({
                  book_id: c._id || c.id,
                  price: c.price,
                  qty: c.qty || 1
                })),
                delivery_address_id: selectedAddressId || addressFormData._id || null,
                total_amount: payableTotal,
                buyer_id: user?._id || user?.id
              })
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              throw new Error(verifyData.message || 'Payment verification failed');
            }

            const createdOrder = verifyData?.data?.order;
            const orderNumber = createdOrder?.order_number || `ORD-${Math.floor(10000 + Math.random() * 90000)}`;

            localStorage.setItem('findbooks_last_order', JSON.stringify({
              order_number: orderNumber,
              total_amount: payableTotal,
              payment_method: 'RAZORPAY',
              payment_id: response?.razorpay_payment_id || `pay_${Date.now()}`,
              items: cart,
              address: `${addressFormData.addressLine1}, ${addressFormData.addressLine2 ? addressFormData.addressLine2 + ', ' : ''}${addressFormData.city}, ${addressFormData.state} - ${addressFormData.pincode}`,
              createdAt: new Date().toISOString()
            }));

            clientCache.invalidate('books');
            clearCart();
            showToast(`Payment successful! Order <strong>#${orderNumber}</strong> confirmed! 🌟`, 'teal');
            navigate(`/order/${orderNumber}/tracking`);
          } catch (verifyErr) {
            showToast(verifyErr.message || 'Payment verification failed', 'rose');
          } finally {
            setIsSubmitting(false);
          }
        },
        prefill: {
          name: user?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Book Buyer',
          email: user?.email || 'buyer@findbooks.in',
          contact: user?.phone || '+919876543210'
        },
        theme: {
          color: '#0B444C'
        },
        modal: {
          ondismiss: () => {
            setIsSubmitting(false);
            showToast('Payment window closed. You can retry whenever you are ready.', 'orange');
          }
        }
      };

      // Only attach order_id if it was created on live/sandbox Razorpay API
      if (rzpOrderData.order_id && rzpOrderData.is_live_order) {
        options.order_id = rzpOrderData.order_id;
      }

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        showToast(`Payment failed: ${resp.error?.description || resp.error?.reason || 'Transaction declined'}`, 'rose');
        setIsSubmitting(false);
      });
      rzp.open();
    } catch (err) {
      showToast(err.message || 'Online payment initialization failed', 'rose');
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
                      ? 'Your saved delivery address for doorstep delivery'
                      : 'Provide destination address for doorstep delivery'}
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                  {/* GPS Detection & Toggle - available when entering/editing address */}
                  {(isAddingNewAddress || savedAddresses.length === 0) && (
                    <div className="flex items-center gap-2 flex-wrap">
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

                      <button
                        type="button"
                        onClick={() => handleDetectGps(false)}
                        disabled={isDetectingGps}
                        className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl transition cursor-pointer shadow-xs ${
                          isLocationGpsEnabled
                            ? 'bg-teal-50 text-[#0B444C] border border-teal-200/90 hover:bg-teal-100'
                            : 'bg-slate-100 text-slate-400 border border-slate-200 hover:bg-slate-200 cursor-not-allowed'
                        }`}
                      >
                        <Truck className="w-3.5 h-3.5 text-teal-600 animate-bounce" />
                        {isDetectingGps ? 'Detecting GPS...' : '📍 Use Current Location (GPS)'}
                      </button>
                    </div>
                  )}

                  {/* Cancel button if editing and a saved address exists */}
                  {isAddingNewAddress && savedAddresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingNewAddress(false);
                        applySelectedAddress(savedAddresses[0]);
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

              {/* VIEW 1: USER HAS A SAVED DELIVERY ADDRESS */}
              {savedAddresses.length > 0 && !isAddingNewAddress ? (
                <div className="space-y-4">
                  {(() => {
                    const addr = savedAddresses[0];
                    return (
                      <div className="p-5 rounded-2xl border-2 border-[#0B444C] bg-[#0B444C]/5 ring-1 ring-[#0B444C] shadow-xs space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full border-2 border-[#0B444C] bg-[#0B444C] flex items-center justify-center shrink-0">
                              <div className="w-2 h-2 rounded-full bg-white" />
                            </div>
                            <span className="text-sm font-extrabold text-slate-900">
                              Delivery Address
                            </span>
                            <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#0B444C] text-white shadow-2xs tracking-wider">
                              PRIMARY
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              applySelectedAddress(addr);
                              setIsAddingNewAddress(true);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#0B444C] hover:text-[#08343A] bg-white border border-slate-200 hover:border-[#0B444C] px-3 py-1.5 rounded-xl transition cursor-pointer shadow-2xs"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit Address
                          </button>
                        </div>

                        <div className="text-xs space-y-1.5 pl-7">
                          <p className="font-bold text-slate-900 text-sm">
                            {addr.address || addr.address_line}
                          </p>
                          {addr.address_line && addr.address && addr.address_line !== addr.address && (
                            <p className="text-slate-600">
                              {addr.address_line}
                            </p>
                          )}
                          <p className="text-slate-700 font-medium">
                            {[addr.area, addr.city, addr.state].filter(Boolean).join(', ')} &ndash; <span className="font-extrabold text-slate-900">{addr.pincode}</span>
                          </p>
                        </div>

                        {calculatedDistanceKm && (
                          <div className="pt-3 border-t border-teal-200/50 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-teal-900 font-bold gap-2 pl-7">
                            <span className="flex items-center gap-1.5">
                              <Truck className="w-4 h-4 text-teal-700" />
                              TomTom Driving Distance: ~{calculatedDistanceKm} km from Central Shop Hub
                            </span>
                            <span className="text-[11px] bg-teal-100/90 text-teal-950 px-2.5 py-0.5 rounded-full self-start sm:self-auto">
                              ETA: {deliveryEta}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                /* VIEW 2: FORM TO FILL UP / EDIT THE SINGLE ADDRESS */
                <div className="space-y-5">
                  {/* Banner when editing existing address */}
                  {savedAddresses.length > 0 && (
                    <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                      <div className="text-xs">
                        <span className="font-extrabold text-slate-900">Editing Your Delivery Address</span>
                        <p className="text-[11px] text-slate-500">Update fields below or use GPS to auto-fill location details</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingNewAddress(false);
                          applySelectedAddress(savedAddresses[0]);
                        }}
                        className="text-xs font-bold text-[#0B444C] hover:underline cursor-pointer"
                      >
                        &larr; Keep Current Address
                      </button>
                    </div>
                  )}

                  {/* Banner when user has NO saved address */}
                  {savedAddresses.length === 0 && (
                    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
                      <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">No saved delivery address</p>
                        <p className="text-amber-800 text-[11px]">Fill in your address below or click &quot;Use Current Location (GPS)&quot; to autofill.</p>
                      </div>
                    </div>
                  )}


                  <div className="space-y-4">
                    {/* TomTom Search Autocomplete Bar */}
                    <div className="space-y-1.5 bg-teal-50/50 p-3 rounded-2xl border border-teal-200/60">
                      <label className="text-xs font-black text-[#0B444C] flex items-center justify-between">
                        <span>Search Delivery Address (TomTom Autocomplete)</span>
                        <span className="text-[10px] text-teal-700 font-bold">Instant Fill</span>
                      </label>
                      <AddressAutocomplete
                        placeholder="Type apartment, street, colony, area, or landmark..."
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
                            longitude: selected.longitude
                          }));
                          showToast(`📍 Address selected: <strong>${selected.fullAddress}</strong>`, 'teal');
                          if (selected.latitude && selected.longitude) {
                            calculateBackendDistance({
                              dest_lat: selected.latitude,
                              dest_lon: selected.longitude,
                              dest_pincode: selected.pincode
                            });
                          }
                        }}
                      />
                    </div>

                    {/* Area Input */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Area / Locality *</label>
                      <input
                        type="text"
                        value={addressFormData.area}
                        onChange={(e) => setAddressFormData(prev => ({ ...prev, area: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C]"
                        placeholder="e.g. Satellite / Vastrapur / Bopal"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                          placeholder="e.g. 380015"
                        />
                        {addressErrors.pincode && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.pincode}</p>}
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">City *</label>
                        <input
                          type="text"
                          value="Ahmedabad"
                          readOnly
                          className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-not-allowed"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">State *</label>
                        <input
                          type="text"
                          value="Gujarat"
                          readOnly
                          className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700">House No., Flat, Building Name *</label>
                          <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200/60">
                            ✍️ Write Manually
                          </span>
                        </div>
                        <input
                          id="checkout-house-no-input"
                          type="text"
                          value={addressFormData.addressLine1}
                          onChange={(e) => setAddressFormData(prev => ({ ...prev, addressLine1: e.target.value }))}
                          className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.addressLine1 ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                          placeholder="e.g. Flat 104, Green Heights"
                        />
                        {addressErrors.addressLine1 && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.addressLine1}</p>}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700">Road name, Area, Colony, Landmark *</label>
                          <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200/60">
                            ✍️ Write Manually
                          </span>
                        </div>
                        <input
                          id="checkout-landmark-input"
                          type="text"
                          value={addressFormData.addressLine2}
                          onChange={(e) => setAddressFormData(prev => ({ ...prev, addressLine2: e.target.value }))}
                          className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.addressLine2 ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                          placeholder="e.g. Near City Center Metro"
                        />
                        {addressErrors.addressLine2 && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.addressLine2}</p>}
                      </div>
                    </div>

                    {/* Auto-Calculated Distance Info via TomTom Routing */}
                    {calculatedDistanceKm && (
                      <div className="bg-teal-50/70 border border-teal-200/90 rounded-xl p-3 flex items-center justify-between text-xs text-teal-900">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-teal-700 shrink-0" />
                          <span>
                            TomTom Driving Distance: <strong>~{calculatedDistanceKm} km</strong> from Shop Hub &middot; ETA: {deliveryEta}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                          Live TomTom Route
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
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    {addressFormData.addressLine1}{addressFormData.addressLine2 ? `, ${addressFormData.addressLine2}` : ''}, {addressFormData.city}, {addressFormData.state} &ndash; {addressFormData.pincode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-3 py-1.5 bg-white border border-slate-300 hover:border-[#0B444C] text-[#0B444C] rounded-xl text-xs font-bold transition cursor-pointer self-start sm:self-auto shrink-0 shadow-2xs hover:bg-slate-50"
                >
                  Change Address
                </button>
              </div>

              <div className="space-y-4">

                {/* Option 1: Razorpay Online Payment */}
                <div
                  onClick={() => setPaymentMethod('razorpay')}
                  className={`p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-3.5 ${paymentMethod === 'razorpay' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-md ring-1 ring-[#0B444C]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 shrink-0 ${paymentMethod === 'razorpay' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                        {paymentMethod === 'razorpay' && <div className="w-2 h-2 rounded-full bg-white"></div>}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm text-slate-900">Razorpay Online Payment</span>
                          
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          UPI (GPay, PhonePe, Paytm), Credit / Debit Cards, NetBanking & Wallets
                        </p>
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 shrink-0 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-2xs">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span className="text-[10px] font-bold text-slate-700">100% Secure</span>
                    </div>
                  </div>

                  {paymentMethod === 'razorpay' && (
                    <div className="pt-3 border-t border-slate-200/80 space-y-3">
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-700">
                          <Lock className="w-3.5 h-3.5 text-teal-700" />
                          <span className="font-semibold">Razorpay Standard 256-Bit SSL Checkout</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                          <span className="bg-slate-100 px-2 py-0.5 rounded">UPI</span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded">Cards</span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded">NetBanking</span>
                          <span className="bg-slate-100 px-2 py-0.5 rounded">Wallets</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-normal">
                        Clicking <strong>&ldquo;Pay with Razorpay&rdquo;</strong> will open the secure Razorpay payment modal to select your preferred payment mode.
                      </p>
                    </div>
                  )}
                </div>

                {/* Option 2: Cash on Delivery (COD) */}
                <div
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-3.5 ${paymentMethod === 'cod' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-md ring-1 ring-[#0B444C]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 shrink-0 ${paymentMethod === 'cod' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                        {paymentMethod === 'cod' && <div className="w-2 h-2 rounded-full bg-white"></div>}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm text-slate-900">Cash on Delivery (COD)</span>
                          
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Pay cash or scan QR code with your delivery partner upon package arrival
                        </p>
                      </div>
                    </div>
                  </div>

                  {paymentMethod === 'cod' && (
                    <div className="pt-3 border-t border-slate-200/80 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                      <p className="text-[11px] text-slate-600 leading-normal">
                        Please keep the exact cash amount ready (<strong>₹{finalTotal}</strong>) or you can pay via UPI QR code directly to the courier executive.
                      </p>
                    </div>
                  )}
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

              {/* Delivery fee is ONLY shown on Payment tab (step 3) based on TomTom destination distance */}
              {step === 3 ? (
                <div className="flex justify-between text-slate-600">
                  <span>Delivery</span>
                  <span className="font-bold text-slate-900">₹{currentDeliveryFee}</span>
                </div>
              ) : (
                <div className="flex justify-between text-slate-400 italic text-[11px]">
                  <span>Delivery Charges</span>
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
                {isSubmitting
                  ? 'Processing Order...'
                  : paymentMethod === 'razorpay'
                  ? `Pay ₹${finalTotal} with Razorpay →`
                  : `Place Order (Cash on Delivery) ₹${finalTotal} →`}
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
            {isSubmitting
              ? 'Processing...'
              : paymentMethod === 'razorpay'
              ? `Pay ₹${finalTotal} with Razorpay →`
              : `Place Order (COD) ₹${finalTotal} →`}
          </button>
        )}
      </div>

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
                  const inputEl = document.getElementById('checkout-house-no-input');
                  if (inputEl) inputEl.focus();
                }, 100);
              }}
              className="w-full py-3 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" /> Got It, I'll Enter Manually
            </button>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
