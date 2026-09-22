import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Search, Heart, Bell, ShoppingCart, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Header({ searchPlaceholder = "Search 50,000+ books, authors, subjects..." }) {
  const { cartCount, showToast, user, unreadNotificationsCount } = useApp();
  const navigate = useNavigate();
  const [searchVal, setSearchVal] = useState("");

  const displayName = user ? (user.firstName || 'User') : 'Sign In';
  const initial = user ? (user.firstName?.[0] || 'U').toUpperCase() : '👤';

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchVal.trim()) {
      showToast(`Searching for "<strong>${searchVal}</strong>"`, 'teal');
      navigate('/catalog');
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-xs">
      <div className="max-w-[1360px] mx-auto px-4 py-3 flex items-center justify-between gap-4">
        
        {/* Brand Logo */}
        <div
          onClick={() => navigate('/')}
          className="flex items-center gap-2 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-[#0B393E] text-white font-extrabold text-lg flex items-center justify-center shadow-md group-hover:bg-[#08343A] transition">
            F
          </div>
          <span className="font-black text-xl tracking-tight text-[#0B393E]">
            FIND<span className="text-[#F39800]">BOOKS</span>
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="hidden lg:flex items-center gap-5 text-xs font-bold text-slate-700">
          <button onClick={() => navigate('/')} className="hover:text-[#F39800] transition cursor-pointer">Home</button>
          <button onClick={() => navigate('/catalog')} className="hover:text-[#F39800] transition cursor-pointer">Catalog</button>
          <button onClick={() => navigate('/how-it-works')} className="hover:text-[#F39800] transition cursor-pointer">How It Works</button>
          <button onClick={() => navigate('/reseller-program')} className="hover:text-[#F39800] transition cursor-pointer">Resellers</button>
          <button onClick={() => navigate('/help')} className="hover:text-[#F39800] transition cursor-pointer">Help Centre</button>
          <button onClick={() => navigate('/about')} className="hover:text-[#F39800] transition cursor-pointer">About</button>
          <button onClick={() => navigate('/contact-us')} className="hover:text-[#F39800] transition cursor-pointer">Contact Us</button>
        </nav>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="flex-1 max-w-xl hidden md:flex items-center bg-slate-100 rounded-full border border-slate-200 focus-within:border-[#0B444C] focus-within:bg-white transition">
          <div className="flex items-center gap-1.5 px-4 text-xs font-semibold text-slate-600 border-r border-slate-200 cursor-pointer py-2">
            <span>All Books</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <input
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full bg-transparent px-4 text-xs focus:outline-hidden text-slate-800 placeholder-slate-400"
          />
          <button
            type="submit"
            aria-label="Search"
            className="p-2 bg-[#0B444C] text-white rounded-full m-1 hover:bg-[#08343A] transition flex items-center justify-center cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => navigate('/sell-books')}
            className="hidden sm:inline-flex px-3.5 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-full transition shadow-xs cursor-pointer"
          >
            Sell Books
          </button>

          <button
            onClick={() => navigate('/wishlist')}
            className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition relative cursor-pointer"
            aria-label="Saved Wishlist"
            title="Wishlist"
          >
            <Heart className="w-5 h-5" />
          </button>

          <button
            onClick={() => navigate('/notifications')}
            className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition relative cursor-pointer"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-[#F39800] text-slate-950 font-bold text-[10px] rounded-full flex items-center justify-center">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => navigate('/checkout')}
            className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition relative cursor-pointer"
            aria-label="Shopping Cart"
            title="Shopping Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-[#105963] text-white font-bold text-[10px] rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          {/* Quick Role Portal Links */}
          {user?.role === 'admin' && (
            <button
              onClick={() => navigate('/admin')}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-[#0B444C] hover:bg-[#08343A] text-white text-[11px] font-extrabold rounded-full transition shadow-xs cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Admin Console
            </button>
          )}
          {user?.role === 'deliveryboy' && (
            <button
              onClick={() => navigate('/delivery-portal')}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-[11px] font-extrabold rounded-full transition shadow-xs cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
              Delivery Hub
            </button>
          )}

          {/* User Profile */}
          <div
            onClick={() => navigate(user ? '/profile' : '/auth')}
            className="flex items-center gap-2 pl-2 border-l border-slate-200 cursor-pointer hover:opacity-90 transition"
            title={user ? `Active Role: ${(user.role || 'user').toUpperCase()}` : 'Click to Sign In'}
          >
            <div className={`w-8 h-8 rounded-full text-white font-bold text-xs flex items-center justify-center shadow-xs ${
              user?.role === 'admin' ? 'bg-[#0B444C] ring-2 ring-emerald-400' :
              user?.role === 'deliveryboy' ? 'bg-[#0F172A] ring-2 ring-sky-400' : 'bg-[#105963]'
            }`}>
              {initial}
            </div>
            <div className="hidden xl:flex flex-col leading-tight text-left">
              <div className="flex items-center gap-1">
                <span className="text-xs font-bold text-slate-800">{displayName}</span>
                {user?.role && (
                  <span className={`text-[9px] font-black uppercase px-1.5 py-0.2 rounded ${
                    user.role === 'admin' ? 'bg-teal-100 text-teal-800' :
                    user.role === 'deliveryboy' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {user.role}
                  </span>
                )}
              </div>
              <span className="text-[10px] text-slate-400">{user?.email || 'Click to log in'}</span>
            </div>
          </div>
        </div>

      </div>
    </header>
  );
}
