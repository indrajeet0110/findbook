import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import Header from '../../components/Header';
import CategorySubnav from '../../components/CategorySubnav';
import Footer from '../../components/Footer';
import { Grid, List, X, SlidersHorizontal, BookOpen, Star, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function BooksPage() {
  const navigate = useNavigate();
  const {
    layoutMode,
    setLayoutMode,
    clearAllFilters
  } = useApp();

  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [selectedBookType, setSelectedBookType] = useState('ALL');
  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [categoryTree, setCategoryTree] = useState([]);
  const [books, setBooks] = useState([]);
  const [selectedFilterOptionIds, setSelectedFilterOptionIds] = useState([]);
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [maxPriceFilter, setMaxPriceFilter] = useState(1000);
  const [isLoading, setIsLoading] = useState(true);

  // Load real categories and books from MongoDB
  useEffect(() => {
    async function loadBooksData() {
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
        setBooks(booksList);
      } catch (err) {
        console.warn('Backend books API unreachable:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadBooksData();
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

  // Real-time filtering
  const filteredBooks = books.filter(book => {
    // 0. Book type filter ('new' vs 'reseller')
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

  const activeCategoryTree = selectedCategoryId === 'ALL'
    ? categoryTree
    : categoryTree.filter(c => (c._id || c.id) === selectedCategoryId);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header searchPlaceholder="Search books by title, author, or category..." />
      
      <div className="flex flex-1 items-start">
        {/* Mobile Filters Overlay */}
        {isMobileFiltersOpen && (
          <div 
            className="fixed inset-0 bg-slate-900/50 z-[50] lg:hidden" 
            onClick={() => setIsMobileFiltersOpen(false)}
          ></div>
        )}

        {/* Left Filter Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-[60] w-72 bg-white flex flex-col transform transition-transform duration-300 ease-in-out lg:sticky lg:top-[69px] lg:h-[calc(100vh-69px)] lg:translate-x-0 ${isMobileFiltersOpen ? 'translate-x-0' : '-translate-x-full'} border-r border-slate-200 shadow-2xl lg:shadow-none overflow-hidden`}>

          <div className="flex-none p-5 lg:p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-extrabold text-sm text-[#0B393E] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#0B444C]" /> Book Filters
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
            {/* Book Type: New vs Pre-owned */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Book Edition Type
              </h3>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'new', label: 'New' },
                  { id: 'reseller', label: 'Used' }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedBookType(item.id)}
                    className={`py-1.5 rounded-lg text-center transition cursor-pointer ${
                      selectedBookType === item.id ? 'bg-[#0B444C] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Filter */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-slate-400 uppercase tracking-wider">Max Price</span>
                <span className="text-[#0B444C] font-black">₹{maxPriceFilter}</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="3000" 
                step="25"
                value={maxPriceFilter}
                onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                className="w-full accent-[#0B444C] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>₹50</span>
                <span>₹3,000</span>
              </div>
            </div>

            {/* Categories */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Categories
              </h3>
              <div className="space-y-1">
                <button
                  onClick={() => setSelectedCategoryId('ALL')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer transition ${
                    selectedCategoryId === 'ALL' ? 'bg-[#08343A] text-white font-bold' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>All Categories</span>
                  <span className="text-[10px] font-mono opacity-80">{books.length}</span>
                </button>

                {categoryTree.map(cat => {
                  const catId = cat._id || cat.id;
                  const count = books.filter(b => (b.category_id?._id || b.category_id) === catId).length;
                  const isSelected = selectedCategoryId === catId;
                  return (
                    <button
                      key={catId}
                      onClick={() => setSelectedCategoryId(catId)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between cursor-pointer transition ${
                        isSelected ? 'bg-[#08343A] text-white font-bold' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate pr-2">{cat.name}</span>
                      <span className="text-[10px] font-mono opacity-80 shrink-0">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Condition Filters */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Condition
              </h3>
              <div className="space-y-1.5 text-xs">
                {['Brand New', 'Like New', 'Good', 'Fair'].map(cond => {
                  const isChecked = selectedConditions.includes(cond);
                  return (
                    <label key={cond} className="flex items-center gap-2 cursor-pointer text-slate-600 hover:text-slate-900">
                      <input 
                        type="checkbox" 
                        checked={isChecked}
                        onChange={() => toggleConditionFilter(cond)}
                        className="rounded text-[#0B444C] focus:ring-[#0B444C]"
                      />
                      <span>{cond}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Sub-Filters from Category Filter Groups */}
            {activeCategoryTree.map(cat => (
              (cat.filterGroups || []).map(group => {
                const grpId = group._id || group.id;
                const options = group.filterOptions || [];
                if (options.length === 0) return null;

                return (
                  <div key={grpId} className="space-y-2.5 pt-2 border-t border-slate-100">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {group.name}
                    </h3>
                    <div className="space-y-1.5 text-xs">
                      {options.map(opt => {
                        const optId = opt._id || opt.id;
                        const isChecked = selectedFilterOptionIds.includes(optId);
                        return (
                          <label key={optId} className="flex items-center gap-2 cursor-pointer text-slate-600 hover:text-slate-900">
                            <input 
                              type="checkbox" 
                              checked={isChecked}
                              onChange={() => toggleOptionFilter(optId)}
                              className="rounded text-[#0B444C] focus:ring-[#0B444C]"
                            />
                            <span>{opt.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ))}

          </div>
        </aside>

        {/* Right Books Content View */}
        <div className="flex-1 min-w-0 flex flex-col">
          <CategorySubnav />

          {/* Breadcrumbs */}
          <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
            <div className="max-w-[1360px] mx-auto flex items-center gap-1.5">
              <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
              <span>&rsaquo;</span>
              <span className="hover:text-slate-900 cursor-pointer" onClick={() => setSelectedCategoryId('ALL')}>Books</span>
              <span>&rsaquo;</span>
              <span className="font-bold text-slate-900">
                {selectedCategoryId === 'ALL'
                  ? 'All Books'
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
                      ? 'All Books'
                      : categoryTree.find(c => (c._id || c.id) === selectedCategoryId)?.name || 'Books'}
                  </h1>
                  <p className="text-xs text-slate-500 pt-0.5">
                    Showing <strong>{filteredBooks.length}</strong> available live titles &middot;{' '}
                    <span className="text-[#0B444C] font-bold">100% Quality Checked</span>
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
                <div className="flex justify-center items-center py-20 text-slate-400">Loading verified books...</div>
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
                    const price = Number(book.expected_price || book.price || 0);
                    const origPrice = Number(book.original_price || book.orig || price);
                    const condition = book.condition || book.cond || 'GOOD';
                    const color = book.color || 'bg-slate-800';
                    const rating = book.rating || null;
                    const reviews = book.reviews || 0;
                    const discount = book.disc || (origPrice > price ? `${Math.round(((origPrice - price) / origPrice) * 100)}% OFF` : null);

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
                          {discount && (
                            <span className="absolute top-2 right-2 bg-[#F39800] text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full">
                              {discount}
                            </span>
                          )}
                        </div>

                        <div className={`p-4 space-y-3 ${layoutMode === 'list' ? 'flex-1 p-0' : ''}`}>
                          <div className="flex items-center justify-between cursor-pointer" onClick={() => navigate(`/product/${book._id || book.id}`)}>
                            <h4 className="font-bold text-sm text-[#0B393E] hover:text-[#F39800] transition line-clamp-1">{title}</h4>
                          </div>

                          <p className="text-xs text-slate-500 line-clamp-1">{author}</p>

                          {rating && (
                            <div className="flex items-center gap-2 text-xs">
                              <span className="bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded text-[10px]">
                                {rating}
                              </span>
                              {reviews > 0 && <span className="text-slate-400 font-medium">({reviews})</span>}
                            </div>
                          )}

                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-black text-slate-900">₹{price}</span>
                            {origPrice > price && (
                              <span className="text-xs text-slate-400 line-through">₹{origPrice}</span>
                            )}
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
