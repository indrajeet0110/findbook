import React, { useState } from 'react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { 
  RefreshCw, ShieldCheck, CheckCircle2, XCircle, ArrowRight, 
  Truck, IndianRupee, Clock, AlertTriangle, FileCheck, HelpCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export default function ReturnsPolicyPage() {
  const navigate = useNavigate();
  const { showToast } = useApp();

  // Return Eligibility Checker
  const [orderNumber, setOrderNumber] = useState('');
  const [returnReason, setReturnReason] = useState('missing_pages');
  const [checkResult, setCheckResult] = useState(null);

  const handleCheckEligibility = (e) => {
    e.preventDefault();
    if (!orderNumber.trim()) {
      showToast('Please enter a valid Order ID', 'orange');
      return;
    }

    if (returnReason === 'changed_mind_after_week') {
      setCheckResult({
        eligible: false,
        title: 'Return Window Expired (7 Days)',
        message: 'The 7-day return window commences upon delivery. For queries beyond this window, please reach out to our grievance team.'
      });
    } else {
      setCheckResult({
        eligible: true,
        title: '100% Eligible for Free Doorstep Return & Full Refund',
        message: `Order #${orderNumber.toUpperCase()} is covered under FINDBOOKS Buyer Protection for "${returnReason.replace(/_/g, ' ')}". Free pickup will be arranged within 24 hours.`
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />

      {/* Breadcrumb */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Returns & Refund Policy</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-12 w-full space-y-16">
        
        {/* Hero Banner */}
        <section className="bg-gradient-to-br from-[#08343A] via-[#0B444C] to-[#105963] rounded-3xl p-8 md:p-14 text-white text-center space-y-5 shadow-xl relative overflow-hidden">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-[#F39800] text-xs font-bold uppercase tracking-wider">
            <RefreshCw className="w-3.5 h-3.5" />
            100% Risk-Free Guarantee
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
            7-Day Easy Returns & Instant Refunds
          </h1>
          <p className="text-slate-300 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            Every book on FINDBOOKS is protected by our Quality Promise. If the book you receive does not match the seller's condition description, you get a full refund or free replacement.
          </p>
        </section>

        {/* 3 Step Return Process */}
        <section className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl md:text-3xl font-black text-[#0B393E]">How Returns Work</h2>
            <p className="text-slate-500 text-sm">Hassle-free 3-step process right from your doorstep.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-black text-lg">
                1
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg">Request Return Online</h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Go to your Profile &gt; My Orders or Track Order page. Select the book, choose your reason (missing pages, condition mismatch), and submit.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#F39800] flex items-center justify-center font-black text-lg">
                2
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg">Free Doorstep Pickup</h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Our courier agent visits your delivery address within 24 to 48 hours to collect the book. No packaging needed—our agent brings safe tamper bags.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-lg">
                3
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg">Instant Payout / Refund</h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                As soon as the agent confirms pickup, your refund is credited instantly back to your UPI ID or original payment method.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Eligibility Checker */}
        <section className="bg-white rounded-3xl p-8 md:p-10 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold text-[#105963] uppercase tracking-wider block">Instant Check</span>
              <h2 className="text-2xl font-black text-[#0B393E]">Check Return Eligibility For Your Order</h2>
            </div>
            <button
              onClick={() => navigate('/track-order')}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
            >
              Go to Order Tracker &rarr;
            </button>
          </div>

          <form onSubmit={handleCheckEligibility} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Enter Order ID *</label>
              <input
                type="text"
                required
                placeholder="e.g. ORD-94821"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Reason for Return *</label>
              <select
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
              >
                <option value="missing_pages">Missing or Torn Pages</option>
                <option value="wrong_edition">Wrong Edition / Syllabus Mismatch</option>
                <option value="condition_not_matching">Physical Condition Worse Than Described</option>
                <option value="different_book_received">Wrong Title / Book Received</option>
                <option value="damaged_in_transit">Severely Damaged in Transit</option>
                <option value="changed_mind_after_week">Past 7 Days / Completed Reading</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-3.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-sm rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileCheck className="w-4 h-4" />
                Check Eligibility
              </button>
            </div>
          </form>

          {checkResult && (
            <div className={`p-6 rounded-2xl border transition-all ${
              checkResult.eligible
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-rose-50 border-rose-200 text-rose-950'
            }`}>
              <div className="flex items-start gap-3">
                {checkResult.eligible ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <h4 className="font-black text-base">{checkResult.title}</h4>
                  <p className="text-xs leading-relaxed opacity-90">{checkResult.message}</p>
                  {checkResult.eligible && (
                    <div className="pt-2">
                      <button
                        onClick={() => {
                          showToast('Initiating return pickup flow...', 'teal');
                          navigate(`/order/${orderNumber}/tracking`);
                        }}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                      >
                        Confirm Return Pickup &rarr;
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* What's Covered vs What's Not Covered */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Covered */}
          <div className="bg-white rounded-3xl p-8 border border-emerald-100 shadow-xs space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-emerald-950">Covered Under 7-Day Guarantee</h3>
            </div>

            <ul className="space-y-3.5 text-xs text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Missing or ripped pages:</strong> Text unreadable or vital chapters omitted.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Condition mismatch:</strong> Book listed as "Like New" but arrived with heavy scribbling or damaged binding.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Wrong edition or title:</strong> Different author, syllabus version, or publication year than ordered.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Water or damp damage:</strong> Book wet, mouldy, or compromised in courier transit.</span>
              </li>
            </ul>
          </div>

          {/* Not Covered */}
          <div className="bg-white rounded-3xl p-8 border border-rose-100 shadow-xs space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                <XCircle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black text-rose-950">Not Eligible for Return</h3>
            </div>

            <ul className="space-y-3.5 text-xs text-slate-700">
              <li className="flex items-start gap-2.5">
                <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span><strong>Post 7-day window:</strong> Requests initiated after 7 calendar days from confirmed delivery.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span><strong>Buyer-induced damage:</strong> Spilled beverages, torn covers, or highlighting done post-delivery.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span><strong>Course/Exam completed:</strong> Returning books after finishing term exams or syllabus.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span><strong>Missing bundled materials:</strong> If the listing explicitly noted "Book only, CD not included".</span>
              </li>
            </ul>
          </div>

        </section>

        {/* Refund Method & Timelines */}
        <section className="bg-white rounded-3xl p-8 md:p-10 border border-slate-200 shadow-sm space-y-6">
          <div className="space-y-1">
            <h3 className="text-2xl font-black text-[#0B393E]">Refund Timelines By Payment Method</h3>
            <p className="text-xs text-slate-500">Refunds are triggered the instant our pickup courier scans the return parcel.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Refund Mode</th>
                  <th className="py-3 px-4">Estimated Time</th>
                  <th className="py-3 px-4">Charges</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                <tr>
                  <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-[#105963]" />
                    UPI (Google Pay, PhonePe, Paytm)
                  </td>
                  <td className="py-3.5 px-4">Direct UPI VPA Transfer</td>
                  <td className="py-3.5 px-4 text-emerald-600 font-bold">Instant (Under 2 Hours)</td>
                  <td className="py-3.5 px-4 text-emerald-600 font-bold">FREE (₹0)</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-bold text-slate-900">Credit / Debit Cards</td>
                  <td className="py-3.5 px-4">Original Card Reversal</td>
                  <td className="py-3.5 px-4 text-slate-600">2 - 3 Business Days</td>
                  <td className="py-3.5 px-4 text-emerald-600 font-bold">FREE (₹0)</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-bold text-slate-900">Net Banking</td>
                  <td className="py-3.5 px-4">Direct Bank Account Credit</td>
                  <td className="py-3.5 px-4 text-slate-600">3 - 5 Business Days</td>
                  <td className="py-3.5 px-4 text-emerald-600 font-bold">FREE (₹0)</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-bold text-slate-900">Cash on Delivery (COD)</td>
                  <td className="py-3.5 px-4">Instant UPI link sent via SMS</td>
                  <td className="py-3.5 px-4 text-emerald-600 font-bold">Instant upon UPI submission</td>
                  <td className="py-3.5 px-4 text-emerald-600 font-bold">FREE (₹0)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
