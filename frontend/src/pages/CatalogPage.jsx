import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import Header from '../components/Header';
import CategorySubnav from '../components/CategorySubnav';
import Footer from '../components/Footer';
import { Grid, List, Heart, X, ChevronDown, SlidersHorizontal, BookOpen, Star, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function CatalogPage() {
  const navigate = useNavigate();
  const {
    activeFilters,
    setActiveFilters,
    toggleFilter,
    removeFilter,
    clearAllFilters,
    layoutMode,
    setLayoutMode,
    showToast
  } = useApp();

  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [selectedBookType, setSelectedBookType] = useState('ALL');
  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [categoryTree, setCategoryTree] = useState([]);
  const [catalogBooks, setCatalogBooks] = useState([]);
  const [selectedFilterOptionIds, setSelectedFilterOptionIds] = useState([]);
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [maxPriceFilter, setMaxPriceFilter] = useState(1000);
  const [isLoading, setIsLoading] = useState(true);

  // Load real categories tree and books from MongoDB
  useEffect(() => {
    async function loadCatalogData() {
      try {
        setIsLoading(true);
        const [treeRes, booksRes] = await Promise.all([
          fetch('http://localhost:5000/api/categories/tree'),
          fetch('http://localhost:5000/api/books')
        ]);

        const treeData = await treeRes.json();
        const booksData = await booksRes.json();

        if (treeData?.data) {
          setCategoryTree(treeData.data);
        }

        const booksList = Array.isArray(booksData) ? booksData : (booksData.data || []);
        setCatalogBooks(booksList);
      } catch (err) {
        console.warn('Backend catalog API unreachable:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadCatalogData();
  }, []);

  const toggleOptionFilter = (optId) => {
    setSelectedFilterOptionIds(prev => 
      prev.includes(optId) ? prev.filter(id => id !== optId) : [...prev, optId]
    );
  };

  const toggleConditionFilter = (cond) => {
    setSelectedConditions(prev => 
      prev.includes(cond) ? prev.filter(c => c !== cond) : [...prev, cond]
    );
  };

  const handleClearFilters = () => {
    setSelectedBookType('ALL');
    setSelectedCategoryId('ALL');
    setSelectedFilterOptionIds([]);
    setSelectedConditions([]);
    setMaxPriceFilter(1000);
    clearAllFilters();
  };

  // Filter books in real-time based on real category, filter options, condition, and single book_type field
  const filteredBooks = catalogBooks.filter(book => {
    // 0. Single book_type field filter ('new' vs 'reseller')
    if (selectedBookType !== 'ALL') {
      const bType = (book.book_type || 'reseller').toLowerCase();
      if (bType !== selectedBookType.toLowerCase()) return false;
    }

    // 1. Category Filter
    if (selectedCategoryId !== 'ALL') {
      const bookCatId = book.category_id?._id || book.category_id;
      if (bookCatId !== selectedCategoryId) return false;
    }

    // 2. Filter Options (from FilterGroup / FilterOption / BookFilterMapping)
    if (selectedFilterOptionIds.length > 0) {
      const bOptIds = (book.filter_option_ids || []).map(id => id.toString());
      const bMappingOptIds = (book.mappings || []).map(m => {
        const opt = m.filter_option_id;
        return (opt?._id || opt || '').toString();
      });
      const allBookOpts = [...bOptIds, ...bMappingOptIds];
      const hasMatch = selectedFilterOptionIds.some(optId => allBookOpts.includes(optId.toString()));
      if (!hasMatch) return false;
    }

    // 3. Condition Filter
    if (selectedConditions.length > 0) {
      const bCond = (book.condition || book.cond || '').toUpperCase();
      if (!selectedConditions.some(c => bCond.includes(c.toUpperCase()))) {
        return false;
      }
    }

    // 4. Price Filter
    const price = Number(book.expected_price || book.price || 0);
    if (price > maxPriceFilter) return false;

    return true;
  });

  // Collect available filter groups for the currently selected category or all categories
  const activeCategoryTree = selectedCategoryId === 'ALL'
    ? categoryTree
    : categoryTree.filter(c => (c._id || c.id) === selectedCategoryId);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header searchPlaceholder="Search verified books & textbooks..." />
      
      <div className="flex flex-1 items-start">
        {/* Mobile Filters Overlay */}
        {isMobileFiltersOpen && (
          <div 
            className="fixed inset-0 bg-slate-900/50 z-[50] lg:hidden" 
            onClick={() => setIsMobileFiltersOpen(false)}
          ></div>
        )}

        {/* Left Filter Sidebar (Loaded from real MongoDB models) */}
        <aside className={`fixed inset-y-0 left-0 z-[60] w-72 bg-white flex flex-col transform transition-transform duration-300 ease-in-out lg:sticky lg:top-[69px] lg:h-[calc(100vh-69px)] lg:translate-x-0 ${isMobileFiltersOpen ? 'translate-x-0' : '-translate-x-full'} border-r border-slate-200 shadow-2xl lg:shadow-none overflow-hidden`}>

          <div className="flex-none p-5 lg:p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-extrabold text-sm text-[#0B393E] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#0B444C]" /> Real Catalog Filters
            </h2>
            <div className="flex items-center gap-4">
              <button onClick={handleClearFilters} className="text-xs text-[#F39800] font-bold hover:underline cursor-pointer">
                Clear all
              </button>
              <button onClick={() => setIsMobileFiltersOpen(false)} className="lg:hidden text-slate-400 hover:text-slate-900 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 lg:p-6 space-y-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {/* Real Model: BOOK TYPE (Single Field Filter) */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                BOOK TYPE
              </h3>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'new', label: 'New' },
                  { key: 'reseller', label: 'Reseller' }
                ].map(item => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedBookType(item.key)}
                    className={`py-1.5 text-xs font-bold rounded-lg transition text-center cursor-pointer ${
                      selectedBookType === item.key
                        ? 'bg-[#0B444C] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Real Model 1: CATEGORIES */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>CATEGORIES</span>
                <span className="text-[10px] text-slate-400 font-normal">({categoryTree.length})</span>
              </h3>
              <div className="space-y-1 text-xs">
                <button
                  onClick={() => setSelectedCategoryId('ALL')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg font-bold transition flex items-center justify-between ${
                    selectedCategoryId === 'ALL'
                      ? 'bg-[#0B444C] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>All Categories</span>
                  <span className="text-[10px] font-mono opacity-80">{catalogBooks.length}</span>
                </button>
                {categoryTree.map(cat => {
                  const catId = cat._id || cat.id;
                  const isSelected = selectedCategoryId === catId;
                  const count = catalogBooks.filter(b => (b.category_id?._id || b.category_id) === catId).length;
                  return (
                    <button
                      key={catId}
                      onClick={() => setSelectedCategoryId(catId)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg font-bold transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-[#0B444C] text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="text-[10px] font-mono opacity-80">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Real Models 2 & 3: FILTER GROUPS & FILTER OPTIONS */}
            {activeCategoryTree.flatMap(c => c.groups || c.filterGroups || []).map(group => {
              const grpId = group._id || group.id;
              const options = group.options || [];
              if (options.length === 0) return null;

              return (
                <div key={grpId} className="space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    {group.name}
                  </h3>
                  <div className="space-y-1.5 text-xs">
                    {options.map(opt => {
                      const optId = opt._id || opt.id;
                      const isChecked = selectedFilterOptionIds.includes(optId);
                      return (
                        <label key={optId} className="flex items-center justify-between cursor-pointer group hover:text-slate-900 transition">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleOptionFilter(optId)}
                              className="rounded border-slate-300 text-[#0B444C] focus:ring-[#0B444C] cursor-pointer"
                            />
                            <span className={isChecked ? 'font-bold text-[#0B444C]' : 'text-slate-600'}>
                              {opt.name}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Condition Filters */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">CONDITION</h3>
              <div className="space-y-2 text-xs">
                {[
                  { name: 'LIKE NEW', color: 'bg-emerald-500' },
                  { name: 'GOOD', color: 'bg-sky-500' },
                  { name: 'ACCEPTABLE', color: 'bg-[#F39800]' }
                ].map((cond) => (
                  <label key={cond.name} className="flex items-center justify-between cursor-pointer">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedConditions.includes(cond.name)}
                        onChange={() => toggleConditionFilter(cond.name)}
                        className="rounded border-slate-300 text-[#0B444C] cursor-pointer"
                      />
                      <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <span className={`w-2 h-2 rounded-full ${cond.color}`}></span> {cond.name}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Price Filter */}
            <div className="space-y-2.5 pb-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">MAX PRICE</h3>
              <div className="space-y-2">
                <input
                  type="range"
                  min="100"
                  max="1500"
                  step="25"
                  value={maxPriceFilter}
                  onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                  className="w-full accent-[#0B444C] cursor-pointer"
                />
                <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-600">
                  <span>Up to</span>
                  <span className="text-[#0B444C] font-black">₹{maxPriceFilter}</span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Content Area */}
        <div className="flex-1 min-w-0 flex flex-col">
          <CategorySubnav />

          {/* Breadcrumbs */}
          <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
            <div className="max-w-[1360px] mx-auto flex items-center gap-1.5">
              <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
              <span>&rsaquo;</span>
              <span className="hover:text-slate-900 cursor-pointer">Verified Catalog</span>
              <span>&rsaquo;</span>
              <span className="font-bold text-slate-900">
                {selectedCategoryId === 'ALL'
                  ? 'All Categories'
                  : categoryTree.find(c => (c._id || c.id) === selectedCategoryId)?.name || 'Category'}
              </span>
            </div>
          </div>

          <main className="max-w-[1360px] mx-auto px-4 py-8 w-full">
            <section className="space-y-6">

              {/* Header Controls Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                  <h1 className="text-xl font-extrabold text-[#0B393E]">
                    {selectedCategoryId === 'ALL'
                      ? 'All Verified Books Catalog'
                      : categoryTree.find(c => (c._id || c.id) === selectedCategoryId)?.name || 'Books Catalog'}
                  </h1>
                  <p className="text-xs text-slate-500 pt-0.5">
                    Showing <strong>{filteredBooks.length}</strong> available live titles &middot;{' '}
                    <span className="text-[#F39800] font-bold">Direct Database Sync</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">
                  <button
                    onClick={() => setIsMobileFiltersOpen(true)}
                    className="lg:hidden flex items-center gap-1 bg-slate-100 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                    <span>Filters</span>
                  </button>

                  {/* Grid vs List Toggler */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-lg">
                    <button
                      onClick={() => setLayoutMode('grid')}
                      className={`p-1.5 rounded-md transition cursor-pointer ${layoutMode === 'grid' ? 'bg-white shadow-xs text-[#0B444C]' : 'text-slate-400'}`}
                      title="Grid View"
                    >
                      <Grid className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setLayoutMode('list')}
                      className={`p-1.5 rounded-md transition cursor-pointer ${layoutMode === 'list' ? 'bg-white shadow-xs text-[#0B444C]' : 'text-slate-400'}`}
                      title="List View"
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Active Filter Tag Chips */}
              {(selectedCategoryId !== 'ALL' || selectedConditions.length > 0 || selectedFilterOptionIds.length > 0) && (
                <div className="flex flex-wrap items-center gap-2">
                  {selectedCategoryId !== 'ALL' && (
                    <span className="inline-flex items-center gap-1.5 bg-[#08343A]/10 text-[#08343A] text-xs font-bold px-3 py-1 rounded-full border border-[#08343A]/20">
                      <span>Category: {categoryTree.find(c => (c._id || c.id) === selectedCategoryId)?.name}</span>
                      <button onClick={() => setSelectedCategoryId('ALL')} className="hover:text-rose-600 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  )}

                  {selectedConditions.map(cond => (
                    <span key={cond} className="inline-flex items-center gap-1.5 bg-[#08343A]/10 text-[#08343A] text-xs font-bold px-3 py-1 rounded-full border border-[#08343A]/20">
                      <span>Condition: {cond}</span>
                      <button onClick={() => toggleConditionFilter(cond)} className="hover:text-rose-600 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}

                  <button
                    onClick={handleClearFilters}
                    className="text-xs text-rose-600 font-bold hover:underline px-2 cursor-pointer"
                  >
                    Clear all filters
                  </button>
                </div>
              )}

              {/* Books Cards Grid / List */}
              {isLoading ? (
                <div className="flex justify-center items-center py-20 text-slate-400">Loading verified book catalog...</div>
              ) : filteredBooks.length === 0 ? (
                <div className="py-20 bg-white rounded-3xl border border-slate-200 text-center space-y-3 p-8">
                  <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
                  <h3 className="text-base font-extrabold text-slate-800">No books found matching criteria</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Try adjusting or clearing your category or condition filters to view more books.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-3">
                    <button
                      onClick={handleClearFilters}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                    >
                      Clear Filters
                    </button>
                    <button
                      onClick={() => navigate('/sell-books')}
                      className="px-4 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-xl transition cursor-pointer"
                    >
                      + Sell a Book
                    </button>
                  </div>
                </div>
              ) : (
                <div className={layoutMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' : 'space-y-4'}>
                  {filteredBooks.map((book) => {
                    const title = book.title || 'Untitled Book';
                    const author = book.author || book.author_or_publisher || 'Author / Publisher';
                    const price = book.expected_price || book.price || 199;
                    const origPrice = book.original_price || book.orig || 399;
                    const condition = book.condition || book.cond || 'GOOD';
                    const color = book.color || 'bg-slate-800';
                    const rating = book.rating || '4.5★';
                    const reviews = book.reviews || 120;
                    const discount = book.disc || `${Math.round(((origPrice - price) / origPrice) * 100)}% OFF`;

                    return (
                      <div
                        key={book._id || book.id}
                        className={`bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-xl transition overflow-hidden group ${
                          layoutMode === 'list' ? 'flex flex-col sm:flex-row items-center p-4 gap-6' : 'flex flex-col justify-between'
                        }`}
                      >
                        <div
                          onClick={() => navigate(`/product/${book._id || book.id}`)}
                          className={`${color} text-white p-6 relative cursor-pointer flex flex-col justify-between min-h-[160px] ${
                            layoutMode === 'list' ? 'w-full sm:w-48 rounded-xl shrink-0' : 'w-full'
                          }`}
                        >
                          <span className="text-[10px] font-extrabold uppercase bg-black/20 backdrop-blur-xs px-2 py-0.5 rounded w-max">
                            {author}
                          </span>
                          <h3 className="font-bold text-base leading-tight group-hover:scale-105 transition transform line-clamp-2">
                            {title}
                          </h3>
                          <span className="absolute top-2 right-2 bg-[#F39800] text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full">
                            {discount}
                          </span>
                        </div>

                        <div className={`p-4 space-y-3 ${layoutMode === 'list' ? 'flex-1 p-0' : ''}`}>
                          <div className="flex items-center justify-between cursor-pointer" onClick={() => navigate(`/product/${book._id || book.id}`)}>
                            <h4 className="font-bold text-sm text-[#0B393E] hover:text-[#F39800] transition line-clamp-1">{title}</h4>
                          </div>

                          <p className="text-xs text-slate-500 line-clamp-1">{author}</p>

                          <div className="flex items-center gap-2 text-xs">
                            <span className="bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded text-[10px]">
                              {rating}
                            </span>
                            <span className="text-slate-400 font-medium">({reviews})</span>
                          </div>

                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-black text-slate-900">₹{price}</span>
                            <span className="text-xs text-slate-400 line-through">₹{origPrice}</span>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                            <span className="text-emerald-600 font-bold">● {condition}</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              (book.book_type || 'reseller').toLowerCase() === 'new'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {(book.book_type || 'reseller').toLowerCase() === 'new' ? 'New Book' : 'Reseller Book'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </section>
          </main>

          <Footer />
        </div>
      </div>
    </div>
  );
}
