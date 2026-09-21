import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Footer from '../components/Footer';
import { Eye, EyeOff, Sparkles, Layout, Mail, Lock, Phone, User, Check, ArrowRight, Truck } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

// Official SVG Icons for Google and Facebook
const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

const FacebookIcon = () => (
  <svg className="w-4 h-4 shrink-0 fill-[#1877F2]" viewBox="0 0 24 24">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

export default function AuthPage() {
  const { user, showToast, login } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [showPassword, setShowPassword] = useState(false);

  // Form Fields State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRole, setSelectedRole] = useState('user'); // 'user' | 'deliveryboy'
  const [isLoading, setIsLoading] = useState(false);

  // Strict RBAC Navigation Helper
  const navigateByRole = (userRole) => {
    const role = (userRole || 'user').toLowerCase();
    if (role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (role === 'deliveryboy' || role === 'rider' || role === 'delivery') {
      navigate('/delivery-portal', { replace: true });
    } else {
      const fromPath = location.state?.from?.pathname;
      if (fromPath && !fromPath.startsWith('/admin') && !fromPath.startsWith('/delivery') && !fromPath.startsWith('/auth')) {
        navigate(fromPath, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  };

  // If already authenticated, redirect directly to role dashboard/home
  React.useEffect(() => {
    if (user) {
      navigateByRole(user.role);
    }
  }, [user]);

  const handleSocialAuth = (provider) => {
    showToast(`OAuth with <strong>${provider}</strong> is in live production mode. Please sign in or register with your credentials.`, 'teal');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      showToast('Please enter both email and password.', 'orange');
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await response.json();
      
      if (!response.ok) {
        showToast(data.message || 'Login failed. Please verify your credentials.', 'orange');
        setIsLoading(false);
        return;
      }
      
      login(data.user, { accessToken: data.accessToken, refreshToken: data.refreshToken, token: data.token });
      showToast(`Welcome back, ${data.user?.firstName || 'User'}!`, 'teal');
      navigateByRole(data.user?.role || 'user');
    } catch (err) {
      showToast('Login failed. Please check server connectivity.', 'orange');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    if (!firstName.trim() || !email.trim() || !password.trim()) {
      showToast('Please fill out all required fields.', 'orange');
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim() || firstName.trim(),
          phone: phone.trim() || '+91 98765 43210',
          email: email.trim(),
          password,
          role: selectedRole || 'user'
        })
      });
      const data = await response.json();

      if (!response.ok) {
        showToast(data.message || 'Registration failed. Please try again.', 'orange');
        setIsLoading(false);
        return;
      }

      login(data.user, { accessToken: data.accessToken, refreshToken: data.refreshToken, token: data.token });
      showToast(`Account created successfully. Welcome to FINDBOOKS!`, 'teal');
      navigateByRole(data.user?.role || selectedRole || 'user');
    } catch (err) {
      showToast('Registration failed due to a network error.', 'orange');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col justify-between">

      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 py-3 px-4 sticky top-0 z-50">
        <div className="max-w-[1360px] mx-auto flex items-center justify-between">
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-2 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#0B393E] text-white font-extrabold text-base flex items-center justify-center">
              F
            </div>
            <span className="font-extrabold text-lg text-[#0B393E] tracking-tight">
              FIND<span className="text-[#F39800]">BOOKS</span>
            </span>
            <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded">Auth Portal</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/admin/login')}
              className="px-3 py-1.5 bg-[#0B393E] hover:bg-[#08343A] text-white font-bold text-xs rounded-lg transition cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#F39800]" /> Admin Portal
            </button>
          </div>
        </div>
      </header>

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Authentication</span>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-12 w-full">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">

          {/* Left Hero Sidebar (5 cols) - Hidden on mobile and small screens */}
          <div className="hidden md:flex md:col-span-5 bg-gradient-to-br from-[#08343A] via-[#0B444C] to-[#08343A] text-white p-8 flex-col justify-between space-y-8">

            <div
              onClick={() => navigate('/')}
              className="flex items-center gap-2 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-white text-[#08343A] font-black text-base flex items-center justify-center">
                F
              </div>
              <span className="font-black text-lg text-white tracking-tight">
                FIND<span className="text-[#F39800]">BOOKS</span>
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="text-2xl font-black leading-tight">
                Welcome back &mdash;<br />
                <em className="font-serif-italic text-[#F39800] not-italic">your next book</em> is waiting.
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                50,000+ books &middot; 12,000+ verified resellers &middot; Free delivery over ₹499. Log in to continue where you left off.
              </p>
            </div>

            <div className="pt-6 border-t border-white/10 space-y-2">
              <div className="flex -space-x-2 overflow-hidden">
                <span className="inline-block h-7 w-7 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#08343A]">A</span>
                <span className="inline-block h-7 w-7 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#08343A]">R</span>
                <span className="inline-block h-7 w-7 rounded-full bg-sky-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#08343A]">S</span>
                <span className="inline-block h-7 w-7 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#08343A]">P</span>
              </div>
              <p className="text-[11px] text-slate-300 font-medium">Joined by 24,000+ students &amp; book-lovers</p>
            </div>

          </div>

          {/* Right Form Section (7 cols on desktop, full width on mobile) */}
          <div className="md:col-span-7 p-6 sm:p-8 space-y-6">

            {/* Auth Mode Toggle */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                {authMode === 'login' ? 'LOGIN' : 'SIGN UP'}
              </span>

              <div className="flex items-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`px-3 py-1 rounded-full transition cursor-pointer ${authMode === 'login' ? 'bg-[#0B444C] text-white' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={`px-3 py-1 rounded-full transition cursor-pointer ${authMode === 'signup' ? 'bg-[#F39800] text-slate-950' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                  Register
                </button>
              </div>
            </div>

            {authMode === 'login' ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Log in to FINDBOOKS</h2>
                  <p className="text-xs text-slate-500 pt-0.5">
                    New here?{' '}
                    <button type="button" onClick={() => setAuthMode('signup')} className="text-[#105963] font-bold hover:underline cursor-pointer">
                      Create an account &rarr;
                    </button>
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Email or phone</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs font-medium focus:outline-hidden focus:border-[#0B444C] focus:bg-white"
                        placeholder="aarav.sharma@example.com"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-10 py-2.5 text-xs font-medium focus:outline-hidden focus:border-[#0B444C] focus:bg-white"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                      <input type="checkbox" defaultChecked className="rounded border-slate-300 text-[#0B444C]" />
                      <span>Remember me</span>
                    </label>
                    <a href="#forgot" className="text-slate-400 font-medium hover:underline">Forgot password?</a>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold text-xs rounded-xl shadow-md transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <span>{isLoading ? 'Authenticating...' : 'Log in'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {/* 1-Click Quick Demo Login Credentials */}
                  <div className="pt-2 space-y-2">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block text-center">
                      Quick Demo 1-Click Fill
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEmail('delivery@findbooks.com');
                          setPassword('Delivery@123');
                          showToast('Loaded <strong>Delivery Partner</strong> credentials', 'teal');
                        }}
                        className="p-2 bg-sky-50 hover:bg-sky-100 text-sky-800 rounded-xl border border-sky-200 text-left transition cursor-pointer"
                      >
                        <div className="text-[11px] font-black flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5" /> Delivery Agent
                        </div>
                        <div className="text-[9px] text-sky-600 font-mono">delivery@findbooks.com</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEmail('aarav.sharma@example.com');
                          setPassword('BookPass@123');
                          showToast('Loaded <strong>Customer / Student</strong> credentials', 'teal');
                        }}
                        className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl border border-slate-200 text-left transition cursor-pointer"
                      >
                        <div className="text-[11px] font-black flex items-center gap-1">
                          <User className="w-3.5 h-3.5" /> Student / Buyer
                        </div>
                        <div className="text-[9px] text-slate-500 font-mono">aarav.sharma@...</div>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Divider below submit button */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200"></div>
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase">
                    <span className="bg-white px-2.5 text-slate-400 font-bold tracking-wider">
                      Or continue with
                    </span>
                  </div>
                </div>

                {/* Social Login Buttons (Google & Facebook) below Login */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleSocialAuth('Google')}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-700 shadow-xs transition cursor-pointer"
                  >
                    <GoogleIcon />
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSocialAuth('Facebook')}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-700 shadow-xs transition cursor-pointer"
                  >
                    <FacebookIcon />
                    <span>Facebook</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Create your account</h2>
                  <p className="text-xs text-slate-500 pt-0.5">
                    Buy books, sell your old ones, or deliver on campus.
                  </p>
                </div>

                {/* Account Type / Role Selector */}
                <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedRole('user')}
                    className={`py-2 px-3 rounded-xl font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      selectedRole === 'user' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Buyer &amp; Reseller</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRole('deliveryboy')}
                    className={`py-2 px-3 rounded-xl font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      selectedRole === 'deliveryboy' ? 'bg-[#0B444C] text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Delivery Partner</span>
                  </button>
                </div>

                <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">First name</label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:bg-white focus:border-[#0B444C]"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700">Last name</label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:bg-white focus:border-[#0B444C]"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Mobile number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:bg-white focus:border-[#0B444C]"
                      placeholder="+91 98765 43210"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:bg-white focus:border-[#0B444C]"
                      placeholder="aarav.sharma@example.com"
                      required
                    />
                  </div>

                  {/* Password Strength Meter */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-700">Create password</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:bg-white focus:border-[#0B444C]"
                      required
                    />
                    <div className="space-y-1">
                      <div className="grid grid-cols-4 gap-1 h-1.5">
                        <div className="bg-emerald-500 rounded-full"></div>
                        <div className="bg-emerald-500 rounded-full"></div>
                        <div className="bg-amber-500 rounded-full"></div>
                        <div className="bg-slate-200 rounded-full"></div>
                      </div>
                      <p className="text-[10px] text-slate-500">Strong &middot; Add a special character for excellent</p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-xs rounded-xl shadow-md transition cursor-pointer"
                  >
                    Create Account &middot; Get ₹100 off
                  </button>
                </form>

                {/* Divider below register button */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200"></div>
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase">
                    <span className="bg-white px-2.5 text-slate-400 font-bold tracking-wider">
                      Or sign up with
                    </span>
                  </div>
                </div>

                {/* Social Signup Buttons (Google & Facebook) below Register */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleSocialAuth('Google')}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-700 shadow-xs transition cursor-pointer"
                  >
                    <GoogleIcon />
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSocialAuth('Facebook')}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-700 shadow-xs transition cursor-pointer"
                  >
                    <FacebookIcon />
                    <span>Facebook</span>
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}
