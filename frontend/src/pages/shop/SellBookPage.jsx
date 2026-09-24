import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { useApp } from '../../context/AppContext';
import { Check, UploadCloud, BookOpen, MapPin, Sparkles, Tag, ShieldCheck, Image as ImageIcon, Info, Trash2 } from 'lucide-react';
import { cachedFetch, clientCache } from '../../utils/cache';
import { SellBookPageSkeleton } from '../../components/skeletons';

export default function SellBookPage() {
  const { showToast, user } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Real Database Categories & Filter Groups Tree State
  const [categories, setCategories] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedFilterOptionIds, setSelectedFilterOptionIds] = useState([]);

  // Core Book Details State
  const [bookData, setBookData] = useState({
    title: '',
    author_or_publisher: '',
    original_price: '',
    expected_price: ''
  });

  const [images, setImages] = useState({
    image_front_url: '',
    image_back_url: '',
    price_page_image_url: ''
  });
  const [uploadingField, setUploadingField] = useState(null);

  const [bookErrors, setBookErrors] = useState({});

  const handleFileUpload = async (e, fieldName) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = reader.result;
      setUploadingField(fieldName);
      try {
        const res = await fetch('http://localhost:5000/api/upload/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64Data, folder: 'findbooks/books' })
        });
        const data = await res.json();
        if (data.success && data.data?.secure_url) {
          setImages(prev => ({ ...prev, [fieldName]: data.data.secure_url }));
          showToast('Image uploaded to Cloudinary successfully!', 'teal');
        } else {
          setImages(prev => ({ ...prev, [fieldName]: base64Data }));
          showToast(data.message || 'Image attached locally', 'orange');
        }
      } catch (err) {
        setImages(prev => ({ ...prev, [fieldName]: base64Data }));
        showToast('Image attached locally', 'teal');
      } finally {
        setUploadingField(null);
      }
    };
    reader.readAsDataURL(file);
  };

  // Address Details State (Empty inputs - no dummy data)
  const [pickupAddress, setPickupAddress] = useState({
    pincode: '',
    state: '',
    city: '',
    addressLine1: '',
    addressLine2: '',
  });
  const [addressErrors, setAddressErrors] = useState({});

  // Load real Category Tree from MongoDB API with instant in-memory cache
  useEffect(() => {
    cachedFetch('http://localhost:5000/api/categories/tree', {}, { ttl: 600, tag: 'categories' })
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
        title: bookData.title.trim(),
        author_or_publisher: bookData.author_or_publisher.trim(),
        category_id: selectedCategoryId,
        original_price: parseFloat(bookData.original_price),
        expected_price: parseFloat(bookData.expected_price),
        image_front_url: images.image_front_url || '',
        image_back_url: images.image_back_url || '',
        price_page_image_url: images.price_page_image_url || '',
        status: 'ACTIVE',
        book_type: 'reseller',
        filter_option_ids: selectedFilterOptionIds
      };

      const res = await fetch('http://localhost:5000/api/books', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(user?.token ? { Authorization: `Bearer ${user.token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to list book');

      // Invalidate in-memory books cache so the new book listing loads immediately
      clientCache.invalidate('books');

      showToast('🎉 Book listed successfully for sale!', 'teal');
      setTimeout(() => {
        navigate('/books');
      }, 1500);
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

              {/* Core Book Details Card */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-extrabold text-[#0B393E] text-base flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#0B444C]" />
                    Book Information
                  </h3>
                  <p className="text-xs text-slate-500">Enter title, author/publisher, and pricing.</p>
                </div>

                <div className="space-y-4">
                  {/* Title & Author */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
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

                    <div className="space-y-1">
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

                  {/* Prices */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Original Price */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Original MRP (₹) *</label>
                      <input
                        type="number"
                        value={bookData.original_price}
                        onChange={(e) => setBookData({ ...bookData, original_price: e.target.value })}
                        className={`w-full px-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${bookErrors.original_price ? 'border-rose-500' : 'border-slate-200 focus:border-[#0B444C] focus:bg-white'}`}
                        placeholder="e.g. 399"
                      />
                      {bookErrors.original_price && <p className="text-[10px] text-rose-500 font-semibold">{bookErrors.original_price}</p>}
                    </div>

                    {/* Expected Price */}
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Expected Selling Price (₹) *</label>
                      <input
                        type="number"
                        value={bookData.expected_price}
                        onChange={(e) => setBookData({ ...bookData, expected_price: e.target.value })}
                        className={`w-full px-3.5 py-2.5 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${bookErrors.expected_price ? 'border-rose-500' : 'border-slate-200 focus:border-[#0B444C] focus:bg-white'}`}
                        placeholder="e.g. 179"
                      />
                      {bookErrors.expected_price && <p className="text-[10px] text-rose-500 font-semibold">{bookErrors.expected_price}</p>}
                    </div>
                  </div>

                </div>
              </div>

              {/* Photo Upload Slots (Front, Back, and Price Page MRP Verification) */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-extrabold text-[#0B393E] text-base flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#0B444C]" />
                    Book Photos &amp; MRP Verification
                  </h3>
                  <p className="text-xs text-slate-500">Upload high clarity photos to boost buyer trust and verify original MRP.</p>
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
                      <span className="text-xs text-[#0B444C] font-bold animate-pulse">Uploading to Cloudinary...</span>
                    ) : images.image_front_url ? (
                      <div className="space-y-1.5 flex flex-col items-center">
                        <img src={images.image_front_url} alt="Front Cover" className="h-16 w-12 object-cover rounded shadow-xs" />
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
                      <span className="text-xs text-[#0B444C] font-bold animate-pulse">Uploading to Cloudinary...</span>
                    ) : images.image_back_url ? (
                      <div className="space-y-1.5 flex flex-col items-center">
                        <img src={images.image_back_url} alt="Back Cover" className="h-16 w-12 object-cover rounded shadow-xs" />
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
                      <span className="text-xs text-[#F39800] font-bold animate-pulse">Uploading to Cloudinary...</span>
                    ) : images.price_page_image_url ? (
                      <div className="space-y-1.5 flex flex-col items-center">
                        <img src={images.price_page_image_url} alt="MRP Page" className="h-16 w-12 object-cover rounded shadow-xs" />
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

            </div>
          )}

          {step === 2 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2 text-[#0B393E] font-extrabold text-lg">
                  <MapPin className="w-5 h-5 text-[#0B444C]" />
                  <h2>Pickup Address</h2>
                </div>
                <span className="text-xs text-slate-500">Where our agent collects the book</span>
              </div>

              <div className="space-y-4">
                {/* Pincode, State, City */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    Submit Listing &rarr;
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
