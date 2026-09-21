import React from 'react';
import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Footer() {
  const navigate = useNavigate();

  return (
    <footer className="bg-[#08343A] text-slate-300 text-xs border-t border-[#105963]/40 mt-16">
      <div className="max-w-[1360px] mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">

          {/* Brand Col */}
          <div className="md:col-span-2 space-y-3">
            <div
              onClick={() => navigate('/')}
              className="flex items-center gap-2 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-white text-[#08343A] font-extrabold text-base flex items-center justify-center">
                F
              </div>
              <span className="font-extrabold text-lg text-white tracking-tight">
                FIND<span className="text-[#F39800]">BOOKS</span>
              </span>
            </div>
            <p className="text-slate-400 max-w-sm leading-relaxed">
              India's trusted marketplace for textbooks (CBSE / ICSE) and general literature.
              Buy second-hand books at half price or sell your old ones for instant UPI cash payouts.
            </p>
          </div>

          {/* Buyers Links */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-white text-sm">Buyers</h4>
            <ul className="space-y-1.5 text-slate-400">
              <li><button onClick={() => navigate('/catalog')} className="hover:text-white transition cursor-pointer">Browse Books</button></li>
              <li><button onClick={() => navigate('/how-it-works')} className="hover:text-white transition cursor-pointer">How It Works</button></li>
              <li><button onClick={() => navigate('/track-order')} className="hover:text-white transition cursor-pointer">Track Order</button></li>
              <li><button onClick={() => navigate('/wishlist')} className="hover:text-white transition cursor-pointer">Saved Wishlist</button></li>
              <li><button onClick={() => navigate('/returns-policy')} className="hover:text-white transition cursor-pointer">Returns Policy</button></li>
            </ul>
          </div>

          {/* Resellers Links */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-white text-sm">Resellers</h4>
            <ul className="space-y-1.5 text-slate-400">
              <li><button onClick={() => navigate('/sell-books')} className="hover:text-white transition cursor-pointer">Sell Your Books</button></li>
              <li><button onClick={() => navigate('/reseller-program')} className="hover:text-white transition cursor-pointer">Reseller Program</button></li>
              <li><button onClick={() => navigate('/upi-payouts')} className="hover:text-white transition cursor-pointer">UPI Payouts</button></li>
              <li><button onClick={() => navigate('/delivery')} className="hover:text-[#F39800] transition cursor-pointer font-bold flex items-center gap-1"><span>🚚 Delivery Partner Portal</span></button></li>
              <li><button onClick={() => navigate('/admin/login')} className="hover:text-white transition cursor-pointer">Admin Portal</button></li>
            </ul>
          </div>

          {/* Support Links */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-white text-sm">Support & Legal</h4>
            <ul className="space-y-1.5 text-slate-400">
              <li><button onClick={() => navigate('/help')} className="hover:text-white transition cursor-pointer">Help Centre & FAQ</button></li>
              <li><button onClick={() => navigate('/contact-us')} className="hover:text-white transition cursor-pointer">Contact Us</button></li>
              <li><button onClick={() => navigate('/privacy-policy')} className="hover:text-white transition cursor-pointer">Privacy Policy</button></li>
              <li><button onClick={() => navigate('/terms-of-use')} className="hover:text-white transition cursor-pointer">Terms of Use</button></li>
            </ul>
          </div>

        </div>

        <div className="border-t border-[#105963]/40 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-slate-400 gap-2">
          <span>&copy; 2026 FINDBOOKS Technologies Pvt. Ltd. All rights reserved.</span>
          <span className="flex items-center gap-1">
            Made with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> in India
          </span>
        </div>
      </div>
    </footer>
  );
}
