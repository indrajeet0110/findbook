import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import Header from '../../components/Header';
import CategorySubnav from '../../components/CategorySubnav';
import Footer from '../../components/Footer';
import BookCard from '../../components/BookCard';
import {
  Grid, List, X, SlidersHorizontal, BookOpen, Star, ShieldCheck,
  ChevronDown, RotateCcw, ArrowUpDown, Filter, Sparkles
} from 'lucide-react';
import { cachedFetch } from '../../utils/cache';
import { BookCardSkeleton } from '../../components/skeletons';

// Natural Language AI Search Query Parser
export const parseAiSearchQuery = (queryStr) => {
  if (!queryStr || typeof queryStr !== 'string') {
    return { tokens: [], maxPrice: null, minPrice: null, bookType: null, condition: null, original: '' };
  }

  const raw = queryStr.trim();
  let maxPrice = null;
  let minPrice = null;
  let bookType = null;
  let condition = null;

  // 1. Detect Max Price Intent (e.g. "under 400 Rupees", "under 400", "below 300", "<= 500", "within 400", "upto 400", "budget 400", "400 rs under", "less than 400")
  const maxMatch = raw.match(/(?:under|below|less than|within|upto|up to|budget|<=|<)\s*(?:rs\.?|inr|₹)?\s*(\d+)(?:\s*(?:rs\.?|inr|₹|rupees?|bucks?|\/-))?/i) ||
                   raw.match(/(?:rs\.?|inr|₹)?\s*(\d+)(?:\s*(?:rs\.?|inr|₹|rupees?|bucks?|\/-))?\s*(?:under|below|budget|less|tak|ke\s*andar)/i);
  if (maxMatch) {
    maxPrice = Number(maxMatch[1]);
  }

  // 2. Detect Min Price Intent (e.g. "above 200", "over 300", ">= 200", "> 200", "more than 200")
  const minMatch = raw.match(/(?:above|over|more than|>=|>)\s*(?:rs\.?|inr|₹)?\s*(\d+)(?:\s*(?:rs\.?|inr|₹|rupees?|bucks?|\/-))?/i) ||
                   raw.match(/(?:rs\.?|inr|₹)?\s*(\d+)(?:\s*(?:rs\.?|inr|₹|rupees?|bucks?|\/-))?\s*(?:above|over|more\s*than|se\s*jyada)/i);
  if (minMatch) {
    minPrice = Number(minMatch[1]);
  }

  // 3. Detect Book Type (Reseller vs New)
  if (/\b(?:second\s*hand|resell|reseller|used|old|pre-owned)\b/i.test(raw)) {
    bookType = 'reseller';
  } else if (/\b(?:brand\s*new|fresh|new)\b/i.test(raw) && !/\b(?:new york|newton)\b/i.test(raw)) {
    bookType = 'new';
  }

  // 4. Detect Condition Intent
  if (/\blike\s*new\b/i.test(raw)) condition = 'Like New';
  else if (/\bgood\b/i.test(raw)) condition = 'Good';
  else if (/\bfair\b/i.test(raw)) condition = 'Fair';

  // 5. Clean price clauses, book type intents, currency markers, and noise words to extract keywords
  let cleaned = raw
    .replace(/(?:under|below|less than|within|upto|up to|above|over|more than|budget|<=|>=|<|>)\s*(?:rs\.?|inr|₹)?\s*\d+(?:\s*(?:rs\.?|inr|₹|rupees?|bucks?|\/-))?/gi, ' ')
    .replace(/(?:rs\.?|inr|₹)?\s*\d+(?:\s*(?:rs\.?|inr|₹|rupees?|bucks?|\/-))?\s*(?:under|below|budget|less|tak|ke\s*andar|above|over)/gi, ' ')
    .replace(/\b(?:second\s*hand|resell|reseller|used|pre-owned|brand\s*new)\b/gi, ' ')
    .replace(/\b(?:book|books|edition|textbook|guide|manual|volume|vol|copy|copies)\b/gi, ' ')
    .replace(/\b(?:buy|find|show|give|me|search|get|i|want|need|looking|for|please|any|some)\b/gi, ' ')
    .replace(/\b(?:rupee|rupees|rs|inr|bucks|price|cost|budget|rate)\b/gi, ' ');

  // 6. Split into keyword tokens & remove common grammatical stopwords and currency words
  const stopWords = new Set([
    'a', 'an', 'the', 'in', 'on', 'at', 'by', 'with', 'to', 'from', 'of', 'and', 'or', 'is', 'are', 'was', 'were', 'it', 'its',
    'book', 'books', 'rupee', 'rupees', 'rs', 'inr', 'bucks', 'price', 'cost'
  ]);

  const tokens = cleaned
    .toLowerCase()
    .split(/[\s,+/\\-]+/)
    .map(t => t.trim())
    .filter(t => t.length > 0 && !stopWords.has(t));

  return {
    original: raw,
    maxPrice,
    minPrice,
    bookType,
    condition,
    tokens
  };
};

export default function BooksPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    layoutMode,
    setLayoutMode,
    clearAllFilters,
    vite_back_url
  } = useApp();

  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [selectedBookType, setSelectedBookType] = useState('ALL');
  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [categoryTree, setCategoryTree] = useState([]);
  const [books, setBooks] = useState([]);
  const [selectedFilterOptionIds, setSelectedFilterOptionIds] = useState([]);
  const [maxPriceFilter, setMaxPriceFilter] = useState(1500);
  const [sortBy, setSortBy] = useState('featured');
  const [isLoading, setIsLoading] = useState(true);

  // Measure top navigation bar height dynamically so sidebar docks flush with zero margin gap
  const topNavRef = useRef(null);
  const [topOffset, setTopOffset] = useState(115);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 1024 : false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
      if (topNavRef.current) {
        setTopOffset(topNavRef.current.offsetHeight);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Load categories tree and books from MongoDB
  useEffect(() => {
    async function loadBooksData() {
      try {
        setIsLoading(true);
        const [treeData, booksData] = await Promise.all([
          cachedFetch(`${vite_back_url}/api/categories/tree`, {}, { ttl: 600, tag: 'categories' }),
          cachedFetch(`${vite_back_url}/api/books`, {}, { ttl: 30, tag: 'books', force: true })
        ]);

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

  // Pick up category, type, and sort passed from navigation state or URL query
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const categoryParam = params.get('category') || location.state?.category;
    if (categoryParam && categoryTree.length > 0) {
      const match = categoryTree.find(
        c => c.name?.toLowerCase() === categoryParam.toLowerCase() ||
             c.slug?.toLowerCase() === categoryParam.toLowerCase()
      );
      if (match) {
        setSelectedCategoryId(match._id || match.id);
      }
    }

    const typeParam = params.get('type') || params.get('book_type') || location.state?.type;
    if (typeParam) {
      const t = typeParam.toLowerCase();
      if (t === 'new') setSelectedBookType('new');
      else if (t === 'reseller' || t === 'resell' || t === 'used') setSelectedBookType('reseller');
      else if (t === 'all') setSelectedBookType('ALL');
    }

    const sortParam = params.get('sort');
    if (sortParam) {
      if (['price_asc', 'price_desc', 'discount', 'trending', 'featured'].includes(sortParam)) {
        setSortBy(sortParam);
      }
    }
  }, [location.search, location.state, categoryTree]);

  const toggleOptionFilter = (optId) => {
    setSelectedFilterOptionIds(prev =>
      prev.includes(optId) ? prev.filter(id => id !== optId) : [...prev, optId]
    );
  };

  const handleClearFilters = () => {
    setSelectedBookType('ALL');
    setSelectedCategoryId('ALL');
    setSelectedFilterOptionIds([]);
    setMaxPriceFilter(1500);
    setSortBy('featured');
    clearAllFilters();
  };

  const searchQuery = useMemo(() => {
    return new URLSearchParams(location.search).get('search')?.trim() || '';
  }, [location.search]);

  // Extract parsed AI Search Intent
  const aiSearchIntent = useMemo(() => {
    if (!searchQuery) return null;
    return parseAiSearchQuery(searchQuery);
  }, [searchQuery]);

  // Asynchronously synchronize with backend AI search endpoint to guarantee newly added books are fetched
  useEffect(() => {
    if (!searchQuery) return;
    let isMounted = true;

    async function syncBackendAiSearch() {
      try {
        const res = await fetch(`${vite_back_url}/api/books/ai-search?q=${encodeURIComponent(searchQuery)}`);
        if (!res.ok) return;
        const result = await res.json();
        if (result?.data && Array.isArray(result.data) && isMounted) {
          setBooks(prev => {
            const existingIds = new Set(prev.map(b => String(b._id || b.id)));
            const freshItems = result.data.filter(b => !existingIds.has(String(b._id || b.id)));
            if (freshItems.length > 0) {
              return [...prev, ...freshItems];
            }
            return prev;
          });
        }
      } catch (err) {
        console.warn('AI search backend sync skipped:', err);
      }
    }

    syncBackendAiSearch();
    return () => { isMounted = false; };
  }, [searchQuery]);

  // Filter books in real-time with AI Natural Language intent parsing & tokenized matching
  const filteredBooks = useMemo(() => {
    let list = books.filter(book => {
      // 0. AI Natural Language Search Intent (Tokens, Price, Type, Condition)
      if (searchQuery && aiSearchIntent) {
        const { tokens, maxPrice, minPrice, bookType, condition } = aiSearchIntent;
        const bPrice = Number(book.expected_price ?? book.price ?? 0);

        // Check query price constraints (e.g. "under 400")
        if (maxPrice !== null && bPrice > maxPrice) return false;
        if (minPrice !== null && bPrice < minPrice) return false;

        // Check query book_type constraint (e.g. "reseller" vs "new")
        if (bookType) {
          const bType = (book.book_type || 'reseller').toLowerCase();
          if (bType !== bookType.toLowerCase()) return false;
        }

        // Check query condition constraint (e.g. "like new")
        if (condition) {
          const bCond = (book.condition || '').toLowerCase();
          if (!bCond.includes(condition.toLowerCase())) return false;
        }

        // Check keyword tokens across title, author, description, category, and subcategory
        if (tokens.length > 0) {
          const bTitle = (book.title || '').toLowerCase();
          const bAuthor = (book.author_or_publisher || book.author || '').toLowerCase();
          const bDesc = (book.description || '').toLowerCase();
          const bCat = (book.category_id?.name || book.category || '').toLowerCase();
          const bSubcat = (book.subcategory || '').toLowerCase();
          const rawSearchText = `${bTitle} ${bAuthor} ${bDesc} ${bCat} ${bSubcat}`;
          // Normalize hyphens, en-dashes, em-dashes, slashes so "Object–Oriented" matches "object" and "oriented"
          const normalizedSearchText = rawSearchText.replace(/[-–—_./\\]/g, ' ');
          const fullSearchText = `${rawSearchText} ${normalizedSearchText}`;

          // Every token must match the searchable text
          const allTokensMatch = tokens.every(token => {
            if (token === 'c++') {
              return fullSearchText.includes('c++') || fullSearchText.includes('cpp');
            }
            return fullSearchText.includes(token);
          });

          if (!allTokensMatch) return false;
        }
      }

      // 1. Book condition / type filter ('new' vs 'reseller')
      if (selectedBookType !== 'ALL') {
        const bType = (book.book_type || 'reseller').toLowerCase();
        if (bType !== selectedBookType.toLowerCase()) return false;
      }

      // 2. Category Filter (Matches direct category OR any child subcategories)
      if (selectedCategoryId !== 'ALL') {
        const bookCatId = String(book.category_id?._id || book.category_id || '');
        if (bookCatId !== String(selectedCategoryId)) {
          // Check if book's category is a child or grandchild of selectedCategoryId
          const directChildren = categoryTree
            .filter(c => String(c.parent_id?._id || c.parent_id || '') === String(selectedCategoryId))
            .map(c => String(c._id || c.id));
          
          const grandChildren = categoryTree
            .filter(c => directChildren.includes(String(c.parent_id?._id || c.parent_id || '')))
            .map(c => String(c._id || c.id));

          const allDescendantIds = [...directChildren, ...grandChildren];
          if (!allDescendantIds.includes(bookCatId)) return false;
        }
      }

      // 3. Filter Options (FilterGroup / FilterOption / BookFilterMapping)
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

      // 4. Sidebar Price Slider Filter
      const price = Number(book.expected_price ?? book.price ?? 0);
      if (price > maxPriceFilter) return false;

      return true;
    });

    // Sort order
    if (sortBy === 'price_asc') {
      list.sort((a, b) => Number(a.expected_price || a.price || 0) - Number(b.expected_price || b.price || 0));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => Number(b.expected_price || b.price || 0) - Number(a.expected_price || a.price || 0));
    } else if (sortBy === 'discount') {
      list.sort((a, b) => {
        const discA = ((a.original_price || a.price) - (a.expected_price || a.price)) / (a.original_price || 1);
        const discB = ((b.original_price || b.price) - (b.expected_price || b.price)) / (b.original_price || 1);
        return discB - discA;
      });
    } else if (sortBy === 'trending') {
      list.sort((a, b) => {
        const aScore = (a.is_bestseller || a.is_trending ? 10 : 0) + (parseFloat(a.rating) || 0);
        const bScore = (b.is_bestseller || b.is_trending ? 10 : 0) + (parseFloat(b.rating) || 0);
        if (bScore !== aScore) return bScore - aScore;
        const discA = ((a.original_price || a.price) - (a.expected_price || a.price)) / (a.original_price || 1);
        const discB = ((b.original_price || b.price) - (b.expected_price || b.price)) / (b.original_price || 1);
        return discB - discA;
      });
    } else if (searchQuery && aiSearchIntent?.tokens?.length > 0) {
      // Relevance sort for search results: books matching tokens in title rank highest
      const tokens = aiSearchIntent.tokens;
      list.sort((a, b) => {
        const aTitle = (a.title || '').toLowerCase();
        const bTitle = (b.title || '').toLowerCase();
        const aScore = tokens.reduce((acc, t) => acc + (aTitle.includes(t) ? 2 : 0), 0);
        const bScore = tokens.reduce((acc, t) => acc + (bTitle.includes(t) ? 2 : 0), 0);
        return bScore - aScore;
      });
    }

    return list;
  }, [books, searchQuery, aiSearchIntent, selectedBookType, selectedCategoryId, selectedFilterOptionIds, maxPriceFilter, sortBy]);

  const hierarchicalCategories = useMemo(() => {
    if (!categoryTree || categoryTree.length === 0) return [];
    const roots = categoryTree.filter(c => !c.parent_id || c.level === 1);
    const ordered = [];

    roots.forEach(root => {
      ordered.push({ ...root, displayLevel: 1 });
      const rootId = String(root._id || root.id);

      const children = categoryTree.filter(c => String(c.parent_id?._id || c.parent_id || '') === rootId);
      children.forEach(child => {
        ordered.push({ ...child, displayLevel: 2 });
        const childId = String(child._id || child.id);

        const grandChildren = categoryTree.filter(c => String(c.parent_id?._id || c.parent_id || '') === childId);
        grandChildren.forEach(gc => {
          ordered.push({ ...gc, displayLevel: 3 });
        });
      });
    });

    const orderedIds = new Set(ordered.map(c => String(c._id || c.id)));
    categoryTree.forEach(c => {
      if (!orderedIds.has(String(c._id || c.id))) {
        ordered.push({ ...c, displayLevel: c.level || 1 });
      }
    });

    return ordered;
  }, [categoryTree]);

  const getCategoryBookCount = (catId) => {
    const directChildIds = categoryTree
      .filter(c => String(c.parent_id?._id || c.parent_id || '') === String(catId))
      .map(c => String(c._id || c.id));
    
    const grandChildIds = categoryTree
      .filter(c => directChildIds.includes(String(c.parent_id?._id || c.parent_id || '')))
      .map(c => String(c._id || c.id));

    const allCatIds = [String(catId), ...directChildIds, ...grandChildIds];

    return books.filter(b => {
      const bCatId = String(b.category_id?._id || b.category_id || '');
      return allCatIds.includes(bCatId);
    }).length;
  };

  const activeCategoryTree = useMemo(() => {
    if (selectedCategoryId === 'ALL') return categoryTree;
    const directChildren = categoryTree
      .filter(c => String(c.parent_id?._id || c.parent_id || '') === String(selectedCategoryId))
      .map(c => String(c._id || c.id));
    const matchIds = [String(selectedCategoryId), ...directChildren];
    return categoryTree.filter(c => matchIds.includes(String(c._id || c.id)));
  }, [selectedCategoryId, categoryTree]);

  const selectedCategoryObj = categoryTree.find(c => (c._id || c.id) === selectedCategoryId);

  const activeFiltersCount = (selectedBookType !== 'ALL' ? 1 : 0) +
    (selectedCategoryId !== 'ALL' ? 1 : 0) +
    selectedFilterOptionIds.length +
    (maxPriceFilter < 1500 ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col font-sans">
      {/* Sticky Top Header & Subnav Container */}
      <div ref={topNavRef} className="sticky top-0 z-50 bg-white shadow-xs">
        <Header searchPlaceholder="Search catalog by title, author, or exam..." />
        <CategorySubnav />
      </div>

      <div className="flex flex-1 w-full items-start">
        
        {/* Mobile Filters Overlay Backdrop */}
        {isMobileFiltersOpen && (
          <div
            className="fixed inset-0 bg-slate-900/60 z-[90] lg:hidden backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileFiltersOpen(false)}
          />
        )}

        {/* Left Filter Sidebar (Fixed & Sticky Desktop touching edges, Drawer on Mobile) */}
        <aside
          style={isMobile ? undefined : {
            top: `${topOffset}px`,
            height: `calc(100vh - ${topOffset}px)`
          }}
          className={`fixed inset-y-0 left-0 z-[100] top-0 h-full w-80 max-w-[85vw] bg-white flex flex-col transform transition-transform duration-300 ease-in-out lg:static lg:sticky lg:z-20 lg:w-72 lg:max-w-none lg:translate-x-0 ${
            isMobileFiltersOpen ? 'translate-x-0' : '-translate-x-full'
          } border-r border-slate-200 shadow-2xl lg:shadow-none overflow-hidden rounded-none m-0 shrink-0`}
        >

          <div className="flex-none p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
            <h2 className="font-black text-sm text-[#0B393E] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#0B444C]" /> Filters
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 bg-[#F39800] text-slate-950 rounded-full text-[10px] font-black flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </h2>
            <div className="flex items-center gap-3">
              {activeFiltersCount > 0 && (
                <button
                  onClick={handleClearFilters}
                  className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                onClick={() => setIsMobileFiltersOpen(false)}
                className="lg:hidden p-1 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-200 transition cursor-pointer"
                title="Close Filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-thin">
            
            {/* Condition / Listing Type Filter */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider">
                Condition
              </h3>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'new', label: 'New' },
                  { id: 'reseller', label: 'Resell' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setSelectedBookType(tab.id)}
                    className={`py-1.5 text-xs font-bold rounded-lg transition cursor-pointer capitalize ${
                      selectedBookType === tab.id
                        ? 'bg-white text-[#0B444C] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Categories Selection */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider">
                Categories
              </h3>
              <div className="space-y-1">
                <button
                  onClick={() => setSelectedCategoryId('ALL')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition ${
                    selectedCategoryId === 'ALL'
                      ? 'bg-[#08343A] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>All Categories</span>
                  <span className="text-[10px] opacity-75 font-mono">{books.length}</span>
                </button>

                {hierarchicalCategories.map(cat => {
                  const catId = cat._id || cat.id;
                  const displayLevel = cat.displayLevel || cat.level || 1;
                  const isLevel2 = displayLevel === 2;
                  const isLevel3 = displayLevel === 3;
                  const count = getCategoryBookCount(catId);
                  const isSelected = selectedCategoryId === catId;

                  return (
                    <button
                      key={catId}
                      onClick={() => setSelectedCategoryId(catId)}
                      className={`w-full text-left py-2 rounded-xl text-xs flex items-center justify-between cursor-pointer transition ${
                        isLevel3
                          ? 'pl-8 pr-2.5 text-[11px]'
                          : isLevel2
                          ? 'pl-5 pr-3 text-[11px] font-medium'
                          : 'px-3 font-bold text-slate-900'
                      } ${
                        isSelected
                          ? 'bg-[#08343A] text-white font-bold shadow-xs'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate pr-2 flex items-center gap-1.5">
                        {isLevel3 && <span className="text-purple-400 font-mono">└──</span>}
                        {isLevel2 && <span className="text-slate-400 font-mono">└</span>}
                        <span>{cat.name}</span>
                      </span>
                      <span className="text-[10px] opacity-75 font-mono shrink-0">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Sub-Filters from Category Subcategories */}
            {activeCategoryTree.map(cat => (
              (cat.subcategories || cat.filterGroups || cat.groups || []).map(group => {
                const grpId = group._id || group.id;
                const options = group.filterOptions || group.options || [];
                if (options.length === 0) return null;

                return (
                  <div key={grpId} className="space-y-2.5 pt-4 border-t border-slate-100">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider">
                      {group.name}
                    </h3>
                    <div className="space-y-2 text-xs">
                      {options.map(opt => {
                        const optId = opt._id || opt.id;
                        const isChecked = selectedFilterOptionIds.includes(optId);
                        return (
                          <label key={optId} className="flex items-center gap-2.5 cursor-pointer text-slate-700 hover:text-slate-900 group">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleOptionFilter(optId)}
                              className="rounded text-[#0B444C] focus:ring-[#0B444C] h-4 w-4 border-slate-300"
                            />
                            <span className="font-medium group-hover:text-[#0B444C] transition">{opt.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ))}

            {/* Price Range Slider */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-slate-400 uppercase tracking-wider">Max Price</span>
                <span className="font-black text-[#0B444C]">₹{maxPriceFilter}</span>
              </div>
              <input
                type="range"
                min="100"
                max="2500"
                step="50"
                value={maxPriceFilter}
                onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                className="w-full accent-[#0B444C] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>₹100</span>
                <span>₹2500</span>
              </div>
            </div>

          </div>

          <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
            <button
              onClick={() => setIsMobileFiltersOpen(false)}
              className="lg:hidden w-full py-2.5 bg-[#0B444C] text-white text-xs font-bold rounded-xl shadow-xs"
            >
              Show {filteredBooks.length} Books
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8 space-y-5">
          
          {/* Breadcrumbs Navigation Bar */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 pb-1 flex-wrap">
            <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer font-medium">Home</button>
            <span>&rsaquo;</span>
            <button onClick={handleClearFilters} className="hover:text-slate-900 cursor-pointer font-medium">Catalog</button>
            {selectedCategoryObj && (
              <>
                <span>&rsaquo;</span>
                <span className="font-bold text-[#0B444C]">{selectedCategoryObj.name}</span>
              </>
            )}
            {selectedBookType !== 'ALL' && (
              <>
                <span>&rsaquo;</span>
                <span className="font-bold text-amber-700 capitalize">{selectedBookType} Books</span>
              </>
            )}
          </div>

          {/* Top Bar: Title, Count, Sort, and Layout Mode Controls */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-black text-[#0B393E]">
                {selectedCategoryObj ? selectedCategoryObj.name : 'All Academic & Literature Books'}
              </h1>
              <p className="text-xs text-slate-500 pt-0.5">
                Showing <strong className="text-slate-800">{filteredBooks.length}</strong> {filteredBooks.length === 1 ? 'book' : 'books'}
              </p>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto">
              {/* Mobile Filter Button */}
              <button
                onClick={() => setIsMobileFiltersOpen(true)}
                className="lg:hidden px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5" /> Filters
                {activeFiltersCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#F39800] text-slate-950 font-black text-[10px] flex items-center justify-center">
                    {activeFiltersCount}
                  </span>
                )}
              </button>

              {/* Sort By Dropdown */}
              <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-slate-500 hidden sm:inline">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent font-bold text-slate-800 focus:outline-hidden cursor-pointer"
                >
                  <option value="featured">Featured</option>
                  <option value="trending">Trending &amp; Bestsellers</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="discount">Biggest Savings</option>
                </select>
              </div>

              {/* Layout Switcher (Grid vs List) */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  onClick={() => setLayoutMode('grid')}
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    layoutMode === 'grid' ? 'bg-white shadow-xs text-[#0B444C]' : 'text-slate-400 hover:text-slate-700'
                  }`}
                  title="Grid View"
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setLayoutMode('list')}
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    layoutMode === 'list' ? 'bg-white shadow-xs text-[#0B444C]' : 'text-slate-400 hover:text-slate-700'
                  }`}
                  title="List View"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* AI Search Query Banner */}
          {searchQuery && (
            <div className="bg-gradient-to-r from-teal-50 via-cyan-50/50 to-emerald-50 border border-teal-200/90 rounded-2xl p-3.5 sm:p-4 text-xs text-[#0B444C] shadow-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-teal-600/10 flex items-center justify-center text-teal-700 shrink-0">
                    <Sparkles className="w-4 h-4 text-teal-600 animate-pulse" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-800 text-xs sm:text-sm flex items-center gap-2">
                      <span>AI Smart Search</span>
                      <span className="text-[11px] font-semibold bg-teal-100/80 text-teal-800 px-2 py-0.5 rounded-full border border-teal-200">
                        {filteredBooks.length} {filteredBooks.length === 1 ? 'book found' : 'books found'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Query: <strong className="text-slate-800 underline decoration-teal-400">"{searchQuery}"</strong>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/books')}
                  className="inline-flex items-center gap-1 text-xs text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 font-bold px-3 py-1.5 rounded-xl border border-rose-200 cursor-pointer transition"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear Search
                </button>
              </div>

              {/* Detected Intent Badges */}
              {aiSearchIntent && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                  <span className="text-slate-500 font-semibold mr-1">Extracted Intent:</span>
                  {aiSearchIntent.tokens.length > 0 && (
                    <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-teal-200 text-teal-900 font-semibold shadow-2xs">
                      🔍 Keywords: <span className="underline decoration-teal-400">{aiSearchIntent.tokens.join(', ')}</span>
                    </span>
                  )}
                  {aiSearchIntent.maxPrice !== null && (
                    <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-emerald-200 text-emerald-800 font-bold shadow-2xs">
                      🏷️ Max Price: ≤ ₹{aiSearchIntent.maxPrice}
                    </span>
                  )}
                  {aiSearchIntent.minPrice !== null && (
                    <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-blue-200 text-blue-800 font-bold shadow-2xs">
                      🏷️ Min Price: ≥ ₹{aiSearchIntent.minPrice}
                    </span>
                  )}
                  {aiSearchIntent.bookType && (
                    <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-amber-900 font-semibold shadow-2xs capitalize">
                      📦 Type: {aiSearchIntent.bookType === 'reseller' ? 'Pre-owned / Resell' : 'Brand New'}
                    </span>
                  )}
                  {aiSearchIntent.condition && (
                    <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-purple-200 text-purple-900 font-semibold shadow-2xs">
                      ✨ Condition: {aiSearchIntent.condition}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Active Filter Chips */}
          {activeFiltersCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {selectedCategoryId !== 'ALL' && (
                <span className="inline-flex items-center gap-1.5 bg-[#0B444C]/10 text-[#0B444C] text-xs font-bold px-3 py-1 rounded-full border border-[#0B444C]/20">
                  <span>Category: {selectedCategoryObj?.name}</span>
                  <button onClick={() => setSelectedCategoryId('ALL')} className="hover:text-rose-600 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}

              {selectedBookType !== 'ALL' && (
                <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-900 text-xs font-bold px-3 py-1 rounded-full border border-amber-200">
                  <span>Type: {selectedBookType.toUpperCase()}</span>
                  <button onClick={() => setSelectedBookType('ALL')} className="hover:text-rose-600 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}

              {maxPriceFilter < 1500 && (
                <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-800 text-xs font-bold px-3 py-1 rounded-full border border-slate-200">
                  <span>Under ₹{maxPriceFilter}</span>
                  <button onClick={() => setMaxPriceFilter(1500)} className="hover:text-rose-600 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}

              <button
                onClick={handleClearFilters}
                className="text-xs text-rose-600 font-extrabold hover:underline px-2 cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Clear all
              </button>
            </div>
          )}

          {/* Product Cards Grid / List */}
          {isLoading ? (
            <div className={layoutMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4' : 'space-y-4'}>
              {[...Array(8)].map((_, i) => (
                <BookCardSkeleton key={i} layoutMode={layoutMode} />
              ))}
            </div>
          ) : filteredBooks.length === 0 ? (
            <div className="py-20 bg-white rounded-3xl border border-slate-200 text-center space-y-4 p-8">
              <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <BookOpen className="w-7 h-7" />
              </div>
              <h3 className="text-base font-extrabold text-slate-800">No books found matching criteria</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                We couldn't find any books with your selected filter combination. Try clearing some filters or searching for another title.
              </p>
              <div className="pt-2 flex items-center justify-center gap-3">
                <button
                  onClick={handleClearFilters}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Clear Filters
                </button>
                <button
                  onClick={() => navigate('/sell-books')}
                  className="px-5 py-2.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl transition cursor-pointer"
                >
                  + Sell a Book
                </button>
              </div>
            </div>
          ) : (
            <div className={layoutMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4' : 'space-y-4'}>
              {filteredBooks.map((book) => (
                <BookCard key={book._id || book.id} book={book} layoutMode={layoutMode} />
              ))}
            </div>
          )}

        </main>
      </div>

      <Footer />
    </div>
  );
}
