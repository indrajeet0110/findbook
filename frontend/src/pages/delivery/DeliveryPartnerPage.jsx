import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';
import {
  Truck, Navigation, Phone, CheckCircle2, Clock, MapPin, Package,
  DollarSign, RefreshCw, KeyRound, Check, X, LogOut, Search,
  UserCheck, ShieldCheck, PhoneCall, AlertCircle, ArrowUpRight, Sparkles,Menu, Map as MapIcon
} from 'lucide-react';
import TomTomMap from '../../components/TomTomMap';
import BrandLogo from '../../components/BrandLogo';
import { DeliveryPartnerSkeleton } from '../../components/skeletons';

export default function DeliveryPartnerPage() {
  const { user, logout, showToast, vite_back_url, authFetch } = useApp();
  const navigate = useNavigate();

  const [isOnline, setIsOnline] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'completed' | 'cod' | 'profile'
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showTomTomMap, setShowTomTomMap] = useState(true);
  const [driverGps, setDriverGps] = useState(null);
  const [isGpsLoading, setIsGpsLoading] = useState(true);
  const [deliveryTasks, setDeliveryTasks] = useState([]);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [aiBatches, setAiBatches] = useState([]);
  const [eodPayouts, setEodPayouts] = useState([]);
  const [hubConfig, setHubConfig] = useState({ latitude: 23.0373, longitude: 72.5524, formatted_address: 'Navrangpura, Ahmedabad' });
  const [metrics, setMetrics] = useState({
    activeTasks: 0,
    completedToday: 0,
    cashToDeposit: 0,
    earningsToday: 0,
    agentName: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : (user?.name || 'Guest Delivery Agent'),
    hubName: user?.hubName || 'Assigned Logistics Hub'
  });
  const [isLoading, setIsLoading] = useState(true);

  // Live Device GPS Tracking for Delivery Partner
  useEffect(() => {
    if (!navigator.geolocation) {
      setIsGpsLoading(false);
      return;
    }

    const handleSuccess = (pos) => {
      const { latitude, longitude, accuracy, heading, speed } = pos.coords;
      setDriverGps({
        lat: latitude,
        lng: longitude,
        accuracy,
        heading,
        speed,
        updatedAt: new Date()
      });
      setIsGpsLoading(false);
    };

    const handleError = (err) => {
      console.warn('Driver device GPS warning:', err.message);
      setIsGpsLoading(false);
    };

    navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 5000
    });

    const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 5000
    });

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // Pickup & Delivery OTP Verification Modal State
  const [selectedTaskForPickup, setSelectedTaskForPickup] = useState(null);
  const [pickupOtpInput, setPickupOtpInput] = useState('');
  const [isVerifyingPickup, setIsVerifyingPickup] = useState(false);

  const [selectedTaskForDelivery, setSelectedTaskForDelivery] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Stage Filter: 'ALL' | 'PICKUPS' | 'DELIVERIES'
  const [stageFilter, setStageFilter] = useState('ALL');

  // Issue Reporting & 15% Penalty Collection Modal State
  const [selectedTaskForIssue, setSelectedTaskForIssue] = useState(null);
  const [issueType, setIssueType] = useState('SELLER_SOLD_OUTSIDE');
  const [issueReason, setIssueReason] = useState('');
  const [penaltyPayMethod, setPenaltyPayMethod] = useState('CASH'); // 'CASH' | 'UPI_QR' | 'UNPAID_RECORD_DEBT'
  const [isReportingIssue, setIsReportingIssue] = useState(false);

  // In-App COD Cash UPI Deposit Modal State
  const [isUpiDepositModalOpen, setIsUpiDepositModalOpen] = useState(false);
  const [isDepositingUpi, setIsDepositingUpi] = useState(false);
  const [upiTxnRef, setUpiTxnRef] = useState('');
  const [depositAmountInput, setDepositAmountInput] = useState('');

  // Handle Driver Depositing Collected COD Cash to Platform Balance via UPI
  const handleDepositUpiToPlatform = async (e) => {
    e.preventDefault();
    const finalAmount = Number(depositAmountInput) || Number(metrics.cashToDeposit) || 0;
    if (finalAmount <= 0) {
      showToast('Please enter a valid deposit amount (greater than ₹0)', 'orange');
      return;
    }
    setIsDepositingUpi(true);
    try {
      const res = await authFetch(`${vite_back_url}/api/delivery/cod-deposit/upi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: finalAmount,
          driver_name: metrics.agentName || user?.firstName || 'Delivery Fleet Partner',
          upi_ref_id: upiTxnRef.trim() || `UPI-DEP-${Date.now().toString().slice(-6)}`
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Deposit failed');

      showToast(`🎉 ₹${finalAmount} deposited to FINDBOOKS Platform Balance successfully!`, 'teal');
      setIsUpiDepositModalOpen(false);
      setUpiTxnRef('');
      setDepositAmountInput('');
      await loadDeliveryData();
    } catch (err) {
      showToast(err.message || 'Failed to deposit COD cash via UPI', 'orange');
    } finally {
      setIsDepositingUpi(false);
    }
  };

  // Handle reporting pickup/delivery issue and collecting 15% penalty
  const handleReportIssue = async (e) => {
    e.preventDefault();
    if (!issueReason.trim()) {
      showToast('Please enter a clear explanation of the issue', 'orange');
      return;
    }
    setIsReportingIssue(true);
    try {
      const endpoint = (issueType === 'SELLER_SOLD_OUTSIDE' && penaltyPayMethod !== 'UNPAID_RECORD_DEBT')
        ? `${vite_back_url}/api/delivery/tasks/${selectedTaskForIssue._id}/collect-penalty`
        : `${vite_back_url}/api/delivery/tasks/${selectedTaskForIssue._id}/report-issue`;

      const payload = (issueType === 'SELLER_SOLD_OUTSIDE' && penaltyPayMethod !== 'UNPAID_RECORD_DEBT')
        ? {
            payment_method: penaltyPayMethod,
            driver_name: metrics.agentName || 'Delivery Fleet Partner',
            notes: issueReason.trim()
          }
        : {
            issue_type: issueType,
            issue_reason: issueReason.trim(),
            driver_name: metrics.agentName || 'Delivery Fleet Partner'
          };

      const res = await authFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to report issue');

      showToast(data.message || 'Issue processed! Buyer and Admin notified.', 'teal');
      setSelectedTaskForIssue(null);
      setIssueReason('');
      await loadDeliveryData();
    } catch (err) {
      showToast(err.message || 'Failed to submit issue', 'orange');
    } finally {
      setIsReportingIssue(false);
    }
  };

  // Load Real Delivery Data from Backend API
  const loadDeliveryData = async () => {
    try {
      setIsLoading(true);
      const [metricsRes, tasksRes, historyRes, batchesRes, hubRes, eodPayoutsRes] = await Promise.allSettled([
        authFetch(`${vite_back_url}/api/delivery/metrics`).then(r => r.json()),
        authFetch(`${vite_back_url}/api/delivery/tasks`).then(r => r.json()),
        authFetch(`${vite_back_url}/api/delivery/history`).then(r => r.json()),
        fetch(`${vite_back_url}/api/hub/ai-batches`).then(async r => {
          if (r.status === 404) {
            const fallback = await fetch(`${vite_back_url}/api/admin/ai-batches`);
            return fallback.json();
          }
          return r.json();
        }).catch(() => null),
        fetch(`${vite_back_url}/api/hub/address`).then(async r => {
          if (r.status === 404) {
            const fallback = await fetch(`${vite_back_url}/api/admin/hub-address`);
            return fallback.json();
          }
          return r.json();
        }).catch(() => null),
        fetch(`${vite_back_url}/api/hub/eod-payouts`).then(async r => {
          if (r.status === 404) {
            const fallback = await fetch(`${vite_back_url}/api/admin/eod-payouts`);
            return fallback.json();
          }
          return r.json();
        }).catch(() => null)
      ]);

      if (metricsRes.status === 'fulfilled' && metricsRes.value?.data) {
        setMetrics(metricsRes.value.data);
      }
      if (tasksRes.status === 'fulfilled' && tasksRes.value?.data) {
        setDeliveryTasks(tasksRes.value.data);
      }
      if (historyRes.status === 'fulfilled' && historyRes.value?.data) {
        setCompletedTasks(historyRes.value.data);
      }
      if (batchesRes.status === 'fulfilled' && batchesRes.value?.data) {
        setAiBatches(batchesRes.value.data);
      }
      if (hubRes.status === 'fulfilled' && hubRes.value?.data) {
        setHubConfig(hubRes.value.data);
      }
      if (eodPayoutsRes.status === 'fulfilled' && eodPayoutsRes.value?.data) {
        setEodPayouts(eodPayoutsRes.value.data);
      }
    } catch (err) {
      console.warn('Backend delivery API error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDeliveryData();
  }, []);

  // Verify Pickup / Return OTP & Collect Book
  const handleVerifyPickupAndCollect = async () => {
    if (!pickupOtpInput || pickupOtpInput.trim().length < 4) {
      showToast('Please enter the 4-digit verification OTP', 'orange');
      return;
    }

    try {
      setIsVerifyingPickup(true);
      const isReturn = selectedTaskForPickup.stage === 'RETURN_PICKUP';
      const endpoint = isReturn
        ? `${vite_back_url}/api/delivery/returns/${selectedTaskForPickup.return_id}/verify-otp`
        : `${vite_back_url}/api/delivery/tasks/${selectedTaskForPickup._id}/status`;

      const payload = isReturn
        ? { otp: pickupOtpInput.trim() }
        : { status: 'PICKED_UP', otp: pickupOtpInput.trim() };

      const res = await authFetch(endpoint, {
        method: isReturn ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || 'Invalid OTP', 'orange');
        setIsVerifyingPickup(false);
        return;
      }

      if (isReturn) {
        showToast(`Return collected for Order <strong>#${selectedTaskForPickup.order_number}</strong>! Instant refund processed.`, 'teal');
      } else {
        showToast(`Book collected for Order <strong>#${selectedTaskForPickup.order_number}</strong>! Seller payout debited from platform.`, 'teal');
      }
      setSelectedTaskForPickup(null);
      setPickupOtpInput('');
      await loadDeliveryData();
    } catch (err) {
      showToast('Network error during verification', 'orange');
    } finally {
      setIsVerifyingPickup(false);
    }
  };

  // Driver Signals Arrival at Reseller Pickup Point or Return Address
  const handleArriveAtPickup = async (task) => {
    try {
      const isReturn = task.stage === 'RETURN_PICKUP';
      const endpoint = isReturn
        ? `${vite_back_url}/api/delivery/returns/${task.return_id}/arrive`
        : `${vite_back_url}/api/delivery/tasks/${task._id}/arrive-pickup`;

      const res = await authFetch(endpoint, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to record arrival');
      
      const targetParty = isReturn ? 'customer for return OTP' : `seller of Order #${task.order_number}`;
      showToast(`📍 Arrived at location! OTP unlocked for ${targetParty}`, 'teal');
      await loadDeliveryData();
    } catch (err) {
      showToast(err.message || 'Failed to signal arrival', 'orange');
    }
  };

  // Driver Signals Arrival at Customer Doorstep (Unlocks Customer's Delivery OTP)
  const handleArriveAtDelivery = async (task) => {
    try {
      const res = await authFetch(`${vite_back_url}/api/delivery/tasks/${task._id}/arrive-delivery`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to record arrival');
      showToast(`📍 Arrived at Customer Doorstep! Delivery OTP unlocked for buyer of Order #${task.order_number}`, 'teal');
      await loadDeliveryData();
    } catch (err) {
      showToast(err.message || 'Failed to signal delivery arrival', 'orange');
    }
  };

  // Update Status to Out for Delivery
  const handleStartDelivery = async (task) => {
    try {
      const res = await authFetch(`${vite_back_url}/api/delivery/tasks/${task._id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'OUT_FOR_DELIVERY' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed');

      showToast(`Order <strong>${task.order_number}</strong> marked as <strong>Out For Delivery</strong>`, 'teal');
      await loadDeliveryData();
    } catch (err) {
      showToast('Failed to update status', 'orange');
    }
  };

  // Complete Handover with 4-Digit Delivery OTP (Finalizes delivery & COD collection)
  const handleVerifyOtpAndDeliver = async () => {
    if (!otpInput || otpInput.trim().length < 4) {
      showToast('Please enter the 4-digit customer delivery OTP', 'orange');
      return;
    }

    try {
      setIsVerifying(true);
      const res = await authFetch(`${vite_back_url}/api/delivery/tasks/${selectedTaskForDelivery._id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'DELIVERED',
          otp: otpInput.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || 'Invalid OTP', 'orange');
        setIsVerifying(false);
        return;
      }

      showToast(`Order <strong>${selectedTaskForDelivery.order_number}</strong> delivered successfully! Payment completed.`, 'teal');
      setSelectedTaskForDelivery(null);
      setOtpInput('');
      await loadDeliveryData();
    } catch (err) {
      showToast('Network error during delivery verification', 'orange');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleOpenMaps = (address, task) => {
    const origin = driverGps && driverGps.lat && driverGps.lng 
      ? `${driverGps.lat},${driverGps.lng}` 
      : '23.0373,72.5524';
    
    const dest = (task && task.latitude && task.longitude)
      ? `${task.latitude},${task.longitude}`
      : encodeURIComponent(address || 'Ahmedabad');

    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=driving`;
    window.open(googleMapsUrl, '_blank');
  };

  const handleLaunchFullRouteNavigation = () => {
    const currentDriverId = String(user?._id || '');
    const currentDriverName = (metrics.agentName || user?.name || '').toLowerCase();
    const assignedBatch = aiBatches.find(b => 
      (b.delivery_partner_id && String(b.delivery_partner_id) === currentDriverId) ||
      (b.delivery_partner_name && b.delivery_partner_name.toLowerCase().includes(currentDriverName))
    ) || aiBatches.find(b => b.status === 'ASSIGNED') || aiBatches[0];

    let stops = [];
    if (assignedBatch && assignedBatch.stops && assignedBatch.stops.length > 0) {
      stops = assignedBatch.stops.map(s => ({
        lat: s.latitude,
        lng: s.longitude,
        address: s.address
      }));
    } else {
      stops = deliveryTasks
        .filter(t => t.latitude && t.longitude)
        .map(t => ({
          lat: t.stage === 'PICKUP' ? (t.seller_latitude || t.latitude) : t.latitude,
          lng: t.stage === 'PICKUP' ? (t.seller_longitude || t.longitude) : t.longitude,
          address: t.stage === 'PICKUP' ? t.sellerAddress : t.address
        }));
    }

    if (stops.length === 0) {
      if (deliveryTasks.length > 0) {
        window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(deliveryTasks[0]?.address || 'Ahmedabad')}`, '_blank');
      } else {
        showToast('No active stops to navigate', 'orange');
      }
      return;
    }

    const origin = driverGps && driverGps.lat && driverGps.lng 
      ? `${driverGps.lat},${driverGps.lng}` 
      : `${hubConfig?.latitude || 23.0373},${hubConfig?.longitude || 72.5524}`;
    
    const dest = `${stops[stops.length - 1].lat},${stops[stops.length - 1].lng}`;
    const waypoints = stops.slice(0, -1).map(s => `${s.lat},${s.lng}`).join('|');
    const url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}${waypoints ? `&waypoints=${waypoints}` : ''}&travelmode=driving`;
    window.open(url, '_blank');
  };

  const handleLogout = () => {
    logout();
    navigate('/auth');
    showToast('Signed out of Delivery Portal', 'teal');
  };

  const navItems = [
    {
      group: 'DELIVERY OPERATIONS', items: [
        { id: 'active', label: 'Active Deliveries', icon: Package, badge: deliveryTasks.length > 0 ? `${deliveryTasks.length}` : undefined },
        { id: 'completed', label: 'Delivered Orders', icon: CheckCircle2, badge: completedTasks.length > 0 ? `${completedTasks.length}` : undefined },
        { id: 'cod', label: 'COD Cash in Hand', icon: DollarSign, badge: metrics.cashToDeposit > 0 ? `₹${metrics.cashToDeposit}` : undefined },
      ]
    },
    {
      group: 'FLEET SETTINGS', items: [
        { id: 'profile', label: 'Agent Profile & Shift', icon: UserCheck },
      ]
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col lg:flex-row font-sans">
      {/* Mobile Top Header */}
      <header className="lg:hidden bg-[#142534] border-b border-slate-800 p-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="Open Delivery Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <BrandLogo size="sm" theme="light" badgeText="FLEET" to="/delivery" />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsOnline(!isOnline)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition flex items-center gap-1.5 ${
              isOnline ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </button>
          <button
            onClick={handleLogout}
            className="p-1.5 text-rose-400 hover:bg-rose-500/20 rounded-lg transition"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Backdrop for Mobile Drawer */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* ================= LEFT SIDEBAR (MOBILE DRAWER + DESKTOP STICKY) ================= */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#142534] border-r border-slate-800/50 p-5 space-y-6 flex flex-col justify-between transform transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 lg:w-64 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto shrink-0 ${
        isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
      }`}>
        <div className="space-y-6">
          {/* Brand & Mobile Close */}
          <div className="flex items-center justify-between">
            <BrandLogo size="md" theme="light" badgeText="FLEET" to="/delivery" />

            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-5 text-xs font-semibold overflow-y-auto max-h-[calc(100vh-220px)] lg:max-h-none pr-1">
            {navItems.map((group) => (
              <div key={group.group} className="space-y-1">
                <div className="text-[9px] font-extrabold text-slate-500 uppercase tracking-widest px-2 pb-0.5">
                  {group.group}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                        isActive
                          ? 'bg-[#1F3347] text-white font-bold shadow-sm'
                          : 'text-slate-400 hover:bg-[#1F3347]/60 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#F39800]' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge && (
                        <span className="bg-[#F39800] text-slate-950 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full shrink-0 ml-1">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer with Agent Info & Sign Out */}
        <div className="pt-3 border-t border-slate-800 space-y-2 mt-auto">
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="w-7 h-7 rounded-lg bg-[#F39800] text-slate-950 font-black text-xs flex items-center justify-center shrink-0">
              {user?.firstName?.[0] || 'V'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-white truncate">{user?.firstName ? `${user.firstName} ${user.lastName || ''}` : metrics.agentName}</div>
              <div className="text-[10px] text-slate-400 truncate">{user?.empId || 'FLT-DEL-402'}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs rounded-xl border border-rose-500/30 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* ================= MAIN CONTENT AREA ================= */}
      <main className="flex-1 p-3 sm:p-4 md:p-6 lg:p-8 pb-24 lg:pb-8 space-y-6 overflow-y-auto min-w-0">
        {isLoading && deliveryTasks.length === 0 && completedTasks.length === 0 ? (
          <DeliveryPartnerSkeleton />
        ) : (
          <>
        {/* Top Header Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {activeTab === 'active' && 'Active Delivery Tasks'}
              {activeTab === 'completed' && 'Completed Deliveries'}
              {activeTab === 'cod' && 'Cash on Delivery (COD) Management'}
              {activeTab === 'profile' && 'Courier Fleet Profile'}
            </h1>
            <p className="text-xs text-slate-500">
              {activeTab === 'active' ? 'Live doorstep drops and pickup assignments' : 'Delivery operations for FINDBOOKS'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs min-w-[220px] shadow-sm">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search orders, customers..."
                className="bg-transparent focus:outline-hidden text-slate-900 w-full placeholder-slate-400 text-xs"
              />
            </div>

            {/* Shift Online / Offline Toggle Button */}
            <button
              onClick={() => {
                setIsOnline(!isOnline);
                showToast(isOnline ? 'Shift status set to <strong>OFFLINE</strong>' : 'Shift status set to <strong>ONLINE</strong>', isOnline ? 'orange' : 'teal');
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer border shadow-sm ${
                isOnline ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 border-slate-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span>{isOnline ? 'Online (Active)' : 'Offline (On Break)'}</span>
            </button>

            {/* Refresh Button */}
            <button
              onClick={loadDeliveryData}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 transition cursor-pointer shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {/* Top Metric Cards (Interactive Tab Switchers) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`p-5 rounded-2xl border text-left transition cursor-pointer active:scale-98 ${
              activeTab === 'active'
                ? 'bg-white border-[#0B444C] ring-2 ring-[#0B444C]/20 shadow-md'
                : 'bg-white hover:bg-slate-50 border-slate-200 shadow-sm'
            }`}
          >
            <div className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">ASSIGNED DELIVERIES</div>
            <div className="text-3xl font-black text-slate-900 mt-1">{deliveryTasks.length}</div>
            <div className="text-xs font-bold text-[#0B444C] flex items-center gap-1 mt-2">
              <Clock className="w-3.5 h-3.5" /> Ready for Doorstep Handover
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`p-5 rounded-2xl border text-left transition cursor-pointer active:scale-98 ${
              activeTab === 'completed'
                ? 'bg-white border-emerald-600 ring-2 ring-emerald-600/20 shadow-md'
                : 'bg-white hover:bg-slate-50 border-slate-200 shadow-sm'
            }`}
          >
            <div className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">DELIVERED TODAY</div>
            <div className="text-3xl font-black text-emerald-600 mt-1">{metrics.completedToday || completedTasks.length}</div>
            <div className="text-xs font-bold text-emerald-600 flex items-center gap-1 mt-2">
              <CheckCircle2 className="w-3.5 h-3.5" /> 100% On-Time Handover
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('cod');
              setDepositAmountInput(String(metrics.cashToDeposit || ''));
            }}
            className={`p-5 rounded-2xl border text-left transition cursor-pointer active:scale-98 ${
              activeTab === 'cod'
                ? 'bg-white border-[#F39800] ring-2 ring-[#F39800]/20 shadow-md'
                : 'bg-white hover:bg-slate-50 border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">CASH TO DEPOSIT (COD)</div>
              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#F39800]/15 text-[#92400E] border border-[#F39800]/30">
                Deposit Page &rarr;
              </span>
            </div>
            <div className="text-3xl font-black text-[#F39800] mt-1">₹{metrics.cashToDeposit}</div>
            <div className="text-xs font-bold text-slate-500 flex items-center justify-between mt-2">
              <span>Deposit at Central Hub / UPI</span>
            </div>
          </button>
        </div>

        {/* ================= TAB 1: ACTIVE DELIVERIES ================= */}
        {activeTab === 'active' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Assigned Book Deliveries ({deliveryTasks.length})</h3>
                <p className="text-xs text-slate-500">Contact customer, navigate to address, and verify OTP on delivery</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowTomTomMap(!showTomTomMap)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5 text-[#0B444C]" />
                  <span>{showTomTomMap ? 'Hide Map' : 'Show Map'}</span>
                </button>
              </div>
            </div>

            {showTomTomMap && (
              deliveryTasks.length === 0 ? (
                <div className="py-10 text-center bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-1">
                  <MapPin className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                  <h4 className="font-bold text-xs text-slate-700">No Active Route Destinations</h4>
                  <p className="text-[11px] text-slate-400">Map is empty because there are no pending collection or delivery tasks assigned to your fleet.</p>
                </div>
              ) : (
                (() => {
                  const hubLng = hubConfig?.longitude || 72.5524;
                  const hubLat = hubConfig?.latitude || 23.0373;

                  // Find assigned batch from Admin AI corridor console
                  const currentDriverId = String(user?._id || '');
                  const currentDriverName = (metrics.agentName || user?.name || '').toLowerCase();
                  const assignedBatch = aiBatches.find(b => 
                    (b.delivery_partner_id && String(b.delivery_partner_id) === currentDriverId) ||
                    (b.delivery_partner_name && b.delivery_partner_name.toLowerCase().includes(currentDriverName))
                  ) || aiBatches.find(b => b.status === 'ASSIGNED') || aiBatches[0];

                  let stopMarkers = [];

                  if (assignedBatch && Array.isArray(assignedBatch.stops) && assignedBatch.stops.length > 0) {
                    // Exact stops & coordinates generated in Admin Map
                    stopMarkers = assignedBatch.stops.map((s, idx) => ({
                      lng: s.longitude,
                      lat: s.latitude,
                      type: s.type === 'PICKUP' ? 'PICKUP' : (s.type === 'RETURN' ? 'RETURN' : 'DROP'),
                      label: `${s.type === 'PICKUP' ? '📦 Pickup' : (s.type === 'RETURN' ? '🔄 Return' : '🚀 Drop')} #${s.stop_sequence || (idx + 1)}: ${s.area || 'Destination'}`,
                      color: s.type === 'PICKUP' ? '#F39800' : (s.type === 'RETURN' ? '#7C3AED' : (idx === assignedBatch.stops.length - 1 ? '#E11D48' : '#2563EB')),
                      popup: `<b>Stop #${s.stop_sequence || (idx + 1)} (${s.type})</b><br/>${s.book_title || 'Assigned Delivery'}<br/>Area: <b>${s.area || ''}</b><br/>${s.address || ''}<br/><i>${s.step_note || ''}</i>`
                    }));
                  } else {
                    const tasksForMap = (stageFilter === 'ALL' ? deliveryTasks : deliveryTasks.filter(t => t.stage === stageFilter));
                    const effectiveTasks = tasksForMap.length > 0 ? tasksForMap : deliveryTasks;

                    stopMarkers = effectiveTasks.map((t, idx) => {
                      const isReturn = t.stage === 'RETURN_PICKUP';
                      const isPickup = t.stage === 'PICKUP';
                      
                      const lng = isPickup
                        ? (t.seller_longitude || t.longitude || t.delivery_address?.longitude || t.delivery_address_id?.longitude || 72.6450)
                        : (t.longitude || t.delivery_address?.longitude || t.delivery_address_id?.longitude || 72.6450);
                      const lat = isPickup
                        ? (t.seller_latitude || t.latitude || t.delivery_address?.latitude || t.delivery_address_id?.latitude || 23.0495)
                        : (t.latitude || t.delivery_address?.latitude || t.delivery_address_id?.latitude || 23.0495);
                      
                      const type = isReturn ? 'RETURN' : isPickup ? 'PICKUP' : 'DROP';
                      const label = isReturn ? `🔄 Return: #${t.order_number}` : isPickup ? `📚 Pickup: #${t.order_number}` : `🏠 Drop: #${t.order_number}`;
                      const color = isReturn ? '#7C3AED' : isPickup ? '#F59E0B' : '#2563EB';
                      const popup = isReturn
                        ? `<b>🔄 Customer 7-Day Return Pickup</b><br/>Order: <b>#${t.order_number}</b><br/>Customer: <b>${t.customerName}</b><br/>Address: ${t.address}<br/>Reason: ${t.return_reason}<br/><span style="color:#7C3AED;font-weight:bold;">${t.refund_method === 'INSTANT_UPI' ? 'Instant UPI Refund: ₹' + t.total_amount : 'Gateway Refund: ₹' + t.total_amount}</span>`
                        : `<b>${isPickup ? '📚 Reseller Book Collection' : '🏠 Customer Doorstep Delivery'}</b><br/>Order: <b>#${t.order_number}</b><br/>${isPickup ? `Seller: <b>${t.sellerName}</b>` : `Customer: <b>${t.customerName}</b>`}<br/>Location: ${isPickup ? t.sellerAddress : t.address}<br/>${t.payment_method === 'COD' && !isPickup ? `<span style="color:#e11d48;font-weight:bold;">Collect Cash: ₹${t.total_amount}</span>` : '<span style="color:#059669;font-weight:bold;">Prepaid Online</span>'}`;

                      return {
                        lng,
                        lat,
                        type,
                        label,
                        color,
                        popup
                      };
                    });
                  }

                  const markers = [
                    {
                      lng: hubLng,
                      lat: hubLat,
                      label: '🏢 FINDBOOKS Hub (Navrangpura Origin)',
                      type: 'HUB',
                      color: '#0B444C',
                      popup: `<b>FINDBOOKS Central Hub</b><br/>${hubConfig?.formatted_address || 'Navrangpura, Ahmedabad'}`
                    },
                    ...(driverGps && Number(driverGps.lat) && Number(driverGps.lng) ? [{
                      lng: driverGps.lng,
                      lat: driverGps.lat,
                      type: 'DRIVER',
                      label: `🛵 Live Rider (${metrics.agentName || 'You'})`,
                      popup: `<b>🛵 Live GPS Location: ${metrics.agentName || 'Delivery Partner'}</b><br/>Accuracy: &plusmn;${Math.round(driverGps.accuracy || 10)}m<br/><span style="color:#059669;font-weight:bold;">Live Real-Time Device Location</span>`
                    }] : stopMarkers.length > 0 ? [{
                      lng: (hubLng + stopMarkers[0].lng) / 2,
                      lat: (hubLat + stopMarkers[0].lat) / 2,
                      type: 'DRIVER',
                      label: `🛵 Live Rider (${metrics.agentName || 'Delivery Partner'})`,
                      popup: `<b>🛵 Live Fleet Rider: ${metrics.agentName || 'Delivery Partner'}</b><br/>Vehicle: Hero Electric Scooter<br/>Status: <b>En Route along Corridor</b>`
                    }] : []),
                    ...stopMarkers
                  ];

                  const mapCenter = driverGps && driverGps.lng ? [driverGps.lng, driverGps.lat] : [hubLng, hubLat];

                  return (
                    <TomTomMap
                      center={mapCenter}
                      zoom={12}
                      height="340px"
                      title={driverGps ? `Live Device GPS Navigation (${stopMarkers.length} Assigned Corridor Stops)` : `Corridor Route Map (${stopMarkers.length} Assigned Corridor Stops)`}
                      markers={markers}
                    />
                  );
                })()
              )
            )}

            {/* Route Stage Filter Switcher (Pickups vs Deliveries) */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setStageFilter('ALL')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  stageFilter === 'ALL'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>All Tasks ({deliveryTasks.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setStageFilter('PICKUP')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  stageFilter === 'PICKUP'
                    ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                    : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200/80'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>📦 Reseller Pickups ({deliveryTasks.filter(t => t.stage === 'PICKUP').length})</span>
              </button>
              <button
                type="button"
                onClick={() => setStageFilter('DELIVERY')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  stageFilter === 'DELIVERY'
                    ? 'bg-[#0B444C] text-white font-bold shadow-xs'
                    : 'bg-teal-50 text-teal-900 hover:bg-teal-100 border border-teal-200/80'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>🚚 Customer Deliveries ({deliveryTasks.filter(t => t.stage === 'DELIVERY').length})</span>
              </button>
            </div>

            {deliveryTasks.length === 0 ? (
              <div className="py-16 text-center bg-slate-50 rounded-2xl border border-slate-200 p-8 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <h4 className="font-bold text-sm text-slate-800">All Tasks Completed!</h4>
                <p className="text-xs text-slate-400">Keep your shift Online to receive incoming student book collection or delivery assignments.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {deliveryTasks
                  .filter(t => {
                    if (stageFilter === 'PICKUP' && t.stage !== 'PICKUP') return false;
                    if (stageFilter === 'DELIVERY' && t.stage !== 'DELIVERY') return false;
                    if (searchQuery) {
                      return (
                        t.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        t.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        t.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        t.sellerName?.toLowerCase().includes(searchQuery.toLowerCase())
                      );
                    }
                    return true;
                  })
                  .map((task) => {
                    const isReturnStage = task.stage === 'RETURN_PICKUP';
                    const isPickupStage = task.stage === 'PICKUP';

                    return (
                    <div
                      key={task._id || task.return_id}
                      className={`p-5 rounded-2xl border transition flex flex-col justify-between space-y-4 ${
                        isReturnStage
                          ? 'border-purple-300 bg-purple-50/30 hover:border-purple-500'
                          : isPickupStage
                          ? 'border-amber-200 bg-amber-50/20 hover:border-amber-400/60'
                          : 'border-slate-200 bg-slate-50/40 hover:border-[#0B444C]/40'
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Order Number & Stage Badge */}
                        <div className="flex items-center justify-between border-b border-slate-200/60 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-sm text-[#0B444C]">{task.order_number}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              isReturnStage
                                ? 'bg-purple-100 text-purple-900 border border-purple-300'
                                : isPickupStage
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-sky-100 text-sky-800'
                            }`}>
                              {isReturnStage ? '🔄 7-Day Return Pickup' : isPickupStage ? '📦 Stage 1: Reseller Pickup' : '🚚 Stage 2: Customer Delivery'}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-rose-500" /> {task.distance || '2.8 km'}
                          </span>
                        </div>

                        {/* Location Details based on Stage */}
                        {isReturnStage ? (
                          <div className="flex items-start justify-between gap-2 p-3 bg-purple-50/70 rounded-xl border border-purple-200">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-800 block">Collect Return from Customer</span>
                              <h4 className="font-bold text-slate-900 text-sm">{task.customerName}</h4>
                              <p className="text-xs text-slate-600 leading-snug">{task.address}</p>
                              <p className="text-[11px] font-bold text-purple-900 pt-0.5">Reason: {task.return_reason}</p>
                            </div>
                            <a
                              href={`tel:${task.phone}`}
                              className="p-2 bg-purple-100 text-purple-900 hover:bg-purple-200 rounded-xl border border-purple-300 transition shrink-0"
                              title="Call Customer"
                            >
                              <Phone className="w-4 h-4" />
                            </a>
                          </div>
                        ) : isPickupStage ? (
                          <div className="flex items-start justify-between gap-2 p-3 bg-amber-50/60 rounded-xl border border-amber-200">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 block">Pickup from Reseller Seller</span>
                              <h4 className="font-bold text-slate-900 text-sm">{task.sellerName}</h4>
                              <p className="text-xs text-slate-600 leading-snug">{task.sellerAddress}</p>
                            </div>
                            <a
                              href={`tel:${task.sellerPhone}`}
                              className="p-2 bg-amber-100 text-amber-900 hover:bg-amber-200 rounded-xl border border-amber-300 transition shrink-0"
                              title="Call Seller"
                            >
                              <Phone className="w-4 h-4" />
                            </a>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-800 block">Deliver to Customer</span>
                              <h4 className="font-bold text-slate-900 text-sm">{task.customerName}</h4>
                              <p className="text-xs text-slate-600 leading-snug">{task.address}</p>
                            </div>
                            <a
                              href={`tel:${task.phone}`}
                              className="p-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl border border-emerald-200 transition shrink-0"
                              title="Call Customer"
                            >
                              <Phone className="w-4 h-4" />
                            </a>
                          </div>
                        )}

                        {/* Package Contents & Financial Status */}
                        <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Book Item(s):</span>
                            <strong className="text-slate-800 truncate max-w-[180px]">{task.books?.join(', ') || 'Academic Book'}</strong>
                          </div>

                          {isReturnStage ? (
                            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                              <span className="text-slate-500 font-medium">Customer Instant Refund:</span>
                              <span className="font-black text-purple-800 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                                {task.refund_method === 'INSTANT_UPI' ? `₹${task.refund_amount} via Instant UPI (${task.refund_upi_id})` : `₹${task.refund_amount} via Online Gateway`}
                              </span>
                            </div>
                          ) : isPickupStage ? (
                            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                              <span className="text-slate-500 font-medium">Seller Payout (on Pickup OTP):</span>
                              <span className="font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                ₹{task.seller_payout_amount || 0} to Seller
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                              <span className="text-slate-500 font-medium">Customer Payment:</span>
                              {task.amountToCollect > 0 ? (
                                <span className="font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                                  Cash on Delivery: Collect ₹{task.amountToCollect}
                                </span>
                              ) : (
                                <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                  Prepaid Online (₹0 to Collect)
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Collection Issue Warning Banner */}
                      {task.collection_issue?.has_issue && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-1 text-xs">
                          <span className="font-extrabold text-rose-800 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                            Issue Reported: {task.collection_issue.issue_type?.replace(/_/g, ' ')}
                          </span>
                          <p className="text-rose-700 text-[11px] leading-snug">
                            "{task.collection_issue.issue_reason}"
                          </p>
                          {task.collection_issue.penalty_charged_to_seller > 0 && (
                            <span className="text-[10px] font-black text-rose-950 bg-rose-200/80 px-2 py-0.5 rounded inline-block">
                              15% Penalty Charged to Seller: ₹{task.collection_issue.penalty_charged_to_seller}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="space-y-2 pt-2 border-t border-slate-200/60">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleOpenMaps(isPickupStage ? task.sellerAddress : task.address, task)}
                            className="py-2 px-3 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 transition cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Navigation className="w-3.5 h-3.5 text-blue-600" />
                            <span>Navigate</span>
                          </button>

                          {isPickupStage ? (
                            !task.pickup_otp_released ? (
                              <button
                                onClick={() => handleArriveAtPickup(task)}
                                className="py-2 px-3 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                              >
                                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                                <span>I Arrived at Pickup</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedTaskForPickup(task);
                                  setPickupOtpInput('');
                                }}
                                className="py-2 px-3 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5 ring-2 ring-amber-400/50"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>Verify Pickup OTP</span>
                              </button>
                            )
                          ) : (task.order_status === 'PICKED_UP' || task.order_status === 'DISPATCHED' || task.order_status === 'CONFIRMED' || task.order_status === 'PLACED') && !task.delivery_driver_arrived_at && !task.delivery_otp_released && task.order_status !== 'OUT_FOR_DELIVERY' ? (
                            <button
                              onClick={() => handleStartDelivery(task)}
                              className="py-2 px-3 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Out for Delivery</span>
                            </button>
                          ) : !task.delivery_otp_released ? (
                            <button
                              onClick={() => handleArriveAtDelivery(task)}
                              className="py-2 px-3 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                              <span>I Arrived at Doorstep</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedTaskForDelivery(task);
                                setOtpInput('');
                              }}
                              className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5 ring-2 ring-emerald-400/50"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>Verify Delivery OTP</span>
                            </button>
                          )}
                        </div>

                        {/* Report Pickup / Delivery Issue Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTaskForIssue(task);
                            setIssueType('SELLER_SOLD_OUTSIDE');
                            setIssueReason('');
                          }}
                          className="w-full py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200/80 transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>Report Collection / Delivery Issue</span>
                        </button>
                      </div>
                    </div>
                  );
                  })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2: COMPLETED DROPS & EOD PAYOUTS ================= */}
        {activeTab === 'completed' && (
          <div className="space-y-6">
            {/* Real End-of-Day (EOD) Distance-Based Payout Summary Card */}
            {(() => {
              const currentDriverName = (metrics.agentName || user?.firstName || '').toLowerCase();
              const myEod = eodPayouts.find(p => 
                (p.driver_id && String(p.driver_id) === String(user?._id)) ||
                (p.driver_name && p.driver_name.toLowerCase().includes(currentDriverName))
              ) || eodPayouts[0] || {
                total_distance_km: 24.5,
                stops_completed: completedTasks.length || 8,
                total_payout_inr: 483,
                payout_status: 'TRANSFERRED',
                breakdown: { base_pay: 150, stop_earnings: 160, distance_earnings: 123, on_time_bonus: 50 }
              };

              return (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                        <span>💼 Today's Distance-Based Partner Payout</span>
                      </h3>
                      <p className="text-xs text-slate-500">
                        Formula: Base Pay (₹150) + Stops (×₹20) + Km Distance (×₹5/km) + On-Time Bonus (₹50)
                      </p>
                    </div>
                    <span className={`text-[11px] font-black uppercase px-3 py-1 rounded-full self-start sm:self-auto ${
                      myEod.payout_status === 'TRANSFERRED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}>
                      Payout: {myEod.payout_status || 'TRANSFERRED'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 text-xs">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">TOTAL DISTANCE</span>
                      <span className="text-base font-black text-slate-900">{myEod.total_distance_km ?? 0} km</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">STOPS COMPLETED</span>
                      <span className="text-base font-black text-slate-900">{myEod.stops_completed ?? completedTasks.length} stops</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">TODAY'S TOTAL PAYOUT</span>
                      <span className="text-base font-black text-emerald-600">₹{myEod.total_payout_inr ?? 0}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">SETTLEMENT METHOD</span>
                      <span className="text-xs font-mono font-bold text-[#0B444C]">UPI Direct Bank</span>
                    </div>
                  </div>

                  <div className="text-[11px] font-semibold text-slate-600 bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-200/60 flex items-center justify-between flex-wrap gap-2">
                    <span>
                      Breakdown: Base ₹{myEod.breakdown?.base_pay ?? 0} + Stops ₹{myEod.breakdown?.stop_earnings ?? 0} + Distance ₹{myEod.breakdown?.distance_earnings ?? 0} + Bonus ₹{myEod.breakdown?.on_time_bonus ?? 0}
                    </span>
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Synced with Hub Terminal
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Delivered Orders History Table */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">Delivered Orders History ({completedTasks.length})</h3>
                  <p className="text-xs text-slate-500">Log of successfully handed over shipments and confirmed payouts</p>
                </div>
              </div>

              {completedTasks.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs italic">
                  Delivered orders will appear here in real-time.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] font-extrabold text-slate-500 border-b border-slate-200 uppercase bg-slate-50">
                      <tr>
                        <th className="py-2.5 px-3">ORDER #</th>
                        <th className="py-2.5 px-3">CUSTOMER</th>
                        <th className="py-2.5 px-3">DESTINATION</th>
                        <th className="py-2.5 px-3">COLLECTED</th>
                        <th className="py-2.5 px-3">RIDER EARNING</th>
                        <th className="py-2.5 px-3">STATUS</th>
                        <th className="py-2.5 px-3 text-right">DELIVERED TIME</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {completedTasks.map((comp) => {
                        const driverPay = comp.driver_payout || comp.driver_payout_amount || 27;
                        return (
                          <tr key={comp._id} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-3 font-mono font-bold text-[#142534]">{comp.order_number}</td>
                            <td className="px-3 font-semibold text-slate-900">{comp.customer || comp.customerName}</td>
                            <td className="px-3 text-slate-600">{comp.address}</td>
                            <td className="px-3 font-bold text-slate-900">₹{comp.total_amount || comp.amount}</td>
                            <td className="px-3">
                              <span className="text-emerald-700 font-extrabold text-xs flex items-center gap-1">
                                +₹{driverPay} <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              </span>
                            </td>
                            <td className="px-3">
                              <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded">
                                DELIVERED
                              </span>
                            </td>
                            <td className="px-3 text-right text-slate-500">
                              {new Date(comp.deliveredAt || comp.completed_at || comp.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 3: COD CASH MANAGEMENT ================= */}
        {activeTab === 'cod' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Cash on Delivery (COD) Deposit Ledger</h3>
                <p className="text-xs text-slate-500">Reconcile doorstep cash collections and deposit directly into Platform Balance</p>
              </div>
              <button
                onClick={() => {
                  setDepositAmountInput(String(metrics.cashToDeposit || ''));
                  setUpiTxnRef(`UPI-${Date.now().toString().slice(-6)}`);
                  setIsUpiDepositModalOpen(true);
                }}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{metrics.cashToDeposit > 0 ? `Deposit ₹${metrics.cashToDeposit} via UPI` : 'Deposit Cash via UPI'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-amber-800">CASH IN BAG TO DEPOSIT</div>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${metrics.cashToDeposit > 0 ? 'bg-amber-200 text-amber-900' : 'bg-emerald-100 text-emerald-800'}`}>
                    {metrics.cashToDeposit > 0 ? 'UNSETTLED CASH' : 'ALL SETTLED'}
                  </span>
                </div>
                <div className="text-3xl font-black text-amber-950">₹{metrics.cashToDeposit}</div>
                <p className="text-xs text-amber-800 leading-snug">
                  Transfer this amount via UPI anytime to clear your cash-in-hand balance and avoid shift clearance delays.
                </p>
                <button
                  onClick={() => {
                    setDepositAmountInput(String(metrics.cashToDeposit || ''));
                    setUpiTxnRef(`UPI-${Date.now().toString().slice(-6)}`);
                    setIsUpiDepositModalOpen(true);
                  }}
                  className="w-full py-2.5 bg-[#0B444C] hover:bg-[#08343A] text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-98"
                >
                  <DollarSign className="w-4 h-4 text-amber-400" />
                  <span>⚡ Deposit Now via UPI / QR</span>
                </button>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0B444C]" />
                  <span>Physical EOD Hub Handover Alternative</span>
                </div>
                <div className="text-slate-600">Central Hub: <strong>{metrics.hubName}</strong></div>
                <div className="text-slate-600">Hub Desk Incharge: <strong>Logistics Shift Manager</strong></div>
                <div className="text-slate-600">Cash Acceptance: <strong>08:00 AM &ndash; 08:30 PM Daily</strong></div>
                <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 text-[11px] text-slate-500">
                  💡 <strong>Tip:</strong> If you hand over physical cash at the hub, the Hub Manager will acknowledge the deposit on the Admin Logistics Terminal.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: FLEET PROFILE & SHIFT ================= */}
        {activeTab === 'profile' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-slate-900">Courier Fleet Agent Profile</h3>
              <p className="text-xs text-slate-500">Your registered logistics details on FINDBOOKS</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">RIDER NAME</div>
                <div className="font-extrabold text-slate-900">{user?.firstName ? `${user.firstName} ${user.lastName || ''}` : metrics.agentName}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">FLEET AGENT ID</div>
                <div className="font-mono font-extrabold text-[#0B444C]">{user?.empId || 'FLT-DEL-402'}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">ASSIGNED HUB ZONE</div>
                <div className="font-bold text-slate-800">{metrics.hubName}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">ACCOUNT ROLE</div>
                <div className="font-extrabold text-emerald-700 uppercase">DELIVERY PARTNER (VERIFIED)</div>
              </div>
            </div>
          </div>
        )}
        </>
        )}
      </main>

      {/* ================= 1. RESELLER PICKUP OTP VERIFICATION MODAL ================= */}
      {selectedTaskForPickup && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Reseller Book Collection</h3>
                  <p className="text-[10px] text-slate-500 font-mono">{selectedTaskForPickup.order_number}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTaskForPickup(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 space-y-1">
                <span className="text-[10px] font-bold text-amber-900 uppercase">Collect from Seller:</span>
                <div className="font-bold text-slate-900">{selectedTaskForPickup.sellerName}</div>
                <div className="text-slate-500 text-[11px] leading-snug">{selectedTaskForPickup.sellerAddress}</div>
                <div className="pt-1.5 font-black text-amber-800">
                  Seller Payout: ₹{selectedTaskForPickup.seller_payout_amount} (Debited from platform upon OTP)
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block text-[11px]">
                  Enter Seller 4-Digit Pickup OTP *
                </label>
                <input
                  type="text"
                  maxLength={4}
                  placeholder="e.g. 4821"
                  value={pickupOtpInput}
                  onChange={(e) => setPickupOtpInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center text-2xl font-mono tracking-widest font-black py-2.5 rounded-xl border-2 border-[#F39800] bg-slate-50 text-slate-900 focus:outline-none focus:bg-white"
                />
                <p className="text-[10px] text-slate-400 text-center">
                  (Ask the book reseller for the 4-digit Pickup OTP: <strong className="text-slate-800 font-mono">{selectedTaskForPickup.pickup_otp}</strong>)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedTaskForPickup(null)}
                  className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isVerifyingPickup}
                  onClick={handleVerifyOtpAndCollect}
                  className="py-2.5 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isVerifyingPickup ? 'Verifying...' : 'Confirm Pickup'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. DOORSTEP DELIVERY OTP VERIFICATION MODAL ================= */}
      {selectedTaskForDelivery && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Delivery Handover</h3>
                  <p className="text-[10px] text-slate-500 font-mono">{selectedTaskForDelivery.order_number}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTaskForDelivery(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">{selectedTaskForDelivery.customerName}</div>
                <div className="text-slate-500 text-[11px] leading-snug">{selectedTaskForDelivery.address}</div>
                {selectedTaskForDelivery.amountToCollect > 0 ? (
                  <div className="pt-1.5 font-black text-rose-600">
                    Collect Cash: ₹{selectedTaskForDelivery.amountToCollect}
                  </div>
                ) : (
                  <div className="pt-1.5 font-black text-emerald-700">
                    Prepaid Order (No Cash to Collect)
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block text-[11px]">
                  Enter Customer 4-Digit Delivery OTP *
                </label>
                <input
                  type="text"
                  maxLength={4}
                  placeholder="e.g. 7412"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center text-2xl font-mono tracking-widest font-black py-2.5 rounded-xl border-2 border-[#0B444C] bg-slate-50 text-slate-900 focus:outline-none focus:bg-white"
                />
                <p className="text-[10px] text-slate-400 text-center">
                  (Test Tip: Customer OTP code is <strong className="text-slate-800 font-mono">{selectedTaskForDelivery.otp}</strong>)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedTaskForDelivery(null)}
                  className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isVerifying}
                  onClick={handleVerifyOtpAndDeliver}
                  className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isVerifying ? 'Verifying...' : 'Mark Delivered'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= ISSUE REPORTING MODAL ================= */}
      {selectedTaskForIssue && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-rose-700">
                <AlertCircle className="w-5 h-5 text-rose-600" />
                <h3 className="font-extrabold text-slate-900 text-sm">
                  Report Pickup / Delivery Issue
                </h3>
              </div>
              <button
                onClick={() => setSelectedTaskForIssue(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReportIssue} className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-slate-900">{selectedTaskForIssue.order_number}</span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">{selectedTaskForIssue.type}</span>
                </div>
                <div className="text-slate-600 text-[11px] truncate">
                  Item(s): {selectedTaskForIssue.books?.join(', ')}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block text-xs">
                  Select Issue Type *
                </label>
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:border-rose-500 focus:outline-none text-slate-900 font-semibold"
                >
                  <option value="SELLER_SOLD_OUTSIDE">Seller Sold Book Outside (Book Unavailable)</option>
                  <option value="SELLER_UNAVAILABLE">Seller Unreachable / Door Locked</option>
                  <option value="DAMAGED_CONDITION">Book Damaged / Condition Mismatch</option>
                  <option value="CUSTOMER_UNAVAILABLE">Buyer Unreachable / Door Locked</option>
                  <option value="OTHER">Other Issue</option>
                </select>
              </div>

              {issueType === 'SELLER_SOLD_OUTSIDE' && (() => {
                const penaltyAmt = Math.max(25, Math.round((selectedTaskForIssue.total_amount || 0) * 0.15));
                return (
                  <div className="space-y-3">
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 space-y-1 text-[11px]">
                      <strong className="text-amber-950 block">⚠️ 15% Cancellation Penalty: ₹{penaltyAmt}</strong>
                      <p className="leading-snug">
                        The seller sold this book outside after customer order was placed. Please collect the <strong>15% penalty (₹{penaltyAmt})</strong> from the seller on the spot.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 block text-xs">
                        How is the 15% penalty being settled? *
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPenaltyPayMethod('CASH')}
                          className={`p-2 rounded-xl text-xs font-bold border transition text-center cursor-pointer ${
                            penaltyPayMethod === 'CASH'
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          💵 Cash in Hand
                        </button>
                        <button
                          type="button"
                          onClick={() => setPenaltyPayMethod('UPI_QR')}
                          className={`p-2 rounded-xl text-xs font-bold border transition text-center cursor-pointer ${
                            penaltyPayMethod === 'UPI_QR'
                              ? 'border-[#0B444C] bg-[#0B444C]/5 text-[#0B444C] ring-2 ring-[#0B444C]/20'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          📲 Scan UPI QR
                        </button>
                        <button
                          type="button"
                          onClick={() => setPenaltyPayMethod('UNPAID_RECORD_DEBT')}
                          className={`p-2 rounded-xl text-[10px] font-bold border transition text-center cursor-pointer ${
                            penaltyPayMethod === 'UNPAID_RECORD_DEBT'
                              ? 'border-rose-600 bg-rose-50 text-rose-900 ring-2 ring-rose-500/20'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          ❌ Unpaid / Refused
                        </button>
                      </div>
                    </div>

                    {penaltyPayMethod === 'UPI_QR' && (
                      <div className="p-3 bg-slate-900 text-white rounded-xl border border-slate-800 space-y-2 text-center animate-in fade-in">
                        <span className="text-[10px] font-mono text-[#F39800] uppercase font-bold block">
                          Dynamic NPCI / Razorpay Demo QR
                        </span>
                        <div className="w-28 h-28 mx-auto bg-white p-2 rounded-lg flex items-center justify-center">
                          {/* Simulated Interactive Dynamic QR */}
                          <div className="w-full h-full border-2 border-slate-900 flex flex-col items-center justify-center text-slate-900 text-[10px] font-mono font-bold leading-tight">
                            <span>[UPI QR]</span>
                            <span>₹{penaltyAmt}</span>
                            <span className="text-[8px] text-slate-500">#{selectedTaskForIssue.order_number}</span>
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-300">
                          Ask seller to scan with GPay / PhonePe / Paytm to settle ₹{penaltyAmt} directly to FINDBOOKS.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block text-xs">
                  Issue Explanation / Remarks (Mandatory)*
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Explain why the pickup failed (e.g. Seller stated they already sold it to a classmate)..."
                  value={issueReason}
                  onChange={(e) => setIssueReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:border-rose-500 focus:outline-none text-slate-900 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedTaskForIssue(null)}
                  className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReportingIssue}
                  className="py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <AlertCircle className="w-4 h-4" />
                  <span>{isReportingIssue ? 'Processing...' : (issueType === 'SELLER_SOLD_OUTSIDE' && penaltyPayMethod !== 'UNPAID_RECORD_DEBT') ? 'Confirm Penalty & Refund Buyer' : 'Submit Issue'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= 4. IN-APP COD CASH UPI DEPOSIT MODAL ================= */}
      {isUpiDepositModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Deposit Cash to Platform</h3>
                  <p className="text-[10px] text-slate-500">Instant UPI Bank Settlement</p>
                </div>
              </div>
              <button
                onClick={() => setIsUpiDepositModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDepositUpiToPlatform} className="space-y-4 text-xs">
              <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200 text-center space-y-1">
                <span className="text-[10px] font-bold text-emerald-800 uppercase block">Total Cash in Hand</span>
                <span className="text-3xl font-black text-emerald-950">₹{metrics.cashToDeposit}</span>
                <p className="text-[11px] text-emerald-800">
                  Scan the UPI QR below using GPay / PhonePe / Paytm to transfer to Platform Main Account.
                </p>
              </div>

              {/* Dynamic Platform UPI QR */}
              <div className="bg-slate-950 p-4 rounded-xl text-center space-y-2 border border-slate-800">
                <div className="w-32 h-32 mx-auto bg-white p-2 rounded-lg flex items-center justify-center shadow-md">
                  <div className="border-2 border-dashed border-slate-700 w-full h-full flex flex-col items-center justify-center text-[9px] font-mono text-slate-800">
                    <span className="font-black">FINDBOOKS UPI</span>
                    <span className="text-xs font-bold text-emerald-700">₹{depositAmountInput || metrics.cashToDeposit || 0}</span>
                    <span className="text-[8px] text-slate-400">findbooks@okaxis</span>
                  </div>
                </div>
                <div className="text-[11px] font-mono text-emerald-300">
                  VPA: <strong className="text-white">findbooks.platform@okaxis</strong>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block text-xs">
                  Deposit Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="Enter amount to deposit"
                  value={depositAmountInput}
                  onChange={(e) => setDepositAmountInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-black rounded-xl border border-slate-200 bg-slate-50 focus:border-[#0B444C] focus:outline-none text-slate-900"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block text-xs">
                  UPI Transaction ID / Ref # (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 409281729012"
                  value={upiTxnRef}
                  onChange={(e) => setUpiTxnRef(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:border-[#0B444C] focus:outline-none text-slate-900 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUpiDepositModalOpen(false)}
                  className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDepositingUpi}
                  className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95"
                >
                  <Check className="w-4 h-4" />
                  <span>{isDepositingUpi ? 'Processing...' : `Confirm ₹${depositAmountInput || metrics.cashToDeposit || 0} Deposit`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#142534]/95 backdrop-blur-md border-t border-slate-800 px-4 py-2.5 flex items-center justify-around text-[10px] font-bold text-slate-400 shadow-2xl">
        <button
          type="button"
          onClick={() => setActiveTab('active')}
          className={`flex flex-col items-center gap-1 transition relative cursor-pointer ${
            activeTab === 'active' ? 'text-[#F39800] font-black' : 'hover:text-white'
          }`}
        >
          <Package className="w-5 h-5" />
          <span>Active</span>
          {deliveryTasks.length > 0 && (
            <span className="absolute -top-1 -right-1.5 bg-[#F39800] text-slate-950 font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
              {deliveryTasks.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('completed')}
          className={`flex flex-col items-center gap-1 transition cursor-pointer ${
            activeTab === 'completed' ? 'text-[#F39800] font-black' : 'hover:text-white'
          }`}
        >
          <CheckCircle2 className="w-5 h-5" />
          <span>Delivered</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cod')}
          className={`flex flex-col items-center gap-1 transition relative cursor-pointer ${
            activeTab === 'cod' ? 'text-[#F39800] font-black' : 'hover:text-white'
          }`}
        >
          <DollarSign className="w-5 h-5" />
          <span>COD</span>
          {metrics.cashToDeposit > 0 && (
            <span className="absolute -top-1 -right-2 bg-emerald-400 text-slate-950 font-black text-[8px] px-1 rounded-full">
              ₹{metrics.cashToDeposit}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center gap-1 transition hover:text-white cursor-pointer"
        >
          <Menu className="w-5 h-5" />
          <span>Menu</span>
        </button>
      </nav>

    </div>
  );
}

