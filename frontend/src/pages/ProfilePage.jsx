import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useApp } from '../context/AppContext';
import {
  User, Package, MapPin, BookOpen, LogOut, LogIn,
  ChevronRight, Edit3, Clock, CheckCircle2, Truck, Plus
} from 'lucide-react';

export default function ProfilePage() {
  const { user, logout, showToast, accessToken } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');

  const [myOrders, setMyOrders] = useState([]);
  const [mySellingBooks, setMySellingBooks] = useState([]);
  const [myAddresses, setMyAddresses] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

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

  // Load live user data from MongoDB
  useEffect(() => {
    if (!user?._id && !accessToken) return;

    const tokenToUse = accessToken || localStorage.getItem('accessToken') || localStorage.getItem('token');
    const headers = tokenToUse ? { Authorization: `Bearer ${tokenToUse}` } : {};

    setIsLoading(true);
    Promise.allSettled([
      fetch('http://localhost:5000/api/orders/my-orders', { headers }).then(r => r.ok ? r.json() : null),
      fetch(`http://localhost:5000/api/books?seller_id=${user?._id || ''}`).then(r => r.ok ? r.json() : null),
      fetch('http://localhost:5000/api/addresses', { headers }).then(r => r.ok ? r.json() : null)
    ])
      .then(([ordersRes, booksRes, addrRes]) => {
        if (ordersRes.status === 'fulfilled' && ordersRes.value?.data) {
          setMyOrders(ordersRes.value.data);
        }
        if (booksRes.status === 'fulfilled' && booksRes.value?.data) {
          setMySellingBooks(booksRes.value.data);
        }
        if (addrRes.status === 'fulfilled' && addrRes.value?.data) {
          setMyAddresses(addrRes.value.data);
        }
      })
      .catch(err => {
        console.warn('Profile data fetching error:', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [user, accessToken]);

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
    showToast('Profile editing enabled', 'teal');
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
              <div className="flex items-center gap-3">
                <Package className="w-4 h-4" /> My Orders {myOrders.length > 0 && `(${myOrders.length})`}
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => setActiveTab('selling')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'selling' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-4 h-4" /> Books I'm Selling {mySellingBooks.length > 0 && `(${mySellingBooks.length})`}
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => setActiveTab('address')}
              className={`w-full flex items-center justify-between p-4 text-sm font-bold border-b border-slate-100 transition cursor-pointer ${activeTab === 'address' ? 'bg-[#0B444C]/5 text-[#0B444C] border-l-4 border-l-[#0B444C]' : 'text-slate-600 hover:bg-slate-50 border-l-4 border-l-transparent'}`}
            >
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4" /> Saved Addresses {myAddresses.length > 0 && `(${myAddresses.length})`}
              </div>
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

          {/* Tab 1: Personal Profile */}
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
                  <p className="font-bold text-slate-900 font-mono">{currentUser.email}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Phone Number</label>
                  <p className="font-bold text-slate-900">{currentUser.phone}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Account Role</label>
                  <p className="font-bold text-emerald-700 uppercase">{(currentUser.role || 'User')}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                {user ? (
                  <button onClick={handleEditProfile} className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition cursor-pointer">
                    Edit Profile
                  </button>
                ) : (
                  <button onClick={() => navigate('/auth')} className="px-6 py-2.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer">
                    Log in
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Orders */}
          {activeTab === 'orders' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-[#0B393E] text-xl">My Orders ({myOrders.length})</h2>
                <button onClick={() => navigate('/catalog')} className="text-xs text-[#0B444C] hover:underline font-bold">
                  Explore Catalog
                </button>
              </div>

              {myOrders.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Package className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-base">No orders yet</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    {user ? "You haven't placed any book orders yet." : "Please log in to view your live orders."}
                  </p>
                  <button onClick={() => navigate('/catalog')} className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-2">
                    Browse Catalog
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {myOrders.map((order) => (
                    <div key={order._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 hover:border-[#0B444C]/40 transition">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-[#0B444C]">#{order.order_number}</span>
                          <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-2 py-0.5 rounded">
                            {order.order_status}
                          </span>
                        </div>
                        <span className="text-xs font-bold text-slate-900">₹{order.total_amount}</span>
                      </div>

                      <div className="text-xs text-slate-600 flex items-center justify-between">
                        <span>Payment: <strong>{order.payment_method}</strong> ({order.payment_status})</span>
                        <button
                          onClick={() => navigate(`/order/${order.order_number}/tracking`)}
                          className="text-[#0B444C] hover:underline font-bold text-xs cursor-pointer flex items-center gap-1"
                        >
                          <Truck className="w-3.5 h-3.5" /> Track Shipment &rarr;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Books Selling */}
          {activeTab === 'selling' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-[#0B393E] text-xl">Books I'm Selling ({mySellingBooks.length})</h2>
                <button onClick={() => navigate('/sell-books')} className="px-4 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-bold text-xs rounded-xl shadow-xs transition cursor-pointer">
                  + Sell New Book
                </button>
              </div>

              {mySellingBooks.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-base">No books listed</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Turn your used textbooks and bestsellers into instant cash.
                  </p>
                  <button onClick={() => navigate('/sell-books')} className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer mt-2">
                    List a Book Now
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {mySellingBooks.map((bk) => (
                    <div key={bk._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                      <h4 className="font-bold text-sm text-slate-900 line-clamp-1">{bk.title}</h4>
                      <p className="text-xs text-slate-500">{bk.author_or_publisher}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                        <span className="font-black text-slate-900">₹{bk.expected_price}</span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">
                          {bk.status || 'Active'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Addresses */}
          {activeTab === 'address' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-[#0B393E] text-xl">Saved Addresses ({myAddresses.length})</h2>
                <button onClick={() => navigate('/checkout')} className="text-[#0B444C] hover:underline font-bold text-xs cursor-pointer">
                  + Manage in Checkout
                </button>
              </div>

              {myAddresses.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-slate-800 text-base">No saved addresses</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Addresses added during checkout will automatically save here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {myAddresses.map((addr) => (
                    <div key={addr._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1 text-xs">
                      <div className="font-bold text-slate-900">{addr.address}</div>
                      <div className="text-slate-600">{addr.city}, {addr.state} - {addr.pincode}</div>
                      <span className="inline-block mt-2 bg-slate-200 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                        {addr.type || 'HOME'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </main>

      <Footer />
    </div>
  );
}
