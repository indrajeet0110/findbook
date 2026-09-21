import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { Check, ShieldCheck, Tag, CreditCard, Smartphone, Building2, CircleDollarSign, Truck, Plus, Minus } from 'lucide-react';

import { useNavigate } from 'react-router-dom';

export default function CheckoutPage() {
  const { paymentMethod, setPaymentMethod, showToast, user } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [upiId, setUpiId] = useState(user ? `${user.firstName?.toLowerCase() || 'user'}@upi` : 'guest@upi');
  const [isUpiVerified, setIsUpiVerified] = useState(true);

  const userName = user ? `${user.firstName} ${user.lastName?.[0] || ''}.`.trim() : 'Guest User';

  // Cart Quantities
  const [qty1, setQty1] = useState(1);
  const [qty2, setQty2] = useState(1);
  const [qty3, setQty3] = useState(1);

  const [addressFormData, setAddressFormData] = useState({
    pincode: '',
    state: '',
    city: '',
    addressLine1: '',
    addressLine2: '',
  });
  const [addressErrors, setAddressErrors] = useState({});

  const validateAddressForm = () => {
    let errors = {};
    if (!/^\d{6}$/.test(addressFormData.pincode)) errors.pincode = '6-digit pincode required';
    if (!addressFormData.state.trim()) errors.state = 'State is required';
    if (!addressFormData.city.trim()) errors.city = 'City is required';
    if (!addressFormData.addressLine1.trim()) errors.addressLine1 = 'House No., Building Name is required';
    if (!addressFormData.addressLine2.trim()) errors.addressLine2 = 'Road name, Area, Colony is required';

    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProceedToPayment = () => {
    if (validateAddressForm()) {
      setStep(3);
      showToast('Address saved successfully!', 'teal');
    } else {
      showToast('Please fix the errors in the address form', 'orange');
    }
  };

  const handleVerifyUpi = () => {
    if (upiId.includes('@')) {
      setIsUpiVerified(true);
      showToast(`UPI ID <strong>Verified &middot; ${userName}</strong>`, 'teal');
    } else {
      showToast('Please enter a valid UPI ID (e.g. name@upi)', 'orange');
    }
  };

  const handlePayNow = () => {
    showToast('Payment Processing... <strong>Redirecting to Order Tracking</strong>', 'teal');
    setTimeout(() => {
      navigate('/tracking');
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 pb-20 sm:pb-0">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Checkout</span>
        </div>
      </div>

      {/* Checkout Stepper Progress Bar */}
      <div className="bg-slate-100 border-b border-slate-200 py-3 px-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between text-xs font-bold">

          <div className="flex items-center gap-2 text-emerald-700">
            <span className={`w-5 h-5 rounded-full text-white flex items-center justify-center text-[10px] ${step > 1 ? 'bg-emerald-600' : 'bg-[#0B444C]'}`}>
              {step > 1 ? '✓' : '1'}
            </span>
            <span className={step === 1 ? "text-[#0B444C] underline" : ""}>Cart</span>
          </div>

          <div className={`h-0.5 flex-1 mx-3 ${step > 1 ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>

          <div className={`flex items-center gap-2 ${step > 2 ? 'text-emerald-700' : (step === 2 ? 'text-[#0B444C]' : 'text-slate-400')}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step > 2 ? 'bg-emerald-600 text-white' : (step === 2 ? 'bg-[#0B444C] text-white' : 'bg-slate-200 text-slate-500')}`}>
              {step > 2 ? '✓' : '2'}
            </span>
            <span className={step === 2 ? "underline" : ""}>Address</span>
          </div>

          <div className={`h-0.5 flex-1 mx-3 ${step > 2 ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>

          <div className={`flex items-center gap-2 ${step > 3 ? 'text-emerald-700' : (step === 3 ? 'text-[#0B444C]' : 'text-slate-400')}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step > 3 ? 'bg-emerald-600 text-white' : (step === 3 ? 'bg-[#0B444C] text-white' : 'bg-slate-200 text-slate-500')}`}>
              {step > 3 ? '✓' : '3'}
            </span>
            <span className={step === 3 ? "underline" : ""}>Payment</span>
          </div>

          <div className="h-0.5 flex-1 bg-slate-300 mx-3"></div>

          <div className="flex items-center gap-2 text-slate-400">
            <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-[10px]">4</span>
            <span>Confirmation</span>
          </div>

        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Column: Address & Payment Options (7 cols) */}
        <div className="lg:col-span-7 space-y-6">

          {step === 1 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <h2 className="font-extrabold text-lg text-[#0B393E] border-b border-slate-100 pb-4">Shopping Cart (3 Items)</h2>

              <div className="space-y-6">
                {/* Item 1 */}
                <div className="flex items-start gap-4">
                  <div className="w-16 h-20 bg-sky-800 text-white rounded-lg p-2 font-bold text-xs flex items-center justify-center text-center shrink-0 shadow-xs">
                    Phys<br />NCERT
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-base text-slate-900">Physics NCERT - Class 12</h4>
                    <p className="text-sm text-slate-500 mt-1">Seller: Riya M.</p>
                    <div className="mt-2 flex items-center gap-4">
                      <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2 py-1 rounded">GOOD</span>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <span>Qty:</span>
                        <div className="flex items-center border border-slate-200 rounded bg-slate-50 overflow-hidden">
                          <button onClick={() => setQty1(Math.max(1, qty1 - 1))} className="px-2 py-0.5 hover:bg-slate-200 text-slate-500 transition cursor-pointer"><Minus className="w-3 h-3" /></button>
                          <span className="px-2 font-bold text-slate-900 text-xs">{qty1}</span>
                          <button onClick={() => setQty1(qty1 + 1)} className="px-2 py-0.5 hover:bg-slate-200 text-slate-500 transition cursor-pointer"><Plus className="w-3 h-3" /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-lg text-slate-900">₹210</div>
                    <div className="text-slate-400 line-through text-xs font-semibold">₹675</div>
                  </div>
                </div>

                {/* Item 2 */}
                <div className="flex items-start gap-4 pt-6 border-t border-slate-100">
                  <div className="w-16 h-20 bg-teal-800 text-white rounded-lg p-2 font-bold text-xs flex items-center justify-center text-center shrink-0 shadow-xs">
                    Maths<br />X
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-base text-slate-900">Mathematics NCERT - Class 10</h4>
                    <p className="text-sm text-slate-500 mt-1">Seller: Arjun K.</p>
                    <div className="mt-2 flex items-center gap-4">
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded">LIKE NEW</span>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <span>Qty:</span>
                        <div className="flex items-center border border-slate-200 rounded bg-slate-50 overflow-hidden">
                          <button onClick={() => setQty2(Math.max(1, qty2 - 1))} className="px-2 py-0.5 hover:bg-slate-200 text-slate-500 transition cursor-pointer"><Minus className="w-3 h-3" /></button>
                          <span className="px-2 font-bold text-slate-900 text-xs">{qty2}</span>
                          <button onClick={() => setQty2(qty2 + 1)} className="px-2 py-0.5 hover:bg-slate-200 text-slate-500 transition cursor-pointer"><Plus className="w-3 h-3" /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-lg text-slate-900">₹298</div>
                    <div className="text-slate-400 line-through text-xs font-semibold">₹570</div>
                  </div>
                </div>

                {/* Item 3 */}
                <div className="flex items-start gap-4 pt-6 border-t border-slate-100">
                  <div className="w-16 h-20 bg-amber-800 text-white rounded-lg p-2 font-bold text-xs flex items-center justify-center text-center shrink-0 shadow-xs">
                    The<br />Alche
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-base text-slate-900">The Alchemist</h4>
                    <p className="text-sm text-slate-500 mt-1">Seller: Sneha P.</p>
                    <div className="mt-2 flex items-center gap-4">
                      <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2 py-1 rounded">GOOD</span>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <span>Qty:</span>
                        <div className="flex items-center border border-slate-200 rounded bg-slate-50 overflow-hidden">
                          <button className="px-2 py-0.5 hover:bg-slate-200 text-slate-500 transition cursor-pointer"><Minus className="w-3 h-3" /></button>
                          <span className="px-2 font-bold text-slate-900 text-xs">1</span>
                          <button className="px-2 py-0.5 hover:bg-slate-200 text-slate-500 transition cursor-pointer"><Plus className="w-3 h-3" /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-lg text-slate-900">₹179</div>
                    <div className="text-slate-400 line-through text-xs font-semibold">₹399</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center gap-2 text-[#0B393E] font-extrabold text-lg border-b border-slate-100 pb-4">
                <h2>Add Delivery Address</h2>
              </div>

              <div className="space-y-4">

                {/* Pincode, State, City */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Pincode *</label>
                    <input
                      type="text"
                      value={addressFormData.pincode}
                      onChange={(e) => setAddressFormData({ ...addressFormData, pincode: e.target.value })}
                      className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.pincode ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                      placeholder="6 digits"
                    />
                    {addressErrors.pincode && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.pincode}</p>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">State *</label>
                    <input
                      type="text"
                      value={addressFormData.state}
                      onChange={(e) => setAddressFormData({ ...addressFormData, state: e.target.value })}
                      className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.state ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                      placeholder="State"
                    />
                    {addressErrors.state && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.state}</p>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">City *</label>
                    <input
                      type="text"
                      value={addressFormData.city}
                      onChange={(e) => setAddressFormData({ ...addressFormData, city: e.target.value })}
                      className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.city ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                      placeholder="City"
                    />
                    {addressErrors.city && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.city}</p>}
                  </div>
                </div>

                {/* Address Lines */}
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">House No., Building Name *</label>
                    <input
                      type="text"
                      value={addressFormData.addressLine1}
                      onChange={(e) => setAddressFormData({ ...addressFormData, addressLine1: e.target.value })}
                      className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.addressLine1 ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                    />
                    {addressErrors.addressLine1 && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.addressLine1}</p>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Road name, Area, Colony *</label>
                    <input
                      type="text"
                      value={addressFormData.addressLine2}
                      onChange={(e) => setAddressFormData({ ...addressFormData, addressLine2: e.target.value })}
                      className={`w-full px-3 py-2 text-sm bg-slate-50 border rounded-xl focus:outline-hidden ${addressErrors.addressLine2 ? 'border-rose-500 focus:border-rose-600' : 'border-slate-200 focus:border-[#0B444C]'}`}
                    />
                    {addressErrors.addressLine2 && <p className="text-[10px] text-rose-500 font-semibold">{addressErrors.addressLine2}</p>}
                  </div>
                </div>

                {/* Address Type */}
                <div className="pt-2">
                  <label className="text-xs font-bold text-slate-700 mb-2 block">Address Type</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="addressType"
                        value="home"
                        checked={addressFormData.type === 'home'}
                        onChange={(e) => setAddressFormData({ ...addressFormData, type: e.target.value })}
                        className="accent-[#0B444C]"
                      />
                      <span className="text-sm font-semibold text-slate-800">Home (All day delivery)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="addressType"
                        value="work"
                        checked={addressFormData.type === 'work'}
                        onChange={(e) => setAddressFormData({ ...addressFormData, type: e.target.value })}
                        className="accent-[#0B444C]"
                      />
                      <span className="text-sm font-semibold text-slate-800">Work (Delivery between 10 AM - 5 PM)</span>
                    </label>
                  </div>
                </div>

              </div>
            </div>
          )}

          {step === 3 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="font-extrabold text-base text-[#0B393E]">Payment Method</h2>
                <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Secured by Razorpay
                </span>
              </div>

              <div className="space-y-3">

                {/* Option 1: UPI */}
                <div
                  onClick={() => setPaymentMethod('upi')}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer space-y-3 ${paymentMethod === 'upi' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'upi' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                        {paymentMethod === 'upi' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">UPI</span>
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded">INSTANT</span>
                        </div>
                        <p className="text-xs text-slate-500">Pay via GPay, PhonePe, Paytm</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded">GPay</span>
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded">PhonePe</span>
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded">Paytm</span>
                    </div>
                  </div>

                  {paymentMethod === 'upi' && (
                    <div className="pt-3 border-t border-slate-200/60 space-y-2" onClick={(e) => e.stopPropagation()}>
                      <label className="text-xs font-bold text-slate-700">UPI ID</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono focus:outline-hidden focus:border-[#0B444C]"
                          placeholder="yourname@upi"
                        />
                        <button
                          onClick={handleVerifyUpi}
                          className="px-4 py-2 bg-[#0B444C] text-white text-xs font-bold rounded-xl hover:bg-[#08343A] transition cursor-pointer"
                        >
                          Verify
                        </button>
                      </div>

                      {isUpiVerified && (
                        <p className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Verified &middot; {userName}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Option 2: Credit / Debit Card */}
                <div
                  onClick={() => setPaymentMethod('card')}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer ${paymentMethod === 'card' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'card' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                      {paymentMethod === 'card' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                    </div>
                    <div>
                      <span className="font-extrabold text-sm text-slate-900">Credit / Debit Card</span>
                      <p className="text-xs text-slate-500">Visa, MasterCard, RuPay</p>
                    </div>
                  </div>
                </div>

                {/* Option 3: Net Banking */}
                <div
                  onClick={() => setPaymentMethod('netbanking')}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer ${paymentMethod === 'netbanking' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'netbanking' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                      {paymentMethod === 'netbanking' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                    </div>
                    <div>
                      <span className="font-extrabold text-sm text-slate-900">Net Banking</span>
                      <p className="text-xs text-slate-500">All major Indian banks</p>
                    </div>
                  </div>
                </div>

                {/* Option 4: EMI */}
                <div
                  onClick={() => setPaymentMethod('emi')}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer ${paymentMethod === 'emi' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'emi' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                      {paymentMethod === 'emi' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                    </div>
                    <div>
                      <span className="font-extrabold text-sm text-slate-900">EMI (0% APR)</span>
                      <p className="text-xs text-slate-500">No cost EMI available on ₹499+</p>
                    </div>
                  </div>
                </div>

                {/* Option 5: Cash on Delivery */}
                <div
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer ${paymentMethod === 'cod' ? 'border-[#0B444C] bg-[#0B444C]/5 shadow-xs' : 'border-slate-200 hover:border-slate-300'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === 'cod' ? 'border-[#0B444C] bg-[#0B444C]' : 'border-slate-300'}`}>
                      {paymentMethod === 'cod' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                    </div>
                    <div>
                      <span className="font-extrabold text-sm text-slate-900">Cash on Delivery</span>
                      <p className="text-xs text-slate-500">Pay cash upon item delivery</p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* Right Column: Order Summary (5 cols) */}
        <div className="lg:col-span-5 space-y-6">

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-lg space-y-6 sticky top-24">
            <h2 className="font-extrabold text-base text-[#0B393E]">Order Summary (3 Items)</h2>

            {/* Cart Items List for Sidebar (Only in step 2 and 3) */}
            {step > 1 && (
              <div className="space-y-4 border-b border-slate-100 pb-4">

                {/* Item 1 */}
                <div className="flex items-center justify-between text-xs gap-3">
                  <div className="w-10 h-12 bg-sky-800 text-white rounded-lg p-1 font-bold text-[9px] flex items-center justify-center text-center shrink-0">
                    Phys<br />NCERT
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900">Physics NCERT - Class 12</h4>
                    <p className="text-slate-500">Qty 1 &middot; Riya M.</p>
                    <span className="text-[10px] font-bold text-sky-700">GOOD</span>
                  </div>
                  <div className="text-right font-bold">
                    <div>₹210</div>
                    <div className="text-slate-400 line-through text-[10px]">₹675</div>
                  </div>
                </div>

                {/* Item 2 */}
                <div className="flex items-center justify-between text-xs gap-3">
                  <div className="w-10 h-12 bg-teal-800 text-white rounded-lg p-1 font-bold text-[9px] flex items-center justify-center text-center shrink-0">
                    Maths<br />X
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900">Mathematics NCERT - Class 10</h4>
                    <p className="text-slate-500">Qty 2 &middot; Arjun K.</p>
                    <span className="text-[10px] font-bold text-emerald-700">LIKE NEW</span>
                  </div>
                  <div className="text-right font-bold">
                    <div>₹298</div>
                    <div className="text-slate-400 line-through text-[10px]">₹570</div>
                  </div>
                </div>

                {/* Item 3 */}
                <div className="flex items-center justify-between text-xs gap-3">
                  <div className="w-10 h-12 bg-amber-800 text-white rounded-lg p-1 font-bold text-[9px] flex items-center justify-center text-center shrink-0">
                    The<br />Alche
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900">The Alchemist</h4>
                    <p className="text-slate-500">Qty 1 &middot; Sneha P.</p>
                    <span className="text-[10px] font-bold text-sky-700">GOOD</span>
                  </div>
                  <div className="text-right font-bold">
                    <div>₹179</div>
                    <div className="text-slate-400 line-through text-[10px]">₹399</div>
                  </div>
                </div>

              </div>
            )}



            {/* Price Breakdown */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-bold text-slate-900">₹687</span>
              </div>
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>Delivery</span>
                <span>FREE</span>
              </div>
              <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-100">
                <span>Total Amount</span>
                <span className="text-[#0B393E]">₹687</span>
              </div>
              <p className="text-[11px] font-bold text-emerald-600 text-center pt-1">
                You save ₹677 on this order 🎉
              </p>
            </div>

            {step === 1 && (
              <button
                onClick={() => setStep(2)}
                className="w-full py-4 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-lg transition cursor-pointer"
              >
                Proceed to Address &rarr;
              </button>
            )}

            {step === 2 && (
              <button
                onClick={handleProceedToPayment}
                className="w-full py-4 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-lg transition cursor-pointer"
              >
                Proceed to Payment &rarr;
              </button>
            )}

            {step === 3 && (
              <button
                onClick={handlePayNow}
                className="w-full py-4 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-lg transition cursor-pointer"
              >
                Pay ₹647 via {paymentMethod.toUpperCase()} &rarr;
              </button>
            )}

          </div>

        </div>

      </main>

      {/* Sticky Mobile Pay Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-3 z-40 lg:hidden shadow-2xl">
        {step === 1 && (
          <button onClick={() => setStep(2)} className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition">
            Proceed to Address &rarr;
          </button>
        )}
        {step === 2 && (
          <button onClick={handleProceedToPayment} className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition">
            Proceed to Payment &rarr;
          </button>
        )}
        {step === 3 && (
          <button onClick={handlePayNow} className="w-full py-3.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition">
            Pay ₹647 via {paymentMethod.toUpperCase()} &rarr;
          </button>
        )}

      </div>

      <Footer />
    </div>
  );
}
