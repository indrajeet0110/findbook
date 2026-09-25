import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import Header from '../../components/Header';
import CategorySubnav from '../../components/CategorySubnav';
import Footer from '../../components/Footer';
import BookCard from '../../components/BookCard';
import {
  Star, Truck, ShieldCheck, ShoppingCart, Zap, CheckCircle2,
  ChevronRight, Tag, Heart, Share2, MapPin, AlertCircle, ArrowLeft,
  BookOpen, Check
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { cachedFetch } from '../../utils/cache';
import { ProductDetailsSkeleton } from '../../components/skeletons';

export default function ProductDetailsPage() {
  const { showToast, addToCart, user } = useApp();
  const navigate = useNavigate();
  const { id } = useParams();

  const [book, setBook] = useState(null);
  const [relatedBooks, setRelatedBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('description');
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImageError, setSelectedImageError] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [pincode, setPincode] = useState('');
  const [pincodeChecked, setPincodeChecked] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  // Load product details and catalog strictly from MongoDB backend API
  useEffect(() => {
    async function loadBookData() {
      try {
        setIsLoading(true);
        const url = id
          ? `http://localhost:5000/api/books/${id}`
          : `http://localhost:5000/api/books`;

        const [data, allBooksData] = await Promise.all([
          cachedFetch(url, {}, { ttl: 180, tag: 'books' }),
          cachedFetch('http://localhost:5000/api/books', {}, { ttl: 180, tag: 'books' })
        ]);

        let currentBook = null;
        if (id && data?.data) {
          currentBook = data.data;
        } else if (!id && (data?.data?.length > 0 || Array.isArray(data) && data.length > 0)) {
          const first = data?.data ? data.data[0] : data[0];
          const fullData = await cachedFetch(`http://localhost:5000/api/books/${first._id || first.id}`, {}, { ttl: 180, tag: 'books' });
          currentBook = fullData?.data || first;
        }

        setBook(currentBook);
        if (currentBook?.image_front_url) {
          setSelectedImage(currentBook.image_front_url);
          setSelectedImageError(false);
        }

        const allList = Array.isArray(allBooksData) ? allBooksData : (allBooksData?.data || []);
        const filteredRelated = allList
          .filter(b => (b._id || b.id) !== (currentBook?._id || currentBook?.id))
          .slice(0, 5);
        setRelatedBooks(filteredRelated);

      } catch (err) {
        console.warn('Failed to load book product details from backend:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadBookData();
  }, [id]);

  const price = Number(book?.expected_price || book?.price || 0);
  const origPrice = Number(book?.original_price || book?.orig || price);
  const isNew = (book?.book_type || 'reseller').toLowerCase() === 'new';
  const bookTag = isNew ? 'new' : 'resell';
  const categoryName = book?.category_id?.name || 'Academic';
  const mappings = book?.mappings || [];
  const discountPercent = origPrice > price ? Math.round(((origPrice - price) / origPrice) * 100) : 0;
  
  // Real data only: do not fabricate ratings if not in DB
  const rating = book?.rating && String(book.rating) !== '0.0★' && String(book.rating) !== '0' ? String(book.rating) : null;
  const reviewsCount = book?.reviews && String(book.reviews) !== '0' ? String(book.reviews) : null;
  const sellerName = book?.seller_id?.firstName ? `${book.seller_id.firstName} ${book.seller_id.lastName || ''}`.trim() : 'Marketplace Verified Seller';

  const imagesList = [
    { id: 'front', url: book?.image_front_url, label: 'Front Cover' },
    { id: 'back', url: book?.image_back_url, label: 'Back Cover' },
    { id: 'price', url: book?.price_page_image_url, label: 'MRP & Index' }
  ].filter(img => Boolean(img.url));

  const handleAddToCart = () => {
    if (!user) {
      showToast('Please <strong>sign in</strong> to add items to your cart', 'orange');
      navigate('/auth', { state: { from: { pathname: window.location.pathname } } });
      return;
    }
    const success = addToCart(book);
    if (success !== false) {
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2000);
    }
  };

  const handleBuyNow = () => {
    if (!user) {
      showToast('Please <strong>sign in</strong> to purchase books', 'orange');
      navigate('/auth', { state: { from: { pathname: window.location.pathname } } });
      return;
    }
    addToCart(book);
    showToast('Redirecting to <strong>Checkout</strong>', 'teal');
    navigate('/checkout');
  };

  const handleWishlistToggle = () => {
    setIsWishlisted(prev => {
      const next = !prev;
      showToast(next ? `Saved <strong>${book?.title}</strong> to wishlist` : `Removed from wishlist`, 'teal');
      return next;
    });
  };

  const handlePincodeCheck = (e) => {
    e.preventDefault();
    if (pincode.trim().length >= 6) {
      setPincodeChecked(true);
      showToast(`Delivery available for pincode <strong>${pincode}</strong> (Estimated 2–3 Days)`, 'teal');
    } else {
      showToast('Please enter a valid 6-digit pincode', 'orange');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0 font-sans">
        <Header />
        <CategorySubnav />
        <ProductDetailsSkeleton />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0 font-sans">
      <Header />
      <CategorySubnav />

      {/* Breadcrumbs Navigation */}
      <div className="bg-white border-b border-slate-200/90 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer font-medium">Home</button>
          <span>&rsaquo;</span>
          <button onClick={() => navigate('/books')} className="hover:text-slate-900 cursor-pointer font-medium">Books</button>
          <span>&rsaquo;</span>
          {book?.category_id?.parent_id?.name && (
            <>
              <button
                onClick={() => navigate('/books', { state: { category: book.category_id.parent_id.name } })}
                className="hover:text-[#0B444C] cursor-pointer font-medium"
              >
                {book.category_id.parent_id.name}
              </button>
              <span>&rsaquo;</span>
            </>
          )}
          <button
            onClick={() => navigate('/books', { state: { category: categoryName } })}
            className="hover:text-[#0B444C] cursor-pointer font-medium"
          >
            {categoryName}
          </button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900 truncate max-w-xs">{book?.title || 'Book Details'}</span>
        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 space-y-12">
        
        {/* Main 3-Column PDP Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Column 1: Image Gallery & Real Cover (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Main Image Display Box */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 relative overflow-hidden group">
              <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-slate-100 flex items-center justify-center">
                {selectedImage && !selectedImageError ? (
                  <img
                    src={selectedImage}
                    alt={book?.title}
                    onError={() => setSelectedImageError(true)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className={`w-full h-full ${book?.color || 'bg-[#0B393E]'} p-6 text-white flex flex-col justify-between relative`}>
                    <div className="text-[10px] font-mono uppercase tracking-wider bg-black/30 backdrop-blur-xs px-2 py-0.5 rounded w-max">
                      {categoryName}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg leading-tight line-clamp-4">{book?.title}</h3>
                      {book?.author_or_publisher && (
                        <p className="text-xs text-slate-300 pt-1">{book.author_or_publisher}</p>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-slate-300 border-t border-white/20 pt-2 flex items-center justify-between">
                      <span className="uppercase">{bookTag}</span>
                      <span>100% VERIFIED</span>
                    </div>
                  </div>
                )}

                {/* Floating Badges */}
                <div className="absolute top-3 left-3 flex flex-col gap-1 items-start">
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-md ${
                    isNew ? 'bg-blue-600 text-white' : 'bg-[#F39800] text-slate-950'
                  }`}>
                    {bookTag}
                  </span>
                  {discountPercent > 0 && (
                    <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-md">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>

                <button
                  onClick={handleWishlistToggle}
                  className={`absolute top-3 right-3 p-2.5 rounded-full backdrop-blur-md shadow-md transition cursor-pointer ${
                    isWishlisted ? 'bg-white text-rose-500' : 'bg-white/80 text-slate-700 hover:text-rose-500 hover:bg-white'
                  }`}
                  title="Wishlist"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
                </button>
              </div>

              {/* Thumbnail Selector Strip */}
              {imagesList.filter(img => Boolean(img.url)).length > 1 && (
                <div className="flex items-center gap-2 pt-3 justify-center">
                  {imagesList.filter(img => Boolean(img.url)).map((img) => (
                    <button
                      key={img.id}
                      onClick={() => {
                        setSelectedImage(img.url);
                        setSelectedImageError(false);
                      }}
                      className={`w-14 h-16 rounded-xl overflow-hidden border-2 transition cursor-pointer p-0.5 ${
                        selectedImage === img.url ? 'border-[#0B444C] shadow-xs' : 'border-slate-200 opacity-70 hover:opacity-100'
                      }`}
                      title={img.label}
                    >
                      <img
                        src={img.url}
                        alt={img.label}
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Seller Trust Card with Real Seller Info */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                LISTED &amp; VERIFIED BY
              </span>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#105963] text-white font-black text-sm flex items-center justify-center relative">
                    {sellerName?.[0]?.toUpperCase() || 'V'}
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold border-2 border-white">
                      ✓
                    </span>
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900">
                      {sellerName}
                    </h4>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Verified Reseller Account
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="inline-block bg-teal-50 text-[#0B444C] text-[10px] font-black px-2 py-0.5 rounded">
                    Quality Inspected
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* Column 2: Book Overview, Specifications & Details (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Title & Author Header */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-[#0B444C] text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase">
                  {categoryName}
                </span>
                {mappings.map(m => {
                  const optName = m.filter_option_id?.name || m.filter_option_id;
                  const grpName = m.filter_option_id?.filter_group_id?.name;
                  return (
                    <span key={m._id || m.id} className="bg-slate-200 text-slate-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                      {grpName ? `${grpName}: ${optName}` : optName}
                    </span>
                  );
                })}
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                {book?.title}
              </h1>

              {book?.author_or_publisher && (
                <p className="text-xs sm:text-sm text-slate-500">
                  Author / Publisher: <strong className="text-slate-900">{book.author_or_publisher}</strong>
                </p>
              )}

              {/* Real Rating or Status */}
              <div className="flex items-center gap-3 pt-1 text-xs">
                {rating ? (
                  <span className="bg-emerald-600 text-white font-bold px-2 py-0.5 rounded text-xs flex items-center gap-1 shadow-xs">
                    <Star className="w-3 h-3 fill-white text-white" /> {rating.replace('★', '')}
                  </span>
                ) : (
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Quality Verified
                  </span>
                )}
                {reviewsCount && (
                  <span className="text-slate-500 font-medium">({reviewsCount} customer reviews)</span>
                )}
                <span className="text-slate-300">|</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> In Stock
                </span>
              </div>
            </div>

            {/* Quality & Authenticity Guarantee Banner */}
            <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-4 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5 text-emerald-900">
                <strong className="font-extrabold block">FINDBOOKS Authenticity Guarantee</strong>
                <p className="text-emerald-800 text-[11px] leading-relaxed">
                  Verified {bookTag === 'new' ? 'brand-new bookstore copy' : 'clean student pre-owned textbook with intact binding, zero missing pages, and verified readability'}.
                </p>
              </div>
            </div>

            {/* Return Policy Notice based on book_type */}
            {bookTag === 'resell' ? (
              <div className="bg-amber-50/90 border border-amber-300/80 rounded-2xl p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5 text-amber-950">
                  <strong className="font-extrabold text-amber-900 block">No Return Policy (Resell Final Sale)</strong>
                  <p className="text-amber-900/90 text-[11px] leading-relaxed">
                    This is a student pre-owned textbook and has <strong>No Return Policy</strong>. Every resell book is checked upon pickup for full readability and intact pages. Only brand-new books qualify for 7-day returns.
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-blue-50/90 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5 text-blue-950">
                  <strong className="font-extrabold text-blue-900 block">7-Day Replacement / Return Guarantee</strong>
                  <p className="text-blue-900/90 text-[11px] leading-relaxed">
                    Brand new publisher copies are eligible for free doorstep return or replacement within 7 days of delivery.
                  </p>
                </div>
              </div>
            )}

            {/* Condition Check Breakdown */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">
                PHYSICAL CONDITION AUDIT
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Cover &amp; Spine Intact</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Zero Missing Pages</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Clean Legible Text</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Verified Edition</span>
                </div>
              </div>
            </div>

            {/* Details & Specs Tabs */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="flex border-b border-slate-200 text-xs font-bold text-slate-600 bg-slate-50/50">
                {['description', 'specifications', 'shipping'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-5 py-3 border-b-2 capitalize transition cursor-pointer font-bold ${
                      activeTab === tab
                        ? 'border-[#0B444C] text-[#0B444C] bg-white shadow-2xs'
                        : 'border-transparent hover:text-slate-900'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="p-5 text-xs text-slate-600 leading-relaxed">
                {activeTab === 'description' && (
                  <div className="space-y-3">
                    {book?.description ? (
                      <p className="whitespace-pre-line text-slate-700 leading-relaxed font-normal">{book.description}</p>
                    ) : (
                      <>
                        <p>
                          Official curriculum edition of <strong className="text-slate-900">{book?.title}</strong> for students and competitive exam aspirants.
                        </p>
                        <p>
                          Listed directly on FINDBOOKS as a verified <strong className="uppercase">{bookTag}</strong> edition. All listed books undergo doorstep inspection before final customer handover.
                        </p>
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'specifications' && (
                  <table className="w-full text-left border-collapse">
                    <tbody>
                      <tr className="border-b border-slate-100 py-2">
                        <td className="py-2 text-slate-400 font-bold w-1/3">Book Title</td>
                        <td className="py-2 text-slate-900 font-medium">{book?.title}</td>
                      </tr>
                      <tr className="border-b border-slate-100 py-2">
                        <td className="py-2 text-slate-400 font-bold">Category</td>
                        <td className="py-2 text-slate-900 font-medium">{categoryName}</td>
                      </tr>
                      {book?.author_or_publisher && (
                        <tr className="border-b border-slate-100 py-2">
                          <td className="py-2 text-slate-400 font-bold">Author / Publisher</td>
                          <td className="py-2 text-slate-900 font-medium">{book.author_or_publisher}</td>
                        </tr>
                      )}
                      <tr className="border-b border-slate-100 py-2">
                        <td className="py-2 text-slate-400 font-bold">Condition Type</td>
                        <td className="py-2 text-slate-900 font-medium uppercase">{bookTag}</td>
                      </tr>
                      <tr className="border-b border-slate-100 py-2">
                        <td className="py-2 text-slate-400 font-bold">Status</td>
                        <td className="py-2 text-emerald-700 font-bold">{book?.status || 'ACTIVE'}</td>
                      </tr>
                    </tbody>
                  </table>
                )}

                {activeTab === 'shipping' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-slate-800 font-bold">
                      <Truck className="w-4 h-4 text-[#F39800]" />
                      <span>Express Surface &amp; Air Courier</span>
                    </div>
                    <p className="text-slate-500 text-[11px] leading-relaxed">
                      Orders placed before 2:00 PM are dispatched on the same day. Tracking details are updated in your user dashboard under "Track Order".
                    </p>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Column 3: Sticky Buy Box & Pricing Card (3 cols) */}
          <div className="lg:col-span-3 space-y-5">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xl space-y-6 sticky top-24">
              
              {/* Price Block */}
              <div className="space-y-2 border-b border-slate-100 pb-5">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  DEAL PRICE ({bookTag})
                </span>
                <div className="flex items-baseline gap-2.5">
                  <span className="text-3xl font-black text-slate-900">₹{price}</span>
                  {origPrice > price && (
                    <span className="text-sm text-slate-400 line-through font-medium">₹{origPrice}</span>
                  )}
                </div>
                {discountPercent > 0 && (
                  <div className="inline-block bg-emerald-100 text-emerald-800 text-xs font-black px-2.5 py-1 rounded-full">
                    Save ₹{origPrice - price} ({discountPercent}% OFF)
                  </div>
                )}
              </div>

              {/* Real Pincode Delivery Estimator */}
              <form onSubmit={handlePincodeCheck} className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0B444C]" /> Check Delivery
                  </span>
                  <span className="text-emerald-700 font-extrabold text-[11px]">Fast Doorstep Delivery</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit pincode"
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-xs rounded-xl focus:outline-hidden focus:border-[#0B444C] font-mono font-bold"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer shrink-0"
                  >
                    Check
                  </button>
                </div>
                {pincodeChecked && (
                  <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    ⚡ Estimated delivery in 2–4 business days
                  </p>
                )}
              </form>

              {/* Return Policy Badge */}
              <div className={`p-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 ${
                bookTag === 'resell' 
                  ? 'bg-amber-50 text-amber-900 border-amber-200' 
                  : 'bg-emerald-50 text-emerald-900 border-emerald-200'
              }`}>
                {bookTag === 'resell' ? (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>No Return Policy (Resell Final Sale)</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>7-Day Return / Replacement Guarantee</span>
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-2">
                <button
                  onClick={handleAddToCart}
                  className={`w-full py-3.5 text-xs font-black rounded-xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer ${
                    isAdded
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#0B444C] hover:bg-[#08343A] text-white'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-4 h-4" /> Added to Cart!
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" /> Add to Cart
                    </>
                  )}
                </button>

                <button
                  onClick={handleBuyNow}
                  className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer transform hover:-translate-y-0.5"
                >
                  <Zap className="w-4 h-4 fill-slate-950" /> Buy Now
                </button>
              </div>

              {/* Trust Badges */}
              <div className="pt-2 border-t border-slate-100 space-y-2 text-[11px] text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>7-Day Return / Replacement Guarantee</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>Secure Razorpay / UPI Escrow Payments</span>
                </div>
              </div>

            </div>
          </div>

        </div>

        {/* Bottom Section: Related Books in this Category */}
        {relatedBooks.length > 0 && (
          <section className="space-y-6 pt-6 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#0B444C]">Recommendations</span>
                <h3 className="text-xl font-extrabold text-[#0B393E]">Customers Also Viewed</h3>
              </div>
              <button
                onClick={() => navigate('/books', { state: { category: categoryName } })}
                className="text-xs font-bold text-[#0B444C] hover:text-[#F39800] transition flex items-center gap-1 cursor-pointer"
              >
                More in {categoryName} <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {relatedBooks.map((relBook) => (
                <BookCard key={relBook._id || relBook.id} book={relBook} layoutMode="grid" />
              ))}
            </div>
          </section>
        )}

      </main>

      {/* Sticky Mobile Buy / Cart Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-3 z-40 lg:hidden shadow-2xl flex items-center justify-between gap-3">
        <div>
          <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{bookTag} Price</div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-black text-slate-900">₹{price}</span>
            {origPrice > price && (
              <span className="text-xs text-slate-400 line-through">₹{origPrice}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-xs justify-end">
          <button
            onClick={handleAddToCart}
            className="px-3.5 py-2.5 bg-[#0B444C] text-white font-extrabold text-xs rounded-xl shadow-xs transition flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>

          <button
            onClick={handleBuyNow}
            className="flex-1 py-2.5 bg-[#F39800] text-slate-950 font-black text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 fill-slate-950" />
            <span>Buy Now</span>
          </button>
        </div>
      </div>

      <Footer />
    </div>
  );
}
