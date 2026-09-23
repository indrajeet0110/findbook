import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Search, Bell, ShoppingCart, ChevronDown, Menu, X,
  Home, BookOpen, Mail,
  Plus, Shield, Truck, Sparkles
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Header({ searchPlaceholder = "Search books, authors, subjects..." }) {
  const { cartCount, showToast, user, unreadNotificationsCount } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchVal, setSearchVal] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  // Close drawer on route change
  useEffect(() => {
    setIsDrawerOpen(false);
  }, [location.pathname]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isDrawerOpen]);

  const displayName = user ? (user.firstName || 'User') : 'Guest';
  const initial = user ? (user.firstName?.[0] || 'U').toUpperCase() : 'G';

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchVal.trim()) {
      showToast(`Searching for "<strong>${searchVal}</strong>"`, 'teal');
      navigate('/books');
      setShowMobileSearch(false);
    }
  };

  const navLinks = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Books', path: '/books', icon: BookOpen },
    { label: 'About', path: '/about', icon: Sparkles },
    { label: 'Contact Us', path: '/contact-us', icon: Mail },
  ];

  return (
    <>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-xs">
        <div className="max-w-[1360px] mx-auto px-2.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-4">

          {/* Left: Mobile Menu Trigger + Brand Logo */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Hamburger Button for Mobile / Tablet */}
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="lg:hidden p-1.5 sm:p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Open Navigation Menu"
              title="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Brand Logo */}
            <div
              onClick={() => navigate('/')}
              className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group"
            >
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-[#0B393E] text-white font-extrabold text-sm sm:text-lg flex items-center justify-center shadow-md group-hover:bg-[#08343A] transition">
                F
              </div>
              <span className="font-black text-base sm:text-xl tracking-tight text-[#0B393E]">
                FIND<span className="text-[#F39800]">BOOKS</span>
              </span>
            </div>
          </div>

          {/* Desktop Navigation Links (hidden on mobile) */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-bold text-slate-700">
            {navLinks.map((link) => (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className={`transition cursor-pointer hover:text-[#F39800] ${
                  location.pathname === link.path ? 'text-[#0B444C] font-extrabold' : ''
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Desktop Search Bar (hidden on mobile) */}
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

          {/* Right Action Icons & User Info (Visible directly on top bar) */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            {/* Mobile Search Toggle */}
            <button
              onClick={() => setShowMobileSearch(prev => !prev)}
              className="md:hidden p-1.5 sm:p-2 rounded-full text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Toggle Search"
              title="Search"
            >
              <Search className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </button>

            {/* Desktop Sell Books Button (hidden on mobile screen) */}
            <button
              onClick={() => navigate('/sell-books')}
              className="hidden sm:inline-flex px-3.5 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-full transition shadow-xs cursor-pointer"
            >
              Sell Books
            </button>

            {/* Notifications Button (Visible on mobile screen UI) */}
            <button
              onClick={() => navigate('/notifications')}
              className="p-1.5 sm:p-2 rounded-full text-slate-600 hover:bg-slate-100 transition relative cursor-pointer"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#F39800] text-slate-950 font-bold text-[10px] rounded-full flex items-center justify-center">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* Shopping Cart Button (Visible on mobile screen UI) */}
            <button
              onClick={() => navigate('/checkout')}
              className="p-1.5 sm:p-2 rounded-full text-slate-600 hover:bg-slate-100 transition relative cursor-pointer"
              aria-label="Shopping Cart"
              title="Shopping Cart"
            >
              <ShoppingCart className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#105963] text-white font-bold text-[10px] rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Quick Role Portal Links (Desktop only, hidden on mobile) */}
            {user?.role === 'admin' && (
              <button
                onClick={() => navigate('/admin')}
                className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 bg-[#0B444C] hover:bg-[#08343A] text-white text-[11px] font-extrabold rounded-full transition shadow-xs cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Admin Console
              </button>
            )}
            {user?.role === 'deliveryboy' && (
              <button
                onClick={() => navigate('/delivery-portal')}
                className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-[11px] font-extrabold rounded-full transition shadow-xs cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                Delivery Hub
              </button>
            )}

            {/* User Profile Trigger (Visible on mobile screen and desktop) */}
            <div
              onClick={() => navigate(user ? '/profile' : '/auth')}
              className="flex items-center gap-2 pl-1 sm:pl-2 sm:border-l sm:border-slate-200 cursor-pointer hover:opacity-90 transition group"
              title={user ? `Logged in as: ${displayName} (${(user.role || 'user').toUpperCase()})` : 'Guest User - Click to Sign In'}
            >
              {!user ? (
                <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-500 shadow-xs ring-2 ring-slate-200/60 group-hover:border-[#0B444C] transition overflow-hidden">
                  <svg className="w-4.5 h-4.5 text-slate-400 mt-1" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  </svg>
                </div>
              ) : (
                <div className={`w-8 h-8 rounded-full text-white font-bold text-xs flex items-center justify-center shadow-xs ${
                  user?.role === 'admin' ? 'bg-[#0B444C] ring-2 ring-emerald-400' :
                  user?.role === 'deliveryboy' ? 'bg-[#0F172A] ring-2 ring-sky-400' : 'bg-[#105963]'
                }`}>
                  {initial}
                </div>
              )}

              <div className="hidden xl:flex flex-col leading-tight text-left">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-slate-800">{displayName}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Search Input */}
        {showMobileSearch && (
          <div className="md:hidden px-4 pb-3 pt-1 border-t border-slate-100 bg-white">
            <form onSubmit={handleSearch} className="flex items-center bg-slate-100 rounded-full border border-slate-200 px-3 py-1.5">
              <input
                type="text"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                placeholder="Search books, authors, subjects..."
                className="w-full bg-transparent text-xs focus:outline-hidden text-slate-800 placeholder-slate-400"
                autoFocus
              />
              <button
                type="submit"
                className="p-1.5 bg-[#0B444C] text-white rounded-full ml-1"
                aria-label="Search"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* MOBILE LEFT SIDEBAR / DRAWER */}
      {/* Contains ONLY the options that are hidden when the screen becomes small */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsDrawerOpen(false)}
          />

          {/* Drawer Panel */}
          <aside className="fixed inset-y-0 left-0 w-[80%] max-w-[280px] bg-white z-[101] shadow-2xl flex flex-col justify-between overflow-y-auto transform transition-transform duration-300">
            <div>
              {/* Drawer Header */}
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div
                  onClick={() => { navigate('/'); setIsDrawerOpen(false); }}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-xl bg-[#0B393E] text-white font-extrabold text-base flex items-center justify-center shadow-md">
                    F
                  </div>
                  <span className="font-black text-lg tracking-tight text-[#0B393E]">
                    FIND<span className="text-[#F39800]">BOOKS</span>
                  </span>
                </div>

                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 rounded-full text-slate-500 hover:bg-slate-200 transition cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Sell Books Action (hidden on mobile header) */}
              <div className="p-4 border-b border-slate-100">
                <button
                  onClick={() => { navigate('/sell-books'); setIsDrawerOpen(false); }}
                  className="w-full py-2.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Sell Books
                </button>
              </div>

              {/* Role Portals (hidden on mobile header) */}
              {user?.role === 'admin' && (
                <div className="p-3 bg-teal-50 border-b border-teal-100">
                  <button
                    onClick={() => { navigate('/admin'); setIsDrawerOpen(false); }}
                    className="w-full flex items-center justify-between p-2 rounded-lg bg-[#0B444C] text-white text-xs font-bold cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-400" /> Admin Console
                    </span>
                    <span className="text-[10px] bg-emerald-400 text-slate-950 px-1.5 py-0.5 rounded font-black">Admin</span>
                  </button>
                </div>
              )}
              {user?.role === 'deliveryboy' && (
                <div className="p-3 bg-sky-50 border-b border-sky-100">
                  <button
                    onClick={() => { navigate('/delivery-portal'); setIsDrawerOpen(false); }}
                    className="w-full flex items-center justify-between p-2 rounded-lg bg-[#0F172A] text-white text-xs font-bold cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-sky-400" /> Delivery Hub
                    </span>
                    <span className="text-[10px] bg-sky-400 text-slate-950 px-1.5 py-0.5 rounded font-black">Fleet</span>
                  </button>
                </div>
              )}

              {/* Navigation Menu Links (hidden on mobile header) */}
              <div className="p-3 space-y-1.5">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Navigation
                </div>
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const isActive = location.pathname === link.path;
                  return (
                    <button
                      key={link.path}
                      onClick={() => { navigate(link.path); setIsDrawerOpen(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition text-left cursor-pointer ${
                        isActive
                          ? 'bg-[#0B444C] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isActive ? 'text-[#F39800]' : 'text-slate-500'}`} />
                      <span>{link.label}</span>
                    </button>
                  );
                })}
              </div>

            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-400 text-center">
              FINDBOOKS &middot; Marketplace
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
