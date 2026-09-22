import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import Header from '../components/Header';
import CategorySubnav from '../components/CategorySubnav';
import Footer from '../components/Footer';
import { Check, Plus, ShieldCheck, Truck, RotateCcw, Heart, ArrowRight, TrendingUp } from 'lucide-react';

import { useNavigate } from 'react-router-dom';

export default function HomePage() {
  const { user, showToast } = useApp();
  const navigate = useNavigate();
  const [timeLeft, setTimeLeft] = useState({ days: 2, hours: 14, mins: 32, secs: 8 });

  // On initial app launch, direct authenticated admin to their dashboard while allowing them to view user pages anytime
  useEffect(() => {
    const hasRedirected = sessionStorage.getItem('findbooks_admin_opened');
    if (user?.role === 'admin' && !hasRedirected) {
      sessionStorage.setItem('findbooks_admin_opened', 'true');
      navigate('/admin', { replace: true });
    }
  }, [user, navigate]);

  // Countdown timer simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.secs > 0) return { ...prev, secs: prev.secs - 1 };
        return { ...prev, secs: 59, mins: prev.mins > 0 ? prev.mins - 1 : 59 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);


  const [trendingBooks, setTrendingBooks] = useState([]);
  const [isLoadingBooks, setIsLoadingBooks] = useState(true);

  // Fetch real catalog books from database
  useEffect(() => {
    fetch('http://localhost:5000/api/books')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : (data.data || []);
        setTrendingBooks(list.slice(0, 5));
        setIsLoadingBooks(false);
      })
      .catch(err => {
        console.warn('Failed to load books from backend:', err);
        setTrendingBooks([]);
        setIsLoadingBooks(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800">

      <Header />
      <CategorySubnav />

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#08343A] via-[#0B444C] to-[#08343A] text-white py-16 px-4 overflow-hidden relative">
        <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

          {/* Left Column */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold px-3 py-1.5 rounded-full">
              <Check className="w-3.5 h-3.5" />
              Over 50,000 books &middot; 12,000+ verified resellers
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight tracking-tight">
              Buy new or used books at <em className="font-serif-italic text-[#F39800] not-italic">half the price</em>. Sell your old ones for cash.
            </h1>

            <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-xl">
              India's trusted marketplace for textbooks (CBSE / ICSE) and general literature. Free delivery over ₹499 &middot; Easy returns &middot; Direct UPI payouts to resellers.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => navigate('/catalog')}
                className="px-6 py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-full shadow-lg shadow-[#F39800]/25 transition cursor-pointer flex items-center gap-2"
              >
                Shop Books &rarr;
              </button>

              <button
                onClick={() => navigate('/auth')}
                className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-full backdrop-blur-xs border border-white/20 transition cursor-pointer flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Sell Your Books
              </button>
            </div>

            {/* Badges */}
            <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-white/10 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>100% Verified sellers</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#F39800]" />
                <span>Delivery in 2–4 days</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-sky-400" />
                <span>7-day easy returns</span>
              </div>
            </div>
          </div>

          {/* Right Visual Column */}
          <div className="relative flex justify-center py-6">
            <div className="relative w-full max-w-md aspect-4/3 flex items-center justify-center">

              {/* Featured Book Preview from live database */}
              {trendingBooks.length > 0 ? (
                <div
                  onClick={() => navigate(`/product/${trendingBooks[0]._id || trendingBooks[0].id}`)}
                  className="bg-[#0B393E] p-6 rounded-2xl border border-white/20 shadow-2xl space-y-4 max-w-xs cursor-pointer hover:scale-105 transition transform"
                >
                  <div className="bg-[#105963] p-4 rounded-xl text-white space-y-2 relative overflow-hidden">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F39800]">
                      {trendingBooks[0].category_id?.name || 'Academic Verified'}
                    </span>
                    <h3 className="text-xl font-bold leading-tight line-clamp-2">{trendingBooks[0].title}</h3>
                    <p className="text-xs text-slate-300">{trendingBooks[0].author_or_publisher || 'Official Edition'}</p>
                  </div>

                  <div className="bg-slate-900/90 text-white p-3 rounded-xl flex items-center justify-between border border-white/10">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        {trendingBooks[0].original_price > trendingBooks[0].expected_price && (
                          <span className="line-through">₹{trendingBooks[0].original_price}</span>
                        )}
                        <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-extrabold px-1.5 py-0.5 rounded">
                          {Math.round(((trendingBooks[0].original_price - trendingBooks[0].expected_price) / (trendingBooks[0].original_price || 1)) * 100)}% OFF
                        </span>
                      </div>
                      <div className="text-2xl font-black text-[#F39800]">₹{trendingBooks[0].expected_price || 210}</div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> {trendingBooks[0].condition || 'GOOD'}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => navigate('/catalog')}
                  className="bg-[#0B393E] p-6 rounded-2xl border border-white/20 shadow-2xl space-y-4 max-w-xs cursor-pointer hover:scale-105 transition transform text-center"
                >
                  <div className="bg-[#105963] p-6 rounded-xl text-white space-y-2">
                    <h3 className="text-lg font-bold">Verified Book Marketplace</h3>
                    <p className="text-xs text-slate-300">Discover textbooks &amp; bestsellers</p>
                  </div>
                  <span className="inline-block text-xs text-[#F39800] font-bold">Explore Catalog &rarr;</span>
                </div>
              )}

              {/* Floating Reseller Earning Chip */}
              <div className="absolute -bottom-4 -right-2 sm:right-4 bg-slate-900/95 backdrop-blur-md text-white p-4 rounded-xl border border-white/15 shadow-xl space-y-1">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Riya earned this week</div>
                <div className="text-xl font-black text-emerald-400">₹2,845</div>
                <div className="text-[10px] text-slate-400">from 6 books sold</div>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* Shop by Board & Class */}
      <section className="py-12 px-4 max-w-[1360px] mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-extrabold text-[#0B393E]">Shop by Board &amp; Class</h2>
          <button onClick={() => navigate('/catalog')} className="text-xs font-bold text-[#105963] hover:underline">
            View all &rarr;
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { board: 'CBSE', class: 'Class 6–8', count: '1,140 books', color: 'border-l-4 border-l-sky-500' },
            { board: 'CBSE', class: 'Class 9–10', count: '2,180 books', color: 'border-l-4 border-l-[#105963]' },
            { board: 'CBSE', class: 'Class 11–12', count: '3,420 books', color: 'border-l-4 border-l-indigo-600' },
            { board: 'ICSE', class: 'Class 6–8', count: '980 books', color: 'border-l-4 border-l-[#F39800]' },
            { board: 'ICSE', class: 'Class 9–10', count: '1,540 books', color: 'border-l-4 border-l-amber-600' },
            { board: 'ICSE', class: 'Class 11–12', count: '960 books', color: 'border-l-4 border-l-purple-600' },
          ].map((item, idx) => (
            <div
              key={idx}
              onClick={() => navigate('/catalog')}
              className={`bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:shadow-md transition cursor-pointer space-y-2 ${item.color}`}
            >
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                {item.board}
              </span>
              <h3 className="text-sm font-bold text-slate-900">{item.class}</h3>
              <p className="text-xs text-slate-500">{item.count}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trending Textbooks */}
      <section className="py-12 px-4 bg-slate-100 border-y border-slate-200">
        <div className="max-w-[1360px] mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-black text-[#F39800] uppercase tracking-wider">🔥 BOARD EXAM 2026 SALE</span>
              <h2 className="text-2xl font-extrabold text-[#0B393E]">Trending textbooks — up to 60% off</h2>
              <p className="text-xs text-slate-500 pt-1">
                Ends in <span className="font-bold text-slate-800">{timeLeft.days}</span> days &middot;{' '}
                <span className="font-mono font-bold text-[#F39800]">
                  {String(timeLeft.hours).padStart(2, '0')}:{String(timeLeft.mins).padStart(2, '0')}:{String(timeLeft.secs).padStart(2, '0')}
                </span>
              </p>
            </div>

            <button onClick={() => navigate('/catalog')} className="text-xs font-bold text-[#105963] hover:underline">
              Explore all &rarr;
            </button>
          </div>

          {isLoadingBooks ? (
            <div className="py-12 text-center text-slate-400 text-xs">Loading live catalog books...</div>
          ) : trendingBooks.length === 0 ? (
            <div className="py-12 bg-white rounded-2xl border border-slate-200 text-center space-y-2 p-6">
              <p className="text-sm font-bold text-slate-700">No books available in the catalog yet.</p>
              <p className="text-xs text-slate-400">Books listed by resellers will appear here live.</p>
              <button
                onClick={() => navigate('/sell-books')}
                className="mt-2 inline-flex px-4 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                + List the First Book
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {trendingBooks.map((book) => {
                const bookPrice = book.expected_price ?? book.price ?? 0;
                const bookOrig = book.original_price ?? book.orig ?? bookPrice;
                const bookCond = book.condition || book.cond || 'Good';
                const bookMeta = book.author_or_publisher || book.author || 'General Catalog';
                const bookDisc = book.disc || `${Math.round(((bookOrig - bookPrice) / (bookOrig || 1)) * 100)}% OFF`;
                const bookColor = book.color || 'bg-teal-700';

                return (
                  <div
                    key={book._id || book.id}
                    className="bg-white rounded-xl border border-slate-200 shadow-xs hover:shadow-lg transition overflow-hidden group flex flex-col justify-between"
                  >
                    <div
                      onClick={() => navigate(`/product/${book._id || book.id}`)}
                      className={`p-6 ${bookColor} text-white relative cursor-pointer min-h-[160px] flex flex-col justify-between`}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-black/20 backdrop-blur-xs px-2 py-0.5 rounded w-max">
                        {bookMeta}
                      </span>
                      <h4 className="font-bold text-base group-hover:scale-105 transition transform line-clamp-2">{book.title}</h4>
                      <span className="absolute top-2 right-2 bg-[#F39800] text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full">
                        {bookDisc}
                      </span>
                    </div>

                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0B393E] truncate">{book.title}</span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded text-[10px]">{book.rating || '4.5★'}</span>
                        <span className="text-slate-400 font-medium">({book.reviews || 0})</span>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-black text-slate-900">₹{bookPrice}</span>
                        {bookOrig > bookPrice && (
                          <span className="text-xs text-slate-400 line-through">₹{bookOrig}</span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                        <span className="text-emerald-600 font-bold">● {bookCond}</span>
                        <span className="text-slate-400">{book.status || 'Active'}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Reseller Banner Section */}
      <section className="py-16 px-4 max-w-[1360px] mx-auto">
        <div className="bg-gradient-to-r from-[#08343A] to-[#0B444C] text-white rounded-3xl p-8 md:p-12 shadow-xl grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
          <div className="lg:col-span-2 space-y-6">
            <span className="bg-[#F39800] text-slate-950 text-[10px] font-black tracking-wider uppercase px-3 py-1 rounded-full">
              FOR RESELLERS
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold leading-tight">
              Turn your old books into <em className="font-serif-italic text-[#F39800] not-italic">real cash</em> — in 3 steps.
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-1">
                <span className="text-[#F39800] font-black text-lg">01</span>
                <h4 className="font-bold text-sm">List your book</h4>
                <p className="text-xs text-slate-300">Add photos &amp; condition. Takes 2 minutes.</p>
              </div>

              <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-1">
                <span className="text-[#F39800] font-black text-lg">02</span>
                <h4 className="font-bold text-sm">We pick it up</h4>
                <p className="text-xs text-slate-300">Delivery agent collects from doorstep.</p>
              </div>

              <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-1">
                <span className="text-[#F39800] font-black text-lg">03</span>
                <h4 className="font-bold text-sm">Get paid via UPI</h4>
                <p className="text-xs text-slate-300">Instant payout after approval.</p>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-4">
              <button
                onClick={() => navigate('/auth')}
                className="px-6 py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-full shadow-lg transition cursor-pointer"
              >
                Start Selling &rarr;
              </button>
              <span className="text-xs text-slate-300 flex items-center gap-1">
                <TrendingUp className="w-4 h-4 text-emerald-400" /> Avg. reseller earns <strong className="text-white">₹7,680/mo</strong>
              </span>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/15 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Earnings this month</span>
              <span className="text-emerald-400 font-bold">+29%</span>
            </div>
            <div className="text-3xl font-black text-[#F39800]">₹4,285</div>
            <p className="text-xs text-slate-300">from 11 books sold across India</p>

            <div className="space-y-2 pt-2 border-t border-white/10 text-xs">
              <div className="flex justify-between text-slate-200">
                <span>The Alchemist</span>
                <span className="font-bold text-emerald-400">₹179</span>
              </div>
              <div className="flex justify-between text-slate-200">
                <span>Physics NCERT</span>
                <span className="font-bold text-emerald-400">₹210</span>
              </div>
              <div className="flex justify-between text-slate-200">
                <span>Rich Dad Poor Dad</span>
                <span className="font-bold text-emerald-400">₹145</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
