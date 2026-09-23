import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Eye, EyeOff, ShieldAlert, Sparkles, Building2, Lock, ArrowRight,
  UserCheck, KeyRound, User, Mail, ShieldCheck, CheckCircle2, AlertTriangle, Loader2
} from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';

const BASE_URL = APP_CONFIG.apiBaseUrl;

export default function AdminAuthPage({ initialMode = 'login' }) {
  const { user, showToast, login } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  // Mode: 'login' | 'signup'
  const [authMode, setAuthMode] = useState(
    location.pathname.includes('signup') ? 'signup' : initialMode
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [secretKey, setSecretKey] = useState('');

  // If already authenticated as admin, redirect to admin console
  React.useEffect(() => {
    if (user && user.role === 'admin') {
      navigate('/admin', { replace: true });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password.trim() || !secretKey.trim()) {
      setErrorMessage('Please fill out all required fields including the Master Admin Secret Key.');
      showToast('Missing required fields.', 'orange');
      return;
    }

    if (authMode === 'signup' && !name.trim()) {
      setErrorMessage('Full name is required for registering an Admin account.');
      showToast('Full name is required.', 'orange');
      return;
    }

    setIsSubmitting(true);

    try {
      const endpointsToTry = authMode === 'signup'
        ? [
            `${BASE_URL}/auth/admin/register`,
            `${BASE_URL}/admin/register`,
            `${BASE_URL}/auth/register`
          ]
        : [
            `${BASE_URL}/auth/admin/login`,
            `${BASE_URL}/admin/login`,
            `${BASE_URL}/auth/login`
          ];

      const nameParts = (name || '').trim().split(' ');
      const fName = nameParts[0] || 'Admin';
      const lName = nameParts.slice(1).join(' ') || 'Admin';

      const payload = authMode === 'signup'
        ? {
            name: name.trim(),
            firstName: fName,
            lastName: lName,
            phone: phone.trim() || '',
            email: email.trim(),
            password,
            secret_key: secretKey.trim(),
            role: 'admin'
          }
        : { email: email.trim(), password, secret_key: secretKey.trim() };

      let data = null;
      let isSuccess = false;

      for (const ep of endpointsToTry) {
        try {
          const res = await fetch(ep, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });

          if (res.status === 404) {
            continue;
          }

          data = await res.json();
          if (!res.ok) {
            setErrorMessage(data.message || 'Authorization failed. Check your Secret Key.');
            showToast(`Authorization Failed: <strong>${data.message || 'Invalid Secret Key'}</strong>`, 'orange');
            setIsSubmitting(false);
            return;
          }

          isSuccess = true;
          break;
        } catch (subErr) {
          // continue loop
        }
      }

      if (!isSuccess || !data?.user) {
        setErrorMessage('Authentication failed. Please verify your email, password, and Secret Key.');
        showToast('Authentication failed.', 'orange');
        setIsSubmitting(false);
        return;
      }

      // Genuine Auth Success
      login(
        data.user,
        {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          token: data.token || data.accessToken
        }
      );

      showToast(
        authMode === 'signup' 
          ? 'Admin account created & authorized with Secret Key!' 
          : `Admin verified & authenticated as <strong>${email}</strong>`, 
        'teal'
      );
      navigate('/admin', { replace: true });
    } catch (err) {
      console.error('Admin auth error:', err);
      setErrorMessage('Server connection error. Please ensure the backend is running.');
      showToast('Authentication failed due to connection error.', 'orange');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B132B] text-slate-200 flex flex-col justify-between font-sans">

      {/* Top Header */}
      <header className="bg-[#080E21] border-b border-slate-800 py-4 px-6 sticky top-0 z-50">
        <div className="max-w-[1360px] mx-auto flex items-center justify-between">
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F39800] text-slate-950 font-black text-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition transform">
              F
            </div>
            <div>
              <span className="font-extrabold text-lg text-white tracking-wider block">
                FIND<span className="text-[#F39800]">BOOKS</span>
              </span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                Security Administration Console
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/')}
              className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition shadow-md border border-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              Marketplace Home &rarr;
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-4 py-12 w-full flex-1 flex items-center justify-center">
        <div className="bg-[#0F172A] rounded-3xl border border-slate-800 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 w-full">

          {/* Left Feature Showcase (5 cols) */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#131F37] via-[#0F172A] to-[#0A1124] p-8 md:p-10 flex flex-col justify-between space-y-8 border-b lg:border-b-0 lg:border-r border-slate-800">
            <div className="space-y-6">
              <div className="w-14 h-14 rounded-2xl bg-[#F39800]/10 border border-[#F39800]/30 flex items-center justify-center shadow-inner">
                <KeyRound className="w-7 h-7 text-[#F39800]" />
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Level 5 Clearance Gateway
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                  High-Security <br />
                  <span className="text-[#F39800]">Admin Governance</span>
                </h1>
                <p className="text-xs text-slate-400 pt-2 leading-relaxed">
                  Access requires registered administrator credentials verified against the backend Master Secret Key.
                </p>
              </div>
            </div>

            <div className="space-y-3.5 bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80 text-xs">
              <div className="flex items-center gap-3 font-semibold text-slate-300">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-black">✓</div>
                Strict Secret Key Encryption &amp; Audit
              </div>
              <div className="flex items-center gap-3 font-semibold text-slate-300">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-black">✓</div>
                UPI Payouts &amp; Commission Control
              </div>
              <div className="flex items-center gap-3 font-semibold text-slate-300">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-black">✓</div>
                Books &amp; Support Moderation
              </div>
            </div>

            <div className="text-[11px] text-slate-500 font-mono">
              Backend Env Key: <strong className="text-slate-400">ADMIN_SECRET_KEY</strong>
            </div>
          </div>

          {/* Right Form Section (7 cols) */}
          <div className="lg:col-span-7 p-8 md:p-10 space-y-6 bg-[#0F172A] flex flex-col justify-center">

            {/* Mode Switcher Toggle */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-white">
                  {authMode === 'signup' ? 'Create Admin Account' : 'Admin Console Sign In'}
                </h2>
                <p className="text-xs text-slate-400 pt-0.5">
                  {authMode === 'signup'
                    ? 'Register with authorized master secret key'
                    : 'Authenticate with master secret clearance'}
                </p>
              </div>

              {/* Toggle Buttons */}
              <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMessage('');
                  }}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    authMode === 'login' ? 'bg-[#F39800] text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setErrorMessage('');
                  }}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    authMode === 'signup' ? 'bg-[#F39800] text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            </div>

            {/* Error Message Box */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2.5 animate-in fade-in duration-150">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="font-semibold">{errorMessage}</span>
              </div>
            )}

            {/* Main Form */}
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">

              {/* Full Name (Sign Up only) */}
              {authMode === 'signup' && (
                <>
                  <div className="space-y-1.5 animate-in fade-in duration-150">
                    <label className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                      Admin Full Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Admin Name"
                        className="w-full bg-slate-800/60 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-[#F39800] focus:ring-1 focus:ring-[#F39800]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 animate-in fade-in duration-150">
                    <label className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                      Admin Contact Number
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 9820012345"
                        className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-[#F39800] focus:ring-1 focus:ring-[#F39800]"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Email Address */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                  Official Admin Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@findbooks.in"
                    className="w-full bg-slate-800/60 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-[#F39800] focus:ring-1 focus:ring-[#F39800]"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 uppercase tracking-wider text-[11px]">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-slate-800/60 border border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-[#F39800] focus:ring-1 focus:ring-[#F39800]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-2.5 text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Master Admin Secret Key */}
              <div className="space-y-1.5 bg-slate-900/90 p-3.5 rounded-2xl border border-amber-500/20">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-[#F39800] uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Master Admin Secret Key *
                  </label>
                  <span className="text-[10px] text-slate-500 font-mono">Stored in .env</span>
                </div>

                <div className="relative">
                  <input
                    type={showSecretKey ? 'text' : 'password'}
                    required
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                    placeholder="Enter ADMIN_SECRET_KEY..."
                    className="w-full bg-slate-800 border border-slate-700 focus:border-[#F39800] rounded-xl px-3.5 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-[#F39800]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecretKey(!showSecretKey)}
                    className="absolute right-3.5 top-2.5 text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    {showSecretKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 leading-tight">
                  This key is strictly validated on the backend before authorizing admin access or creating an admin account.
                </p>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-[#F39800] hover:bg-[#E08B00] disabled:opacity-70 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-[#F39800]/20 transition flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verifying Authorization...
                  </>
                ) : (
                  <>
                    {authMode === 'signup' ? 'Complete Admin Registration' : 'Verify Key & Access Admin Console'}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="hover:text-slate-300 cursor-pointer"
              >
                &larr; Back to FINDBOOKS
              </button>
              <button
                type="button"
                onClick={() => navigate('/auth')}
                className="hover:text-[#F39800] text-slate-400 font-semibold cursor-pointer"
              >
                Store Account Sign In &rarr;
              </button>
            </div>

          </div>

        </div>
      </main>

      {/* Footer Note */}
      <footer className="py-4 text-center text-xs text-slate-600 border-t border-slate-800/50">
        &copy; {new Date().getFullYear()} FINDBOOKS Internal Governance. All administrative access events are logged and audited.
      </footer>

    </div>
  );
}
