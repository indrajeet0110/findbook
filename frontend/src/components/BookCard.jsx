import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ShoppingBag, Check } from 'lucide-react';

export default function BookCard({ book, layoutMode = 'grid' }) {
  const navigate = useNavigate();
  const { addToCart, user, showToast } = useApp();
  const [isAdded, setIsAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!book) return null;

  const bookId = book._id || book.id;
  const title = book.title || 'Untitled Book';
  const author = book.author_or_publisher || book.author || '';
  const price = Number(book.expected_price ?? book.price ?? 0);
  const origPrice = Number(book.original_price ?? price);
  const isNew = (book.book_type || 'reseller').toLowerCase() === 'new';
  const bookTag = isNew ? 'new' : 'resell';
  const discountPercent = origPrice > price ? Math.round(((origPrice - price) / origPrice) * 100) : 0;
  const coverImage = book.image_front_url || null;

  const isSoldOut = (book.stock !== undefined && Number(book.stock) <= 0) || 
                    ['SOLD', 'SOLD_OUT', 'OUT_OF_STOCK', 'INACTIVE'].includes(String(book.status || '').toUpperCase());

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (isSoldOut) {
      showToast(`Sorry, <strong>${title}</strong> is Sold Out!`, 'orange');
      return;
    }
    if (!user) {
      showToast('Please <strong>sign in</strong> to add items to your cart', 'orange');
      navigate('/auth', { state: { from: { pathname: window.location.pathname } } });
      return;
    }
    const success = addToCart(book);
    if (success !== false) {
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 1800);
    }
  };

  const handleCardClick = () => {
    navigate(`/product/${bookId}`);
  };

  // List View Layout (Compact Horizontal)
  if (layoutMode === 'list') {
    return (
      <div
        onClick={handleCardClick}
        className={`bg-white rounded-xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-slate-300 transition-all duration-200 p-3 flex items-center gap-4 cursor-pointer group ${
          isSoldOut ? 'opacity-85' : ''
        }`}
      >
        {/* Book Cover */}
        <div className="relative w-20 h-24 sm:w-24 sm:h-28 rounded-lg overflow-hidden shrink-0 bg-slate-100 flex items-center justify-center">
          {coverImage && !imgError ? (
            <img
              src={coverImage}
              alt={title}
              onError={() => setImgError(true)}
              className={`w-full h-full object-contain group-hover:scale-105 transition-transform duration-300 ${
                isSoldOut ? 'grayscale-40 contrast-90' : ''
              }`}
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full bg-[#0B393E] p-2 text-white flex flex-col justify-between">
              <h4 className="font-bold text-[11px] leading-tight line-clamp-2">{title}</h4>
              {author && <span className="text-[9px] text-slate-300 truncate">{author}</span>}
            </div>
          )}

          <div className="absolute top-1 left-1 flex flex-col gap-1">
            <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded shadow-xs ${
              isSoldOut 
                ? 'bg-rose-600 text-white' 
                : (isNew ? 'bg-blue-600 text-white' : 'bg-[#F39800] text-slate-950')
            }`}>
              {isSoldOut ? 'SOLD OUT' : bookTag}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-1">
          <h3 className="font-bold text-sm text-slate-900 group-hover:text-[#0B444C] transition truncate">
            {title}
          </h3>
          {author && <p className="text-xs text-slate-500 font-medium truncate">{author}</p>}

          <div className="flex items-baseline gap-2 pt-0.5">
            <span className="text-base font-black text-slate-900">₹{price}</span>
            {origPrice > price && (
              <span className="text-xs text-slate-400 line-through font-medium">₹{origPrice}</span>
            )}
            {isSoldOut ? (
              <span className="bg-rose-100 text-rose-700 text-[10px] font-black px-1.5 py-0.5 rounded">
                OUT OF STOCK
              </span>
            ) : (
              discountPercent > 0 && (
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-1.5 py-0.5 rounded">
                  {discountPercent}% OFF
                </span>
              )
            )}
          </div>
        </div>

        {/* Add to Cart */}
        <button
          onClick={handleAddToCart}
          disabled={isSoldOut}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1.5 shrink-0 ${
            isSoldOut
              ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              : isAdded 
                ? 'bg-emerald-600 text-white cursor-pointer' 
                : 'bg-[#F39800] hover:bg-[#E08B00] text-slate-950 cursor-pointer'
          }`}
        >
          {isSoldOut ? (
            'Sold Out'
          ) : isAdded ? (
            <>
              <Check className="w-3.5 h-3.5" /> Added
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" /> Add
            </>
          )}
        </button>
      </div>
    );
  }

  // Default: Grid Layout (Compact Vertical Height)
  return (
    <div
      onClick={handleCardClick}
      className={`bg-white rounded-xl border border-slate-200/90 shadow-2xs hover:shadow-lg hover:border-slate-300 transition-all duration-200 overflow-hidden flex flex-col justify-between group cursor-pointer ${
        isSoldOut ? 'opacity-85' : ''
      }`}
    >
      {/* Book Cover Frame - Shows image fully and uncropped */}
      <div className="relative aspect-[3/4] w-full bg-slate-100/80 overflow-hidden border-b border-slate-100 flex items-center justify-center p-2">
        {coverImage && !imgError ? (
          <img
            src={coverImage}
            alt={title}
            onError={() => setImgError(true)}
            className={`w-full h-full object-contain drop-shadow-xs group-hover:scale-105 transition-transform duration-300 ${
              isSoldOut ? 'grayscale-40 contrast-90' : ''
            }`}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-[#0B393E] p-3 text-white flex flex-col justify-between relative rounded">
            <div className="absolute inset-y-0 left-0 w-2 bg-black/20 pointer-events-none" />
            <h4 className="font-bold text-xs leading-snug line-clamp-3">{title}</h4>
            {author && <p className="text-[10px] text-slate-300 truncate">{author}</p>}
          </div>
        )}

        {/* Top Badges (New/Resell + Sold Out + Discount) */}
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1 z-10">
          <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shadow-xs ${
            isSoldOut
              ? 'bg-rose-600 text-white'
              : (isNew ? 'bg-blue-600 text-white' : 'bg-[#F39800] text-slate-950')
          }`}>
            {isSoldOut ? 'SOLD OUT' : bookTag}
          </span>
          {!isSoldOut && discountPercent > 0 && (
            <span className="bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-md shadow-xs">
              {discountPercent}% OFF
            </span>
          )}
        </div>
      </div>

      {/* Compact Details Section */}
      <div className="p-3 flex-1 flex flex-col justify-between gap-2">
        <div className="space-y-0.5">
          <h4
            className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-[#0B444C] transition line-clamp-1 leading-snug"
            title={title}
          >
            {title}
          </h4>
          {author && (
            <p className="text-[11px] text-slate-500 font-medium truncate">
              {author}
            </p>
          )}
        </div>

        {/* Price & Add to Cart Inline Bar */}
        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm sm:text-base font-black text-slate-900">₹{price}</span>
            {origPrice > price && (
              <span className="text-[11px] text-slate-400 line-through font-medium">₹{origPrice}</span>
            )}
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isSoldOut}
            className={`py-1.5 px-3 text-xs font-bold rounded-lg transition duration-150 flex items-center gap-1 shrink-0 ${
              isSoldOut
                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                : isAdded
                  ? 'bg-emerald-600 text-white cursor-pointer'
                  : 'bg-[#F39800] hover:bg-[#E08B00] text-slate-950 cursor-pointer'
            }`}
            title={isSoldOut ? "Sold Out" : "Add to Cart"}
          >
            {isSoldOut ? (
              'Sold Out'
            ) : isAdded ? (
              <>
                <Check className="w-3 h-3" /> Added
              </>
            ) : (
              <>
                <ShoppingBag className="w-3 h-3" /> Add
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
