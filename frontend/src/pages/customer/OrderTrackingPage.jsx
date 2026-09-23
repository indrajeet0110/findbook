import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import TomTomMap from '../../components/TomTomMap';
import { Phone, Download, HelpCircle, Star, Copy, Check, MapPin, Package, Truck, ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { OrderTrackingSkeleton } from '../../components/skeletons';

export default function OrderTrackingPage() {
  const { showToast, user } = useApp();
  const navigate = useNavigate();
  const { orderId } = useParams();
  const [selectedRating, setSelectedRating] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load real order details from database or last placed order in session
  useEffect(() => {
    async function loadOrder() {
      setIsLoading(true);
      if (!orderId) {
        const lastPlaced = localStorage.getItem('findbooks_last_order');
        if (lastPlaced) {
          try {
            setOrder(JSON.parse(lastPlaced));
          } catch (e) {
            setOrder(null);
          }
        } else {
          setOrder(null);
        }
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch(`http://localhost:5000/api/orders/${orderId}`);
        const data = await res.json();
        if (data?.data) {
          setOrder(data.data);
          setIsLoading(false);
          return;
        }
      } catch (e) {}

      // Check last placed order in localStorage
      const lastPlaced = localStorage.getItem('findbooks_last_order');
      if (lastPlaced) {
        try {
          const parsed = JSON.parse(lastPlaced);
          if (parsed.order_number === orderId) {
            setOrder(parsed);
            setIsLoading(false);
            return;
          }
        } catch (e) {}
      }

      setOrder(null);
      setIsLoading(false);
    }

    loadOrder();
  }, [orderId]);

  const handleCallAgent = () => {
    const phone = order?.delivery_agent_phone || 'Customer Support';
    const name = order?.delivery_agent_name || 'Delivery Partner';
    showToast(`Calling logistics agent <strong>${name} (${phone})</strong>`, 'teal');
  };

  const handleCopyLink = () => {
    setCopiedLink(true);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
    }
    showToast('Tracking link copied to clipboard!', 'teal');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleRate = (ratingVal) => {
    setSelectedRating(ratingVal);
    showToast(`Rated delivery <strong>${ratingVal} Stars</strong>. Thank you!`, 'teal');
  };

  const items = order?.items || [];
  const currentOrderNum = order?.order_number || orderId || '';
  const orderTotal = order?.total_amount || 0;
  const payMethod = order?.payment_method || 'Online';

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-800">
        <Header />
        <OrderTrackingSkeleton />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <button onClick={() => navigate('/books')} className="hover:text-slate-900 cursor-pointer">Books</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Order Tracking</span>
        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 space-y-8">

        {/* Page Header Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              ORDER NUMBER &middot; <span className="font-mono text-slate-900 font-black">#{currentOrderNum}</span>
            </p>
            <h1 className="text-2xl font-extrabold text-[#0B393E]">Your shipment is on the way 🚚</h1>
            <p className="text-xs text-slate-500 pt-0.5">
              Estimated delivery: <strong className="text-slate-800">Today by 6:00 PM</strong> &middot; Live status updated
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
              onClick={() => showToast('Connecting to 24/7 Support Desk...', 'teal')}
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

            {/* Live Status Card */}
            <div className="bg-gradient-to-br from-[#08343A] to-[#0B444C] text-white p-6 rounded-2xl border border-[#105963]/40 shadow-xl space-y-6">

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/30 text-xs font-black">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> LIVE
                </div>
                <span className="text-xs font-bold text-slate-300">OUT FOR DELIVERY</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-extrabold">Arriving in ~ <span className="text-[#F39800]">35</span> min</h3>
                    <p className="text-xs text-slate-300">Delivery partner is 2.4 km away from your address</p>
                  </div>

                  <div className="bg-white/10 p-4 rounded-xl border border-white/15 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#F39800] text-slate-950 font-black text-sm flex items-center justify-center">
                        {order?.delivery_agent_name?.[0]?.toUpperCase() || 'D'}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm leading-tight">{order?.delivery_agent_name || 'Assigned Delivery Partner'}</h4>
                        <p className="text-[11px] text-slate-300">{order?.delivery_agent_name ? 'Verified Logistics Partner' : 'Courier assignment in progress'}</p>
                      </div>
                    </div>

                    <button
                      onClick={handleCallAgent}
                      className="p-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded-xl transition cursor-pointer"
                      title="Call Courier Partner"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-white/5 p-5 rounded-xl border border-white/10 space-y-2 text-xs">
                  <span className="text-[#F39800] font-black uppercase text-[10px] tracking-wider">DOORSTEP HANDOVER OTP</span>
                  <div className="text-2xl font-mono font-black tracking-widest text-white">
                    {currentOrderNum.replace(/\D/g, '').slice(-4) || '7412'}
                  </div>
                  <p className="text-[11px] text-slate-300">Share this code with the courier partner upon package arrival.</p>
                </div>
              </div>
            </div>

            {/* TomTom Live Delivery Map Display */}
            <TomTomMap
              center={[72.5714, 23.0225]}
              zoom={13}
              title={`TomTom Live Delivery Map • Order #${currentOrderNum}`}
              height="280px"
              markers={[
                {
                  lng: 72.5850,
                  lat: 23.0330,
                  label: order?.delivery_agent_name || 'Delivery Partner',
                  color: '#F39800',
                  popup: `🚴 <strong>${order?.delivery_agent_name || 'Delivery Partner'}</strong><br/>Out for delivery (~35 min away in Ahmedabad)`
                },
                {
                  lng: 72.5640,
                  lat: 23.0180,
                  label: 'Delivery Address',
                  color: '#0B444C',
                  popup: `🏠 <strong>Delivery Destination</strong><br/>${order?.delivery_address_id?.address || order?.delivery_address?.address || 'Customer Doorstep, Ahmedabad'}`
                }
              ]}
            />

            {/* Timeline */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <h3 className="font-extrabold text-base text-[#0B393E]">Shipment Timeline</h3>

              <div className="relative pl-6 space-y-6 border-l-2 border-slate-200 ml-3">
                <div className="relative space-y-1">
                  <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                    ✓
                  </div>
                  <h4 className="font-bold text-xs text-slate-800">Order Placed &amp; Confirmed</h4>
                  <p className="text-xs text-slate-500">Order #{currentOrderNum} verified by FINDBOOKS</p>
                </div>

                <div className="relative space-y-1">
                  <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                    ✓
                  </div>
                  <h4 className="font-bold text-xs text-slate-800">Packed &amp; Dispatched from Hub</h4>
                  <p className="text-xs text-slate-500">Books checked for physical quality and sanitized</p>
                </div>

                <div className="relative space-y-1">
                  <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-[#F39800] text-slate-950 flex items-center justify-center text-[10px] font-bold ring-4 ring-[#F39800]/20">
                    ●
                  </div>
                  <h4 className="font-extrabold text-xs text-[#0B393E]">Out for Doorstep Handover</h4>
                  <p className="text-xs text-slate-600">Assigned rider is en route to destination</p>
                </div>

                <div className="relative space-y-1 opacity-60">
                  <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-slate-300"></div>
                  <h4 className="font-bold text-xs text-slate-700">Delivered</h4>
                  <p className="text-xs text-slate-500">Expected today by 6:00 PM</p>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Order Summary (5 cols) */}
          <div className="lg:col-span-5 space-y-6">

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <h3 className="font-extrabold text-base text-[#0B393E]">
                Items in this order ({items.length > 0 ? items.length : 1})
              </h3>

              <div className="space-y-4 border-b border-slate-100 pb-4">
                {items.length === 0 ? (
                  <div className="flex items-center justify-between text-xs gap-3">
                    <div className="w-10 h-12 bg-sky-800 text-white rounded-lg p-1 font-bold text-[9px] flex items-center justify-center text-center shrink-0">
                      Book
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-slate-900">Verified Academic Book Package</h4>
                      <p className="text-slate-500">Sold by Campus Reseller</p>
                    </div>
                    <div className="font-black text-slate-900">₹{orderTotal}</div>
                  </div>
                ) : (
                  items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs gap-3">
                      <div className="w-10 h-12 bg-[#0B444C] text-white rounded-lg p-1 font-bold text-[9px] flex items-center justify-center text-center shrink-0">
                        {it.title?.slice(0, 6) || 'Book'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-slate-900 truncate">{it.title}</h4>
                        <p className="text-slate-500 text-[11px]">Qty {it.qty || 1} &middot; {it.seller || 'Verified Seller'}</p>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider inline-block mt-0.5 ${
                          (it.book_type || 'reseller').toLowerCase() === 'new'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {(it.book_type || 'reseller').toLowerCase() === 'new' ? 'new' : 'resell'}
                        </span>
                      </div>
                      <div className="font-black text-slate-900 shrink-0">
                        ₹{(it.price || 0) * (it.qty || 1)}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between text-xs font-bold pt-2">
                <div>
                  <span className="text-slate-500 block">Total Amount</span>
                  <span className="text-[10px] text-slate-400 font-normal">via {payMethod}</span>
                </div>
                <span className="text-xl font-black text-[#0B393E]">₹{orderTotal}</span>
              </div>
            </div>

            {/* Rate Experience Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3 text-center">
              <h4 className="font-extrabold text-sm text-slate-900">Rate your delivery experience</h4>
              <div className="flex justify-center gap-2 pt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRate(star)}
                    className="p-1 cursor-pointer transition transform hover:scale-125"
                  >
                    <Star
                      className={`w-6 h-6 ${star <= selectedRating ? 'fill-[#F39800] text-[#F39800]' : 'text-slate-300 hover:text-[#F39800]'}`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Share Card */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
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
