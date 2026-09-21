import React, { useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { 
  BookOpen, Search, Home, ArrowLeft, Sparkles, Compass, HelpCircle 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [query, setQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      showToast(`Searching for "${query}"`, 'teal');
      navigate('/catalog');
    }
  };

  const quickLinks = [
    { label: 'Browse Catalog', path: '/catalog' },
    { label: 'Sell Books', path: '/sell-books' },
    { label: 'Track Order', path: '/track-order' },
    { label: 'How It Works', path: '/how-it-works' },
    { label: 'Help Centre', path: '/help' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-16 w-full flex flex-col items-center justify-center text-center space-y-8">
        
        {/* Visual 404 Illustration */}
        <div className="relative">
          <div className="text-8xl md:text-9xl font-black text-[#0B393E]/15 tracking-widest select-none">
            404
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 rounded-3xl bg-[#0B444C] text-[#F39800] shadow-2xl flex items-center justify-center rotate-6 hover:rotate-0 transition-transform">
              <BookOpen className="w-10 h-10" />
            </div>
          </div>
        </div>

        {/* Text Details */}
        <div className="space-y-3 max-w-lg">
          <h1 className="text-3xl md:text-4xl font-black text-[#0B393E]">
            Lost in the Library?
          </h1>
          <p className="text-slate-500 text-sm md:text-base leading-relaxed">
            The page you are searching for might have been moved, deleted, or never existed in our bookshelf.
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="w-full max-w-md relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search books, authors, subjects instead..."
            className="w-full pl-11 pr-24 py-3.5 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B444C] shadow-xs text-slate-800"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-4" />
          <button
            type="submit"
            className="absolute right-2 top-2 px-4 py-1.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Quick Links */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
            Popular Destinations
          </span>
          <div className="flex flex-wrap justify-center gap-2">
            {quickLinks.map((link, idx) => (
              <button
                key={idx}
                onClick={() => navigate(link.path)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 transition cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>

        {/* Return Button */}
        <div className="pt-4">
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-md transition inline-flex items-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Return to Homepage
          </button>
        </div>

      </main>

      <Footer />
    </div>
  );
}
