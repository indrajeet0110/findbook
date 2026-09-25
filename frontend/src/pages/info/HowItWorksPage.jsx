import React, { useState } from 'react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { 
  Search, ShieldCheck, Truck, RefreshCw, IndianRupee, UploadCloud, 
  CheckCircle2, ArrowRight, BookOpen, Sparkles, HelpCircle, ChevronRight,
  PackageCheck, DollarSign, Award, Clock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function HowItWorksPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('buyers'); // 'buyers' | 'sellers'
  const [bookPrice, setBookPrice] = useState(600);
  const [condition, setCondition] = useState('likeNew'); // 'likeNew' | 'good' | 'fair'

  // Calculator calculations
  const conditionMultipliers = {
    likeNew: 0.65,
    good: 0.50,
    fair: 0.35,
  };

  const estimatedPayout = Math.round(bookPrice * conditionMultipliers[condition]);
  const buyerPrice = Math.round(bookPrice * (conditionMultipliers[condition] + 0.15));
  const buyerSavings = bookPrice - buyerPrice;

  const buyerSteps = [
    {
      num: "01",
      title: "Search & Discover",
      desc: "Find CBSE, ICSE, NCERT, JEE/NEET, and university books at up to 70% off original MRP.",
      icon: Search,
      badge: "50,000+ Titles"
    },
    {
      num: "02",
      title: "Real Condition Photos & MRP Verification",
      desc: "Every listing includes actual photos of the book cover, sample pages, and original MRP page to guarantee authentic condition.",
      icon: ShieldCheck,
      badge: "Verified Quality"
    },
    {
      num: "03",
      title: "Secure Checkout & Instant Tracking",
      desc: "Pay safely via UPI, Credit/Debit Cards, NetBanking or Cash on Delivery with full buyer protection.",
      icon: Truck,
      badge: "2-4 Day Delivery"
    },
    {
      num: "04",
      title: "7-Day Easy Return Guarantee",
      desc: "If the book doesn't match the condition listed, our hassle-free doorstep return has you covered.",
      icon: RefreshCw,
      badge: "100% Refund"
    }
  ];

  const sellerSteps = [
    {
      num: "01",
      title: "List in Under 2 Minutes",
      desc: "Snap 3 photos (Front, Back & MRP page), set your condition and expected price with our smart price assistant.",
      icon: UploadCloud,
      badge: "Zero Listing Fee"
    },
    {
      num: "02",
      title: "Automated Buyer Matching",
      desc: "Your listing goes live instantly to thousands of verified students and book lovers searching in your region.",
      icon: Sparkles,
      badge: "Instant Reach"
    },
    {
      num: "03",
      title: "Free Doorstep Pickup",
      desc: "Once purchased, our courier partner arrives at your address with tamper-proof packaging material.",
      icon: PackageCheck,
      badge: "Zero Travel"
    },
    {
      num: "04",
      title: "Instant UPI Bank Payout",
      desc: "Money is credited directly to your UPI ID (Google Pay, PhonePe, Paytm) within 24 hours of package dispatch.",
      icon: IndianRupee,
      badge: "Direct Bank Transfer"
    }
  ];

  const faqs = [
    {
      q: "How does FINDBOOKS verify book condition?",
      a: "Sellers are required to upload 3 clear photos including the MRP page and binding. Our AI & manual team inspects photo clarity and book integrity before approving or dispatching."
    },
    {
      q: "When do sellers receive their payment?",
      a: "Sellers receive direct UPI payouts within 24 hours after the delivery agent completes package pickup and quality confirmation."
    },
    {
      q: "Is there any shipping cost for buyers or sellers?",
      a: "Pickup is 100% free for sellers. For buyers, delivery is distance-based (starting from ₹35 for local deliveries) with generous shipping subsidies applied on orders above ₹499 to keep delivery affordable."
    },
    {
      q: "Can I return a book if pages are missing?",
      a: "Yes! You have 7 days from delivery to request a free replacement or instant full refund if the book condition doesn't match the listing."
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />

      {/* Breadcrumb */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">How It Works</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-12 w-full space-y-16">
        
        {/* Hero Section */}
        <section className="text-center space-y-5 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#105963]/10 text-[#0B444C] text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[#F39800]" />
            The Circular Marketplace For Books
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-[#0B393E] tracking-tight leading-tight">
            How <span className="text-[#F39800]">FINDBOOKS</span> Works
          </h1>
          <p className="text-slate-600 text-base md:text-lg leading-relaxed">
            We make buying and selling used books completely effortless, verified, and rewarding with doorstep logistics and instant UPI payouts.
          </p>

          {/* Toggle Tab */}
          <div className="pt-4 flex justify-center">
            <div className="bg-slate-200/80 p-1.5 rounded-2xl flex items-center gap-2 shadow-inner">
              <button
                onClick={() => setActiveTab('buyers')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer ${
                  activeTab === 'buyers'
                    ? 'bg-[#0B393E] text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                For Buyers
              </button>
              <button
                onClick={() => setActiveTab('sellers')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer ${
                  activeTab === 'sellers'
                    ? 'bg-[#0B393E] text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <DollarSign className="w-4 h-4 text-[#F39800]" />
                For Sellers
              </button>
            </div>
          </div>
        </section>

        {/* Steps Workflow Grid */}
        <section className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl md:text-3xl font-black text-[#0B393E]">
              {activeTab === 'buyers' ? 'Buying Books in 4 Simple Steps' : 'Selling Books & Getting Paid'}
            </h2>
            <p className="text-slate-500 text-sm">
              {activeTab === 'buyers'
                ? 'Save up to 70% on academic and competitive exam books without any risk.'
                : 'Turn your old semester books into instant cash directly deposited to your bank account.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
            {(activeTab === 'buyers' ? buyerSteps : sellerSteps).map((step, idx) => {
              const Icon = step.icon;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-[#FAF9F6] rounded-bl-full -z-0 opacity-60 group-hover:bg-[#F39800]/10 transition-colors" />
                  
                  <div className="space-y-4 relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-black text-slate-200 group-hover:text-[#F39800]/40 transition-colors">
                        {step.num}
                      </span>
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {step.badge}
                      </span>
                    </div>

                    <div className="w-12 h-12 rounded-xl bg-[#0B444C]/10 text-[#0B444C] flex items-center justify-center group-hover:bg-[#0B393E] group-hover:text-white transition-all shadow-xs">
                      <Icon className="w-6 h-6" />
                    </div>

                    <h3 className="font-extrabold text-slate-900 text-lg">
                      {step.title}
                    </h3>
                    <p className="text-slate-600 text-xs leading-relaxed">
                      {step.desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 mt-4 flex items-center text-xs font-bold text-[#0B444C] group-hover:text-[#F39800] transition">
                    <span>Learn more</span>
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Earnings / Savings Calculator */}
        <section className="bg-gradient-to-br from-[#08343A] via-[#0B444C] to-[#105963] rounded-3xl p-8 md:p-12 text-white shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#F39800] text-xs font-extrabold uppercase tracking-wide">
                <IndianRupee className="w-3.5 h-3.5" />
                Value Estimator
              </div>
              <h2 className="text-2xl md:text-4xl font-black leading-tight">
                Calculate Your {activeTab === 'sellers' ? 'Seller Cash Payout' : 'Buyer Savings'}
              </h2>
              <p className="text-slate-300 text-sm leading-relaxed">
                Adjust original MRP and physical condition to see instant transparent payout calculations powered by our smart pricing engine.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-300 mb-1.5">
                    <span>Original Book Printed MRP</span>
                    <span className="text-[#F39800] font-black text-sm">₹{bookPrice}</span>
                  </div>
                  <input
                    type="range"
                    min="100"
                    max="3000"
                    step="50"
                    value={bookPrice}
                    onChange={(e) => setBookPrice(Number(e.target.value))}
                    className="w-full accent-[#F39800] h-2 bg-white/20 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>₹100</span>
                    <span>₹1,500</span>
                    <span>₹3,000</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-2">Book Physical Condition</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'likeNew', label: 'Like New', desc: 'No marks, crisp' },
                      { id: 'good', label: 'Good', desc: 'Minor highlights' },
                      { id: 'fair', label: 'Fair', desc: 'Readable, intact' }
                    ].map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setCondition(item.id)}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          condition === item.id
                            ? 'bg-[#F39800] text-slate-950 font-bold border-[#F39800] shadow-md'
                            : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{item.label}</div>
                        <div className="text-[10px] opacity-80">{item.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl p-6 md:p-8 text-slate-800 shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block">Estimated Result</span>
                  <h3 className="text-xl font-black text-[#0B393E]">
                    {activeTab === 'sellers' ? 'Instant UPI Payout' : 'Discounted Purchase Price'}
                  </h3>
                </div>
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Original MRP:</span>
                  <span className="font-bold line-through text-slate-400">₹{bookPrice}</span>
                </div>
                {activeTab === 'sellers' ? (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Pickup & Handling Fee:</span>
                      <span className="font-bold text-emerald-600">FREE ₹0</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold pt-2 border-t border-slate-100">
                      <span className="text-slate-900">Your UPI Payout:</span>
                      <span className="text-2xl font-black text-[#0B444C]">₹{estimatedPayout}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Your Discount:</span>
                      <span className="font-bold text-emerald-600">Save ₹{buyerSavings} ({Math.round((buyerSavings / bookPrice) * 100)}% OFF)</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold pt-2 border-t border-slate-100">
                      <span className="text-slate-900">Final Book Price:</span>
                      <span className="text-2xl font-black text-[#0B444C]">₹{buyerPrice}</span>
                    </div>
                  </>
                )}
              </div>

              <button
                onClick={() => navigate(activeTab === 'sellers' ? '/sell-books' : '/books')}
                className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {activeTab === 'sellers' ? 'List Your Book Now' : 'Explore Discounted Books'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </section>

        {/* 4 Pillars of Trust */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-slate-900">Anti-Piracy Guarantee</h4>
              <p className="text-xs text-slate-500">Only 100% original books accepted</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-slate-900">24-Hour Payouts</h4>
              <p className="text-xs text-slate-500">Automated UPI bank deposit</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-slate-900">Doorstep Logistics</h4>
              <p className="text-xs text-slate-500">Free pickup & safe tracked transit</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-slate-900">7-Day Replacement</h4>
              <p className="text-xs text-slate-500">Full refund if condition differs</p>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section className="space-y-6 max-w-3xl mx-auto">
          <div className="text-center space-y-2">
            <h2 className="text-2xl md:text-3xl font-black text-[#0B393E]">Frequently Asked Questions</h2>
            <p className="text-slate-500 text-sm">Everything you need to know about our book buying and selling platform.</p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-2">
                <h3 className="font-bold text-slate-900 text-sm flex items-start gap-2.5">
                  <HelpCircle className="w-4 h-4 text-[#F39800] shrink-0 mt-0.5" />
                  {faq.q}
                </h3>
                <p className="text-xs text-slate-600 pl-6 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
