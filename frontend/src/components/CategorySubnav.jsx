import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { cachedFetch } from '../utils/cache';
import { vite_back_url } from '../config/appConfig';
import { CategorySubnavSkeleton } from './skeletons';
import { Layers, ChevronRight, ChevronDown } from 'lucide-react';

export default function CategorySubnav() {
  const navigate = useNavigate();
  const location = useLocation();
  const [categories, setCategories] = useState([]);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Strictly fetch real categories tree from MongoDB backend API
  useEffect(() => {
    cachedFetch(`${vite_back_url}/api/categories/mega-menu`, {}, { ttl: 600, tag: 'categories' })
      .then(res => {
        const tree = res?.data || (Array.isArray(res) ? res : []);
        if (tree.length > 0) {
          setCategories(tree);
        } else {
          // Fallback to flat /api/categories if mega-menu is empty
          return cachedFetch(`${vite_back_url}/api/categories`, {}, { ttl: 600, tag: 'categories' })
            .then(flatRes => {
              const flatList = Array.isArray(flatRes) ? flatRes : (flatRes?.data || []);
              setCategories(flatList);
            });
        }
      })
      .catch((err) => {
        console.warn('Failed to load mega-menu in subnav:', err);
        setCategories([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  if (isLoading && categories.length === 0) {
    return <CategorySubnavSkeleton />;
  }

  const activeCategoryState = location.state?.category;

  return (
    <nav className="bg-[#08343A] text-slate-200 text-xs border-b border-[#105963]/40 shadow-xs relative z-40 overflow-hidden">
      <div className="max-w-[1360px] mx-auto px-2 sm:px-4 flex items-center justify-between">
        <ul className="flex items-center gap-1 sm:gap-2 overflow-x-auto py-1 sm:py-1.5 scrollbar-none touch-pan-x w-full">
          
          {/* All Books Primary Option */}
          <li className="shrink-0">
            <button
              onClick={() => {
                setActiveDropdownId(null);
                navigate('/books');
              }}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                !activeCategoryState && location.pathname === '/books'
                  ? 'bg-[#105963] text-white shadow-xs'
                  : 'text-white hover:text-[#F39800] hover:bg-white/5'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-[#F39800] shrink-0" />
              <span>All Books</span>
            </button>
          </li>

          {/* Real Backend Root Categories with Dropdown Support */}
          {categories.map((c) => {
            const catName = c.name || c.slug;
            const catId = c._id || c.id;
            const subcats = c.subcategories || c.children || [];
            const hasSubcats = subcats.length > 0;
            const isSelected = activeCategoryState === catName;
            const isDropdownOpen = activeDropdownId === catId;

            return (
              <li
                key={catId}
                className="relative shrink-0"
                onMouseEnter={() => hasSubcats && setActiveDropdownId(catId)}
                onMouseLeave={() => setActiveDropdownId(null)}
              >
                <button
                  onClick={() => {
                    setActiveDropdownId(null);
                    navigate('/books', { state: { category: catName } });
                  }}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                    isSelected
                      ? 'bg-[#F39800] text-slate-950 font-black shadow-xs'
                      : isDropdownOpen
                      ? 'bg-white/10 text-[#F39800]'
                      : 'text-slate-300 hover:text-[#F39800] hover:bg-white/5'
                  }`}
                >
                  <span>{catName}</span>
                  {hasSubcats && (
                    <ChevronDown className={`w-3 h-3 transition-transform ${isDropdownOpen ? 'rotate-180 text-[#F39800]' : 'opacity-60'}`} />
                  )}
                </button>

                {/* Subcategories Dropdown Panel */}
                {hasSubcats && isDropdownOpen && (
                  <div className="absolute left-0 top-full pt-1 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 min-w-[260px] max-w-sm text-slate-800 space-y-3">
                      <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                          {catName}
                        </span>
                        <button
                          onClick={() => {
                            setActiveDropdownId(null);
                            navigate('/books', { state: { category: catName } });
                          }}
                          className="text-[11px] font-bold text-[#0B444C] hover:underline cursor-pointer"
                        >
                          View All &rsaquo;
                        </button>
                      </div>

                      <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                        {subcats.map((sub) => {
                          const subName = sub.name || sub.slug;
                          const leafItems = sub.leafItems || sub.items || [];
                          return (
                            <div key={sub._id || sub.id} className="space-y-1">
                              <button
                                onClick={() => {
                                  setActiveDropdownId(null);
                                  navigate('/books', { state: { category: subName } });
                                }}
                                className="w-full text-left font-bold text-xs text-slate-900 hover:text-[#0B444C] hover:bg-slate-50 p-1.5 rounded-lg transition flex items-center justify-between cursor-pointer"
                              >
                                <span>{subName}</span>
                                <ChevronRight className="w-3 h-3 text-slate-400" />
                              </button>

                              {/* Level 3 Leaf Items (e.g. MCA Entrance, GATE, IIT JEE) */}
                              {leafItems.length > 0 && (
                                <div className="pl-3 space-y-0.5 border-l-2 border-slate-100 ml-2">
                                  {leafItems.map((leaf) => {
                                    const leafName = leaf.name || leaf.slug;
                                    return (
                                      <button
                                        key={leaf._id || leaf.id}
                                        onClick={() => {
                                          setActiveDropdownId(null);
                                          navigate('/books', { state: { category: leafName } });
                                        }}
                                        className="w-full text-left text-[11px] text-slate-600 hover:text-[#F39800] hover:bg-slate-50 py-1 px-1.5 rounded transition cursor-pointer"
                                      >
                                        &bull; {leafName}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {/* Right Quick Link: Sell Pre-Owned */}
        <div className="hidden md:flex items-center pl-4 border-l border-white/10 shrink-0">
          <button
            onClick={() => navigate('/sell-books')}
            className="text-[11px] font-extrabold text-[#F39800] hover:text-amber-300 transition flex items-center gap-1 cursor-pointer"
          >
            <span>Sell Used Books</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

      </div>
    </nav>
  );
}
