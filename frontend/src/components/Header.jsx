import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Search, Bell, ShoppingCart, ChevronDown, Menu, X,
  Home, BookOpen, Mail,
  Plus, Shield, Truck, Sparkles, User, Package
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Header({ searchPlaceholder = "Search books by title, author, or subject..." }) {
  const { cartCount, showToast, user, unreadNotificationsCount } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchVal, setSearchVal] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  // Sync searchVal with URL query param
  useEffect(() => {
    const q = new URLSearchParams(location.search).get('search');
    if (q) setSearchVal(q);
    else if (!location.search.includes('search=')) setSearchVal('');
  }, [location.search]);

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
      showToast(`AI Searching for "<strong>${searchVal}</strong>"`, 'teal');
      navigate(`/books?search=${encodeURIComponent(searchVal.trim())}`);
      setShowMobileSearch(false);
    }
  };

  const navLinks = [
    { label: 'Catalog', path: '/books', icon: BookOpen },
    { label: 'About', path: '/about', icon: Sparkles },
    { label: 'Contact', path: '/contact-us', icon: Mail },
  ];

  return (
    <>
      <header className="bg-white border-b border-slate-200/90 sticky top-0 z-50 shadow-xs">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-3.5 flex items-center justify-between gap-4 lg:gap-8">

          {/* Left: Brand Logo & Mobile Trigger */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {/* Hamburger Button for Mobile / Tablet */}
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Open Navigation Menu"
              title="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Brand Logo */}
            <div
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 cursor-pointer group select-none"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#0B393E] text-white font-black text-base sm:text-lg flex items-center justify-center shadow-md group-hover:bg-[#08343A] group-hover:scale-105 transition-all">
                F
              </div>
              <div className="flex flex-col">
                <span className="font-black text-lg sm:text-xl tracking-tight text-[#0B393E] leading-none">
                  FIND<span className="text-[#F39800]">BOOKS</span>
                </span>
              </div>
            </div>
          </div>

          {/* Middle: Spacious E-Commerce Search Bar */}
          <form
            onSubmit={handleSearch}
            className="flex-1 max-w-2xl hidden md:flex items-center bg-slate-100/80 hover:bg-slate-100 rounded-full border border-slate-200/90 focus-within:border-[#0B444C] focus-within:bg-white focus-within:shadow-sm transition-all duration-200 h-11"
          >
            {/* Category Selector Pill */}
            <div
              onClick={() => navigate('/books')}
              className="flex items-center gap-1.5 px-4 text-xs font-bold text-slate-600 border-r border-slate-200/90 hover:text-slate-900 cursor-pointer h-full select-none"
            >
              <span>Books</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>

            {/* Search Input */}
            <input
              type="text"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent px-4 text-xs sm:text-sm focus:outline-hidden text-slate-800 placeholder-slate-400 font-medium"
            />

            {/* Search Button */}
            <button
              type="submit"
              aria-label="Search"
              className="h-8 w-8 bg-[#0B444C] hover:bg-[#08343A] text-white rounded-full mr-1.5 flex items-center justify-center cursor-pointer shadow-xs transition transform hover:scale-105 shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Right: Quick Links, Actions & Profile with Generous Spacing */}
          <div className="flex items-center gap-3 sm:gap-4 lg:gap-5 shrink-0">

            {/* Desktop Secondary Navigation Links */}
            <nav className="hidden xl:flex items-center gap-5 text-xs font-bold text-slate-600 pr-2">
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

            {/* Mobile Search Toggle */}
            <button
              onClick={() => setShowMobileSearch(prev => !prev)}
              className="md:hidden p-2 rounded-full text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Toggle Search"
              title="Search"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Sell Books CTA Button */}
            <button
              onClick={() => navigate('/sell-books')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-full shadow-xs hover:shadow-md transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Sell Books</span>
            </button>

            {/* Notifications Button */}
            <button
              onClick={() => navigate('/notifications')}
              className="p-2.5 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition relative cursor-pointer"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-[#F39800] text-slate-950 font-black text-[10px] rounded-full flex items-center justify-center ring-2 ring-white">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* Shopping Cart Button */}
            <button
              onClick={() => navigate('/checkout')}
              className="p-2.5 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition relative cursor-pointer flex items-center gap-2 group"
              aria-label="Shopping Cart"
              title="Shopping Cart"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 group-hover:text-[#0B444C] transition" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#0B444C] text-white font-bold text-[10px] rounded-full flex items-center justify-center ring-2 ring-white">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-slate-700 hidden lg:inline group-hover:text-[#0B444C] transition">
                Cart
              </span>
            </button>

            {/* Vertical Divider */}
            <div className="h-6 w-px bg-slate-200/80 hidden sm:block" />

            {/* User Profile Trigger */}
            <div
              onClick={() => navigate(user ? '/profile' : '/auth')}
              className="flex items-center gap-2.5 pl-1 cursor-pointer hover:opacity-90 transition group select-none"
              title={user ? `Signed in as ${displayName}` : 'Sign In / Register'}
            >
              {!user ? (
                <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200/90 flex items-center justify-center text-slate-500 shadow-xs group-hover:border-[#0B444C] group-hover:bg-slate-200/60 transition">
                  <User className="w-4 h-4 text-slate-500" />
                </div>
              ) : (
                <div className={`w-9 h-9 rounded-full text-white font-black text-xs flex items-center justify-center shadow-xs ring-2 ring-offset-2 transition ${
                  user?.role === 'admin'
                    ? 'bg-[#0B444C] ring-emerald-500'
                    : user?.role === 'deliveryboy'
                    ? 'bg-[#0F172A] ring-sky-500'
                    : 'bg-[#105963] ring-[#105963]'
                }`}>
                  {initial}
                </div>
              )}

              <div className="hidden lg:flex flex-col leading-tight text-left">
                <span className="text-xs font-extrabold text-slate-900 group-hover:text-[#F39800] transition line-clamp-1">
                  {user ? displayName : 'Sign In'}
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">
                  {user ? (user.role === 'admin' ? 'Admin' : 'Account') : 'Join Free'}
                </span>
              </div>
            </div>

          </div>
        </div>

        {/* Mobile Dropdown Search Input with Comfortable Padding */}
        {showMobileSearch && (
          <div className="md:hidden px-4 pb-3.5 pt-1.5 border-t border-slate-100 bg-white shadow-inner">
            <form onSubmit={handleSearch} className="flex items-center bg-slate-100 rounded-full border border-slate-200 px-3.5 py-2">
              <input
                type="text"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                placeholder="Search books, authors, exams..."
                className="w-full bg-transparent text-xs focus:outline-hidden text-slate-800 placeholder-slate-400 font-medium"
                autoFocus
              />
              <button
                type="submit"
                className="p-1.5 bg-[#0B444C] text-white rounded-full ml-1.5 hover:bg-[#08343A] transition"
                aria-label="Search"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* MOBILE LEFT SIDEBAR / DRAWER */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsDrawerOpen(false)}
          />

          {/* Drawer Panel */}
          <aside className="fixed inset-y-0 left-0 w-[82%] max-w-[300px] bg-white z-[101] shadow-2xl flex flex-col justify-between overflow-y-auto transform transition-transform duration-300">
            <div>
              {/* Drawer Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div
                  onClick={() => { navigate('/'); setIsDrawerOpen(false); }}
                  className="flex items-center gap-2.5 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-2xl bg-[#0B393E] text-white font-black text-base flex items-center justify-center shadow-md">
                    F
                  </div>
                  <span className="font-black text-lg tracking-tight text-[#0B393E]">
                    FIND<span className="text-[#F39800]">BOOKS</span>
                  </span>
                </div>

                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 rounded-full text-slate-500 hover:bg-slate-200/80 transition cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* User Account Tile in Drawer */}
              <div
                onClick={() => { navigate(user ? '/profile' : '/auth'); setIsDrawerOpen(false); }}
                className="p-4 mx-4 my-3 bg-[#0B393E]/5 hover:bg-[#0B393E]/10 rounded-2xl border border-[#0B393E]/10 flex items-center gap-3 cursor-pointer transition"
              >
                <div className="w-10 h-10 rounded-xl bg-[#0B393E] text-white font-black text-sm flex items-center justify-center">
                  {initial}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-black text-slate-900 truncate">
                    {user ? `Hello, ${displayName}` : 'Sign In / Register'}
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold truncate">
                    {user ? `${(user.role || 'user').toUpperCase()} ACCOUNT` : 'Manage your orders & books'}
                  </div>
                </div>
              </div>

              {/* Drawer Navigation Links */}
              <div className="px-4 py-2 space-y-1">
                <div className="text-[10px] font-black uppercase text-slate-400 px-3 py-1.5 tracking-wider">
                  Menu
                </div>

                <button
                  onClick={() => { navigate('/'); setIsDrawerOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-[#0B444C] transition text-left cursor-pointer"
                >
                  <Home className="w-4 h-4 text-slate-500" />
                  <span>Home</span>
                </button>

                <button
                  onClick={() => { navigate('/books'); setIsDrawerOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-[#0B444C] transition text-left cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-slate-500" />
                  <span>Browse Books Catalog</span>
                </button>

                <button
                  onClick={() => { navigate('/sell-books'); setIsDrawerOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-black text-amber-800 bg-amber-50 hover:bg-amber-100 transition text-left cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#F39800]" />
                  <span>Sell Pre-Owned Books</span>
                </button>

                <button
                  onClick={() => { navigate('/track-order'); setIsDrawerOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-[#0B444C] transition text-left cursor-pointer"
                >
                  <Package className="w-4 h-4 text-slate-500" />
                  <span>Track Your Order</span>
                </button>

                <button
                  onClick={() => { navigate('/about'); setIsDrawerOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-[#0B444C] transition text-left cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-slate-500" />
                  <span>About FINDBOOKS</span>
                </button>

                <button
                  onClick={() => { navigate('/contact-us'); setIsDrawerOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-[#0B444C] transition text-left cursor-pointer"
                >
                  <Mail className="w-4 h-4 text-slate-500" />
                  <span>Contact Us</span>
                </button>
              </div>

              {/* Special Role Links in Drawer */}
              {user?.role === 'admin' && (
                <div className="px-4 pt-3 border-t border-slate-100 mt-2">
                  <button
                    onClick={() => { navigate('/admin'); setIsDrawerOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-extrabold bg-[#0B444C] text-white hover:bg-[#08343A] transition text-left cursor-pointer shadow-xs"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Admin Control Dashboard</span>
                  </button>
                </div>
              )}

              {user?.role === 'deliveryboy' && (
                <div className="px-4 pt-3 border-t border-slate-100 mt-2">
                  <button
                    onClick={() => { navigate('/delivery-portal'); setIsDrawerOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-extrabold bg-[#0F172A] text-white hover:bg-[#1E293B] transition text-left cursor-pointer shadow-xs"
                  >
                    <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                    <span>Delivery Boy Portal</span>
                  </button>
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-500 text-center space-y-1">
              <p className="font-bold text-[#0B393E]">FINDBOOKS Academic Marketplace</p>
              <p className="text-[10px] text-slate-400">Doorstep Pickup &middot; 100% Verified Books</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
