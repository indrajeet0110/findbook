import React, { useState } from 'react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { useApp } from '../../context/AppContext';
import { Package, Search, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SkeletonBase } from '../../components/skeletons';

export default function TrackOrderPage() {
  const { showToast } = useApp();
  const navigate = useNavigate();
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleTrack = (e) => {
    e.preventDefault();
    if (!orderId) {
      showToast('Please enter an Order ID', 'red');
      return;
    }
    setIsSearching(true);
    showToast(`Finding order <strong>${orderId}</strong>...`, 'teal');
    setTimeout(() => {
      navigate(`/order/${orderId}/tracking`);
    }, 700);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Track Order</span>
        </div>
      </div>

      <main className="flex-1 max-w-lg mx-auto px-4 py-20 w-full">
        
        <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-200 shadow-xl space-y-8 relative overflow-hidden">
          
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Package className="w-48 h-48" />
          </div>

          <div className="relative z-10 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0B444C]/10 flex items-center justify-center mb-6">
              <Package className="w-6 h-6 text-[#0B444C]" />
            </div>
            <h1 className="text-3xl font-extrabold text-[#0B393E]">Track Your Order</h1>
            <p className="text-sm text-slate-500">
              Enter your Order ID to get real-time updates on your delivery status.
            </p>
          </div>

          {isSearching ? (
            <div className="space-y-4 py-4 relative z-10">
              <SkeletonBase className="h-5 w-48" />
              <div className="space-y-3 pt-2">
                <SkeletonBase className="h-12 w-full rounded-xl" />
                <SkeletonBase className="h-12 w-full rounded-xl" />
                <SkeletonBase className="h-12 w-full rounded-xl" />
              </div>
            </div>
          ) : (
            <form onSubmit={handleTrack} className="relative z-10 space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Order ID</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="text"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="e.g. ORD-FB-284192"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-hidden focus:border-[#0B444C] focus:bg-white transition"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Email Address or Phone (Optional)</label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Linked to your order"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-hidden focus:border-[#0B444C] focus:bg-white transition"
              />
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
            >
              Track Package
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
          )}

        </div>

        <div className="text-center pt-8 text-xs text-slate-500">
          Having trouble tracking? <button onClick={() => navigate('/contact-us')} className="font-bold text-[#105963] hover:underline cursor-pointer">Contact Support</button>
        </div>

      </main>

      <Footer />
    </div>
  );
}
