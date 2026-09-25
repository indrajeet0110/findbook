import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Heart, ShoppingBag, Star, Check, ShieldCheck } from 'lucide-react';

export default function BookCard({ book, layoutMode = 'grid' }) {
  const navigate = useNavigate();
  const { addToCart, showToast } = useApp();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!book) return null;

  const bookId = book._id || book.id;
  const title = book.title || 'Untitled Book';
  const author = book.author_or_publisher || book.author || '';
  const categoryName = book.category_id?.name || 'Academic';
  const price = Number(book.expected_price ?? book.price ?? 0);
  const origPrice = Number(book.original_price ?? book.orig ?? price);
  const isNew = (book.book_type || 'reseller').toLowerCase() === 'new';
  const bookTag = isNew ? 'new' : 'resell';
  const discountPercent = origPrice > price ? Math.round(((origPrice - price) / origPrice) * 100) : 0;
  
  // Real data only: do not fabricate ratings or review counts if not present in DB
  const rating = book.rating && String(book.rating) !== '0.0★' && String(book.rating) !== '0' ? String(book.rating) : null;
  const reviewsCount = book.reviews && String(book.reviews) !== '0' ? String(book.reviews) : null;
  const coverImage = book.image_front_url || null;
  const coverBg = book.color || 'bg-[#0B393E]';

  const handleWishlistToggle = (e) => {
    e.stopPropagation();
    setIsWishlisted(prev => {
      const next = !prev;
      showToast(next ? `Added <strong>${title}</strong> to Wishlist` : `Removed <strong>${title}</strong> from Wishlist`, 'teal');
      return next;
    });
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    addToCart(book);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1800);
  };

  const handleCardClick = () => {
    navigate(`/product/${bookId}`);
  };

  if (layoutMode === 'list') {
    return (
      <div
        onClick={handleCardClick}
        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-xl transition-all duration-300 p-4 flex flex-col sm:flex-row items-center gap-5 cursor-pointer group"
      >
        {/* Book Cover */}
        <div className="relative w-32 sm:w-36 h-48 rounded-xl overflow-hidden shrink-0 shadow-md bg-slate-100 flex items-center justify-center">
          {coverImage && !imgError ? (
            <img
              src={coverImage}
              alt={title}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className={`w-full h-full ${coverBg} p-3 text-white flex flex-col justify-between relative`}>
              <div className="text-[9px] font-mono uppercase tracking-wider bg-black/30 backdrop-blur-xs px-1.5 py-0.5 rounded w-max">
                {categoryName}
              </div>
              <h4 className="font-bold text-xs leading-snug line-clamp-3">{title}</h4>
              {author && <span className="text-[9px] text-slate-300 truncate">{author}</span>}
            </div>
          )}

          {/* Condition Tag */}
          <span className={`absolute top-2 left-2 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs ${
            isNew ? 'bg-blue-600 text-white' : 'bg-[#F39800] text-slate-950'
          }`}>
            {bookTag}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 w-full space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#105963] bg-teal-50 px-2 py-0.5 rounded">
                {categoryName}
              </span>
              <h3 className="font-bold text-base text-slate-900 group-hover:text-[#F39800] transition line-clamp-1 mt-1">
                {title}
              </h3>
              {author && <p className="text-xs text-slate-500 font-medium">by {author}</p>}
            </div>

            <button
              onClick={handleWishlistToggle}
              className={`p-2 rounded-full transition cursor-pointer ${
                isWishlisted ? 'text-rose-500 bg-rose-50' : 'text-slate-400 hover:text-rose-500 hover:bg-slate-100'
              }`}
              title="Add to wishlist"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {rating && (
              <span className="bg-emerald-50 text-emerald-800 font-bold px-1.5 py-0.5 rounded text-[11px] flex items-center gap-1 border border-emerald-200/50">
                <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" /> {rating.replace('★', '')}
              </span>
            )}
            {reviewsCount && (
              <span className="text-slate-400 text-xs">({reviewsCount} ratings)</span>
            )}
            <span className="text-emerald-700 text-xs font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Verified Listing
            </span>
          </div>

          <div className="flex items-baseline gap-2.5 pt-1">
            <span className="text-xl font-black text-slate-900">₹{price}</span>
            {origPrice > price && (
              <span className="text-xs text-slate-400 line-through font-medium">₹{origPrice}</span>
            )}
            {discountPercent > 0 && (
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                {discountPercent}% OFF
              </span>
            )}
          </div>

          <div className="pt-2 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">
              ⚡ Free Doorstep Delivery in 2–4 days
            </span>
            <button
              onClick={handleAddToCart}
              className={`px-4 py-2 text-xs font-extrabold rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-xs ${
                isAdded 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-[#F39800] hover:bg-[#E08B00] text-slate-950'
              }`}
            >
              {isAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Added!
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Default: Grid Layout
  return (
    <div
      onClick={handleCardClick}
      className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between group cursor-pointer"
    >
      {/* Book Cover Frame */}
      <div className="relative aspect-[3/4] w-full bg-slate-100 overflow-hidden border-b border-slate-100 flex items-center justify-center">
        {coverImage && !imgError ? (
          <img
            src={coverImage}
            alt={title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className={`w-full h-full ${coverBg} p-5 text-white flex flex-col justify-between relative`}>
            <div className="absolute inset-y-0 left-0 w-3 bg-black/20 pointer-events-none" />
            <div className="text-[9px] font-mono uppercase tracking-wider bg-black/30 backdrop-blur-xs px-2 py-0.5 rounded w-max">
              {categoryName}
            </div>
            <div className="space-y-1.5">
              <h4 className="font-bold text-sm leading-snug line-clamp-3 drop-shadow-sm">{title}</h4>
              {author && <p className="text-[10px] text-slate-300 line-clamp-1">{author}</p>}
            </div>
            <div className="text-[9px] font-bold text-slate-300 border-t border-white/20 pt-1.5 flex items-center justify-between">
              <span>FINDBOOKS</span>
              <span className="uppercase">{bookTag}</span>
            </div>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start z-10">
          <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm ${
            isNew ? 'bg-blue-600 text-white' : 'bg-[#F39800] text-slate-950'
          }`}>
            {bookTag}
          </span>
          {discountPercent > 0 && (
            <span className="bg-emerald-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full shadow-sm">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleWishlistToggle}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full backdrop-blur-md transition cursor-pointer z-10 shadow-sm ${
            isWishlisted 
              ? 'bg-white text-rose-500 shadow-md' 
              : 'bg-white/80 text-slate-600 hover:text-rose-500 hover:bg-white'
          }`}
          title="Add to Wishlist"
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-rose-500' : ''}`} />
        </button>
      </div>

      {/* Book Information Section */}
      <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#105963] block truncate">
            {categoryName}
          </span>
          <h4 className="font-bold text-sm text-slate-900 group-hover:text-[#F39800] transition line-clamp-2 leading-tight">
            {title}
          </h4>
          {author && (
            <p className="text-xs text-slate-500 font-medium truncate">
              {author}
            </p>
          )}
        </div>

        {/* Real Rating or Status */}
        <div className="flex items-center justify-between text-xs pt-1">
          {rating ? (
            <span className="bg-emerald-50 text-emerald-800 font-bold px-1.5 py-0.5 rounded text-[10px] flex items-center gap-1 border border-emerald-200/50">
              <Star className="w-2.5 h-2.5 fill-emerald-600 text-emerald-600" /> {rating.replace('★', '')}
            </span>
          ) : (
            <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified
            </span>
          )}
          {reviewsCount ? (
            <span className="text-[10px] text-slate-400 font-medium">
              {reviewsCount} reviews
            </span>
          ) : (
            <span className="text-[10px] text-slate-400 capitalize">
              {book.status || 'Active'}
            </span>
          )}
        </div>

        {/* Price Container */}
        <div className="pt-1 border-t border-slate-100">
          <div className="flex items-baseline gap-2">
            <span className="text-base sm:text-lg font-black text-slate-900">₹{price}</span>
            {origPrice > price && (
              <span className="text-xs text-slate-400 line-through font-medium">₹{origPrice}</span>
            )}
          </div>
          <p className="text-[10px] text-slate-400 pt-0.5">
            {isNew ? 'Brand new edition' : 'Pre-owned verified'}
          </p>
        </div>

        {/* Add to Cart CTA */}
        <button
          onClick={handleAddToCart}
          className={`w-full py-2 px-3 text-xs font-extrabold rounded-xl transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-xs mt-1 ${
            isAdded
              ? 'bg-emerald-600 text-white'
              : 'bg-[#F39800] hover:bg-[#E08B00] text-slate-950'
          }`}
        >
          {isAdded ? (
            <>
              <Check className="w-3.5 h-3.5" /> Added to Cart
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
            </>
          )}
        </button>
      </div>
    </div>
  );
}
