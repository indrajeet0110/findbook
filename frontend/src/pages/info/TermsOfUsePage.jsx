import React, { useState } from 'react';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { 
  FileText, ShieldAlert, Scale, Printer, ChevronRight, 
  CheckCircle, AlertCircle, Calendar, Mail
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function TermsOfUsePage() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('acceptance');

  const sections = [
    { id: 'acceptance', title: '1. Acceptance & Agreement' },
    { id: 'eligibility', title: '2. Eligibility & Account Security' },
    { id: 'buyer-terms', title: '3. Buyer Terms & Purchases' },
    { id: 'seller-terms', title: '4. Seller Obligations & Anti-Piracy' },
    { id: 'pricing-payouts', title: '5. Pricing & UPI Payout Settlement' },
    { id: 'cancellation-returns', title: '6. Cancellations & 7-Day Returns' },
    { id: 'ip-copyright', title: '7. Intellectual Property Rights' },
    { id: 'liability-law', title: '8. Governing Law & Jurisdiction' },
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
          <span className="font-bold text-slate-900">Terms of Use</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-12 w-full space-y-10">
        
        {/* Header Title */}
        <section className="bg-white rounded-3xl p-8 md:p-10 border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#105963]/10 text-[#0B444C] text-xs font-bold uppercase tracking-wider">
              <Scale className="w-3.5 h-3.5" />
              Legal & Marketplace Agreement
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-[#0B393E]">
              Terms of Use & Service
            </h1>
            <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
              <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-[#F39800]" /> Last Updated: January 15, 2026</span>
              <span>&bull;</span>
              <span>Applies to Buyers & Sellers</span>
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
              Terms Index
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

            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 space-y-2 text-xs text-amber-950">
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Zero Tolerance for Piracy</span>
              </div>
              <p className="text-[11px] text-amber-800">
                Selling pirated, scanned, or unauthorized photocopied books results in immediate account termination and legal forfeiture.
              </p>
            </div>
          </aside>

          {/* Legal Sections Body */}
          <article className="lg:col-span-8 bg-white rounded-3xl p-8 md:p-12 border border-slate-200 shadow-xs space-y-10 text-slate-700 text-sm leading-relaxed">
            
            <section id="acceptance" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                1. Acceptance & Agreement
              </h2>
              <p>
                By accessing, browsing, or utilizing the <strong>FINDBOOKS</strong> web application, mobile interfaces, or API endpoints, you agree to be bound by these Terms of Use and our Privacy Policy. If you do not agree to these terms, please do not use our services.
              </p>
            </section>

            <section id="eligibility" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                2. Eligibility & Account Security
              </h2>
              <p>
                You must be at least 18 years of age or possess legal parental/guardian consent to enter into financial transactions on FINDBOOKS. You are responsible for safeguarding your login credentials and for all activities conducted under your registered account.
              </p>
            </section>

            <section id="buyer-terms" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                3. Buyer Terms & Purchases
              </h2>
              <p>
                All book listings on FINDBOOKS represent pre-owned and verified secondary market items. By placing an order:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
                <li>You acknowledge that used books may contain minor annotations, highlighting, or shelf wear as disclosed in the listing condition.</li>
                <li>You agree to provide accurate delivery addresses and be available to receive delivery.</li>
                <li>Orders are covered under our 7-Day Guarantee in case of condition discrepancies or missing content.</li>
              </ul>
            </section>

            <section id="seller-terms" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                4. Seller Obligations & Anti-Piracy
              </h2>
              <p>
                Sellers are solely responsible for ensuring the authenticity of all books listed. Specifically:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
                <li><strong>Original Publications Only:</strong> No pirated, photocopied, bound PDF printouts, or counterfeit books are permitted.</li>
                <li><strong>Accurate Photo Proof:</strong> Sellers must upload authentic photos of the actual book and its original printed MRP page.</li>
                <li><strong>Pickup Readiness:</strong> Sellers must make the book available for free courier pickup within 48 hours of order placement.</li>
              </ul>
            </section>

            <section id="pricing-payouts" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                5. Pricing & UPI Payout Settlement
              </h2>
              <p>
                Listing books on FINDBOOKS is completely free of charge. Upon successful pickup and physical verification by our logistics agent, the net proceeds are disbursed automatically to the seller's designated UPI VPA within 24 hours.
              </p>
            </section>

            <section id="cancellation-returns" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                6. Cancellations & 7-Day Returns
              </h2>
              <p>
                Buyers may cancel orders prior to shipment dispatch at zero penalty. Returns initiated within 7 calendar days of delivery for valid condition defects receive 100% full refunds back to the original payment source.
              </p>
            </section>

            <section id="ip-copyright" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                7. Intellectual Property Rights
              </h2>
              <p>
                All book titles, publisher logos, author trademarks, and cover artworks displayed on the platform belong to their respective copyright holders. FINDBOOKS operates as a secondary marketplace under the First Sale Doctrine and does not claim ownership over published titles.
              </p>
            </section>

            <section id="liability-law" className="space-y-3 scroll-mt-24">
              <h2 className="text-xl font-black text-[#0B393E] border-b border-slate-100 pb-2">
                8. Governing Law & Jurisdiction
              </h2>
              <p>
                These Terms of Use shall be governed by and construed in accordance with the laws of India. Any legal disputes arising out of the use of FINDBOOKS shall be subject to the exclusive jurisdiction of the courts located in New Delhi, India.
              </p>
            </section>

          </article>

        </div>

      </main>

      <Footer />
    </div>
  );
}
