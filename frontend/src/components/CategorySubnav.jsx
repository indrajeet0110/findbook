import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ChevronDown, Flame } from 'lucide-react';

import { useNavigate } from 'react-router-dom';

export default function CategorySubnav() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetch('http://localhost:5000/api/categories')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : (data.data || []);
        setCategories(list);
      })
      .catch(() => {
        setCategories([]);
      });
  }, []);

  return (
    <nav className="bg-[#08343A] text-slate-200 text-xs border-b border-[#105963]/30 block overflow-x-auto scrollbar-none">
      <div className="max-w-[1360px] mx-auto px-4 flex items-center justify-between">
        <ul className="flex items-center gap-6 overflow-x-auto py-2.5 scrollbar-none">
          <li 
            onClick={() => navigate('/books')}
            className="font-bold text-white flex items-center gap-1 cursor-pointer hover:text-[#F39800] transition"
          >
            <span>All Books</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </li>
          {categories.map((c, i) => (
            <li key={c._id || i}>
              <button
                onClick={() => navigate('/books', { state: { category: c.name || c.slug } })}
                className="hover:text-[#F39800] transition whitespace-nowrap cursor-pointer"
              >
                {c.name || c.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
