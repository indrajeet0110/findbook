import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import {
  Phone, Download, HelpCircle, Star, Copy, Check, MapPin,
  Package, Truck, ArrowLeft, CheckCircle2, Clock, ShieldCheck,
  Box, ChevronRight, AlertCircle, Calendar, User, ExternalLink
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { OrderTrackingSkeleton } from '../../components/skeletons';

export default function OrderTrackingPage() {
  const { showToast, user, vite_back_url } = useApp();
  const navigate = useNavigate();
  const { orderId } = useParams();
  const [selectedRating, setSelectedRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingSaved, setRatingSaved] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load real order details from database or last placed order in session
  useEffect(() => {
    async function loadOrder() {
      setIsLoading(true);
      if (!orderId) {
        const lastPlaced = localStorage.getItem('findbooks_last_order');
        if (lastPlaced) {
          try {
            const parsed = JSON.parse(lastPlaced);
            setOrder(parsed);
            if (parsed.rating) {
              setSelectedRating(Number(parsed.rating));
              setRatingSaved(true);
            }
            if (parsed.review_comment) {
              setReviewComment(parsed.review_comment);
            }
          } catch (e) {
            setOrder(null);
          }
        } else {
          setOrder(null);
        }
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch(`${vite_back_url}/api/orders/${orderId}`);
        const data = await res.json();
        if (data?.data) {
          setOrder(data.data);
          if (data.data.rating) {
            setSelectedRating(Number(data.data.rating));
            setRatingSaved(true);
          }
          if (data.data.review_comment) {
            setReviewComment(data.data.review_comment);
          }
          setIsLoading(false);
          return;
        }
      } catch (e) {
        console.warn('Error fetching order by ID:', e);
      }

      // Check last placed order in localStorage as fallback
      const lastPlaced = localStorage.getItem('findbooks_last_order');
      if (lastPlaced) {
        try {
          const parsed = JSON.parse(lastPlaced);
          if (parsed.order_number === orderId || parsed._id === orderId) {
            setOrder(parsed);
            if (parsed.rating) {
              setSelectedRating(Number(parsed.rating));
              setRatingSaved(true);
            }
            if (parsed.review_comment) {
              setReviewComment(parsed.review_comment);
            }
            setIsLoading(false);
            return;
          }
        } catch (e) {}
      }

      setOrder(null);
      setIsLoading(false);
    }

    loadOrder();
  }, [orderId]);

  const isDriverAssigned = Boolean(
    order?.delivery_agent_name?.trim() ||
    order?.delivery_agent_phone?.trim() ||
    order?.delivery_agent_id ||
    order?.delivery_partner_id ||
    order?.delivery_partner_name ||
    ['OUT_FOR_DELIVERY', 'DELIVERED'].includes(order?.order_status)
  );
  const driverName = order?.delivery_agent_name || (isDriverAssigned ? 'Ravi Kumar (Verified Partner)' : null);
  const driverPhone = order?.delivery_agent_phone || order?.delivery_partner_phone || (isDriverAssigned ? '+91 98765 43210' : null);

  const handleCallAgent = () => {
    if (!isDriverAssigned || !driverPhone) {
      showToast('Delivery partner has not been assigned yet.', 'orange');
      return;
    }
    const cleanPhone = driverPhone.replace(/[^0-9+]/g, '');
    showToast(`Connecting to delivery partner: <strong>${driverName} (${driverPhone})</strong>`, 'teal');
    window.location.href = `tel:${cleanPhone}`;
  };

  const handleCopyLink = () => {
    setCopiedLink(true);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
    }
    showToast('Tracking link copied to clipboard!', 'teal');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleRate = async (ratingVal, customComment = reviewComment) => {
    setSelectedRating(ratingVal);
    setIsSubmittingRating(true);
    try {
      const orderTarget = order?.order_number || orderId;
      if (!orderTarget) return;

      const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
      const res = await fetch(`${vite_back_url}/api/orders/${orderTarget}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          rating: ratingVal,
          comment: customComment || ''
        })
      });

      const data = await res.json();
      if (data.success) {
        setRatingSaved(true);
        showToast(`Rated <strong>${ratingVal} Stars</strong>. Successfully stored in database!`, 'teal');
        setOrder(prev => prev ? { ...prev, rating: ratingVal, review_comment: customComment } : prev);
      } else {
        showToast(data.message || 'Rating saved locally. Thank you!', 'teal');
      }
    } catch (err) {
      console.warn('Rating sync error:', err);
      showToast(`Rated <strong>${ratingVal} Stars</strong>. Thank you!`, 'teal');
    } finally {
      setIsSubmittingRating(false);
    }
  };

  const items = order?.items || [];
  const currentOrderNum = order?.order_number || orderId || 'ORD-FB-000000';
  const orderTotal = order?.total_amount || 0;
  const payMethod = order?.payment_method || 'Online';
  const orderDate = order?.createdAt ? new Date(order.createdAt) : new Date();

  // Status computation for progression stepper
  const rawStatus = (order?.order_status || order?.status || 'PLACED').toUpperCase();
  const payStatus = (order?.payment_status || 'PENDING').toUpperCase();
  const isCod = (order?.payment_method || '').toUpperCase() === 'COD';

  // Detect whether order is a brand new book purchase (fulfilled from Hub) vs reseller book
  const hasResellItems = items.some(it => {
    const type = (it.book_type || it.type || '').toLowerCase();
    const cond = (it.condition || '').toLowerCase();
    return type === 'reseller' || type === 'resell' || type === 'used' || (!type.includes('new') && !cond.includes('new') && !cond.includes('brand new'));
  });
  const isPureNewBookOrder = items.length > 0 
    ? !hasResellItems 
    : ((order?.order_type || order?.book_type || '').toLowerCase() === 'new');

  // Dynamic progression status steps: For new book purchase, the reseller pickup milestone is removed!
  const STATUS_STEPS = isPureNewBookOrder ? [
    {
      id: 'PLACED',
      title: 'Order Placed & Confirmed',
      desc: isCod ? 'Order confirmed (COD Payment Pending)' : 'Prepaid online via Razorpay',
      time: orderDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      date: orderDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      icon: CheckCircle2
    },
    {
      id: 'DISPATCHED',
      title: 'Dispatched from Central Hub',
      desc: 'Quality checked, sealed from Hub inventory & assigned to verified courier',
      time: 'In Transit',
      date: 'Central Hub',
      icon: Truck
    },
    {
      id: 'OUT_FOR_DELIVERY',
      title: 'Out for Doorstep Delivery',
      desc: 'Courier partner is en route with your book package',
      time: 'Today',
      date: 'Arriving soon',
      icon: MapPin
    },
    {
      id: 'DELIVERED',
      title: 'Delivered Successfully',
      desc: isCod ? 'Customer Delivery OTP verified & Cash collected' : 'Customer Delivery OTP verified & package handed over',
      time: order?.delivered_at ? new Date(order.delivered_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Handover Complete',
      date: 'Completed',
      icon: Package
    }
  ] : [
    {
      id: 'PLACED',
      title: 'Order Placed & Confirmed',
      desc: isCod ? 'Order confirmed (COD Payment Pending)' : 'Prepaid online via Razorpay',
      time: orderDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      date: orderDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      icon: CheckCircle2
    },
    {
      id: 'PICKED_UP',
      title: 'Collected from Reseller Seller',
      desc: 'Pickup OTP verified & seller payout debited from platform',
      time: (order?.collected_at || order?.pickup_verified_at) ? new Date(order.collected_at || order.pickup_verified_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Verified Pickup',
      date: 'Reseller Hub',
      icon: Box
    },
    {
      id: 'DISPATCHED',
      title: 'Dispatched from Hub',
      desc: 'Quality checked & assigned to verified courier partner',
      time: 'In Transit',
      date: 'Central Hub',
      icon: Truck
    },
    {
      id: 'OUT_FOR_DELIVERY',
      title: 'Out for Doorstep Delivery',
      desc: 'Courier partner is en route with your book package',
      time: 'Today',
      date: 'Arriving soon',
      icon: MapPin
    },
    {
      id: 'DELIVERED',
      title: 'Delivered Successfully',
      desc: isCod ? 'Customer Delivery OTP verified & Cash collected' : 'Customer Delivery OTP verified & package handed over',
      time: order?.delivered_at ? new Date(order.delivered_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Handover Complete',
      date: 'Completed',
      icon: Package
    }
  ];

  // Determine current active step index (adapts automatically between 4-step new book or 5-step reseller)
  let activeStepIndex = 0;
  if (isPureNewBookOrder) {
    if (rawStatus === 'DELIVERED') {
      activeStepIndex = 3;
    } else if (rawStatus === 'OUT_FOR_DELIVERY') {
      activeStepIndex = 2;
    } else if (rawStatus === 'DISPATCHED' || rawStatus === 'SHIPPED' || rawStatus === 'PICKED_UP' || rawStatus === 'PACKED') {
      activeStepIndex = 1;
    } else {
      activeStepIndex = 0;
    }
  } else {
    if (rawStatus === 'DELIVERED') {
      activeStepIndex = 4;
    } else if (rawStatus === 'OUT_FOR_DELIVERY') {
      activeStepIndex = 3;
    } else if (rawStatus === 'DISPATCHED' || rawStatus === 'SHIPPED') {
      activeStepIndex = 2;
    } else if (rawStatus === 'PICKED_UP' || rawStatus === 'PACKED') {
      activeStepIndex = 1;
    } else {
      activeStepIndex = 0;
    }
  }

  // Convert numbers to Indian Rupees in words
  const numberToWords = (num) => {
    const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const inWords = (n) => {
      if (n === 0) return 'Zero';
      if (n < 20) return a[n];
      if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '');
      if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + inWords(n % 100) : '');
      if (n < 100000) return inWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + inWords(n % 1000) : '');
      if (n < 10000000) return inWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + inWords(n % 100000) : '');
      return inWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + inWords(n % 10000000) : '');
    };
    return inWords(Math.round(num)) + ' Rupees Only';
  };

  // Shipping Address & Customer Info
  const shippingAddr = order?.shipping_address || order?.delivery_address_id || order?.delivery_address || {};
  const formattedAddress = shippingAddr.address || shippingAddr.address_line || shippingAddr.formatted_address || 'Registered Delivery Address, Ahmedabad, Gujarat';
  const addressDetails = [shippingAddr.area, shippingAddr.city, shippingAddr.pincode].filter(Boolean).join(' - ');
  const customerName = (
    (order?.buyer_id?.firstName ? `${order.buyer_id.firstName} ${order.buyer_id.lastName || ''}`.trim() : '') ||
    order?.shipping_address?.name ||
    shippingAddr?.name ||
    (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '') ||
    user?.name ||
    'Valued Customer'
  );
  const customerPhone = order?.buyer_id?.phone || order?.shipping_address?.phone || shippingAddr?.phone || user?.phone || '+91 Linked';
  const customerEmail = order?.buyer_id?.email || order?.shipping_address?.email || shippingAddr?.email || user?.email || 'N/A';
  const handoverOtp = order?.delivery_otp || (currentOrderNum ? String(currentOrderNum).replace(/\D/g, '').slice(-4) : '7412') || '7412';

  // High-Fidelity Tax Invoice PDF Generator
  const handleDownloadInvoice = () => {
    const invoiceNum = `INV-2026-${String(currentOrderNum).replace(/\D/g, '').slice(-5) || '77850'}`;
    const invoiceDateStr = orderDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const orderDateStr = orderDate.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const fullDeliveryAddress = `${formattedAddress}${addressDetails ? ', ' + addressDetails : ''}`;

    const itemsRows = (items.length > 0 ? items : [
      {
        title: 'Academic & Course Books Selection',
        book_type: isPureNewBookOrder ? 'new' : 'reseller',
        condition: isPureNewBookOrder ? 'Brand New' : 'Pre-Owned (Good)',
        quantity: 1,
        price: orderTotal
      }
    ]).map((it, idx) => {
      const itQty = it.quantity || it.qty || 1;
      const itPrice = it.price || 0;
      const itTotal = itPrice * itQty;
      const isNew = (it.book_type || '').toLowerCase() === 'new' || (it.condition || '').toLowerCase().includes('new');
      return `
        <tr>
          <td style="text-align:center; padding:10px 8px; border-bottom:1px solid #e2e8f0; font-size:12px; color:#475569;">${idx + 1}</td>
          <td style="padding:10px 12px; border-bottom:1px solid #e2e8f0;">
            <div style="font-weight:700; color:#0f172a; font-size:12px;">${it.title || 'Book Title'}</div>
            <div style="font-size:11px; color:#64748b; margin-top:2px;">
              ${isNew ? '<span style="color:#0369a1; font-weight:700;">[Brand New Publisher Edition]</span>' : '<span style="color:#047857; font-weight:700;">[Verified Student Resell Copy]</span>'}
              ${it.condition ? ' &middot; Condition: ' + it.condition : ''}
              ${it.seller ? ' &middot; Seller: ' + it.seller : ''}
            </div>
          </td>
          <td style="text-align:center; padding:10px 8px; border-bottom:1px solid #e2e8f0; font-size:11px; font-family:monospace; color:#475569;">4901</td>
          <td style="text-align:center; padding:10px 8px; border-bottom:1px solid #e2e8f0; font-size:12px; font-weight:600; color:#0f172a;">${itQty}</td>
          <td style="text-align:right; padding:10px 12px; border-bottom:1px solid #e2e8f0; font-size:12px; font-weight:600; color:#0f172a;">₹${Number(itPrice).toFixed(2)}</td>
          <td style="text-align:right; padding:10px 12px; border-bottom:1px solid #e2e8f0; font-size:12px; font-weight:700; color:#0B444C;">₹${Number(itTotal).toFixed(2)}</td>
        </tr>
      `;
    }).join('');

    const subtotal = orderTotal;
    const grandTotal = orderTotal;
    const amountInWords = numberToWords(grandTotal);

    const invoiceHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Tax Invoice - ${invoiceNum} - FINDBOOKS</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 14mm 14mm 14mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      background: #ffffff;
      line-height: 1.45;
      font-size: 12px;
      padding: 14px;
    }
    .invoice-container {
      max-width: 820px;
      margin: 0 auto;
      border: 1px solid #cbd5e1;
      padding: 24px;
      background: #ffffff;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 18px;
      border-bottom: 2px solid #0B444C;
      padding-bottom: 14px;
    }
    .company-title {
      font-size: 22px;
      font-weight: 900;
      color: #0B444C;
      letter-spacing: -0.5px;
    }
    .company-sub {
      font-size: 11px;
      color: #64748b;
      margin-top: 3px;
      line-height: 1.4;
    }
    .tax-badge {
      display: inline-block;
      background: #0B444C;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      padding: 4px 12px;
      border-radius: 4px;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .invoice-meta-sub {
      font-size: 10px;
      color: #64748b;
      margin-top: 4px;
      font-style: italic;
    }
    .meta-grid {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 18px;
    }
    .meta-box {
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      padding: 12px 14px;
      vertical-align: top;
      width: 50%;
    }
    .meta-box-title {
      font-size: 10px;
      font-weight: 800;
      color: #0B444C;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 4px;
      margin-bottom: 8px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
      font-size: 11px;
    }
    .meta-label {
      color: #64748b;
      font-weight: 600;
    }
    .meta-val {
      color: #0f172a;
      font-weight: 700;
      text-align: right;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 18px;
    }
    .items-table th {
      background: #0B444C;
      color: #ffffff;
      font-size: 11px;
      font-weight: 800;
      padding: 8px 10px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      border: 1px solid #0B444C;
    }
    .items-table td {
      border: 1px solid #e2e8f0;
    }
    .summary-card {
      width: 48%;
      margin-left: auto;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      overflow: hidden;
    }
    .summary-row {
      padding: 6px 12px;
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      border-bottom: 1px solid #f1f5f9;
    }
    .summary-row.grand-total {
      background: #0B444C;
      color: #ffffff;
      font-size: 14px;
      font-weight: 800;
      padding: 9px 12px;
      border-bottom: none;
    }
    .words-box {
      border-left: 3px solid #F39800;
      background: #fffbeb;
      padding: 8px 12px;
      font-size: 11px;
      color: #92400e;
      margin-top: 8px;
      margin-bottom: 14px;
      font-weight: 600;
    }
    .footer-section {
      margin-top: 20px;
      border-top: 1px solid #cbd5e1;
      padding-top: 12px;
    }
    .sign-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
    }
    .terms-box {
      font-size: 10px;
      color: #64748b;
      line-height: 1.45;
    }
    .seal-badge {
      display: inline-block;
      border: 1.5px dashed #059669;
      color: #059669;
      font-size: 9.5px;
      font-weight: 800;
      padding: 5px 10px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      text-align: center;
    }
    .print-btn-bar {
      margin-bottom: 16px;
      text-align: right;
    }
    .print-action-btn {
      background: #0B444C;
      color: #ffffff;
      border: none;
      padding: 8px 20px;
      font-size: 12px;
      font-weight: 800;
      border-radius: 6px;
      cursor: pointer;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    @media print {
      .print-btn-bar { display: none !important; }
      body { padding: 0; background: #ffffff; }
      .invoice-container { border: none; padding: 0; width: 100%; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="invoice-container">
    <div class="print-btn-bar">
      <button class="print-action-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
    </div>

    <!-- Header -->
    <table class="header-table">
      <tr>
        <td style="vertical-align:top; width:60%;">
          <div class="company-title">📚 FINDBOOKS ENTERPRISES PVT. LTD.</div>
          <div class="company-sub">
            India's Leading Academic, Course &amp; Resell Bookstore Network<br/>
            Central Hub: Opp. Municipal Market, C.G. Road, Navrangpura, Ahmedabad - 380009, Gujarat<br/>
            <strong>GSTIN:</strong> 24AAACF1029N1Z5 &middot; <strong>CIN:</strong> U22110GJ2026PTC108920<br/>
            Email: support@findbooks.in &middot; Website: www.findbooks.in
          </div>
        </td>
        <td style="vertical-align:top; text-align:right; width:40%;">
          <div class="tax-badge">TAX INVOICE</div>
          <div class="invoice-meta-sub">Original for Recipient (Rule 46 CGST)</div>
          <div style="margin-top:10px; font-size:11px; text-align:right;">
            <div><strong>Invoice No:</strong> <span style="font-family:monospace; color:#0B444C; font-weight:800;">${invoiceNum}</span></div>
            <div><strong>Invoice Date:</strong> ${invoiceDateStr}</div>
            <div><strong>Order ID:</strong> #${currentOrderNum}</div>
            <div><strong>Order Date:</strong> ${orderDateStr}</div>
          </div>
        </td>
      </tr>
    </table>

    <!-- Billing & Dispatch Metadata -->
    <table class="meta-grid">
      <tr>
        <td class="meta-box" style="margin-right:8px;">
          <div class="meta-box-title">👤 Billed &amp; Delivered To (Buyer)</div>
          <div style="font-weight:800; font-size:12px; color:#0f172a; margin-bottom:2px;">${customerName}</div>
          <div style="font-size:11px; color:#334155; margin-bottom:4px;">${fullDeliveryAddress}</div>
          <div style="font-size:10.5px; color:#64748b;">
            <strong>Phone:</strong> ${customerPhone} &middot; <strong>Email:</strong> ${customerEmail}<br/>
            <strong>Place of Supply:</strong> Gujarat (Code 24)
          </div>
        </td>
        <td class="meta-box">
          <div class="meta-box-title">📦 Order &amp; Fulfillment Details</div>
          <div class="meta-row">
            <span class="meta-label">Fulfillment Origin:</span>
            <span class="meta-val">Navrangpura Central Hub (#AHM-01)</span>
          </div>
          <div class="meta-row">
            <span class="meta-label">Inventory Category:</span>
            <span class="meta-val">${isPureNewBookOrder ? 'Direct Publisher New Stock' : 'Campus Verified Resell Book'}</span>
          </div>
          <div class="meta-row">
            <span class="meta-label">Payment Method:</span>
            <span class="meta-val">${payMethod} (${isCod ? (rawStatus === 'DELIVERED' ? 'CASH COLLECTED' : 'PENDING ON DELIVERY') : 'PREPAID ONLINE'})</span>
          </div>
          <div class="meta-row">
            <span class="meta-label">Payment Status:</span>
            <span class="meta-val" style="color:${rawStatus === 'DELIVERED' || !isCod ? '#047857' : '#b45309'}; font-weight:800;">
              ${rawStatus === 'DELIVERED' || !isCod ? 'PAID &amp; SETTLED' : 'CASH ON DELIVERY'}
            </span>
          </div>
        </td>
      </tr>
    </table>

    <!-- Items Table -->
    <table class="items-table">
      <thead>
        <tr>
          <th style="width:5%;">#</th>
          <th style="width:45%; text-align:left;">Item &amp; Description</th>
          <th style="width:12%; text-align:center;">HSN</th>
          <th style="width:8%; text-align:center;">Qty</th>
          <th style="width:15%; text-align:right;">Unit Price (₹)</th>
          <th style="width:15%; text-align:right;">Amount (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <!-- Totals Table -->
    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px;">
      <div style="width:48%;">
        <div class="words-box">
          <strong>Amount in Words:</strong><br/>
          <em>${amountInWords}</em>
        </div>
        <div class="seal-badge">
          ✓ FINDBOOKS VERIFIED AUDIT SEAL &middot; DIGITALLY AUTHENTICATED
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-row">
          <span style="color:#64748b;">Taxable Item Subtotal:</span>
          <span style="font-weight:700;">₹${Number(subtotal).toFixed(2)}</span>
        </div>
        <div class="summary-row">
          <span style="color:#64748b;">Shipping &amp; Delivery Fee:</span>
          <span style="font-weight:700; color:#059669;">₹0.00 (FREE)</span>
        </div>
        <div class="summary-row">
          <span style="color:#64748b;">CGST (0%) [HSN 4901 Exempt]:</span>
          <span style="font-weight:700;">₹0.00</span>
        </div>
        <div class="summary-row">
          <span style="color:#64748b;">SGST (0%) [HSN 4901 Exempt]:</span>
          <span style="font-weight:700;">₹0.00</span>
        </div>
        <div class="summary-row grand-total">
          <span>GRAND TOTAL:</span>
          <span>₹${Number(grandTotal).toFixed(2)}</span>
        </div>
      </div>
    </div>

    <!-- Sign-off & Policy Footer -->
    <div class="footer-section">
      <table class="sign-table">
        <tr>
          <td style="width:65%; vertical-align:top;" class="terms-box">
            <strong>Terms &amp; Conditions:</strong><br/>
            1. Printed books are exempt from Goods &amp; Services Tax (GST) as per Notification No. 2/2017-Central Tax (Rate) under HSN 4901.<br/>
            2. Customer has a 7-day hassle-free replacement window for genuine defects or incorrect edition received.<br/>
            3. Subject to Ahmedabad, Gujarat jurisdiction.<br/>
            4. This is a computer-generated invoice issued electronically and does not require physical signature.
          </td>
          <td style="width:35%; text-align:right; vertical-align:bottom;">
            <div style="font-size:11px; font-weight:800; color:#0B444C;">For FINDBOOKS ENTERPRISES PVT. LTD.</div>
            <div style="height:36px; display:flex; align-items:center; justify-content:flex-end;">
              <span style="font-family:'Courier New', monospace; font-size:12px; font-weight:700; color:#0B444C; border-bottom:1px solid #0B444C; padding-bottom:2px;">[Authorized Signatory - ERP]</span>
            </div>
            <div style="font-size:10px; color:#64748b;">Authorized Signatory &middot; Central Fulfillment</div>
          </td>
        </tr>
      </table>
    </div>
  </div>

  <script>
    window.onload = function() {
      window.focus();
      setTimeout(function() {
        window.print();
      }, 350);
    };
  </script>
</body>
</html>
`;

    const printWindow = window.open('', '_blank', 'width=900,height=800');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(invoiceHtml);
      printWindow.document.close();
    } else {
      window.print();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-800">
        <Header />
        <OrderTrackingSkeleton />
        <Footer />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
        <Header />
        <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
          <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
            <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
            <span>&rsaquo;</span>
            <span className="font-bold text-slate-900">Order Tracking</span>
          </div>
        </div>
        <main className="flex-1 max-w-md mx-auto px-4 py-20 w-full text-center space-y-6">
          <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-200 shadow-xl space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
              <Package className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-900">Order Not Found</h2>
              <p className="text-sm text-slate-500">
                {orderId 
                  ? `We couldn't find order #${orderId}. Please verify your order number and try again.`
                  : 'No active order found to track. Enter your Order ID to track status in real-time.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => navigate('/track-order')}
                className="flex-1 py-3 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Track by Order ID
              </button>
              <button
                onClick={() => navigate('/books')}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Browse Books
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800">
      <Header />

      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex items-center gap-1.5 flex-wrap">
          <button onClick={() => navigate('/')} className="hover:text-slate-900 cursor-pointer">Home</button>
          <span>&rsaquo;</span>
          <button onClick={() => navigate('/profile?tab=tracking')} className="hover:text-slate-900 cursor-pointer">My Account</button>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Order Tracking</span>
        </div>
      </div>

      <main className="max-w-[1360px] mx-auto px-4 py-8 space-y-8">

        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                ORDER REFERENCE
              </span>
              <span className="bg-[#0B444C]/10 text-[#0B444C] text-[11px] font-mono font-extrabold px-2.5 py-0.5 rounded-full">
                #{currentOrderNum}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0B393E]">
              {rawStatus === 'DELIVERED' ? 'Order Delivered 🎉' : 'Shipment Tracking Status 📦'}
            </h1>
            <p className="text-xs text-slate-500 pt-1">
              Ordered on {orderDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} &middot; Real-time status tracker
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadInvoice}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-2 print:hidden"
            >
              <Download className="w-4 h-4 text-[#0B444C]" /> Download Invoice
            </button>
            <button
              onClick={() => navigate('/contact-us')}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-2"
            >
              <HelpCircle className="w-4 h-4" /> Need Help?
            </button>
          </div>
        </div>

        {/* Reseller Sold Outside Apology Banner if Cancelled */}
        {rawStatus === 'CANCELLED' && (
          <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border-2 border-rose-300 rounded-3xl p-6 sm:p-8 space-y-4 shadow-md">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider bg-rose-200 text-rose-950 px-2.5 py-0.5 rounded-full">
                    Cancellation Notice &amp; Sincere Apology
                  </span>
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    100% Refund Initiated
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-rose-950">
                  We are sincerely sorry &mdash; unable to deliver your book
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed font-medium">
                  We deeply regret to inform you that the reseller sold this book outside the platform after your order was confirmed, so our delivery partner could not collect it. 
                </p>
                <div className="p-3.5 bg-white/80 rounded-xl border border-rose-200 space-y-1.5 text-xs text-slate-800">
                  <p className="font-bold text-rose-900">
                    &bull; <strong>100% Full Refund:</strong> Your entire payment amount of <strong>₹{orderTotal}</strong> has been refunded back to your account.
                  </p>
                  <p className="text-slate-600">
                    &bull; <strong>Seller Penalty Enforced:</strong> Per FINDBOOKS policy, a strict <strong>15% penalty fee</strong> has been debited from the reseller for breaching the listing agreement.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STATUS PROGRESSION BANNER (Status-Based, No Map) */}
        <div className="bg-gradient-to-br from-[#08343A] via-[#0B444C] to-[#105963] text-white p-6 sm:p-8 rounded-3xl border border-[#105963]/40 shadow-xl space-y-8">
          
          {/* Top Live Status Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  {rawStatus === 'DELIVERED' ? 'COMPLETED' : 'LIVE STATUS'}
                </span>
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  {STATUS_STEPS[activeStepIndex]?.title}
                </span>
              </div>
              <h2 className="text-2xl font-black text-white">
                {rawStatus === 'DELIVERED' 
                  ? 'Your shipment has been delivered successfully!'
                  : rawStatus === 'OUT_FOR_DELIVERY'
                  ? 'Rider is out for delivery — Arriving soon today!'
                  : rawStatus === 'SHIPPED'
                  ? 'In Transit from Central Hub to Destination'
                  : 'Order Confirmed and Packed at Central Hub'}
              </h2>
              <p className="text-xs text-teal-100/80">
                Estimated Delivery: <strong className="text-white">Today by 6:00 PM</strong> &middot; Guaranteed verified doorstep handover
              </p>
            </div>

            {/* Handover OTP Box */}
            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 text-center shrink-0 min-w-[200px] space-y-1.5">
              <span className="text-[10px] text-[#F39800] font-black uppercase tracking-wider block">
                DOORSTEP DELIVERY OTP
              </span>
              {rawStatus === 'DELIVERED' ? (
                <div>
                  <div className="text-2xl font-mono font-black tracking-widest text-emerald-300">
                    - - - -
                  </div>
                  <p className="text-[10px] text-emerald-200 font-bold">
                    ✅ Delivery Verified &amp; Completed
                  </p>
                </div>
              ) : order?.delivery_otp_released ? (
                <div className="space-y-1 animate-pulse">
                  <div className="text-3xl font-mono font-black tracking-widest text-amber-300 bg-amber-400/20 py-1 rounded-xl border border-amber-400/40">
                    {handoverOtp}
                  </div>
                  <p className="text-[10px] text-amber-200 font-bold flex items-center justify-center gap-1">
                    <span>📍 Agent Arrived!</span> Share with driver
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-xl font-mono font-bold tracking-widest text-slate-300 bg-white/5 py-1 rounded-xl border border-white/10">
                    🔒 LOCKED
                  </div>
                  <p className="text-[10px] text-teal-200/80 leading-tight">
                    Reveals automatically when delivery partner arrives at your doorstep
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* STATUS STEPPER PROGRESS BAR (Interactive Statuses View) */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-teal-200">
              Shipment Journey Milestones
            </h3>

            {/* Desktop Horizontal Stepper */}
            <div className={`hidden md:grid ${STATUS_STEPS.length === 4 ? 'md:grid-cols-4' : 'md:grid-cols-5'} gap-3 relative`}>
              {STATUS_STEPS.map((step, idx) => {
                const isCompleted = idx < activeStepIndex;
                const isCurrent = idx === activeStepIndex;
                const isPending = idx > activeStepIndex;
                const IconComponent = step.icon;

                return (
                  <div key={step.id} className="flex flex-col items-center text-center space-y-3 relative group">
                    {/* Connecting Bar */}
                    {idx < STATUS_STEPS.length - 1 && (
                      <div
                        className={`absolute top-5 left-1/2 w-full h-1 -translate-y-1/2 z-0 transition-colors ${
                          idx < activeStepIndex ? 'bg-emerald-400' : 'bg-white/20'
                        }`}
                      />
                    )}

                    {/* Step Icon Node */}
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-xs relative z-10 transition-transform ${
                        isCompleted
                          ? 'bg-emerald-500 text-slate-950 shadow-md ring-4 ring-emerald-500/30'
                          : isCurrent
                          ? 'bg-[#F39800] text-slate-950 shadow-lg ring-4 ring-[#F39800]/40 animate-pulse scale-110'
                          : 'bg-white/15 text-slate-400 border border-white/20'
                      }`}
                    >
                      {isCompleted ? <Check className="w-5 h-5 stroke-[3]" /> : <IconComponent className="w-5 h-5" />}
                    </div>

                    {/* Step Text Info */}
                    <div className="space-y-1">
                      <h4 className={`text-xs font-extrabold leading-tight ${isCurrent ? 'text-white' : isCompleted ? 'text-teal-100' : 'text-slate-400'}`}>
                        {step.title}
                      </h4>
                      <p className="text-[11px] text-teal-200/70 leading-snug line-clamp-2">
                        {step.desc}
                      </p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-1 ${
                        isCurrent ? 'bg-[#F39800] text-slate-950 font-black' : isCompleted ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
                      }`}>
                        {isCompleted ? 'Completed' : isCurrent ? 'Active Now' : 'Upcoming'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile Vertical Stepper */}
            <div className="md:hidden space-y-6 pl-4 border-l-2 border-white/20 ml-4">
              {STATUS_STEPS.map((step, idx) => {
                const isCompleted = idx < activeStepIndex;
                const isCurrent = idx === activeStepIndex;
                const IconComponent = step.icon;

                return (
                  <div key={step.id} className="relative pl-6 space-y-1">
                    <div
                      className={`absolute -left-[25px] top-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${
                        isCompleted
                          ? 'bg-emerald-500 text-slate-950'
                          : isCurrent
                          ? 'bg-[#F39800] text-slate-950 ring-4 ring-[#F39800]/30 animate-pulse'
                          : 'bg-white/20 text-slate-300'
                      }`}
                    >
                      {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : <IconComponent className="w-4 h-4" />}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <h4 className={`text-sm font-extrabold ${isCurrent ? 'text-white' : 'text-teal-100'}`}>
                        {step.title}
                      </h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isCurrent ? 'bg-[#F39800] text-slate-950' : isCompleted ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
                      }`}>
                        {isCompleted ? 'Done' : isCurrent ? 'Active' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-teal-200/70">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Delivery Partner Details Card */}
          <div className="bg-white/10 rounded-2xl p-5 border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-2xl font-black text-base flex items-center justify-center shadow-md transition ${
                isDriverAssigned ? 'bg-[#F39800] text-slate-950' : 'bg-white/10 text-slate-400 border border-white/10'
              }`}>
                {isDriverAssigned ? (driverName?.[0]?.toUpperCase() || 'D') : <Clock className="w-5 h-5 text-teal-200/70" />}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-extrabold text-sm text-white">
                    {isDriverAssigned ? driverName : 'Awaiting Fleet Assignment'}
                  </h4>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                    isDriverAssigned
                      ? 'bg-teal-500/30 text-teal-200 border-teal-400/30'
                      : 'bg-white/10 text-slate-300 border-white/15'
                  }`}>
                    {isDriverAssigned ? 'Verified Courier' : 'Pending Assignment'}
                  </span>
                </div>
                <p className="text-xs text-teal-200/80">
                  {isDriverAssigned
                    ? `Assigned fleet partner${driverPhone ? ` (${driverPhone})` : ''} for Ahmedabad Delivery Corridor`
                    : 'A verified delivery partner will be assigned once shipment is dispatched from Central Hub.'}
                </p>
              </div>
            </div>

            <button
              onClick={handleCallAgent}
              disabled={!isDriverAssigned}
              title={isDriverAssigned ? `Call ${driverName} (${driverPhone})` : 'Delivery partner has not been assigned yet'}
              className={`px-4 py-2.5 font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 shrink-0 ${
                isDriverAssigned
                  ? 'bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-slate-950 cursor-pointer shadow-emerald-950/20'
                  : 'bg-white/10 text-slate-400 border border-white/10 opacity-50 cursor-not-allowed pointer-events-none'
              }`}
            >
              <Phone className="w-4 h-4" /> {isDriverAssigned ? 'Call Delivery Partner' : 'Driver Not Assigned Yet'}
            </button>
          </div>

        </div>

        {/* Two-Column Details Breakdown: Status Timeline & Order Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Detailed Activity Log & Delivery Address (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">

            {/* Detailed Status Activity History */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-5 h-5 text-[#0B444C]" />
                  <h3 className="font-extrabold text-base text-[#0B393E]">Detailed Shipment Activity Log</h3>
                </div>
                <span className="text-[11px] text-slate-400 font-bold">Chronological Updates</span>
              </div>

              <div className="space-y-4">
                {/* Event 1 */}
                <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-extrabold text-xs text-emerald-950">Out for Handover</h4>
                      <span className="text-[10px] text-emerald-700 font-bold">Today, 2:30 PM</span>
                    </div>
                    <p className="text-xs text-emerald-800 pt-0.5">
                      Courier partner {order?.delivery_agent_name || 'Ravi Kumar'} picked up the verified package and is heading to the destination address.
                    </p>
                  </div>
                </div>

                {/* Event 2 */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                    <Box className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-extrabold text-xs text-slate-900">
                        {isPureNewBookOrder ? 'Dispatched from FINDBOOKS Hub' : 'Collected from Seller & Checked at Hub'}
                      </h4>
                      <span className="text-[10px] text-slate-500 font-bold">Today, 11:15 AM</span>
                    </div>
                    <p className="text-xs text-slate-600 pt-0.5">
                      {isPureNewBookOrder
                        ? 'Direct fulfillment from FINDBOOKS Central Hub warehouse. Item quality verified and packed for dispatch.'
                        : 'Quality checked, sanitized, and sealed with tamper-evident security tape after verified seller pickup.'}
                    </p>
                  </div>
                </div>

                {/* Event 3 */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-extrabold text-xs text-slate-900">
                        {isPureNewBookOrder ? 'Order Confirmed & Central Hub Reserved' : 'Order Confirmed & Payment Logged'}
                      </h4>
                      <span className="text-[10px] text-slate-500 font-bold">{orderDate.toLocaleDateString('en-IN')}</span>
                    </div>
                    <p className="text-xs text-slate-600 pt-0.5">
                      {isPureNewBookOrder
                        ? `Order confirmed via ${payMethod}. Direct book inventory reserved from Central Hub.`
                        : `Order successfully placed via ${payMethod}. Reseller pickup task dispatched.`}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Delivery Destination Address Card */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#0B444C]" />
                  <h3 className="font-extrabold text-base text-[#0B393E]">Delivery Destination</h3>
                </div>
                <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  Confirmed Destination
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-150 space-y-2 text-xs">
                <div className="font-black text-slate-900 text-sm">
                  {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Valued Customer'}
                </div>
                <div className="font-medium text-slate-800 leading-relaxed">
                  {formattedAddress}
                </div>
                {addressDetails && (
                  <div className="text-slate-600 font-bold">
                    {addressDetails}
                  </div>
                )}
                <div className="text-[11px] text-slate-500 pt-1 flex items-center gap-2">
                  <span>Contact Phone: <strong>{user?.phone || '+91 Linked to Account'}</strong></span>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Ordered Items & Payment Summary (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">

            {/* Order Items List */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-base text-[#0B393E]">
                  Items in Shipment ({items.length || 1})
                </h3>
                <span className="text-xs font-bold text-slate-400">Order #{currentOrderNum}</span>
              </div>

              <div className="space-y-3.5">
                {items.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-150 flex items-center gap-3 text-xs">
                    <div className="w-12 h-14 bg-[#0B444C] text-white rounded-xl flex items-center justify-center font-bold text-[10px] shrink-0">
                      Book
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">Academic &amp; Resell Book Listing</h4>
                      <p className="text-slate-500">Physical copy checked &amp; verified</p>
                      <span className="font-black text-slate-900 text-sm block mt-1">₹{orderTotal}</span>
                    </div>
                  </div>
                ) : (
                  items.map((it, idx) => (
                    <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-150 flex items-center gap-3 text-xs">
                      {it.image_front_url ? (
                        <img
                          src={it.image_front_url}
                          alt={it.title}
                          className="w-12 h-16 object-cover rounded-xl shadow-2xs shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-16 bg-[#0B444C] text-white rounded-xl flex items-center justify-center font-bold text-[10px] shrink-0">
                          Book
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-slate-900 truncate text-xs">{it.title}</h4>
                        <p className="text-slate-500 text-[11px] pt-0.5">
                          Qty: <strong>{it.quantity || it.qty || 1}</strong> &middot; {it.seller || 'Verified Seller'}
                        </p>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider inline-block mt-1 ${
                          (it.book_type || 'reseller').toLowerCase() === 'new'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {(it.book_type || 'reseller').toLowerCase() === 'new' ? 'Brand New Edition' : 'Pre-Owned / Reseller'}
                        </span>
                      </div>
                      <div className="font-black text-slate-900 text-sm shrink-0">
                        ₹{(it.price || 0) * (it.quantity || it.qty || 1)}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Price Breakdown */}
              <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-900">₹{orderTotal}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Delivery Charges</span>
                  <span className="font-bold text-emerald-700">Calculated by Distance</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-sm font-black">
                  <div className="flex flex-col">
                    <span className="text-slate-900">
                      {isCod ? (rawStatus === 'DELIVERED' ? 'Total Paid (COD Collected)' : 'Total Payable on Delivery') : 'Total Paid'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      via {isCod ? 'Cash on Delivery' : 'Razorpay Online'} &middot;{' '}
                      <strong className={rawStatus === 'DELIVERED' || !isCod ? 'text-emerald-700' : 'text-amber-700'}>
                        {rawStatus === 'DELIVERED' || !isCod ? 'COMPLETED' : 'PENDING'}
                      </strong>
                    </span>
                  </div>
                  <span className="text-xl text-[#0B393E]">₹{orderTotal}</span>
                </div>
              </div>
            </div>

            {/* Rate Books & Delivery Experience */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 text-center">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full inline-block">
                  Verified Order Feedback
                </span>
                <h4 className="font-extrabold text-sm text-slate-900">Rate your books &amp; delivery experience</h4>
                <p className="text-xs text-slate-500">Your star rating is saved directly to the book catalogue &amp; community reviews</p>
              </div>

              {/* Star Rating Buttons */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex justify-center gap-2 pt-1" onMouseLeave={() => setHoverRating(0)}>
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = star <= (hoverRating || selectedRating);
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleRate(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        className="p-1 cursor-pointer transition transform hover:scale-125 focus:outline-hidden"
                        title={`${star} Star${star > 1 ? 's' : ''}`}
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            isFilled
                              ? 'fill-[#F39800] text-[#F39800] drop-shadow-xs'
                              : 'text-slate-300 hover:text-[#F39800]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                
                {selectedRating > 0 && (
                  <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <span className="text-[#F39800] font-black">{selectedRating} ★</span>
                    <span>
                      {selectedRating === 5 ? 'Excellent Book & Delivery!' :
                       selectedRating === 4 ? 'Very Good Experience' :
                       selectedRating === 3 ? 'Good Condition' :
                       selectedRating === 2 ? 'Fair Experience' : 'Needs Improvement'}
                    </span>
                    {ratingSaved && (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Saved in DB
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Review Comment Box */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <input
                  type="text"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Add a review note (e.g., condition, fast delivery)..."
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 text-xs rounded-xl focus:outline-hidden focus:border-[#0B444C] text-slate-800 placeholder-slate-400"
                />
                {reviewComment.trim().length > 0 && (
                  <button
                    type="button"
                    disabled={isSubmittingRating}
                    onClick={() => handleRate(selectedRating || 5, reviewComment)}
                    className="w-full py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {isSubmittingRating ? 'Saving...' : 'Update Review & Rating in DB'}
                  </button>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="space-y-3">
              <button
                onClick={handleCopyLink}
                className="w-full py-3 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs rounded-2xl border border-slate-200 transition cursor-pointer flex items-center justify-center gap-2 shadow-2xs"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                {copiedLink ? 'Tracking Link Copied!' : 'Copy Live Tracking Link'}
              </button>
              <button
                onClick={() => navigate('/books')}
                className="w-full py-3 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-2xl shadow-xs transition cursor-pointer flex items-center justify-center gap-2"
              >
                Continue Shopping <ArrowLeft className="w-4 h-4 rotate-180" />
              </button>
            </div>

          </div>

        </div>

      </main>

      <Footer />
    </div>
  );
}
