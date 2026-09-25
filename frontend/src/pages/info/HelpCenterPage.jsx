import React, { useState } from 'react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { 
  Search, HelpCircle, Package, IndianRupee, Truck, RefreshCw, 
  ShieldCheck, MessageSquare, Phone, Mail, ChevronDown, ChevronUp, 
  Send, CheckCircle, AlertCircle, FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

import { contactService } from '../../services';

export default function HelpCenterPage() {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Ticket Form State
  const [ticketData, setTicketData] = useState({
    name: '',
    email: '',
    orderId: '',
    category: 'Orders & Tracking',
    subject: '',
    message: ''
  });
  const [ticketSubmitted, setTicketSubmitted] = useState(false);
  const [generatedTicketId, setGeneratedTicketId] = useState('');

  const categories = [
    { id: 'all', label: 'All Topics', icon: FileText },
    { id: 'orders', label: 'Orders & Tracking', icon: Package },
    { id: 'selling', label: 'Selling & Payouts', icon: IndianRupee },
    { id: 'shipping', label: 'Shipping & Delivery', icon: Truck },
    { id: 'returns', label: 'Returns & Refunds', icon: RefreshCw },
    { id: 'quality', label: 'Quality & Safety', icon: ShieldCheck },
  ];

  const faqs = [
    {
      id: 1,
      category: 'orders',
      question: 'How do I track my order delivery?',
      answer: 'You can track your order in real-time by entering your Order ID on our Track Order page or directly from your Profile > My Orders section. We also send live SMS and WhatsApp status alerts at every transit step.'
    },
    {
      id: 2,
      category: 'orders',
      question: 'Can I cancel an order after placing it?',
      answer: 'Yes, you can cancel an order as long as it has not been marked as "Dispatched" by the seller. Once dispatched, you can reject delivery at doorstep or initiate a hassle-free 7-day return upon arrival.'
    },
    {
      id: 3,
      category: 'selling',
      question: 'When will I receive my UPI payout for sold books?',
      answer: 'UPI payouts are triggered automatically within 24 hours after our logistics partner picks up the package and completes the quick physical verification scan. Money goes directly to your GPay / PhonePe / Paytm / BHIM UPI ID.'
    },
    {
      id: 4,
      category: 'selling',
      question: 'Why was my book listing rejected?',
      answer: 'Listings may be rejected if: (1) The uploaded photos are blurry, (2) The MRP page photo is missing, (3) The book is heavily damaged or pirated/photocopied. You can re-upload fresh clear photos anytime.'
    },
    {
      id: 5,
      category: 'shipping',
      question: 'Do I need to package the book before the courier arrives?',
      answer: 'For sellers, our courier partner provides high-grade tamper-proof eco pouches during pickup. You just need to have the book ready. For buyers, books arrive securely bubble-wrapped.'
    },
    {
      id: 6,
      category: 'shipping',
      question: 'What are the delivery charges?',
      answer: 'Delivery fees are distance-based starting from ₹35 for local deliveries. For orders of ₹499 and above, FINDBOOKS provides automatic shipping subsidies (up to ₹40 discount on delivery) so you always enjoy subsidized, affordable doorstep delivery!'
    },
    {
      id: 7,
      category: 'returns',
      question: 'What is the FINDBOOKS 7-Day Return Policy?',
      answer: 'If the delivered book has missing pages, wrong edition, or physical condition significantly worse than described by the seller, you can request an instant return or replacement within 7 calendar days of delivery.'
    },
    {
      id: 8,
      category: 'returns',
      question: 'How long does a refund take to reflect in my bank?',
      answer: 'UPI refunds are processed instantly (under 2 hours). Credit/Debit card and NetBanking refunds typically reflect in your bank statement within 2 to 4 business days.'
    },
    {
      id: 9,
      category: 'quality',
      question: 'Are photocopied or pirated books allowed on FINDBOOKS?',
      answer: 'Strictly NO. FINDBOOKS has a zero-tolerance policy against pirated or counterfeit publications. Sellers violating this are permanently suspended and reported under copyright guidelines.'
    }
  ];

  const filteredFaqs = faqs.filter(faq => {
    const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
    const matchesSearch = searchQuery === '' || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleTicketSubmit = async (e) => {
    e.preventDefault();
    if (!ticketData.name.trim() || !ticketData.email.trim() || !ticketData.message.trim()) {
      showToast('Please fill all required fields (Name, Email, Message)', 'orange');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await contactService.createMessage({
        name: ticketData.name,
        email: ticketData.email,
        subject: ticketData.subject || `[${ticketData.category}] Support Request ${ticketData.orderId ? `(Order: ${ticketData.orderId})` : ''}`,
        category: ticketData.category,
        message: `${ticketData.orderId ? `[Order ID: ${ticketData.orderId}]\n` : ''}${ticketData.message}`
      });

      const ticketId = res.data?._id ? `TKT-${res.data._id.slice(-6).toUpperCase()}` : 'TKT-' + Math.floor(100000 + Math.random() * 900000);
      setGeneratedTicketId(ticketId);
      setTicketSubmitted(true);
      showToast(`Support Ticket ${ticketId} logged in database!`, 'teal');
    } catch (err) {
      showToast(err.message || 'Error submitting support ticket', 'orange');
    } finally {
      setIsSubmitting(false);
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
          <span className="font-bold text-slate-900">Help Centre & Support</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-12 w-full space-y-16">
        
        {/* Hero Section with Search */}
        <section className="bg-gradient-to-br from-[#08343A] via-[#0B444C] to-[#105963] rounded-3xl p-8 md:p-14 text-white text-center space-y-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-[#F39800] text-xs font-bold uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5" />
            24/7 Dedicated Support Hub
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">
            How can we help you today?
          </h1>
          <p className="text-slate-300 text-sm md:text-base max-w-xl mx-auto">
            Find quick answers to common questions about orders, payments, selling, and returns.
          </p>

          {/* Search Box */}
          <div className="max-w-2xl mx-auto relative pt-2">
            <div className="relative flex items-center">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search queries: 'UPI refund', 'Order tracking', 'Return policy'..."
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white text-slate-900 placeholder-slate-400 font-medium text-sm focus:outline-none focus:ring-4 focus:ring-[#F39800]/30 shadow-lg"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 text-xs font-bold text-slate-400 hover:text-slate-600 bg-slate-100 px-2 py-1 rounded-md"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Categories Pills */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-[#0B393E]">Browse by Topic</h2>
            <span className="text-xs text-slate-500">{filteredFaqs.length} FAQs found</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`p-4 rounded-2xl border flex flex-col items-center text-center gap-2.5 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#0B393E] text-white border-[#0B393E] shadow-md shadow-[#0B393E]/20 scale-102'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#105963] hover:shadow-xs'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    isActive ? 'bg-white/10 text-[#F39800]' : 'bg-slate-100 text-[#0B444C]'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold leading-tight">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* FAQs Accordion */}
        <section className="space-y-4">
          <h2 className="text-2xl font-black text-[#0B393E]">Frequently Answered Questions</h2>

          {filteredFaqs.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
              <p className="font-bold text-slate-700">No matching help articles found.</p>
              <p className="text-xs text-slate-500">Try adjusting your search terms or submit a support ticket below.</p>
              <button
                onClick={() => { setSearchQuery(''); setActiveCategory('all'); }}
                className="px-4 py-2 bg-[#0B393E] text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq) => {
                const isExpanded = expandedFaq === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all"
                  >
                    <button
                      onClick={() => setExpandedFaq(isExpanded ? null : faq.id)}
                      className="w-full px-6 py-4.5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/60 transition"
                    >
                      <span className="font-bold text-slate-900 text-sm md:text-base flex items-center gap-3">
                        <HelpCircle className="w-4 h-4 text-[#F39800] shrink-0" />
                        {faq.question}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="px-6 pb-5 pt-1 text-slate-600 text-xs md:text-sm leading-relaxed border-t border-slate-100 bg-slate-50/40">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Direct Contact Channels */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">WhatsApp Support</h3>
            <p className="text-xs text-slate-500">Quick assistance for order tracking, image uploads, and payouts.</p>
            <div className="pt-2 text-xs font-bold text-emerald-700">Available: Mon - Sat (9am - 8pm)</div>
            <a
              href="https://wa.me/919876543210"
              target="_blank"
              rel="noreferrer"
              className="inline-block mt-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              Chat on WhatsApp &rarr;
            </a>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Mail className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Email Support</h3>
            <p className="text-xs text-slate-500">For account issues, seller verifications, and partnership queries.</p>
            <div className="pt-2 text-xs font-bold text-slate-700">support@findbooks.in</div>
            <a
              href="mailto:support@findbooks.in"
              className="inline-block mt-2 px-4 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              Send an Email &rarr;
            </a>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Phone className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Toll-Free Helpline</h3>
            <p className="text-xs text-slate-500">Speak directly with our support executive for urgent order disputes.</p>
            <div className="pt-2 text-xs font-bold text-slate-700">1800-419-BOOK (2665)</div>
            <span className="inline-block mt-2 px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-200">
              Toll-Free across India
            </span>
          </div>
        </section>

        {/* Raise a Support Ticket Form */}
        <section className="bg-white rounded-3xl p-8 md:p-12 border border-slate-200 shadow-sm space-y-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#105963]/10 text-[#0B444C] text-xs font-bold uppercase tracking-wider mb-2">
              <MessageSquare className="w-3.5 h-3.5" />
              Direct Escalation
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-[#0B393E]">Raise a Support Ticket</h2>
            <p className="text-slate-500 text-sm mt-1">Can't find what you're looking for? Submit a ticket and our support team will reply within 4 hours.</p>
          </div>

          {ticketSubmitted ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center space-y-4 max-w-xl mx-auto">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-emerald-900">Ticket #{generatedTicketId} Submitted!</h3>
              <p className="text-xs md:text-sm text-emerald-700 leading-relaxed">
                We have received your request. A confirmation email and SMS has been sent to <strong>{ticketData.email}</strong>. Our priority resolution agent is reviewing your case.
              </p>
              <button
                onClick={() => {
                  setTicketSubmitted(false);
                  setTicketData({ name: '', email: '', orderId: '', category: 'Orders & Tracking', subject: '', message: '' });
                }}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Submit Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleTicketSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Your Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={ticketData.name}
                  onChange={(e) => setTicketData({ ...ticketData, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. rahul@example.com"
                  value={ticketData.email}
                  onChange={(e) => setTicketData({ ...ticketData, email: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Order ID (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. ORD-94821"
                  value={ticketData.orderId}
                  onChange={(e) => setTicketData({ ...ticketData, orderId: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Category *</label>
                <select
                  value={ticketData.category}
                  onChange={(e) => setTicketData({ ...ticketData, category: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                >
                  <option value="Orders & Tracking">Orders & Tracking</option>
                  <option value="Selling & UPI Payouts">Selling & UPI Payouts</option>
                  <option value="Returns & Refunds">Returns & Refunds</option>
                  <option value="Book Condition Dispute">Book Condition Dispute</option>
                  <option value="Account & Login">Account & Login</option>
                  <option value="Other Inquiries">Other Inquiries</option>
                </select>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Subject / Issue Summary *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Package delayed beyond expected delivery date"
                  value={ticketData.subject}
                  onChange={(e) => setTicketData({ ...ticketData, subject: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Detailed Message *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Please describe your issue in detail so our support team can resolve it quickly..."
                  value={ticketData.message}
                  onChange={(e) => setTicketData({ ...ticketData, message: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none text-sm bg-[#FAF9F6]"
                />
              </div>

              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-sm rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Submit Support Ticket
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
