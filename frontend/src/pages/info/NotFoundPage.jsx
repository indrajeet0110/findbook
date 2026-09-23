import React, { useState } from 'react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { 
  BookOpen, Search, Home, ArrowLeft, Shield, Truck, Compass, AlertTriangle, CornerDownRight, ExternalLink
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast, user } = useApp();
  const [query, setQuery] = useState('');

  const attemptedPath = location.pathname || 'unknown-endpoint';

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      showToast(`Searching for "<strong>${query}</strong>"`, 'teal');
      navigate('/books');
    }
  };

  const quickLinks = [
    { label: 'Browse Books', path: '/books' },
    { label: 'Sell Your Books', path: '/sell-books' },
    { label: 'Track Order', path: '/track-order' },
    { label: 'How It Works', path: '/how-it-works' },
    { label: 'Help & FAQs', path: '/help' },
    { label: 'Contact Support', path: '/contact-us' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col font-sans">
      <Header />

      {/* Breadcrumb status indicator */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-rose-600">404 Error: Page Not Found</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-12 md:py-20 w-full flex flex-col items-center justify-center text-center space-y-8">
        
        {/* Visual 404 Status Pill */}
        <div className="inline-flex items-center gap-2 bg-rose-50 border border-rose-200 px-3.5 py-1.5 rounded-full text-xs font-black text-rose-700 shadow-xs">
          <AlertTriangle className="w-4 h-4 text-rose-600" />
          <span>HTTP 404 &middot; ENDPOINT NOT FOUND</span>
        </div>

        {/* 404 Illustration with Book Element */}
        <div className="relative my-2">
          <div className="text-8xl sm:text-9xl md:text-[140px] font-black text-[#0B393E]/10 tracking-widest select-none leading-none">
            404
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-[#0B444C] text-[#F39800] shadow-2xl flex items-center justify-center rotate-6 hover:rotate-0 transition-transform">
              <BookOpen className="w-10 h-10 sm:w-12 sm:h-12" />
            </div>
          </div>
        </div>

        {/* Dynamic Endpoint Error Message */}
        <div className="space-y-3 max-w-xl">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#0B393E] leading-tight">
            Page Not Found on FINDBOOKS
          </h1>
          
          <div className="bg-white border border-slate-200 rounded-2xl p-4 text-left space-y-2 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <CornerDownRight className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span>Attempted Address:</span>
              <code className="bg-slate-100 text-rose-700 px-2 py-0.5 rounded font-mono text-xs break-all font-bold">
                {attemptedPath}
              </code>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              The requested URL endpoint could not be found or may have been updated. Please verify the URL or select a valid destination below.
            </p>
          </div>
        </div>

        {/* Role-Specific Direct Navigation Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => navigate(-1)}
            className="px-5 py-3 bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl border border-slate-200 shadow-xs transition flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>

          {user?.role === 'admin' && (
            <button
              onClick={() => navigate('/admin')}
              className="px-6 py-3 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
            >
              <Shield className="w-4 h-4 text-emerald-400" />
              Admin Console &rarr;
            </button>
          )}

          {user?.role === 'deliveryboy' && (
            <button
              onClick={() => navigate('/delivery-portal')}
              className="px-6 py-3 bg-[#0F172A] hover:bg-[#1E293B] text-white font-extrabold text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
            >
              <Truck className="w-4 h-4 text-sky-400" />
              Delivery Hub &rarr;
            </button>
          )}

          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Marketplace Home
          </button>
        </div>

        {/* In-Page Book Search Form */}
        <form onSubmit={handleSearch} className="w-full max-w-md relative pt-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search books, authors, or subjects..."
            className="w-full pl-11 pr-24 py-3.5 rounded-2xl bg-white border border-slate-200 text-xs sm:text-sm focus:outline-hidden focus:border-[#0B444C] shadow-xs text-slate-800"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-5.5" />
          <button
            type="submit"
            className="absolute right-2 top-3.5 px-4 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Popular Active Links */}
        <div className="space-y-2.5 pt-2 max-w-lg">
          <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider block">
            Verified Navigation Destinations
          </span>
          <div className="flex flex-wrap justify-center gap-2">
            {quickLinks.map((link, idx) => (
              <button
                key={idx}
                onClick={() => navigate(link.path)}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 shadow-xs transition cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
}

