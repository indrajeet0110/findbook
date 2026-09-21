import React from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { BookOpen, Users, Leaf, Globe, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">About Us</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-16 w-full space-y-20">
        
        {/* Hero Section */}
        <section className="text-center space-y-6 max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-extrabold text-[#0B393E] leading-tight">
            Making Quality Education <br/>
            <span className="text-[#F39800]">Accessible to Everyone.</span>
          </h1>
          <p className="text-slate-500 text-lg leading-relaxed">
            FINDBOOKS is India's leading platform for buying and selling second-hand textbooks. 
            We believe that every student deserves access to affordable learning materials without compromising on quality.
          </p>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center space-y-2">
            <div className="text-3xl font-black text-[#0B393E]">50K+</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Books Available</div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center space-y-2">
            <div className="text-3xl font-black text-[#F39800]">12K+</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Verified Sellers</div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center space-y-2">
            <div className="text-3xl font-black text-emerald-600">₹2M+</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Saved by Students</div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center space-y-2">
            <div className="text-3xl font-black text-sky-600">4.8★</div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Average Rating</div>
          </div>
        </section>

        {/* Our Values */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold text-[#0B393E]">Our Mission & Values</h2>
            <p className="text-slate-600 leading-relaxed">
              We started FINDBOOKS with a simple idea: academic books are expensive, and millions of them end up gathering dust on shelves once the semester ends. 
              By connecting students directly, we're building a circular economy that benefits everyone.
            </p>
            <div className="space-y-4 pt-4">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-1">
                  <Leaf className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Sustainable Learning</h3>
                  <p className="text-sm text-slate-500">Reusing books saves trees and reduces our carbon footprint.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center shrink-0 mt-1">
                  <Users className="w-5 h-5 text-sky-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Community Driven</h3>
                  <p className="text-sm text-slate-500">Empowering students to earn money by passing on their knowledge.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <img src="https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=1000&auto=format&fit=crop" alt="Students reading" className="rounded-2xl h-64 object-cover w-full shadow-lg" />
            <img src="https://images.unsplash.com/photo-1532012197267-da84d127e765?q=80&w=1000&auto=format&fit=crop" alt="Stack of books" className="rounded-2xl h-64 object-cover w-full shadow-lg mt-8" />
          </div>
        </section>

        {/* CTA Section */}
        <section className="bg-gradient-to-r from-[#08343A] to-[#0B444C] rounded-3xl p-10 md:p-16 text-center text-white space-y-8 shadow-xl">
          <div className="space-y-4 max-w-2xl mx-auto">
            <h2 className="text-3xl font-black">Join the FINDBOOKS Community</h2>
            <p className="text-slate-300">
              Whether you're looking to buy affordable textbooks for your next semester, or sell your old ones to earn some cash—we've got you covered.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={() => navigate('/catalog')} className="w-full sm:w-auto px-8 py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-full shadow-lg transition cursor-pointer">
              Shop Books
            </button>
            <button onClick={() => navigate('/auth')} className="w-full sm:w-auto px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-extrabold text-sm rounded-full backdrop-blur-xs border border-white/20 transition cursor-pointer">
              Start Selling
            </button>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}
