import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { useApp, getCookie } from '../../context/AppContext';
import { Check, UploadCloud, BookOpen, MapPin, Sparkles, Tag, ShieldCheck, Image as ImageIcon, Info, Trash2, AlertCircle, CheckCircle2, Home, Building2, GraduationCap } from 'lucide-react';
import { cachedFetch, clientCache } from '../../utils/cache';
import { SellBookPageSkeleton } from '../../components/skeletons';
import AddressAutocomplete from '../../components/AddressAutocomplete';

export default function SellBookPage() {
  const { showToast, user, accessToken, vite_back_url, authFetch } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Real Database Categories & Filter Groups Tree State
  const [categories, setCategories] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedFilterOptionIds, setSelectedFilterOptionIds] = useState([]);

  // Core Book Details State (includes condition for resell books)
  const [bookData, setBookData] = useState({
    title: '',
    author_or_publisher: '',
    original_price: '',
    expected_price: '',
    condition: 'Good'
  });

  const [images, setImages] = useState({
    image_front_url: '',
    image_back_url: '',
    price_page_image_url: ''
  });
  const [uploadingField, setUploadingField] = useState(null);
  const [bookErrors, setBookErrors] = useState({});

  // AI Valuation & Condition Predictor State
  const [isAiValuating, setIsAiValuating] = useState(false);
  const [aiValuationResult, setAiValuationResult] = useState(null);

  // Client-side image compressor: converts heavy camera images (5-15MB) into lightweight ~150KB JPEGs
  const compressImage = (file, maxWidth = 1200, maxHeight = 1200, quality = 0.82) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.onload = (event) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Failed to load image into memory'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = async (e, fieldName) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, WebP)', 'orange');
      return;
    }

    setUploadingField(fieldName);
    try {
      // 1. Client-side canvas compression to avoid 413 Payload Too Large and MongoDB 16MB limit
      const compressedBase64 = await compressImage(file);

      // 2. Upload to Cloudinary API
      const res = await fetch(`${vite_back_url}/api/upload/image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: compressedBase64, folder: 'findbooks/books' })
      });
      const data = await res.json();
      if (data.success && data.data?.secure_url) {
        setImages(prev => ({ ...prev, [fieldName]: data.data.secure_url }));
        showToast('Image uploaded to Cloudinary successfully!', 'teal');
      } else {
        setImages(prev => ({ ...prev, [fieldName]: compressedBase64 }));
        showToast('Image attached locally (compressed)', 'teal');
      }
    } catch (err) {
      showToast('Error processing image. Please try again.', 'orange');
    } finally {
      setUploadingField(null);
    }
  };

  // AI Book Valuation Handler
  const handleAiValuation = async () => {
    if (!bookData.title.trim()) {
      showToast('Please enter the Book Title first for AI condition prediction', 'orange');
      return;
    }
    setIsAiValuating(true);
    try {
      const res = await fetch(`${vite_back_url}/api/books/ai-valuation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: bookData.title,
          author_or_publisher: bookData.author_or_publisher,
          original_price: bookData.original_price || 500,
          images
        })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAiValuationResult(data.data);
        setBookData(prev => ({
          ...prev,
          condition: data.data.predicted_condition,
          expected_price: data.data.suggested_price
        }));
        showToast(`✨ AI evaluated condition as "${data.data.predicted_condition}" at ₹${data.data.suggested_price}`, 'teal');
      }
    } catch (err) {
      showToast('AI Valuation temporarily unavailable', 'orange');
    } finally {
      setIsAiValuating(false);
    }
  };

  // Pickup Address Details State (Supports tag and GPS reverse geocoded formatted_address: "area, city - pincode")
  const [pickupAddress, setPickupAddress] = useState({
    tag: 'home',
    pincode: '',
    state: '',
    city: '',
    area: '',
    addressLine1: '',
    addressLine2: '',
    formatted_address: '',
    latitude: null,
    longitude: null
  });

  const [addressErrors, setAddressErrors] = useState({});

  // GPS Location Detection State
  const [isDetectingGps, setIsDetectingGps] = useState(false);

  // User's Saved Delivery Addresses State (Usable directly for doorstep book pickup collection)
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState(null);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);

  // Load saved delivery addresses from database
  useEffect(() => {
    if (user || accessToken) {
      setIsLoadingAddresses(true);
      authFetch(`${vite_back_url}/api/addresses`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          const list = Array.isArray(data?.data) ? data.data : (data?.data ? [data.data] : []);
          setSavedAddresses(list);
          if (list.length > 0) {
            // Pick primary address or first available saved delivery address
            const primary = list.find(a => a.is_primary) || list[0];
            setSelectedSavedAddressId(primary._id || primary.id);
            setPickupAddress({
              tag: primary.tag || 'home',
              pincode: primary.pincode || '',
              state: primary.state || '',
              city: primary.city || '',
              area: primary.area || '',
              addressLine1: primary.addressLine1 || primary.address || '',
              addressLine2: primary.addressLine2 || primary.address_line || '',
              formatted_address: primary.formatted_address || `${primary.area || ''}, ${primary.city || ''} - ${primary.pincode || ''}`.replace(/^,\s*/, ''),
              latitude: primary.latitude || null,
              longitude: primary.longitude || null
            });
          }
        })
        .catch(err => {
          console.warn('Could not fetch saved addresses:', err);
        })
        .finally(() => {
          setIsLoadingAddresses(false);
        });
    }
  }, [user, accessToken, vite_back_url]);

  const handleApplySavedAddress = (addr) => {
    const id = addr._id || addr.id;
    setSelectedSavedAddressId(id);
    setPickupAddress({
      tag: addr.tag || 'home',
      pincode: addr.pincode || '',
      state: addr.state || '',
      city: addr.city || '',
      area: addr.area || '',
      addressLine1: addr.addressLine1 || addr.address || '',
      addressLine2: addr.addressLine2 || addr.address_line || '',
      formatted_address: addr.formatted_address || `${addr.area || ''}, ${addr.city || ''} - ${addr.pincode || ''}`.replace(/^,\s*/, ''),
      latitude: addr.latitude || null,
      longitude: addr.longitude || null
    });
    setAddressErrors({});
    showToast(`📍 Selected "${addr.tag ? addr.tag.toUpperCase() : 'SAVED'}" address for book pickup collection!`, 'teal');
  };

  // TomTom GPS Live Geocoding Handler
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
          const res = await fetch(`${vite_back_url}/api/hub/geocode/reverse`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ latitude, longitude })
          });
          const json = await res.json();
          if (json.success && json.data) {
            setPickupAddress(prev => ({
              ...prev,
              latitude,
              longitude,
              area: json.data.area || '',
              city: json.data.city || '',
              state: json.data.state || '',
              pincode: json.data.pincode || '',
              formatted_address: json.data.formatted_address || '',
              addressLine1: prev.addressLine1 || json.data.area
            }));
            showToast(`📍 Location detected: ${json.data.formatted_address}`, 'teal');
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
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  // Load real Category Tree from MongoDB API with instant in-memory cache
  useEffect(() => {
    cachedFetch(`${vite_back_url}/api/categories/tree`, {}, { ttl: 600, tag: 'categories' })
      .then(data => {
        const tree = data?.data || [];
        setCategories(tree);
        if (tree.length > 0) {
          setSelectedCategoryId(tree[0]._id || tree[0].id);
        }
      })
      .catch(err => {
        console.warn('Failed to load category tree:', err);
      })
      .finally(() => {
        setIsLoadingCategories(false);
      });
  }, []);

  const currentCategory = categories.find((c) => (c._id || c.id) === selectedCategoryId) || categories[0] || { filterGroups: [] };

  const handleCategoryChange = (catId) => {
    setSelectedCategoryId(catId);
    setSelectedFilterOptionIds([]);
  };

  const toggleFilterOption = (optId) => {
    setSelectedFilterOptionIds(prev =>
      prev.includes(optId) ? prev.filter(id => id !== optId) : [...prev, optId]
    );
  };

  // Live Calculations
  const origPrice = parseFloat(bookData.original_price) || 0;
  const expPrice = parseFloat(bookData.expected_price) || 0;
  const discountPercent = origPrice > expPrice && origPrice > 0
    ? Math.round(((origPrice - expPrice) / origPrice) * 100)
    : 0;

  const validateBookForm = () => {
    let errors = {};
    if (!bookData.title.trim()) errors.title = 'Book Title is required';
    if (!bookData.author_or_publisher.trim()) errors.author_or_publisher = 'Author or Publisher is required';

    if (!bookData.original_price || isNaN(bookData.original_price) || parseFloat(bookData.original_price) <= 0) {
      errors.original_price = 'Valid original MRP price is required';
    }
    if (!bookData.expected_price || isNaN(bookData.expected_price) || parseFloat(bookData.expected_price) <= 0) {
      errors.expected_price = 'Valid expected selling price is required';
    } else if (parseFloat(bookData.expected_price) >= parseFloat(bookData.original_price)) {
      errors.expected_price = 'Expected price should be lower than original MRP';
    }

    setBookErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateAddressForm = () => {
    let errors = {};
    if (!/^\d{6}$/.test(pickupAddress.pincode)) errors.pincode = '6-digit pincode required';
    if (!pickupAddress.state.trim()) errors.state = 'State is required';
    if (!pickupAddress.city.trim()) errors.city = 'City is required';
    if (!pickupAddress.addressLine1.trim()) errors.addressLine1 = 'House No., Building Name is required';
    if (!pickupAddress.addressLine2.trim()) errors.addressLine2 = 'Road name, Area, Colony is required';

    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProceedToAddress = () => {
    if (validateBookForm()) {
      setStep(2);
      showToast('Book details & attributes verified! Now confirm pickup address.', 'teal');
    } else {
      showToast('Please complete all required fields correctly.', 'orange');
    }
  };

  const handleSubmit = async () => {
    if (!validateAddressForm()) {
      showToast('Please fix the errors in the pickup address.', 'orange');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        seller_id: user?._id || user?.id || null,
        title: bookData.title.trim(),
        author_or_publisher: bookData.author_or_publisher.trim(),
        category_id: selectedCategoryId,
        original_price: parseFloat(bookData.original_price),
        expected_price: parseFloat(bookData.expected_price),
        condition: bookData.condition || 'Good',
        image_front_url: images.image_front_url || '',
        image_back_url: images.image_back_url || '',
        price_page_image_url: images.price_page_image_url || '',
        status: 'ACTIVE',
        book_type: 'reseller',
        filter_option_ids: selectedFilterOptionIds,
        pickup_address: pickupAddress.formatted_address || [pickupAddress.addressLine1, pickupAddress.addressLine2, pickupAddress.area, pickupAddress.city].filter(Boolean).join(', ')
      };

      const res = await authFetch(`${vite_back_url}/api/books`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to list book');

      // Invalidate in-memory books cache so the new book listing loads immediately
      clientCache.invalidate('books');

      showToast('🎉 Book listed successfully for sale!', 'teal');
      setTimeout(() => {
        navigate('/profile?tab=selling');
      }, 1200);
    } catch (err) {
      showToast(err.message || 'Failed to list book for sale', 'orange');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingCategories && categories.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0">
        <Header />
        <SellBookPageSkeleton />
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
          <span className="font-bold text-slate-900">Sell Books</span>
        </div>
      </div>

      {/* Stepper Progress Bar */}
      <div className="bg-white border-b border-slate-200 py-3.5 px-4 sticky top-[61px] z-30 shadow-xs">
        <div className="max-w-xl mx-auto flex items-center justify-between text-xs font-bold">

          <div className="flex items-center gap-2 text-[#0B444C]">
            <span className={`w-6 h-6 rounded-full text-white flex items-center justify-center text-[11px] font-bold ${step > 1 ? 'bg-emerald-600' : 'bg-[#0B444C]'}`}>
              {step > 1 ? '✓' : '1'}
            </span>
            <span className={step === 1 ? "text-[#0B444C] font-extrabold" : "text-slate-600"}>1. Book &amp; Attributes</span>
          </div>

          <div className={`h-0.5 flex-1 mx-4 ${step > 1 ? 'bg-emerald-500' : 'bg-slate-200'}`}></div>

          <div className={`flex items-center gap-2 ${step === 2 ? 'text-[#0B444C]' : 'text-slate-400'}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${step === 2 ? 'bg-[#0B444C] text-white' : 'bg-slate-200 text-slate-500'}`}>
              2
            </span>
            <span className={step === 2 ? "font-extrabold text-[#0B444C]" : ""}>2. Pickup Address</span>
          </div>

        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Column: Form Content (8 cols) */}
        <div className="lg:col-span-8 space-y-6">

          {step === 1 && (
            <div className="space-y-6">

              {/* Category Selector Card */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div>
                  <h3 className="font-extrabold text-[#0B393E] text-base flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#F39800]" />
                    Select Book Category *
                  </h3>
                  <p className="text-xs text-slate-500">Choosing a category dynamically configures the relevant filter attributes.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {categories.map((cat) => {
                    const catId = cat._id || cat.id;
                    const isSelected = selectedCategoryId === catId;
                    const parentCat = cat.parent_id ? categories.find(c => (c._id || c.id) === (cat.parent_id?._id || cat.parent_id)) : null;
                    return (
                      <button
                        key={catId}
                        type="button"
                        onClick={() => handleCategoryChange(catId)}
                        className={`p-4 rounded-xl border-2 text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${isSelected
                          ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            {parentCat && (
                              <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                                {parentCat.name} &rsaquo;
                              </span>
                            )}
                            <span className={`text-sm font-bold ${isSelected ? 'text-[#0B444C]' : 'text-slate-800'}`}>
                              {cat.name}
                            </span>
                          </div>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-[#0B444C] text-white text-[10px] flex items-center justify-center font-bold shrink-0">✓</span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500 line-clamp-2">{cat.description || 'Verified study materials and books'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Photo Upload Slots (Front, Back, and Price Page MRP Verification) - Placed First for AI Visual Inspection */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <h3 className="font-extrabold text-[#0B393E] text-base flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-[#0B444C]" />
                      Book Photos &amp; MRP Verification *
                    </h3>
                    <p className="text-xs text-slate-500">
                      Upload high clarity photos so AI can inspect physical wear, verify MRP, and predict condition.
                    </p>
                  </div>
                  <span className="text-[10px] bg-teal-50 text-teal-800 border border-teal-200 font-bold px-2.5 py-1 rounded-full w-fit">
                    ✨ Scanned by AI Valuation Engine
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Front Cover */}
                  <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center bg-slate-50 hover:bg-slate-100/80 transition flex flex-col items-center justify-center gap-2 relative min-h-[140px] overflow-hidden group">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'image_front_url')}
                      className="absolute inset-0 opacity-0 cursor-pointer z-10"
                      disabled={uploadingField === 'image_front_url'}
                    />
                    {uploadingField === 'image_front_url' ? (
                      <span className="text-xs text-[#0B444C] font-bold animate-pulse">Uploading...</span>
                    ) : images.image_front_url ? (
                      <div className="space-y-1.5 flex flex-col items-center">
                        <img
                          src={images.image_front_url}
                          alt="Front Cover"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          className="h-16 w-12 object-cover rounded shadow-xs"
                        />
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">✓ Front Attached (Click to change)</span>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-bold text-slate-700">Front Cover Photo *</span>
                        <UploadCloud className="w-6 h-6 text-[#0B444C]" />
                        <span className="text-[10px] text-slate-500">Shows clear title &amp; cover</span>
                      </>
                    )}
                  </div>

                  {/* Back Cover */}
                  <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center bg-slate-50 hover:bg-slate-100/80 transition flex flex-col items-center justify-center gap-2 relative min-h-[140px] overflow-hidden group">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'image_back_url')}
                      className="absolute inset-0 opacity-0 cursor-pointer z-10"
                      disabled={uploadingField === 'image_back_url'}
                    />
                    {uploadingField === 'image_back_url' ? (
                      <span className="text-xs text-[#0B444C] font-bold animate-pulse">Uploading...</span>
                    ) : images.image_back_url ? (
                      <div className="space-y-1.5 flex flex-col items-center">
                        <img
                          src={images.image_back_url}
                          alt="Back Cover"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          className="h-16 w-12 object-cover rounded shadow-xs"
                        />
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">✓ Back Attached (Click to change)</span>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-bold text-slate-700">Back Cover Photo</span>
                        <UploadCloud className="w-6 h-6 text-slate-400" />
                        <span className="text-[10px] text-slate-500">Shows barcode &amp; back cover</span>
                      </>
                    )}
                  </div>

                  {/* Price Page Image (MRP Verification as in Schema) */}
                  <div className="border-2 border-dashed border-[#F39800]/60 bg-[#F39800]/5 rounded-xl p-4 text-center hover:bg-[#F39800]/10 transition flex flex-col items-center justify-center gap-2 relative min-h-[140px] overflow-hidden group">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, 'price_page_image_url')}
                      className="absolute inset-0 opacity-0 cursor-pointer z-10"
                      disabled={uploadingField === 'price_page_image_url'}
                    />
                    {uploadingField === 'price_page_image_url' ? (
                      <span className="text-xs text-[#F39800] font-bold animate-pulse">Uploading...</span>
                    ) : images.price_page_image_url ? (
                      <div className="space-y-1.5 flex flex-col items-center">
                        <img
                          src={images.price_page_image_url}
                          alt="MRP Page"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          className="h-16 w-12 object-cover rounded shadow-xs"
                        />
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">✓ MRP Page Attached (Click to change)</span>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#F39800]" /> MRP / Price Page *
                        </span>
                        <UploadCloud className="w-6 h-6 text-[#F39800]" />
                        <span className="text-[10px] text-slate-600">Photo of printed MRP for verification</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Core Book Details Card */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-extrabold text-[#0B393E] text-base flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#0B444C]" />
                    Book Information &amp; Pricing
                  </h3>
                  <p className="text-xs text-slate-500">Enter title, author/publisher, and let AI evaluate the condition &amp; price.</p>
                </div>

                <div className="space-y-4">
                  {/* Title, Author & Original Printed MRP (Filled by user manually in upper side) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1 sm:col-span-1">
                      <label className="text-xs font-bold text-slate-700">Book Title *</label>
                      <input
                        type="text"
                        value={bookData.title}
                        onChange={(e) => setBookData({ ...bookData, title: e.target.value })}
                        className={`w-full px-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${bookErrors.title ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C] focus:bg-white'}`}
                        placeholder="e.g. NCERT Mathematics Class 10"
                      />
                      {bookErrors.title && <p className="text-[11px] text-rose-500 font-semibold">{bookErrors.title}</p>}
                    </div>

                    <div className="space-y-1 sm:col-span-1">
                      <label className="text-xs font-bold text-slate-700">Author or Publisher *</label>
                      <input
                        type="text"
                        value={bookData.author_or_publisher}
                        onChange={(e) => setBookData({ ...bookData, author_or_publisher: e.target.value })}
                        className={`w-full px-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${bookErrors.author_or_publisher ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C] focus:bg-white'}`}
                        placeholder="e.g. NCERT / CBSE or R.D. Sharma"
                      />
                      {bookErrors.author_or_publisher && <p className="text-[11px] text-rose-500 font-semibold">{bookErrors.author_or_publisher}</p>}
                    </div>

                    <div className="space-y-1 sm:col-span-1">
                      <label className="text-xs font-bold text-slate-900 flex items-center justify-between">
                        <span>Original MRP (₹) *</span>
                        <span className="text-[10px] text-slate-500 font-normal">Printed on book</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">₹</span>
                        <input
                          type="number"
                          value={bookData.original_price}
                          onChange={(e) => setBookData({ ...bookData, original_price: e.target.value })}
                          className={`w-full pl-8 pr-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden font-bold ${bookErrors.original_price ? 'border-rose-500' : 'border-slate-200 focus:border-[#0B444C] focus:bg-white'}`}
                          placeholder="e.g. 399"
                        />
                      </div>
                      {bookErrors.original_price && <p className="text-[10px] text-rose-500 font-semibold">{bookErrors.original_price}</p>}
                    </div>
                  </div>

                  {/* Dynamic Category Attributes (Subcategories & Filter Options) */}
                  {(currentCategory.subcategories || currentCategory.groups || currentCategory.filterGroups || []).length > 0 && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0B444C] uppercase tracking-wider">
                          Subcategory Specifications &middot; {currentCategory.name}
                        </span>
                        <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded">
                          {selectedFilterOptionIds.length} tags selected
                        </span>
                      </div>

                      <div className="space-y-3">
                        {(currentCategory.subcategories || currentCategory.groups || currentCategory.filterGroups || []).map((fg) => (
                          <div key={fg._id || fg.id} className="space-y-1.5 bg-white p-3 rounded-lg border border-slate-200/80">
                            <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                              {fg.name} {fg.is_required && <span className="text-rose-500">*</span>}
                            </label>
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {(fg.options || []).length === 0 ? (
                                <span className="text-[10px] text-slate-400">No options in this group</span>
                              ) : (
                                (fg.options || []).map((opt) => {
                                  const optId = opt._id || opt.id;
                                  const isChecked = selectedFilterOptionIds.includes(optId);
                                  return (
                                    <button
                                      type="button"
                                      key={optId}
                                      onClick={() => toggleFilterOption(optId)}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer flex items-center gap-1 ${isChecked
                                        ? 'bg-[#0B444C] text-white border-[#0B444C] shadow-xs'
                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                        }`}
                                    >
                                      {isChecked && <Check className="w-3 h-3" />}
                                      {opt.name}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Resell Book Condition Selector & AI Predictor Button */}
                  <div className="space-y-2 bg-slate-50/80 border border-slate-200/90 rounded-2xl p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-[#0B444C]" />
                          Book Condition (Reseller) *
                        </label>
                        <p className="text-[11px] text-slate-500">
                          AI scans your uploaded photos above and original MRP to evaluate condition and fair price.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleAiValuation}
                        disabled={isAiValuating}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B444C] bg-white border border-[#0B444C]/30 hover:bg-[#0B444C]/5 px-3 py-1.5 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50 self-start sm:self-auto"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-teal-600 animate-pulse" />
                        {isAiValuating ? 'AI Analyzing Photos & Book...' : '✨ AI Predict Condition & Price'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      {[
                        { val: 'Brand New', desc: 'Unread, crisp pages' },
                        { val: 'Like New', desc: 'Minimal/no markings' },
                        { val: 'Good', desc: 'Clean, slight notations' },
                        { val: 'Fair', desc: 'Readable, highlighted' }
                      ].map(item => (
                        <button
                          key={item.val}
                          type="button"
                          onClick={() => setBookData(prev => ({ ...prev, condition: item.val }))}
                          className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                            bookData.condition === item.val
                              ? 'border-[#0B444C] bg-white shadow-xs text-[#0B444C] ring-2 ring-[#0B444C]/20'
                              : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white/60'
                          }`}
                        >
                          <span className="text-xs font-black block">{item.val}</span>
                          <span className="text-[10px] text-slate-500 block leading-tight pt-0.5">{item.desc}</span>
                        </button>
                      ))}
                    </div>

                    {/* AI Valuation Result Card */}
                    {aiValuationResult && (
                      <div className="mt-3 bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200/90 rounded-xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-teal-950 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                            AI Visual Inspection Score: {aiValuationResult.condition_score}/100
                          </span>
                          <span className="text-[11px] font-extrabold bg-teal-200/80 text-teal-900 px-2.5 py-0.5 rounded-full">
                            Predicted: {aiValuationResult.predicted_condition}
                          </span>
                        </div>

                        <div className="text-[11px] text-teal-900/90 space-y-1">
                          {aiValuationResult.analysis_insights?.map((insight, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <span className="text-teal-600 font-bold">•</span>
                              <span>{insight}</span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between pt-1.5 border-t border-teal-200/60 text-[11px]">
                          <span className="text-teal-900">
                            Recommended Range: <strong>₹{aiValuationResult.suggested_price_min} - ₹{aiValuationResult.suggested_price_max}</strong>
                          </span>
                          <span className="text-emerald-800 font-black">
                            Est. Net Payout: ₹{aiValuationResult.estimated_seller_earnings}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Resell Expected Selling Price Field */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-900 flex items-center justify-between">
                      <span>Expected Selling Price (₹) *</span>
                      {Number(bookData.original_price) > 0 && Number(bookData.expected_price) > 0 && (
                        <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded">
                          {Math.round(((Number(bookData.original_price) - Number(bookData.expected_price)) / Number(bookData.original_price)) * 100)}% Discount to buyer
                        </span>
                      )}
                    </label>
                    <div className="relative max-w-md">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">₹</span>
                      <input
                        type="number"
                        value={bookData.expected_price}
                        onChange={(e) => setBookData({ ...bookData, expected_price: e.target.value })}
                        className={`w-full pl-8 pr-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden font-bold ${bookErrors.expected_price ? 'border-rose-500' : 'border-slate-200 focus:border-[#0B444C] focus:bg-white'}`}
                        placeholder="e.g. 179"
                      />
                    </div>
                    {bookErrors.expected_price && <p className="text-[10px] text-rose-500 font-semibold">{bookErrors.expected_price}</p>}
                  </div>

                  {/* Reseller Estimated Earning Breakdown (15% Platform Fee Transparency) */}
                  {Number(bookData.expected_price) > 0 && (() => {
                    const price = Number(bookData.expected_price);
                    const feeRate = 0.15;
                    const platformFee = Math.round(price * feeRate);
                    const netEarning = price - platformFee;
                    const origPrice = Number(bookData.original_price);
                    const discountPercent = origPrice > price ? Math.round(((origPrice - price) / origPrice) * 100) : 0;

                    return (
                      <div className="bg-emerald-50/80 border border-emerald-200/90 rounded-xl p-3.5 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200/60 pb-2">
                          <div className="space-y-0.5">
                            <span className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                              💰 Your Estimated Payout:
                            </span>
                            <span className="text-[11px] text-emerald-800">
                              Direct transfer to your UPI upon delivery
                            </span>
                          </div>
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-black text-emerald-700">₹{netEarning}</span>
                            <span className="text-[11px] font-bold text-emerald-600">Net Earning</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between text-[11px] text-emerald-900/80 pt-0.5 gap-2">
                          <span>Listing Price: <strong>₹{price}</strong></span>
                          <span>•</span>
                          <span>Platform Fee (15%): <strong className="text-amber-700">−₹{platformFee}</strong></span>
                          <span>•</span>
                          <span>You Receive (85%): <strong className="text-emerald-700">₹{netEarning}</strong></span>
                          {discountPercent > 0 && (
                            <span className="ml-auto bg-emerald-200/60 text-emerald-900 font-extrabold px-2 py-0.5 rounded text-[10px]">
                              {discountPercent}% OFF MRP (Fast Sell)
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                </div>
              </div>

            </div>
          )}

          {step === 2 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-3">
                <div className="flex items-center gap-2 text-[#0B393E] font-extrabold text-lg">
                  <MapPin className="w-5 h-5 text-[#0B444C]" />
                  <h2>Pickup Address</h2>
                </div>
                <button
                  type="button"
                  onClick={handleDetectGps}
                  disabled={isDetectingGps}
                  className="inline-flex items-center gap-1.5 text-xs font-bold bg-teal-50 text-[#0B444C] border border-teal-200/90 hover:bg-teal-100 px-3.5 py-1.5 rounded-xl transition cursor-pointer disabled:opacity-50 self-start sm:self-auto shadow-xs"
                >
                  <MapPin className="w-3.5 h-3.5 text-teal-600 animate-bounce" />
                  {isDetectingGps ? 'Detecting GPS with TomTom...' : '📍 Use Current Location (GPS)'}
                </button>
              </div>

              {/* GPS Detected Address Banner */}
              {pickupAddress.formatted_address && (
                <div className="bg-teal-50/90 border border-teal-200 rounded-xl p-3 flex items-center justify-between text-xs text-[#0B444C]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-500 animate-ping"></span>
                    <span>GPS Formatted: <strong>{pickupAddress.formatted_address}</strong></span>
                  </div>
                  <span className="text-[10px] font-bold bg-teal-200/70 text-teal-900 px-2 py-0.5 rounded">TomTom Verified</span>
                </div>
              )}

              {/* Saved Delivery Addresses Selector (Usable for Pickup) */}
              {savedAddresses.length > 0 && (
                <div className="space-y-3 bg-slate-50/80 p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#0B444C] flex items-center gap-1.5 uppercase tracking-wider">
                      <Home className="w-3.5 h-3.5 text-[#F39800]" />
                      Saved Delivery Addresses ({savedAddresses.length})
                    </span>
                    <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded">
                      Usable for Courier Collection
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedAddresses.map((addr) => {
                      const addrId = addr._id || addr.id;
                      const isSelected = selectedSavedAddressId === addrId;
                      const street = addr.addressLine1 || addr.address || '';
                      const locality = [addr.addressLine2 || addr.address_line, addr.area, addr.city, addr.state].filter(Boolean).join(', ');

                      return (
                        <div
                          key={addrId}
                          onClick={() => handleApplySavedAddress(addr)}
                          className={`p-3.5 rounded-xl border-2 transition cursor-pointer flex flex-col justify-between gap-2 text-left relative ${
                            isSelected
                              ? 'border-[#0B444C] bg-[#0B444C]/5 ring-1 ring-[#0B444C] shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-black uppercase text-slate-800 flex items-center gap-1">
                                {addr.tag === 'home' && <Home className="w-3.5 h-3.5 text-[#0B444C]" />}
                                {addr.tag === 'work' && <Building2 className="w-3.5 h-3.5 text-[#0B444C]" />}
                                {addr.tag === 'college' && <GraduationCap className="w-3.5 h-3.5 text-[#0B444C]" />}
                                {addr.tag || 'Saved'} Address
                              </span>
                              {addr.is_primary && (
                                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-[#0B444C] text-white">
                                  PRIMARY
                                </span>
                              )}
                            </div>

                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              isSelected ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300 bg-white'
                            }`}>
                              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                          </div>

                          <div className="text-xs space-y-0.5 text-slate-600">
                            <p className="font-bold text-slate-900 line-clamp-1">{street || 'Address'}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-2">{locality} &ndash; <strong className="text-slate-800">{addr.pincode}</strong></p>
                          </div>

                          <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[10px]">
                            <span className={isSelected ? 'text-[#0B444C] font-bold' : 'text-slate-400'}>
                              {isSelected ? '✓ Selected for Pickup' : 'Click to use this address'}
                            </span>
                            {addr.formatted_address && (
                              <span className="text-teal-700 font-semibold truncate max-w-[120px]">
                                GPS Verified
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Address Tag Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Save Address As (Tag) *</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'home', label: '🏡 Home' },
                    { id: 'college', label: '🎓 College / Hostel' },
                    { id: 'work', label: '💼 Work' },
                    { id: 'other', label: '📍 Other' }
                  ].map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPickupAddress(prev => ({ ...prev, tag: t.id }))}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        pickupAddress.tag === t.id
                          ? 'border-[#0B444C] bg-[#0B444C] text-white shadow-xs'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300 bg-slate-50'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {/* TomTom Search Autocomplete Bar */}
                <div className="space-y-1.5 bg-teal-50/50 p-3 rounded-2xl border border-teal-200/60">
                  <label className="text-xs font-black text-[#0B444C] flex items-center justify-between">
                    <span>Search Pickup Address (TomTom Autocomplete)</span>
                    <span className="text-[10px] text-teal-700 font-bold">Instant Fill</span>
                  </label>
                  <AddressAutocomplete
                    placeholder="Search hostel, college, street, area, or landmark..."
                    onSelect={(selected) => {
                      setPickupAddress(prev => ({
                        ...prev,
                        addressLine1: selected.addressLine1 || prev.addressLine1,
                        addressLine2: selected.addressLine2 || selected.city || prev.addressLine2,
                        area: selected.addressLine2 || selected.city || prev.area,
                        city: selected.city || prev.city,
                        state: selected.state || prev.state,
                        pincode: selected.pincode || prev.pincode,
                        latitude: selected.latitude,
                        longitude: selected.longitude,
                        formatted_address: selected.fullAddress
                      }));
                      showToast(`📍 Pickup location detected: <strong>${selected.fullAddress}</strong>`, 'teal');
                    }}
                  />
                </div>

                {/* Pincode, State, City, Area */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Pincode *</label>
                    <input
                      type="text"
                      value={pickupAddress.pincode}
                      onChange={(e) => setPickupAddress({ ...pickupAddress, pincode: e.target.value })}
                      className={`w-full px-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.pincode ? 'border-rose-500' : 'border-slate-200 focus:border-[#0B444C]'}`}
                      placeholder="6 digits"
                    />
                    {addressErrors.pincode && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.pincode}</p>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Area *</label>
                    <input
                      type="text"
                      value={pickupAddress.area}
                      onChange={(e) => setPickupAddress({ ...pickupAddress, area: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#0B444C]"
                      placeholder="e.g. Navrangpura"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">City *</label>
                    <input
                      type="text"
                      value={pickupAddress.city}
                      onChange={(e) => setPickupAddress({ ...pickupAddress, city: e.target.value })}
                      className={`w-full px-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.city ? 'border-rose-500' : 'border-slate-200 focus:border-[#0B444C]'}`}
                      placeholder="City"
                    />
                    {addressErrors.city && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.city}</p>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">State *</label>
                    <input
                      type="text"
                      value={pickupAddress.state}
                      onChange={(e) => setPickupAddress({ ...pickupAddress, state: e.target.value })}
                      className={`w-full px-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.state ? 'border-rose-500' : 'border-slate-200 focus:border-[#0B444C]'}`}
                      placeholder="State"
                    />
                    {addressErrors.state && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.state}</p>}
                  </div>
                </div>

                {/* Address Lines */}
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">House No., Building Name *</label>
                    <input
                      type="text"
                      value={pickupAddress.addressLine1}
                      onChange={(e) => setPickupAddress({ ...pickupAddress, addressLine1: e.target.value })}
                      className={`w-full px-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.addressLine1 ? 'border-rose-500' : 'border-slate-200 focus:border-[#0B444C]'}`}
                    />
                    {addressErrors.addressLine1 && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.addressLine1}</p>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Road name, Area, Colony *</label>
                    <input
                      type="text"
                      value={pickupAddress.addressLine2}
                      onChange={(e) => setPickupAddress({ ...pickupAddress, addressLine2: e.target.value })}
                      className={`w-full px-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.addressLine2 ? 'border-rose-500' : 'border-slate-200 focus:border-[#0B444C]'}`}
                    />
                    {addressErrors.addressLine2 && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.addressLine2}</p>}
                  </div>
                </div>

                {/* Terms Agreement in Form Step 2 */}
                <div className="bg-amber-50/70 border border-amber-200/90 rounded-xl p-4 text-xs space-y-2 text-amber-950 mt-4">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Reseller Fulfillment Policy Agreement</span>
                  </div>
                  <p className="text-[11px] text-amber-900/90 leading-relaxed">
                    By submitting this listing, you confirm that you will keep the physical book safely stored. While active on FINDBOOKS, you do not need to sell outside. You can delete your listing at any time for free before a customer places an order. If you sell outside after an order is placed, a <strong>strict 15% cancellation fee</strong> will be deducted from your account.
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Right Column: Live Listing Summary & Actions (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md space-y-4 sticky top-28">
            <h3 className="font-extrabold text-base text-[#0B393E] border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>Listing Summary</span>
              <span className="text-[10px] bg-amber-100 text-amber-800 font-black px-2 py-0.5 rounded uppercase tracking-wider">
                RESELL
              </span>
            </h3>

            {/* Live Pricing Breakdown */}
            <div className="bg-slate-50 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Original MRP:</span>
                <span className="font-semibold text-slate-800 line-through">₹{origPrice || 0}</span>
              </div>
              <div className="flex justify-between text-slate-700 font-bold text-sm">
                <span>Expected Price:</span>
                <span className="text-[#0B444C]">₹{expPrice || 0}</span>
              </div>
              {discountPercent > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold pt-1 border-t border-slate-200">
                  <span>Buyer Discount:</span>
                  <span>{discountPercent}% OFF</span>
                </div>
              )}
            </div>

            {/* Selected Attributes Tags */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Selected Tags:</span>
              <div className="flex flex-wrap gap-1.5">
                {currentCategory?.name && (
                  <span className="bg-[#0B444C]/10 text-[#0B444C] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {currentCategory.name}
                  </span>
                )}
                {(currentCategory?.subcategories || currentCategory?.groups || currentCategory?.filterGroups || [])
                  .flatMap(g => g.options || [])
                  .filter(opt => selectedFilterOptionIds.includes(opt._id || opt.id))
                  .map(opt => (
                    <span key={opt._id || opt.id} className="bg-slate-100 text-slate-700 text-[10px] font-medium px-2 py-0.5 rounded-full">
                      {opt.name}
                    </span>
                  ))}
              </div>
            </div>

            {/* Mandatory Reseller Policy Notice */}
            <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-4 space-y-3 text-xs text-amber-950 shadow-2xs">
              <div className="flex items-center gap-1.5 font-black text-amber-900 text-sm">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Mandatory Reseller Policy &amp; Terms</span>
              </div>
              <ul className="space-y-2 text-[11px] leading-relaxed text-amber-900/90">
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-600 font-bold">•</span>
                  <span><strong>Do not sell outside while listed:</strong> While this book is active on FINDBOOKS, you do not need to sell it outside in the offline market.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-600 font-bold">•</span>
                  <span><strong>Free deletion before purchase:</strong> If you ever wish to sell outside, you are able to delete your listing from your dashboard at any time <em>as long as no customer has purchased it yet</em>.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-rose-600 font-bold">•</span>
                  <span className="text-rose-950 font-bold"><strong>Strict 15% Penalty:</strong> If a customer purchases your book and you sell it outside, <strong>you must strictly pay the 15% platform penalty charges</strong> debited directly from your account.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-teal-700 font-bold">•</span>
                  <span className="text-teal-950"><strong>Customer Apology Notice:</strong> If a book is sold outside, the customer is immediately informed with a sincere apology message: <em>"We are sorry, the reseller has sold their book outside so we are not able to deliver your book(s)"</em> and granted a 100% full refund.</span>
                </li>
              </ul>
            </div>

            <div className="pt-2">
              {step === 1 && (
                <button
                  type="button"
                  onClick={handleProceedToAddress}
                  className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                >
                  Proceed to Address &rarr;
                </button>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    Submit &amp; List Resell Book &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="w-full py-2 text-slate-500 hover:text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    &larr; Back to Book Details
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
}
