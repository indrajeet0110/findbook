import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import Header from '../../components/Header';
import CategorySubnav from '../../components/CategorySubnav';
import Footer from '../../components/Footer';
import { Star, Truck, ShieldCheck, ShoppingCart, Zap, CheckCircle2, ChevronRight, Tag } from 'lucide-react';

import { useNavigate, useParams } from 'react-router-dom';
import { cachedFetch } from '../../utils/cache';
import { ProductDetailsSkeleton } from '../../components/skeletons';

export default function ProductDetailsPage() {
  const { showToast, setCartCount } = useApp();
  const navigate = useNavigate();
  const { id } = useParams();
  
  const [book, setBook] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('description');
  const [activeThumb, setActiveThumb] = useState(1);

  // Load product details with in-memory caching for instant load
  useEffect(() => {
    async function loadBookData() {
      try {
        setIsLoading(true);
        const url = id 
          ? `http://localhost:5000/api/books/${id}`
          : `http://localhost:5000/api/books`;
        
        const data = await cachedFetch(url, {}, { ttl: 180, tag: 'books' });
        
        if (id && data?.data) {
          setBook(data.data);
        } else if (!id && (data?.data?.length > 0 || Array.isArray(data) && data.length > 0)) {
          const firstBook = data?.data ? data.data[0] : data[0];
          // Fetch full book with mappings
          const fullData = await cachedFetch(`http://localhost:5000/api/books/${firstBook._id || firstBook.id}`, {}, { ttl: 180, tag: 'books' });
          setBook(fullData?.data || firstBook);
        }
      } catch (err) {
        console.warn('Failed to load book product details:', err);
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
  const categoryName = book?.category_id?.name || 'Books';
  const mappings = book?.mappings || [];

  const handleAddToCart = () => {
    setCartCount(prev => prev + 1);
    showToast(`Added <strong>${book?.title || 'Book'}</strong> to Cart`, 'teal');
  };

  const handleBuyNow = () => {
    showToast('Redirecting to <strong>Checkout</strong>', 'teal');
    navigate('/checkout');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0">
        <Header />
        <CategorySubnav />
        <ProductDetailsSkeleton />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0">
      <Header />
      <CategorySubnav />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <button onClick={() => navigate('/books')} className="hover:text-slate-900 cursor-pointer">Books</button>
          <span>&rsaquo;</span>
          <span className="hover:text-slate-900">{categoryName}</span>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">{book?.title || 'Book Details'}</span>
        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Cover Stage & Seller Info (3 cols) */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Main Book Cover Stage */}
          <div className="bg-[#0B393E] p-8 rounded-2xl text-white space-y-8 shadow-xl relative overflow-hidden border border-[#105963]/30 min-h-[340px] flex flex-col justify-between">
            <div className="text-xs font-black uppercase text-[#F39800] tracking-wider">
              {categoryName}
            </div>
            
            <div className="space-y-2">
              <h2 className="text-2xl font-black leading-tight">{book?.title || 'Higher Mathematics'}</h2>
              <p className="text-xs text-slate-300">{book?.author_or_publisher || book?.author || 'NCERT'}</p>
            </div>

            <div className="text-[10px] font-mono text-slate-400 border-t border-white/10 pt-4 flex items-center justify-between">
              <span className="uppercase font-bold tracking-wider">{bookTag}</span>
              <span>VERIFIED LISTING</span>
            </div>
          </div>

          {/* Seller Card */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">LISTED BY</span>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#105963] text-white font-black text-sm flex items-center justify-center relative">
                {book?.seller_id?.firstName?.[0]?.toUpperCase() || 'V'}
                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold border-2 border-white">
                  ✓
                </span>
              </div>

              <div>
                <h4 className="font-extrabold text-sm text-slate-900">
                  {book?.seller_id?.firstName ? `${book.seller_id.firstName} ${book.seller_id.lastName || ''}` : 'Verified Marketplace Seller'}
                </h4>
                <p className="text-xs text-slate-500">Verified Reseller</p>
              </div>
            </div>
          </div>

        </div>

        {/* Middle Column: Details & Condition Selector (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          <div className="space-y-2">
            {/* Real BookFilterMapping Badges */}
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

            <h1 className="text-2xl font-extrabold text-slate-900 leading-tight">
              {book?.title}
            </h1>

            <p className="text-xs text-slate-500">
              by <strong className="text-slate-800">{book?.author_or_publisher || book?.author}</strong>
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs bg-emerald-50 text-emerald-900 p-3 rounded-xl border border-emerald-100">
            <span className="font-bold bg-emerald-600 text-white px-2 py-0.5 rounded text-[11px]">Quality Checked</span>
            <span className="font-medium text-emerald-800">100% Genuine Listing &middot; Fast Doorstep Delivery</span>
          </div>

          {/* Condition Selector Box */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
            <div className="bg-[#F39800]/10 border border-[#F39800]/30 text-[#F39800] p-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider text-center">
              🔥 BOARD EXAM SALE &middot; ENDS IN 2D 14H
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black text-slate-900">₹{price}</span>
              <span className="text-sm text-slate-400 line-through">₹{origPrice}</span>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-2 py-0.5 rounded-full">
                {Math.round(((origPrice - price) / (origPrice || 1)) * 100)}% off
              </span>
            </div>

            {/* Book Type Badge */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
              <span>Listing Type: <strong className="text-emerald-700 font-bold uppercase">{bookTag}</strong></span>
              <span className="font-bold text-emerald-600">{isNew ? 'Brand New Edition' : 'Verified Resale Book'}</span>
            </div>
          </div>

          {/* Details Tabs */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="flex border-b border-slate-200 text-xs font-bold text-slate-600 overflow-x-auto">
              {['description', 'specifications', 'reviews'].map((t) => (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  className={`px-4 py-3 border-b-2 capitalize transition whitespace-nowrap cursor-pointer ${
                    activeTab === t
                      ? 'border-[#0B444C] text-[#0B444C] bg-slate-50'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="p-6 text-xs text-slate-600 leading-relaxed">
              {activeTab === 'description' && (
                <div className="space-y-4">
                  <p>
                    Verified <strong className="uppercase">{bookTag}</strong> book. Fast doorstep shipping available across India.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 font-mono text-[11px]">
                    <div className="bg-slate-50 p-2 rounded-lg"><span className="text-slate-400 block">CATEGORY</span><strong>{categoryName}</strong></div>
                    <div className="bg-slate-50 p-2 rounded-lg"><span className="text-slate-400 block">AUTHOR / PUB</span><strong>{book?.author_or_publisher || 'NCERT'}</strong></div>
                    <div className="bg-slate-50 p-2 rounded-lg"><span className="text-slate-400 block">TYPE</span><strong className="uppercase">{bookTag}</strong></div>
                    <div className="bg-slate-50 p-2 rounded-lg"><span className="text-slate-400 block">ORIGINAL MRP</span><strong>₹{origPrice}</strong></div>
                    <div className="bg-slate-50 p-2 rounded-lg"><span className="text-slate-400 block">STATUS</span><strong>{book?.status || 'ACTIVE'}</strong></div>
                    <div className="bg-slate-50 p-2 rounded-lg"><span className="text-slate-400 block">DELIVERY</span><strong>Standard Courier</strong></div>
                  </div>
                </div>
              )}

              {activeTab === 'specifications' && (
                <table className="w-full text-left border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-100 py-2"><td className="py-2 text-slate-400 font-bold">Category</td><td className="py-2 text-slate-800">{categoryName}</td></tr>
                    <tr className="border-b border-slate-100 py-2"><td className="py-2 text-slate-400 font-bold">Author / Publisher</td><td className="py-2 text-slate-800">{book?.author_or_publisher}</td></tr>
                    <tr className="border-b border-slate-100 py-2"><td className="py-2 text-slate-400 font-bold">Listing Type</td><td className="py-2 text-slate-800 uppercase">{bookTag}</td></tr>
                    <tr><td className="py-2 text-slate-400 font-bold">Listing Status</td><td className="py-2 text-slate-800">{book?.status || 'ACTIVE'}</td></tr>
                  </tbody>
                </table>
              )}

              {activeTab === 'reviews' && (
                <div className="space-y-3">
                  <h4 className="font-extrabold text-sm text-slate-900">Customer Feedback</h4>
                  <div className="p-4 bg-slate-50 rounded-xl text-center space-y-1">
                    <p className="text-slate-600 font-medium">No reviews posted yet for this listing.</p>
                    <p className="text-[11px] text-slate-400">Buyers can review this book once delivered.</p>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Buy Box Card (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-lg space-y-6 sticky top-24">
            
            <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
              <Truck className="w-5 h-5 text-[#105963] shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <div className="font-bold text-slate-900">Standard Delivery (3–5 Business Days)</div>
                <div className="text-slate-500">Available across all pincodes in India</div>
              </div>
            </div>

            {/* Price Table */}
            <div className="space-y-2 text-xs border-b border-slate-100 pb-4">
              <div className="flex justify-between text-slate-600">
                <span>Book price ({bookTag})</span>
                <span className="font-bold text-slate-900">₹{price}</span>
              </div>
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>Delivery</span>
                <span>FREE</span>
              </div>
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>Direct Marketplace Savings</span>
                <span>-₹{origPrice - price}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-100">
                <span>Total</span>
                <span className="text-[#0B393E]">₹{price}</span>
              </div>
            </div>

            {/* Action CTAs */}
            <div className="space-y-3">
              <button
                onClick={handleAddToCart}
                className="w-full py-3.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                Add to Cart
              </button>

              <button
                onClick={handleBuyNow}
                className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-slate-950" />
                Buy Now
              </button>
            </div>

            {/* Protection Box */}
            <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Buyer Protection</span>
              </div>
              <p className="text-emerald-800 text-[11px] leading-relaxed">
                7-day easy returns &middot; Full refund guarantee &middot; Razorpay secured payments.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 justify-center text-[10px] font-bold text-slate-500 pt-2">
              <span className="bg-slate-100 px-2 py-0.5 rounded">UPI</span>
              <span className="bg-slate-100 px-2 py-0.5 rounded">Card</span>
              <span className="bg-slate-100 px-2 py-0.5 rounded">Netbanking</span>
              <span className="bg-slate-100 px-2 py-0.5 rounded">COD</span>
            </div>

          </div>

        </div>

      </main>

      {/* Sticky Mobile Buy / Cart Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-3 z-40 lg:hidden shadow-2xl flex items-center justify-between gap-3">
        <div>
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">PRICE ({bookTag})</div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-black text-slate-900">₹{price}</span>
            {origPrice > price && (
              <span className="text-xs text-slate-400 line-through">₹{origPrice}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-xs justify-end">
          <button
            onClick={handleAddToCart}
            className="px-3.5 py-2.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>

          <button
            onClick={handleBuyNow}
            className="flex-1 py-2.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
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
