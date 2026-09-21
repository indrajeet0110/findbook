import React, { useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { 
  Heart, ShoppingCart, Trash2, ArrowRight, Sparkles, 
  Share2, ShieldCheck, Tag, BookOpen, AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function WishlistPage() {
  const navigate = useNavigate();
  const { cartCount, setCartCount, showToast } = useApp();

  // Dynamic wishlist state loaded from user storage
  const [wishlistItems, setWishlistItems] = useState(() => {
    const saved = localStorage.getItem('findbooks_wishlist');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  const handleRemove = (id, title) => {
    setWishlistItems(prev => prev.filter(item => item.id !== id));
    showToast(`Removed "<strong>${title}</strong>" from your wishlist`, 'orange');
  };

  const handleMoveToCart = (item) => {
    setCartCount(prev => prev + 1);
    setWishlistItems(prev => prev.filter(i => i.id !== item.id));
    showToast(`Moved "<strong>${item.title}</strong>" to Cart!`, 'teal');
  };

  const handleMoveAllToCart = () => {
    if (wishlistItems.length === 0) return;
    setCartCount(prev => prev + wishlistItems.length);
    setWishlistItems([]);
    showToast(`Moved all ${wishlistItems.length} books to your cart!`, 'teal');
    navigate('/checkout');
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Wishlist link copied to clipboard!', 'teal');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />

      {/* Breadcrumb */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Saved Wishlist</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-12 w-full space-y-10">
        
        {/* Wishlist Header */}
        <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#105963] uppercase tracking-wider">
              <Heart className="w-3.5 h-3.5 fill-[#F39800] text-[#F39800]" />
              Saved For Later
            </div>
            <h1 className="text-3xl font-black text-[#0B393E]">My Wishlist ({wishlistItems.length} items)</h1>
            <p className="text-xs text-slate-500">Books you've bookmarked with real-time price drop notifications.</p>
          </div>

          {wishlistItems.length > 0 && (
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={handleShare}
                className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 flex items-center gap-1.5 transition cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
              <button
                onClick={handleMoveAllToCart}
                className="px-5 py-2.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-xs transition cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                Move All to Cart
              </button>
            </div>
          )}
        </section>

        {/* Wishlist Content */}
        {wishlistItems.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center space-y-5 max-w-lg mx-auto shadow-xs">
            <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Heart className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-800">Your wishlist is currently empty</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Save textbooks and novels you're eyeing to monitor price drops and instant availability.
              </p>
            </div>
            <button
              onClick={() => navigate('/catalog')}
              className="px-6 py-3 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-md transition inline-flex items-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Explore Book Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlistItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group"
              >
                <div className="relative">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-48 object-cover group-hover:scale-103 transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs text-[10px] font-black text-[#0B444C] shadow-xs">
                    {item.condition}
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-black shadow-xs">
                    {item.savings}
                  </span>
                  {item.priceDropped && (
                    <div className="absolute bottom-2 left-2 bg-[#F39800] text-slate-950 text-[10px] font-extrabold px-2.5 py-0.5 rounded-md flex items-center gap-1 shadow-sm">
                      <Tag className="w-3 h-3" /> Price dropped ₹{item.dropAmount}!
                    </div>
                  )}
                </div>

                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">{item.subject}</span>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500">By {item.author}</p>
                    <div className="flex items-center gap-1 text-[11px] text-emerald-700 pt-1 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{item.seller}</span>
                    </div>
                  </div>

                  <div className="space-y-4 pt-3 border-t border-slate-100">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-xl font-black text-[#0B393E]">₹{item.sellingPrice}</span>
                        <span className="text-xs text-slate-400 line-through ml-2">₹{item.originalPrice}</span>
                      </div>
                      <span className="text-xs font-bold text-emerald-600">In Stock</span>
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                      <button
                        onClick={() => handleMoveToCart(item)}
                        className="col-span-4 py-2.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        Move to Cart
                      </button>
                      <button
                        onClick={() => handleRemove(item.id, item.title)}
                        aria-label="Remove item"
                        className="py-2.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 rounded-xl transition flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}
