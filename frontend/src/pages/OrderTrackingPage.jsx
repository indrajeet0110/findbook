import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { Phone, Download, HelpCircle, Star, Copy, Check, MapPin, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

export default function OrderTrackingPage() {
  const { showToast, user } = useApp();
  const navigate = useNavigate();
  const { orderId } = useParams();
  const [selectedRating, setSelectedRating] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCallAgent = () => {
    showToast('Calling delivery agent <strong>Vikram (+91 98765 12345)</strong>', 'teal');
  };

  const handleCopyLink = () => {
    setCopiedLink(true);
    showToast('Tracking link copied to clipboard!', 'teal');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleRate = (ratingVal) => {
    setSelectedRating(ratingVal);
    showToast(`Rated delivery <strong>${ratingVal} Stars</strong>. Thank you!`, 'teal');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Order Tracking</span>
        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 space-y-8">

        {/* Page Header Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              ORDER &middot; <span className="font-mono text-slate-900">#{orderId || 'ORD-FB-284192'}</span>
            </p>
            <h1 className="text-2xl font-extrabold text-[#0B393E]">Your order is out for delivery 🚚</h1>
            <p className="text-xs text-slate-500 pt-0.5">
              Arriving today by 6:00 PM &nbsp;&middot;&nbsp; Placed on Mon, 22 Jul 2026
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-2 print:hidden"
            >
              <Download className="w-4 h-4" /> Invoice
            </button>

            <button
              onClick={() => showToast('Connecting to Support Chat...', 'teal')}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-2"
            >
              <HelpCircle className="w-4 h-4" /> Need help?
            </button>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Column: Live Map & Timeline (7 cols) */}
          <div className="lg:col-span-7 space-y-6">

            {/* Live Map Card */}
            <div className="bg-gradient-to-br from-[#08343A] to-[#0B444C] text-white p-6 rounded-2xl border border-[#105963]/40 shadow-xl space-y-6">

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/30 text-xs font-black">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> LIVE
                </div>
                <span className="text-xs font-bold text-slate-300">OUT FOR DELIVERY</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                {/* Agent & ETA */}
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-extrabold">Arriving in ~ <span className="text-[#F39800]">34</span> min</h3>
                    <p className="text-xs text-slate-300">Vikram is 2.4 km away &middot; Currently in Bandra</p>
                  </div>

                  <div className="bg-white/10 p-4 rounded-xl border border-white/15 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#F39800] text-slate-950 font-black text-sm flex items-center justify-center">
                        V
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-white">Vikram Singh</h4>
                        <p className="text-xs text-slate-300">Delivery Agent &middot; <span className="text-[#F39800] font-bold">4.9 ★</span></p>
                      </div>
                    </div>

                    <button
                      onClick={handleCallAgent}
                      className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call
                    </button>
                  </div>
                </div>

                {/* Animated SVG Route Map Visual */}
                <div className="bg-slate-950/60 p-4 rounded-xl border border-white/10 relative overflow-hidden flex flex-col justify-between h-44">
                  <svg className="w-full h-full" viewBox="0 0 260 140" fill="none">
                    <line x1="0" y1="30" x2="260" y2="30" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                    <line x1="0" y1="70" x2="260" y2="70" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                    <line x1="0" y1="110" x2="260" y2="110" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                    <path
                      d="M 30 120 Q 70 100 110 80 Q 150 60 190 40 Q 210 30 230 20"
                      stroke="#F39800"
                      strokeWidth="2.5"
                      strokeDasharray="6 5"
                      fill="none"
                    />
                    <circle cx="230" cy="20" r="7" fill="#10B981" />
                    <circle cx="230" cy="20" r="14" fill="#10B981" opacity="0.25" className="animate-ping" />
                    <circle cx="110" cy="80" r="7" fill="#F39800" />
                    <circle cx="110" cy="80" r="12" fill="#F39800" opacity="0.3" className="animate-ping" />
                  </svg>
                  <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <RefreshCw className="w-3 h-3 animate-spin text-[#F39800]" /> Live &middot; updated 12s ago
                  </div>
                </div>
              </div>

            </div>

            {/* Timeline Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <h3 className="font-extrabold text-base text-[#0B393E]">Order Timeline</h3>

              <div className="space-y-6 relative pl-4 border-l-2 border-slate-200 ml-2">

                {/* Step 1 */}
                <div className="relative space-y-1">
                  <div className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                    ✓
                  </div>
                  <h4 className="font-bold text-xs text-slate-900">Order Placed</h4>
                  <p className="text-xs text-slate-500">
                    Payment received via UPI &middot; {user ? `${user.firstName?.toLowerCase() || 'user'}@upi` : 'guest@upi'}
                  </p>
                  <div className="text-[11px] font-mono text-slate-400">Mon, 22 Jul &middot; 10:32 AM</div>
                </div>

                {/* Step 2 */}
                <div className="relative space-y-1">
                  <div className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                    ✓
                  </div>
                  <h4 className="font-bold text-xs text-slate-900">Reseller Confirmed</h4>
                  <p className="text-xs text-slate-500">Riya M. confirmed all 3 books &middot; Quality verified</p>
                  <div className="text-[11px] font-mono text-slate-400">Mon, 22 Jul &middot; 7:14 PM</div>
                </div>

                {/* Step 3 */}
                <div className="relative space-y-1">
                  <div className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                    ✓
                  </div>
                  <h4 className="font-bold text-xs text-slate-900">Picked Up</h4>
                  <p className="text-xs text-slate-500">Delivery agent Vikram collected from seller in Mumbai</p>
                  <div className="text-[11px] font-mono text-slate-400">Tue, 23 Jul &middot; 11:05 AM</div>
                </div>

                {/* Step 4: Active */}
                <div className="relative space-y-1">
                  <div className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-[#F39800] text-slate-950 flex items-center justify-center text-[10px] font-bold ring-4 ring-[#F39800]/20">
                    ●
                  </div>
                  <h4 className="font-extrabold text-xs text-[#0B393E]">Out for Delivery</h4>
                  <p className="text-xs text-slate-600">Vikram is en route &middot; ETA 2:00 PM &middot; Track live above</p>
                  <div className="text-[11px] font-mono text-[#F39800] font-bold">Today &middot; 9:20 AM</div>
                </div>

                {/* Step 5: Pending */}
                <div className="relative space-y-1 opacity-60">
                  <div className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-slate-300"></div>
                  <h4 className="font-bold text-xs text-slate-700">Delivered</h4>
                  <p className="text-xs text-slate-500">Your books will reach Andheri West</p>
                  <div className="text-[11px] font-mono text-slate-400">Expected by 6 PM</div>
                </div>

              </div>
            </div>

            {/* Return Banner */}
            <div className="bg-slate-900 text-white p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-800">
              <div>
                <h4 className="font-extrabold text-sm">Not happy with condition?</h4>
                <p className="text-xs text-slate-400">Request a return within 7 days of delivery &middot; Full refund guaranteed</p>
              </div>
              <button
                onClick={() => showToast('Return request portal opened', 'teal')}
                className="px-4 py-2.5 bg-white text-slate-950 hover:bg-slate-100 font-extrabold text-xs rounded-xl shadow-md transition cursor-pointer whitespace-nowrap"
              >
                Request Return
              </button>
            </div>

          </div>

          {/* Right Column: Order Summary (5 cols) */}
          <div className="lg:col-span-5 space-y-6">

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <h3 className="font-extrabold text-base text-[#0B393E]">Items in this order (3)</h3>

              <div className="space-y-4 border-b border-slate-100 pb-4">

                <div className="flex items-center justify-between text-xs gap-3">
                  <div className="w-10 h-12 bg-sky-800 text-white rounded-lg p-1 font-bold text-[9px] flex items-center justify-center text-center shrink-0">
                    Phys<br />NCERT
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900">Physics NCERT &middot; Class 12</h4>
                    <p className="text-slate-500">Sold by Riya M.</p>
                    <span className="text-[10px] font-bold text-sky-700">● GOOD</span>
                  </div>
                  <div className="font-black text-slate-900">₹210</div>
                </div>

                <div className="flex items-center justify-between text-xs gap-3">
                  <div className="w-10 h-12 bg-teal-800 text-white rounded-lg p-1 font-bold text-[9px] flex items-center justify-center text-center shrink-0">
                    Maths<br />NCERT
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900">Mathematics NCERT &middot; X</h4>
                    <p className="text-slate-500">Sold by Arjun K.</p>
                    <span className="text-[10px] font-bold text-emerald-700">● LIKE NEW</span>
                  </div>
                  <div className="font-black text-slate-900">₹298</div>
                </div>

                <div className="flex items-center justify-between text-xs gap-3">
                  <div className="w-10 h-12 bg-amber-800 text-white rounded-lg p-1 font-bold text-[9px] flex items-center justify-center text-center shrink-0">
                    The<br />Alchemist
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900">The Alchemist</h4>
                    <p className="text-slate-500">Sold by Sneha P.</p>
                    <span className="text-[10px] font-bold text-sky-700">● GOOD</span>
                  </div>
                  <div className="font-black text-slate-900">₹179</div>
                </div>

              </div>

              <div className="flex items-center justify-between text-xs font-bold pt-2">
                <div>
                  <span className="text-slate-500 block">Total paid</span>
                  <span className="text-[10px] text-slate-400 font-normal">via UPI &middot; 22 Jul, 10:32 AM</span>
                </div>
                <span className="text-xl font-black text-[#0B393E]">₹687</span>
              </div>
            </div>

            {/* Rate Experience Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-center">
              <h4 className="font-extrabold text-sm text-slate-900">Rate your delivery experience</h4>
              <p className="text-xs text-slate-400">Available live rating</p>

              <div className="flex justify-center gap-2 pt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRate(star)}
                    className="p-1 cursor-pointer transition transform hover:scale-125"
                  >
                    <Star
                      className={`w-6 h-6 ${star <= selectedRating
                          ? 'fill-[#F39800] text-[#F39800]'
                          : 'text-slate-300 hover:text-[#F39800]'
                        }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Share Card */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <h4 className="font-extrabold text-xs text-slate-900">Share tracking with someone</h4>
              <button
                onClick={handleCopyLink}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copiedLink ? 'Copied Link!' : 'Copy Tracking Link'}
              </button>
            </div>

          </div>

        </div>

      </main>

      <Footer />
    </div>
  );
}
