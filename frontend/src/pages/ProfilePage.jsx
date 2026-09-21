import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useApp } from '../context/AppContext';
import { User, Package, MapPin, BookOpen, LogOut, LogIn, ChevronRight, Edit3 } from 'lucide-react';

export default function ProfilePage() {
  const { user, logout, showToast } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');

  // Default user data when not authenticated (no fake dummy data)
  const defaultUser = {
    firstName: 'Guest',
    lastName: 'User',
    email: 'guest@findbooks.com',
    phone: 'Not provided',
    createdAt: null
  };

  const currentUser = user || defaultUser;
  const fullName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'Guest User';
  const initial = (currentUser.firstName?.[0] || 'G').toUpperCase();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const handleEditProfile = () => {
    if (!user) {
      showToast('Please log in to edit your profile', 'orange');
      navigate('/auth');
      return;
    }
    showToast('Edit profile modal opened', 'teal');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">My Profile</span>
        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-12 gap-8">

        {/* Sidebar */}
        <div className="md:col-span-3 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs text-center space-y-3">
            <div className="w-20 h-20 mx-auto rounded-full bg-[#105963] text-white font-black text-2xl flex items-center justify-center shadow-lg relative">
              {initial}
              {user && (
                <button onClick={handleEditProfile} className="absolute bottom-0 right-0 p-1.5 bg-white text-slate-800 rounded-full shadow-md border border-slate-100 cursor-pointer hover:bg-slate-50">
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div>
              <h2 className="font-extrabold text-lg text-slate-900">{fullName}</h2>
              <p className="text-xs text-slate-500 font-mono">{currentUser.email}</p>
            </div>

            {!user && (
              <button
                onClick={() => navigate('/auth')}
                className="w-full py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In / Register
              </button>
            )}
          </div>

          <nav className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'profile' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3"><User className="w-4 h-4" /> Personal Info</div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'orders' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3"><Package className="w-4 h-4" /> My Orders</div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => setActiveTab('selling')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'selling' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3"><BookOpen className="w-4 h-4" /> Books I'm Selling</div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => setActiveTab('address')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'address' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3"><MapPin className="w-4 h-4" /> Saved Addresses</div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>

            {user ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 p-4 text-sm font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer border-l-4 border-l-transparent"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            ) : (
              <button
                onClick={() => navigate('/auth')}
                className="w-full flex items-center gap-3 p-4 text-sm font-bold text-[#0B444C] hover:bg-[#0B444C]/5 transition cursor-pointer border-l-4 border-l-transparent"
              >
                <LogIn className="w-4 h-4" /> Log In
              </button>
            )}
          </nav>
        </div>

        {/* Content Area */}
        <div className="md:col-span-9">

          {activeTab === 'profile' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-[#0B393E] text-xl">Personal Information</h2>
                {!user && (
                  <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-1 rounded-full">
                    Default Guest Profile
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Full Name</label>
                  <p className="font-bold text-slate-900">{fullName}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Email Address</label>
                  <p className="font-bold text-slate-900">{currentUser.email}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Phone Number</label>
                  <p className="font-bold text-slate-900">{currentUser.phone}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Joined</label>
                  <p className="font-bold text-slate-900">
                    {currentUser.createdAt
                      ? new Date(currentUser.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                      : 'N/A'
                    }
                  </p>
                </div>
              </div>

              <div className="pt-4">
                {user ? (
                  <button onClick={handleEditProfile} className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition cursor-pointer">
                    Edit Details
                  </button>
                ) : (
                  <>
                    <button onClick={() => navigate('/auth')} className="px-6 py-2.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer">
                      Log in
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <h2 className="font-extrabold text-[#0B393E] text-xl border-b border-slate-100 pb-4">My Orders</h2>

              <div className="text-center py-12 space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Package className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-slate-800 text-base">No orders yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {user ? "You haven't placed any book orders yet." : "Please log in to view your order history."}
                </p>
                <button onClick={() => navigate('/catalog')} className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-2">
                  Browse Catalog
                </button>
              </div>
            </div>
          )}

          {activeTab === 'selling' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-[#0B393E] text-xl">Books I'm Selling</h2>
                <button onClick={() => navigate('/sell-books')} className="px-4 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-xl shadow-xs transition cursor-pointer">
                  + Sell New Book
                </button>
              </div>

              <div className="text-center py-12 space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-slate-800 text-base">No books listed</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  You haven't listed any books for sale yet. Turn your old books into cash!
                </p>
                <button onClick={() => navigate('/sell-books')} className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-2">
                  List a Book
                </button>
              </div>
            </div>
          )}

          {activeTab === 'address' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-[#0B393E] text-xl">Saved Addresses</h2>
                <button onClick={() => showToast('Add address modal opened', 'teal')} className="text-[#0B444C] hover:underline font-bold text-xs cursor-pointer">
                  + Add Address
                </button>
              </div>

              <div className="text-center py-12 space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <MapPin className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-slate-800 text-base">No saved addresses</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Add a delivery address to speed up your checkout process.
                </p>
              </div>
            </div>
          )}

        </div>
      </main>

      <Footer />
    </div>
  );
}
