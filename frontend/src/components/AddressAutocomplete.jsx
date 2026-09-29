import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, X, Loader2, Check } from 'lucide-react';
import { searchAddress } from '../utils/tomtom';

/**
 * Modern Address Autocomplete Component powered by TomTom Search API
 * @param {Object} props
 * @param {string} [props.value=''] - Initial or controlled input value
 * @param {Function} props.onSelect - Callback returning parsed address object
 * @param {string} [props.placeholder='Search street, locality, landmark, or pincode...']
 * @param {string} [props.className='']
 * @param {boolean} [props.disabled=false]
 */
export default function AddressAutocomplete({
  value = '',
  onSelect,
  placeholder = 'Search street, locality, landmark, or pincode...',
  className = '',
  disabled = false
}) {
  const [query, setQuery] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Sync external value
  useEffect(() => {
    if (value !== undefined && value !== query) {
      setQuery(value);
    }
  }, [value]);

  // Debounced live search
  useEffect(() => {
    const trimmed = (query || '').trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const results = await searchAddress(trimmed, { limit: 5, countrySet: 'IN' });
        setSuggestions(results);
        setIsOpen(results.length > 0);
      } catch (err) {
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (item) => {
    setQuery(item.label);
    setIsOpen(false);
    setSuggestions([]);
    if (onSelect) {
      onSelect({
        addressLine1: item.street || item.label.split(',')[0] || '',
        addressLine2: item.label.split(',').slice(1, 3).join(', ').trim() || '',
        city: item.city || '',
        state: item.state || '',
        pincode: item.pincode || '',
        latitude: item.lat,
        longitude: item.lng,
        fullAddress: item.label,
        raw: item
      });
    }
  };

  const handleClear = () => {
    setQuery('');
    setSuggestions([]);
    setIsOpen(false);
    if (inputRef.current) inputRef.current.focus();
  };

  const handleKeyDown = (e) => {
    if (!isOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
        handleSelect(suggestions[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={dropdownRef} className={`relative w-full ${className}`}>
      <div className="relative flex items-center">
        <div className="absolute left-3.5 pointer-events-none text-slate-400">
          <Search className="w-4 h-4 text-[#0B444C]" />
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedIndex(-1);
          }}
          onFocus={() => {
            if (suggestions.length > 0) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full pl-10 pr-10 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-[#0B444C] focus:ring-2 focus:ring-[#0B444C]/10 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 transition-all outline-hidden shadow-2xs"
        />

        <div className="absolute right-3 flex items-center gap-1">
          {isLoading && (
            <Loader2 className="w-4 h-4 text-[#0B444C] animate-spin" />
          )}
          {!isLoading && query && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Floating Suggestions Dropdown */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in fade-in-50 slide-in-from-top-1 duration-150">
          <div className="p-2 border-b border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-400 bg-slate-50/70">
            <span>{suggestions.length > 0 ? 'SUGGESTED LOCATIONS' : 'SEARCH GUIDANCE'}</span>
            <span className="text-emerald-700 font-extrabold flex items-center gap-1">
              <Check className="w-3 h-3" /> TomTom Maps
            </span>
          </div>

          {suggestions.length > 0 ? (
            <ul className="max-h-60 overflow-y-auto divide-y divide-slate-100 py-1">
              {suggestions.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <li
                    key={item.id || idx}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`px-3.5 py-2.5 flex items-start gap-3 cursor-pointer transition ${
                      isSelected ? 'bg-teal-50/80 text-[#0B444C]' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <MapPin className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-[#0B444C]' : 'text-slate-400'}`} />
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-xs font-bold truncate leading-snug">
                        {item.poiName || item.street || item.label.split(',')[0]}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {[item.city, item.state, item.pincode].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            !isLoading && query.length >= 2 && (
              <div className="p-3.5 text-left text-xs text-slate-600 space-y-1.5 bg-amber-50/40">
                <p className="font-bold text-amber-900 flex items-center gap-1.5">
                  <span>💡</span> Can&apos;t find specific flat/house number?
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Search by your <strong>Society / Apartment name</strong>, <strong>Colony</strong>, <strong>Landmark</strong>, <strong>Area</strong> or <strong>6-digit Pincode</strong> (e.g. <em>&quot;Satellite Ahmedabad&quot;</em> or <em>&quot;380015&quot;</em>). You can enter your flat/door number directly in the box below!
                </p>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
