import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import Header from '../../components/Header';
import CategorySubnav from '../../components/CategorySubnav';
import Footer from '../../components/Footer';
import BookCard from '../../components/BookCard';
import {
  ShieldCheck, Truck, RotateCcw, Zap, ChevronRight, ChevronLeft,
  ArrowRight, Sparkles, BookOpen, GraduationCap, Award, Compass,
  TrendingUp, CheckCircle2, ShoppingBag, Plus
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cachedFetch } from '../../utils/cache';
import { BookCardSkeleton } from '../../components/skeletons';

export default function HomePage() {
  const { user, showToast } = useApp();
  const navigate = useNavigate();

  // Admin redirect
  useEffect(() => {
    const hasRedirected = sessionStorage.getItem('findbooks_admin_opened');
    if (user?.role === 'admin' && !hasRedirected) {
      sessionStorage.setItem('findbooks_admin_opened', 'true');
      navigate('/admin', { replace: true });
    }
  }, [user, navigate]);

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoadingBooks, setIsLoadingBooks] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);

  // Hero carousel slides
  const heroSlides = [
    {
      badge: 'TOP RATED ACADEMIC MARKETPLACE',
      title: 'Buy New & Used Books at the',
      highlight: 'Minimum Price',
      subtitle: 'India\'s verified marketplace for curriculum, college, and entrance exam books. 100% genuine condition guarantee.',
      primaryBtn: 'Shop Bestsellers',
      primaryPath: '/books',
      secondaryBtn: 'Sell Your Books',
      secondaryPath: '/sell-books',
      gradient: 'from-[#08343A] via-[#0B444C] to-[#08343A]',
      accentColor: 'text-[#F39800]'
    },
    {
      badge: 'ZERO LISTING FEES FOR STUDENTS',
      title: 'Turn Your Old College Books Into',
      highlight: 'Instant UPI Cash',
      subtitle: 'Free doorstep pickup across your city. We inspect and verify on collection and transfer funds straight to your UPI.',
      primaryBtn: 'Start Selling (Free)',
      primaryPath: '/sell-books',
      secondaryBtn: 'How It Works',
      secondaryPath: '/how-it-works',
      gradient: 'from-[#0A3D44] via-[#0D4E57] to-[#08343A]',
      accentColor: 'text-amber-400'
    },
    {
      badge: 'HUGE SAVINGS ON EXAM PREP',
      title: 'Save Up to 70% on Competitive &',
      highlight: 'Entrance Exam Books',
      subtitle: 'Curated previous year solved papers, NCERT guides, and coaching modules listed by students and bookstores.',
      primaryBtn: 'Explore Catalog',
      primaryPath: '/books',
      secondaryBtn: 'Browse Resell Deals',
      secondaryPath: '/books',
      gradient: 'from-[#0B393E] via-[#105963] to-[#08343A]',
      accentColor: 'text-[#F39800]'
    }
  ];

  // Auto rotate carousel every 5.5s
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide(prev => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  // Fetch real books & categories strictly from MongoDB backend API
  useEffect(() => {
    async function loadCatalog() {
      try {
        setIsLoadingBooks(true);
        const [booksRes, catRes] = await Promise.all([
          cachedFetch('http://localhost:5000/api/books', {}, { ttl: 180, tag: 'books' }),
          cachedFetch('http://localhost:5000/api/categories', {}, { ttl: 600, tag: 'categories' })
        ]);

        const booksList = Array.isArray(booksRes) ? booksRes : (booksRes?.data || []);
        const catsList = Array.isArray(catRes) ? catRes : (catRes?.data || []);

        setBooks(booksList);
        setCategories(catsList);
      } catch (err) {
        console.warn('Failed to load books catalog on home:', err);
      } finally {
        setIsLoadingBooks(false);
      }
    }
    loadCatalog();
  }, []);

  // Filter book segments strictly based on real database records
  const trendingBooks = books.slice(0, 5);
  const resellBooks = books.filter(b => (b.book_type || 'reseller').toLowerCase() === 'reseller').slice(0, 5);
  const newBooks = books.filter(b => (b.book_type || 'reseller').toLowerCase() === 'new').slice(0, 5);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col font-sans">
      <Header />
      <CategorySubnav />

      {/* Top Value Strip */}
      <div className="bg-[#08343A] text-slate-200 border-b border-white/10 text-xs py-2 px-4 hidden sm:block">
        <div className="max-w-[1360px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Truck className="w-3.5 h-3.5 text-[#F39800]" />
              <strong>Free Delivery</strong> on orders over ₹499
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <strong>100% Genuine</strong> Checked Listings
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
              <strong>7-Day</strong> Easy Replacement
            </span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <button onClick={() => navigate('/track-order')} className="hover:text-[#F39800] transition cursor-pointer">
              Track Order
            </button>
            <span className="text-slate-600">|</span>
            <button onClick={() => navigate('/sell-books')} className="hover:text-[#F39800] text-[#F39800] font-bold transition cursor-pointer">
              Sell Pre-Owned Books
            </button>
            <span className="text-slate-600">|</span>
            <button onClick={() => navigate('/help')} className="hover:text-[#F39800] transition cursor-pointer">
              Help Center
            </button>
          </div>
        </div>
      </div>

      {/* 1. Hero Promotional Banner Carousel */}
      <section className="relative overflow-hidden text-white transition-all duration-700">
        <div className={`bg-gradient-to-r ${heroSlides[activeSlide].gradient} py-12 md:py-16 px-4`}>
          <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-1 rounded-full text-xs font-black tracking-wider uppercase border border-white/15">
                <Sparkles className="w-3.5 h-3.5 text-[#F39800]" />
                <span>{heroSlides[activeSlide].badge}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight tracking-tight">
                {heroSlides[activeSlide].title}{' '}
                <span className={`${heroSlides[activeSlide].accentColor} underline decoration-white/20 underline-offset-8`}>
                  {heroSlides[activeSlide].highlight}
                </span>
              </h1>

              <p className="text-slate-200 text-sm sm:text-base leading-relaxed max-w-xl">
                {heroSlides[activeSlide].subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  onClick={() => navigate(heroSlides[activeSlide].primaryPath)}
                  className="px-7 py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-sm rounded-full shadow-lg shadow-[#F39800]/25 transition cursor-pointer flex items-center gap-2 transform hover:-translate-y-0.5"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {heroSlides[activeSlide].primaryBtn}
                </button>

                <button
                  onClick={() => navigate(heroSlides[activeSlide].secondaryPath)}
                  className="px-6 py-3.5 bg-white/15 hover:bg-white/25 text-white font-bold text-sm rounded-full backdrop-blur-md border border-white/20 transition cursor-pointer flex items-center gap-2"
                >
                  {heroSlides[activeSlide].secondaryBtn}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Slider Dots */}
              <div className="flex items-center gap-2 pt-4">
                {heroSlides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      activeSlide === idx ? 'w-8 bg-[#F39800]' : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Right Showcase Card - Real Database Book */}
            <div className="lg:col-span-5 relative hidden lg:flex justify-center">
              {trendingBooks.length > 0 ? (
                <div
                  onClick={() => navigate(`/product/${trendingBooks[0]._id || trendingBooks[0].id}`)}
                  className="w-80 bg-white/10 backdrop-blur-md p-5 rounded-3xl border border-white/20 shadow-2xl space-y-4 hover:scale-105 transition transform cursor-pointer"
                >
                  <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-slate-900 shadow-lg">
                    {trendingBooks[0].image_front_url ? (
                      <img
                        src={trendingBooks[0].image_front_url}
                        alt={trendingBooks[0].title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#105963] p-5 text-white flex flex-col justify-between">
                        <span className="text-[10px] font-mono uppercase bg-black/30 px-2 py-0.5 rounded w-max">
                          {trendingBooks[0].category_id?.name || 'Academic'}
                        </span>
                        <div>
                          <h4 className="font-extrabold text-base line-clamp-3 leading-snug">{trendingBooks[0].title}</h4>
                          <p className="text-xs text-slate-300 pt-1">{trendingBooks[0].author_or_publisher}</p>
                        </div>
                        <div className="text-[10px] text-slate-300">FINDBOOKS VERIFIED</div>
                      </div>
                    )}
                    <span className="absolute top-3 left-3 bg-[#F39800] text-slate-950 font-black text-[10px] uppercase px-2.5 py-1 rounded-full shadow-md">
                      Featured Pick
                    </span>
                  </div>

                  <div className="bg-slate-900/90 p-3.5 rounded-xl border border-white/10 flex items-center justify-between text-white">
                    <div>
                      <div className="text-[10px] text-slate-400 font-mono">Special Price</div>
                      <div className="text-xl font-black text-[#F39800]">
                        ₹{trendingBooks[0].expected_price || trendingBooks[0].price}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 bg-emerald-500/20 px-2 py-1 rounded-lg">
                      <ShieldCheck className="w-3.5 h-3.5" /> In Stock
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-80 bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/20 shadow-2xl text-center space-y-3">
                  <BookOpen className="w-12 h-12 text-[#F39800] mx-auto" />
                  <h3 className="font-extrabold text-lg">Verified Textbook Hub</h3>
                  <p className="text-xs text-slate-300">Discover curriculum &amp; competitive exam books.</p>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Carousel Arrow Controls */}
        <button
          onClick={() => setActiveSlide(prev => (prev === 0 ? heroSlides.length - 1 : prev - 1))}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center backdrop-blur-xs transition cursor-pointer"
          aria-label="Previous slide"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={() => setActiveSlide(prev => (prev + 1) % heroSlides.length)}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center backdrop-blur-xs transition cursor-pointer"
          aria-label="Next slide"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </section>

      {/* 3. Section: Bestselling & Trending Books */}
      <section className="py-12 px-4 max-w-[1360px] mx-auto w-full space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-[#0B444C]">Popular Picks</span>
            <h2 className="text-2xl font-black text-[#0B393E]">Trending &amp; Bestsellers</h2>
          </div>
          <button
            onClick={() => navigate('/books')}
            className="text-xs font-extrabold text-[#0B444C] hover:text-[#F39800] transition flex items-center gap-1 cursor-pointer"
          >
            View all books <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {isLoadingBooks ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <BookCardSkeleton key={i} layoutMode="grid" />
            ))}
          </div>
        ) : trendingBooks.length === 0 ? (
          <div className="py-14 bg-white rounded-3xl border border-slate-200 text-center space-y-3 p-8">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No books found in catalog.</h3>
            <p className="text-xs text-slate-400">Be the first to list a book on the marketplace!</p>
            <button
              onClick={() => navigate('/sell-books')}
              className="mt-2 px-5 py-2.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-full transition cursor-pointer"
            >
              + List a Book Now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {trendingBooks.map((book) => (
              <BookCard key={book._id || book.id} book={book} layoutMode="grid" />
            ))}
          </div>
        )}
      </section>

      {/* 4. Section: Explore by Category - Strictly Real Backend API Data */}
      <section className="py-12 px-4 bg-white border-y border-slate-200/90">
        <div className="max-w-[1360px] mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-[#105963]">Departments</span>
              <h2 className="text-2xl font-black text-[#0B393E]">Explore by Academic Category</h2>
            </div>
            <button
              onClick={() => navigate('/books')}
              className="text-xs font-extrabold text-[#0B444C] hover:text-[#F39800] transition flex items-center gap-1 cursor-pointer"
            >
              All Categories <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {categories.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {categories
                .filter(c => !c.parent_id || c.level === 1)
                .slice(0, 6)
                .map((cat) => {
                  const catId = cat._id || cat.id;
                  const bookCount = books.filter(b => {
                    const bCatId = String(b.category_id?._id || b.category_id || '');
                    if (bCatId === String(catId)) return true;
                    const bParentId = String(b.category_id?.parent_id?._id || b.category_id?.parent_id || '');
                    return bParentId === String(catId);
                  }).length;
                  return (
                    <div
                      key={catId}
                      onClick={() => navigate('/books', { state: { category: cat.name } })}
                      className="p-5 rounded-2xl border border-slate-200 bg-[#FAF9F6] hover:bg-white hover:border-[#0B444C] hover:shadow-lg transition-all duration-300 cursor-pointer space-y-3 group"
                    >
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center border bg-teal-50 text-[#0B444C] border-teal-200/60 group-hover:scale-110 transition-transform">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">
                          {bookCount} {bookCount === 1 ? 'Book' : 'Books'}
                        </span>
                        <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-[#F39800] transition line-clamp-1">
                          {cat.name}
                        </h3>
                        {cat.description && (
                          <p className="text-xs text-slate-500 line-clamp-1 pt-0.5">{cat.description}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              No categories created yet in database.
            </div>
          )}
        </div>
      </section>

      {/* 5. Section: Pre-Owned Student Resell Deals - Real Database Records */}
      {resellBooks.length > 0 && (
        <section className="py-12 px-4 max-w-[1360px] mx-auto w-full space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-[#F39800] text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                  Save up to 70%
                </span>
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">Student Reseller Deals</span>
              </div>
              <h2 className="text-2xl font-black text-[#0B393E] pt-1">Verified Pre-Owned Textbooks</h2>
            </div>
            <button
              onClick={() => navigate('/books')}
              className="text-xs font-extrabold text-[#0B444C] hover:text-[#F39800] transition flex items-center gap-1 cursor-pointer"
            >
              View all pre-owned <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {resellBooks.map((book) => (
              <BookCard key={book._id || book.id} book={book} layoutMode="grid" />
            ))}
          </div>
        </section>
      )}

      {/* 6. Spotlight Promotional Banner: Turn Old Books into Real Cash */}
      <section className="py-10 px-4 max-w-[1360px] mx-auto w-full">
        <div className="bg-gradient-to-r from-[#08343A] via-[#0B444C] to-[#105963] text-white rounded-3xl p-8 md:p-12 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#F39800]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-8 space-y-5">
              
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold leading-tight">
                Turn your old books into <span className="text-[#F39800]">real cash</span> in 3 simple steps.
              </h2>

              <p className="text-slate-300 text-sm max-w-xl">
                Don't let finished semester books gather dust. List your books in 2 minutes, get free doorstep pickup by our verified fleet, and receive instant UPI payment.
              </p>

              {/* 3 Step Visual Progression */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 space-y-1">
                  <span className="text-base font-black text-[#F39800]">01. List</span>
                  <h4 className="font-bold text-xs">Snap &amp; Add Info</h4>
                  <p className="text-[11px] text-slate-300">Set your price. Takes 2 minutes.</p>
                </div>

                <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 space-y-1">
                  <span className="text-base font-black text-[#F39800]">02. Pickup</span>
                  <h4 className="font-bold text-xs">Doorstep Inspection</h4>
                  <p className="text-[11px] text-slate-300">Agent collects directly from you.</p>
                </div>

                <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 space-y-1">
                  <span className="text-base font-black text-[#F39800]">03. Payout</span>
                  <h4 className="font-bold text-xs">Instant UPI Transfer</h4>
                  <p className="text-[11px] text-slate-300">Cash credited straight to account.</p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => navigate('/sell-books')}
                  className="px-8 py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-sm rounded-full shadow-lg shadow-[#F39800]/25 transition cursor-pointer flex items-center gap-2 transform hover:-translate-y-0.5"
                >
                  <Plus className="w-4 h-4" />
                  List a Book for Sale &rarr;
                </button>
              </div>
            </div> 
          </div>
        </div>
      </section>

      {/* 7. Section: Fresh New Arrivals - Real Database Records */}
      {newBooks.length > 0 && (
        <section className="py-12 px-4 max-w-[1360px] mx-auto w-full space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">Fresh Stock</span>
              <h2 className="text-2xl font-black text-[#0B393E]">Brand New Academic Editions</h2>
            </div>
            <button
              onClick={() => navigate('/books')}
              className="text-xs font-extrabold text-[#0B444C] hover:text-[#F39800] transition flex items-center gap-1 cursor-pointer"
            >
              View all new books <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {newBooks.map((book) => (
              <BookCard key={book._id || book.id} book={book} layoutMode="grid" />
            ))}
          </div>
        </section>
      )}

      {/* 8. Assurance / Why Choose FindBooks Section */}
      <section className="py-14 px-4 bg-slate-100 border-t border-slate-200/80">
        <div className="max-w-[1360px] mx-auto text-center space-y-4">
          <span className="text-xs font-black uppercase tracking-wider text-[#0B444C]">
            FINDBOOKS ASSURANCE
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#0B393E]">
            Built Specifically for Students &amp; Book Lovers
          </h2>
          <p className="text-xs md:text-sm text-slate-500 max-w-xl mx-auto">
            Traditional bookstores charge huge markups. FINDBOOKS connects students directly with verified sellers and resellers for maximum savings.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 text-left">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0B444C] flex items-center justify-center font-black">
                ₹
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">Minimum Price Guarantee</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Save 40% to 70% on academic textbooks and reference materials compared to retail book prices.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#F39800] flex items-center justify-center font-black">
                ✓
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">Physical Quality Audit</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Every pre-owned book is checked for missing pages, intact binding, and readability before dispatch.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
                ⚡
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">Local Fleet &amp; Escrow Safety</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Your payment is held safely until you receive and verify your book with our 7-day return policy.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
