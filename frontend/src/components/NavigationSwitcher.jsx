import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { 
  Home, CreditCard, Grid, BookOpen, Clock, LayoutDashboard, 
  HelpCircle, Heart, DollarSign, RefreshCw, Truck, User, ShieldCheck
} from 'lucide-react';

export default function NavigationSwitcher() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useApp();

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/catalog', label: 'Catalog', icon: Grid },
    { path: '/product', label: 'Product', icon: BookOpen },
    { path: '/checkout', label: 'Checkout', icon: CreditCard },
    { path: '/sell-books', label: 'Sell Books', icon: DollarSign },
    ...(user?.role === 'deliveryboy' || user?.role === 'admin' ? [{ path: '/delivery-portal', label: 'Delivery Hub', icon: Truck }] : []),
    ...(user?.role === 'admin' ? [{ path: '/admin', label: 'Admin Console', icon: LayoutDashboard }] : []),
  ];

  return (
    <aside className="sticky top-0 z-50 bg-[#0B132B] border-b border-[#1E293B] px-4 py-2 text-white overflow-x-auto">
      <div className="max-w-[1360px] mx-auto flex flex-col lg:flex-row items-center justify-between gap-2.5">
        
        {/* Navigation Quick Links */}
        <div className="flex flex-wrap items-center gap-1.5 justify-center">
          <span className="text-[10px] font-black tracking-wider text-[#94A3B8] uppercase shrink-0 mr-1 hidden sm:inline">
            Quick Nav:
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path === '/admin' && location.pathname.startsWith('/admin'));
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#F39800] text-slate-950 shadow-md shadow-[#F39800]/20 font-bold'
                    : 'bg-[#1E293B] text-slate-300 hover:bg-[#334155] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Live Status Bar */}
        <div className="flex items-center gap-2 text-xs bg-slate-900/90 px-3 py-1 rounded-xl border border-slate-800">
          <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Status:</span>
          {user ? (
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${user.role === 'admin' ? 'bg-emerald-400' : user.role === 'deliveryboy' ? 'bg-sky-400' : 'bg-amber-400'}`} />
              <span className="text-xs font-bold text-white">{user.firstName}</span>
              <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                user.role === 'admin' ? 'bg-emerald-900/80 text-emerald-300 border border-emerald-700' :
                user.role === 'deliveryboy' ? 'bg-sky-900/80 text-sky-300 border border-sky-700' :
                'bg-amber-900/80 text-amber-300 border border-amber-700'
              }`}>
                {user.role}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-xs">Unauthenticated</span>
              <button
                onClick={() => navigate('/auth')}
                className="px-2 py-0.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-[11px] rounded transition cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}
        </div>

      </div>
    </aside>
  );
}
