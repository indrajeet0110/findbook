import React, { useState } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useApp } from '../context/AppContext';
import { contactService } from '../services';
import { Mail, Phone, MapPin, Send, CheckCircle2, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ContactPage() {
  const { showToast } = useApp();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      showToast('Please fill out all required fields (Name, Email, Message).', 'orange');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await contactService.createMessage(formData);

      setSubmittedMessage(res.data || { ...formData, createdAt: new Date() });
      showToast('Your message has been sent successfully! Our support team will reply within 4 hours.', 'teal');
      setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      showToast(err.message || 'Failed to send message. Please try again.', 'orange');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500 w-full">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Contact Us</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1360px] mx-auto px-4 py-12 w-full">

        <div className="text-center space-y-4 mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold text-[#0B393E]">Get in Touch</h1>
          <p className="text-slate-500 max-w-xl mx-auto">
            Have questions about buying, selling, or our services? We're here to help!
            Reach out to us and our team will respond within 24 hours.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 bg-white rounded-3xl p-8 shadow-xl border border-slate-200">

          {/* Contact Information */}
          <div className="bg-[#0B393E] text-white rounded-2xl p-8 space-y-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <svg width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
            </div>

            <div className="relative z-10 space-y-4">
              <h2 className="text-2xl font-bold">Contact Information</h2>
              <p className="text-slate-300 text-sm">
                Fill up the form and our team will get back to you within 24 hours.
              </p>
            </div>

            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-4 group">
                <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center group-hover:bg-[#F39800] transition">
                  <Phone className="w-5 h-5 group-hover:text-[#0B393E]" />
                </div>
                <div>
                  <div className="text-xs text-slate-300">Phone</div>
                  <div className="font-semibold">+91 63513 28072</div>
                </div>
              </div>

              <div className="flex items-center gap-4 group">
                <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center group-hover:bg-[#F39800] transition">
                  <Mail className="w-5 h-5 group-hover:text-[#0B393E]" />
                </div>
                <div>
                  <div className="text-xs text-slate-300">Email</div>
                  <div className="font-semibold">support@findbooks.in</div>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex items-center gap-4 pt-8">
              {/* Social Icons Placeholders */}
              <div className="w-8 h-8 rounded-full bg-white/20 hover:bg-[#F39800] transition cursor-pointer flex items-center justify-center">
                <span className="font-bold text-xs">FB</span>
              </div>
              <div className="w-8 h-8 rounded-full bg-white/20 hover:bg-[#F39800] transition cursor-pointer flex items-center justify-center">
                <span className="font-bold text-xs">IG</span>
              </div>
              <div className="w-8 h-8 rounded-full bg-white/20 hover:bg-[#F39800] transition cursor-pointer flex items-center justify-center">
                <span className="font-bold text-xs">X</span>
              </div>
            </div>

          </div>

          {/* Contact Form */}
          <div className="p-2 lg:p-4">
            <form onSubmit={handleSubmit} className="space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="John Doe"
                    className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:outline-hidden focus:border-[#0B393E] focus:ring-1 focus:ring-[#0B393E] transition"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="john@example.com"
                    className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:outline-hidden focus:border-[#0B393E] focus:ring-1 focus:ring-[#0B393E] transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:outline-hidden focus:border-[#0B393E] focus:ring-1 focus:ring-[#0B393E] transition"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">Subject</label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="How can we help you?"
                    className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:outline-hidden focus:border-[#0B393E] focus:ring-1 focus:ring-[#0B393E] transition"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-700">Message *</label>
                <textarea
                  rows="4"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Type your message here..."
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 focus:outline-hidden focus:border-[#0B393E] focus:ring-1 focus:ring-[#0B393E] transition resize-none"
                ></textarea>
              </div>

              {submittedMessage && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-bold block">Inquiry Logged (ID: {submittedMessage._id || 'TKT-LIVE'})</span>
                    <span>Our customer success team will email you at <strong>{submittedMessage.email}</strong> shortly.</span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#F39800] hover:bg-[#E08B00] disabled:opacity-70 text-slate-950 font-bold py-3.5 rounded-xl shadow-lg shadow-[#F39800]/20 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Sending Message...
                  </>
                ) : (
                  <>
                    Send Message
                    <Send className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
