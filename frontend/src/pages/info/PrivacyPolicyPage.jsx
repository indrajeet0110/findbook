import React, { useState } from 'react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { 
  ShieldCheck, Lock, Eye, FileText, Printer, CheckCircle, 
  Search, ChevronRight, HelpCircle, Mail, Phone, Calendar
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PrivacyPolicyPage() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('intro');
  const [searchFilter, setSearchFilter] = useState('');

  const sections = [
    { id: 'intro', title: '1. Introduction & Overview' },
    { id: 'data-collection', title: '2. Information We Collect' },
    { id: 'data-usage', title: '3. How We Use Your Information' },
    { id: 'payment-security', title: '4. UPI & Financial Security' },
    { id: 'logistics-sharing', title: '5. Logistics & Third-Party Sharing' },
    { id: 'cookies', title: '6. Cookies & Device Storage' },
    { id: 'user-rights', title: '7. Your Rights & Data Erasure' },
    { id: 'grievance', title: '8. Grievance Officer & Contact' },
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />

      {/* Breadcrumb */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full print:hidden">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Privacy Policy</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-12 w-full space-y-10">
        
        {/* Header Title */}
        <section className="bg-white rounded-3xl p-8 md:p-10 border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#105963]/10 text-[#0B444C] text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              User Privacy & Data Protection
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-[#0B393E]">
              FINDBOOKS Privacy Policy
            </h1>
            <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
              <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-[#F39800]" /> Effective Date: January 1, 2026</span>
              <span>&bull;</span>
              <span>Compliant with DPDP Act (India)</span>
            </div>
          </div>

          <button
            onClick={handlePrint}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 flex items-center gap-2 transition cursor-pointer print:hidden"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </section>

        {/* Content Layout with Quick Navigator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Quick Navigator Sidebar */}
          <aside className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 shadow-xs sticky top-20 print:hidden space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0B444C]" />
              Table of Contents
            </h3>

            <nav className="space-y-1">
              {sections.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    activeSection === sec.id
                      ? 'bg-[#0B393E] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{sec.title}</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </a>
              ))}
            </nav>

            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 space-y-2 text-xs text-emerald-900">
              <div className="flex items-center gap-1.5 font-bold">
                <Lock className="w-4 h-4 text-emerald-600" />
                <span>256-Bit SSL Encrypted</span>
              </div>
              <p className="text-[11px] text-emerald-700">
                Your payment VPAs and credentials are tokenized and never stored in plain text.
              </p>
            </div>
          </aside>

          {/* Legal Sections Body */}
          <article className="lg:col-span-8 bg-white rounded-3xl p-8 md:p-12 border border-slate-200 shadow-xs space-y-10 text-slate-700 text-sm leading-relaxed">
            
            <section id="intro" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                1. Introduction & Overview
              </h2>
              <p>
                Welcome to <strong>FINDBOOKS</strong> ("we", "our", or "us"). We respect your privacy and are committed to protecting the personal data you share with us while buying, selling, or browsing books on our platform.
              </p>
              <p>
                This Privacy Policy outlines how we collect, store, handle, and safeguard your personal information in compliance with the Digital Personal Data Protection (DPDP) Act, 2023 of India and applicable e-commerce guidelines.
              </p>
            </section>

            <section id="data-collection" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                2. Information We Collect
              </h2>
              <p>We only collect information necessary to facilitate seamless book orders and seller payouts:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
                <li><strong>Identity Data:</strong> Name, phone number, email address, and profile photo when you create an account.</li>
                <li><strong>Delivery & Pickup Addresses:</strong> Complete physical address, pin code, and landmark for courier dispatch and book collections.</li>
                <li><strong>Seller Book Data:</strong> Uploaded book photos (Front, Back, and MRP page), book condition ratings, and expected listing prices.</li>
                <li><strong>Financial Details:</strong> UPI Virtual Payment Address (VPA) or verified bank details provided by sellers solely for executing automated payout disbursements.</li>
                <li><strong>Device & Log Data:</strong> IP address, browser type, and operating system for security and fraud deterrence.</li>
              </ul>
            </section>

            <section id="data-usage" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                3. How We Use Your Information
              </h2>
              <p>Your data is processed strictly for the following legitimate purposes:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600">
                <li>Facilitating book listings, matching buyers with sellers, and dispatching orders.</li>
                <li>Processing payments via UPI and verified Indian payment gateways.</li>
                <li>Sending SMS, email, and WhatsApp notifications regarding order tracking, shipment status, and payout confirmation.</li>
                <li>Preventing piracy, fake listings, fraudulent returns, or abuse of the marketplace.</li>
              </ul>
            </section>

            <section id="payment-security" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                4. UPI & Financial Security
              </h2>
              <p>
                FINDBOOKS does <strong>NOT</strong> store your complete credit/debit card numbers, CVV codes, or net banking passwords on our servers. All transactions are securely processed through RBI-authorized payment aggregators (Razorpay, Cashfree, and NPCI-compliant UPI rails).
              </p>
              <p className="text-xs text-slate-600">
                Seller UPI IDs (e.g. <code>user@okaxis</code> or <code>user@upi</code>) are tokenized and utilized strictly for the automatic transfer of book sale proceeds upon delivery verification.
              </p>
            </section>

            <section id="logistics-sharing" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                5. Logistics & Third-Party Sharing
              </h2>
              <p>
                We do not sell, rent, or trade your personal data to advertisers. We share limited delivery information (Name, Delivery Address, Contact Number) only with our verified courier and fulfillment partners (e.g., Delhivery, BlueDart, Shadowfax) solely for doorstep pickup and parcel transit.
              </p>
            </section>

            <section id="cookies" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                6. Cookies & Device Storage
              </h2>
              <p>
                We utilize essential HTTP-only cookies and local storage tokens to preserve your login session, shopping cart items, and filter preferences across page visits. You can disable non-essential cookies via your browser settings anytime.
              </p>
            </section>

            <section id="user-rights" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                7. Your Rights & Data Erasure
              </h2>
              <p>
                As a user, you retain complete rights under Indian data laws to access, correct, or request permanent erasure of your account and transaction history. To request complete data deletion, email us at <a href="mailto:privacy@findbooks.in" className="text-[#0B444C] font-bold underline">privacy@findbooks.in</a>.
              </p>
            </section>

            <section id="grievance" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                8. Grievance Officer & Contact
              </h2>
              <p>
                In accordance with the Information Technology Act 2000 and the DPDP Act 2023, the details of our designated Grievance Officer are:
              </p>
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-1.5 text-xs">
                <div className="font-bold text-slate-900">Grievance Officer: Ankit Verma</div>
                <div>FINDBOOKS Technologies Pvt. Ltd.</div>
                <div>Cyber Hub, Sector 24, Gurugram, Haryana - 122002, India</div>
                <div className="flex items-center gap-2 pt-1 text-[#0B444C] font-bold">
                  <Mail className="w-3.5 h-3.5" /> grievance@findbooks.in
                </div>
              </div>
            </section>

          </article>

        </div>

      </main>

      <Footer />
    </div>
  );
}
