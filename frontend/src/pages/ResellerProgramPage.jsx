import React, { useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { 
  IndianRupee, TrendingUp, Users, Award, ShieldCheck, 
  Sparkles, CheckCircle2, ArrowRight, Truck, Zap, Building2, Send
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function ResellerProgramPage() {
  const navigate = useNavigate();
  const { showToast } = useApp();

  // Calculator State
  const [numBooks, setNumBooks] = useState(25);
  const [avgMRP, setAvgMRP] = useState(450);
  const [selectedTier, setSelectedTier] = useState('ambassador'); // 'student' | 'ambassador' | 'vendor'

  // Application Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    collegeOrOrg: '',
    city: '',
    tierPreference: 'Campus Ambassador',
    estimatedMonthlyBooks: '20-50 Books'
  });
  const [applied, setApplied] = useState(false);

  const tierCommissionRates = {
    student: 0.60,
    ambassador: 0.68,
    vendor: 0.75
  };

  const totalMRPVolume = numBooks * avgMRP;
  const estimatedMonthlyIncome = Math.round(totalMRPVolume * tierCommissionRates[selectedTier]);

  const handleApply = (e) => {
    e.preventDefault();
    if (!formData.fullName || !formData.phone || !formData.email) {
      showToast('Please fill all required application fields', 'orange');
      return;
    }
    setApplied(true);
    showToast('Reseller application submitted! Our team will call you within 24h.', 'teal');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />

      {/* Breadcrumb */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Reseller Program & UPI Payouts</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-12 w-full space-y-16">
        
        {/* Hero Banner */}
        <section className="bg-gradient-to-br from-[#08343A] via-[#0B444C] to-[#105963] rounded-3xl p-8 md:p-14 text-white text-center space-y-5 shadow-xl relative overflow-hidden">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-[#F39800] text-xs font-bold uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5" />
            Earn With Every Book You Circulate
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
            FINDBOOKS Reseller & Campus Ambassador Program
          </h1>
          <p className="text-slate-300 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            Turn your college campus, library, or book inventory into a high-margin income source with bulk doorstep pickups and instant automated UPI bank payouts.
          </p>

          <div className="pt-3 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => document.getElementById('apply-form')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-6 py-3 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-lg transition cursor-pointer"
            >
              Apply as Campus Reseller &rarr;
            </button>
            <button
              onClick={() => navigate('/sell-books')}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl backdrop-blur-xs border border-white/20 transition cursor-pointer"
            >
              Sell Single Book
            </button>
          </div>
        </section>

        {/* 3 Reseller Tiers */}
        <section className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl md:text-3xl font-black text-[#0B393E]">Choose Your Reseller Tier</h2>
            <p className="text-slate-500 text-sm">Flexible partnership models tailored to your volume.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Student Reseller */}
            <div className={`bg-white rounded-2xl p-6 border transition-all flex flex-col justify-between ${
              selectedTier === 'student' ? 'border-[#0B444C] ring-2 ring-[#0B444C]/20 shadow-md' : 'border-slate-200'
            }`}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">Starter</span>
                  <span className="text-xs font-black text-[#0B444C]">1 - 20 Books/mo</span>
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Student Reseller</h3>
                  <div className="text-2xl font-black text-[#0B393E] mt-1">60% <span className="text-xs font-normal text-slate-500">of book MRP</span></div>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Free doorstep parcel pickup
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Instant UPI payment in 24h
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Standard seller dashboard
                  </li>
                </ul>
              </div>

              <button
                onClick={() => setSelectedTier('student')}
                className={`mt-6 w-full py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                  selectedTier === 'student' ? 'bg-[#0B393E] text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                {selectedTier === 'student' ? 'Active In Calculator' : 'Select Tier'}
              </button>
            </div>

            {/* Campus Ambassador */}
            <div className={`bg-white rounded-2xl p-6 border transition-all flex flex-col justify-between relative overflow-hidden ${
              selectedTier === 'ambassador' ? 'border-[#F39800] ring-2 ring-[#F39800]/20 shadow-lg scale-102' : 'border-slate-200'
            }`}>
              <div className="absolute top-0 right-0 bg-[#F39800] text-slate-950 font-black text-[10px] uppercase px-3 py-1 rounded-bl-xl">
                Most Popular
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800">Campus Leader</span>
                  <span className="text-xs font-black text-[#F39800]">20 - 100 Books/mo</span>
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Campus Ambassador</h3>
                  <div className="text-2xl font-black text-[#0B393E] mt-1">68% <span className="text-xs font-normal text-slate-500">of book MRP</span></div>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Priority bulk campus pickups
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> ₹500 milestone bonus per 20 books
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Official FINDBOOKS Campus Certificate
                  </li>
                </ul>
              </div>

              <button
                onClick={() => setSelectedTier('ambassador')}
                className={`mt-6 w-full py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                  selectedTier === 'ambassador' ? 'bg-[#F39800] text-slate-950 font-black' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                {selectedTier === 'ambassador' ? 'Active In Calculator' : 'Select Tier'}
              </button>
            </div>

            {/* Bulk Vendor */}
            <div className={`bg-white rounded-2xl p-6 border transition-all flex flex-col justify-between ${
              selectedTier === 'vendor' ? 'border-[#0B444C] ring-2 ring-[#0B444C]/20 shadow-md' : 'border-slate-200'
            }`}>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">Enterprise</span>
                  <span className="text-xs font-black text-[#0B444C]">100+ Books/mo</span>
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Bookstore / Vendor</h3>
                  <div className="text-2xl font-black text-[#0B393E] mt-1">75% <span className="text-xs font-normal text-slate-500">of book MRP</span></div>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Dedicated Account Manager
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Bulk CSV inventory upload
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Same-day UPI / RTGS settlement
                  </li>
                </ul>
              </div>

              <button
                onClick={() => setSelectedTier('vendor')}
                className={`mt-6 w-full py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                  selectedTier === 'vendor' ? 'bg-[#0B393E] text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                {selectedTier === 'vendor' ? 'Active In Calculator' : 'Select Tier'}
              </button>
            </div>

          </div>
        </section>

        {/* Interactive Earnings Calculator */}
        <section className="bg-white rounded-3xl p-8 md:p-12 border border-slate-200 shadow-sm space-y-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold text-[#105963] uppercase tracking-wider block">Real-time Model</span>
              <h2 className="text-2xl md:text-3xl font-black text-[#0B393E]">Reseller Monthly Earnings Calculator</h2>
            </div>
            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full">
              Automated UPI Payouts
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-6">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
                  <span>Number of Books Sold Per Month</span>
                  <span className="text-[#0B444C] font-black text-sm">{numBooks} Books</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="300"
                  step="5"
                  value={numBooks}
                  onChange={(e) => setNumBooks(Number(e.target.value))}
                  className="w-full accent-[#0B444C] h-2 bg-slate-200 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>5 Books</span>
                  <span>150 Books</span>
                  <span>300 Books</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
                  <span>Average Printed MRP per Book</span>
                  <span className="text-[#0B444C] font-black text-sm">₹{avgMRP}</span>
                </div>
                <input
                  type="range"
                  min="200"
                  max="1200"
                  step="50"
                  value={avgMRP}
                  onChange={(e) => setAvgMRP(Number(e.target.value))}
                  className="w-full accent-[#0B444C] h-2 bg-slate-200 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>₹200</span>
                  <span>₹600</span>
                  <span>₹1,200</span>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-1">
                <div className="font-bold text-slate-900">Total Book Value in Circulation:</div>
                <div className="text-sm font-black text-slate-800">₹{totalMRPVolume.toLocaleString('en-IN')} MRP</div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-gradient-to-br from-[#08343A] to-[#0B444C] rounded-2xl p-6 md:p-8 text-white space-y-6 shadow-xl">
              <div className="space-y-1 border-b border-white/10 pb-4">
                <span className="text-xs text-[#F39800] font-bold uppercase tracking-wider">Estimated Monthly Earnings</span>
                <div className="text-3xl md:text-4xl font-black text-white">
                  ₹{estimatedMonthlyIncome.toLocaleString('en-IN')}
                </div>
                <p className="text-xs text-slate-300">Paid directly to your UPI ID every month</p>
              </div>

              <div className="space-y-2 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span>Active Tier:</span>
                  <span className="font-bold text-white uppercase">{selectedTier}</span>
                </div>
                <div className="flex justify-between">
                  <span>Payout Rate:</span>
                  <span className="font-bold text-emerald-400">{tierCommissionRates[selectedTier] * 100}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Pickup Fees:</span>
                  <span className="font-bold text-emerald-400">₹0 (100% FREE)</span>
                </div>
              </div>

              <button
                onClick={() => document.getElementById('apply-form')?.scrollIntoView({ behavior: 'smooth' })}
                className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              >
                Join Reseller Program &rarr;
              </button>
            </div>

          </div>
        </section>

        {/* Application Form */}
        <section id="apply-form" className="bg-white rounded-3xl p-8 md:p-12 border border-slate-200 shadow-sm space-y-8 scroll-mt-24">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#105963]/10 text-[#0B444C] text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Onboarding Form
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-[#0B393E]">Apply to Become a Reseller / Ambassador</h2>
            <p className="text-slate-500 text-sm mt-1">Submit your details and our Partner Onboarding team will connect with you with your welcome kit.</p>
          </div>

          {applied ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center space-y-4 max-w-xl mx-auto">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-emerald-900">Application Received, {formData.fullName}!</h3>
              <p className="text-xs md:text-sm text-emerald-700 leading-relaxed">
                Welcome to the FINDBOOKS Reseller Network! We have assigned a Partner Manager to review your request for <strong>{formData.collegeOrOrg || formData.city}</strong>. We'll contact you at <strong>{formData.phone}</strong>.
              </p>
              <button
                onClick={() => navigate('/sell-books')}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Start Listing Books Now
              </button>
            </div>
          ) : (
            <form onSubmit={handleApply} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Priya Sharma"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. priya@college.edu.in"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Mobile / WhatsApp Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. 9876543210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">College / Organization / Bookstore</label>
                <input
                  type="text"
                  placeholder="e.g. Delhi University / IIT Delhi"
                  value={formData.collegeOrOrg}
                  onChange={(e) => setFormData({ ...formData, collegeOrOrg: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">City / State *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jaipur, Rajasthan"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Estimated Monthly Book Volume</label>
                <select
                  value={formData.estimatedMonthlyBooks}
                  onChange={(e) => setFormData({ ...formData, estimatedMonthlyBooks: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                >
                  <option value="5-20 Books">5 - 20 Books (Student)</option>
                  <option value="20-50 Books">20 - 50 Books (Ambassador)</option>
                  <option value="50-100 Books">50 - 100 Books (Campus Lead)</option>
                  <option value="100+ Books">100+ Books (Bulk Vendor)</option>
                </select>
              </div>

              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-sm rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Submit Application
                </button>
              </div>
            </form>
          )}
        </section>

      </main>

      <Footer />
    </div>
  );
}
