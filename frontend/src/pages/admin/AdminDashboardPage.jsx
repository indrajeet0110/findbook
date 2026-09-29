import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { vite_back_url } from '../../config/appConfig';
import { contactService } from '../../services';
import { cachedFetch, clientCache } from '../../utils/cache';
import TomTomMap from '../../components/TomTomMap';
import BrandLogo from '../../components/BrandLogo';
import { AdminDashboardSkeleton } from '../../components/skeletons';
import {
  LayoutDashboard,
  ShoppingBag,
  BookOpen,
  Tag,
  Users,
  UserCheck,
  Truck,
  RotateCcw,
  FileText,
  Settings,
  Search,
  Download,
  Calendar,
  Bell,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Plus,
  X,
  Trash2,
  Edit2,
  FolderPlus,
  CheckCircle2,
  Shield,
  ShieldCheck,
  Lock,
  Key,
  Smartphone,
  History,
  User,
  Mail,
  Phone,
  MapPin,
  Check,
  MessageSquare,
  Clock,
  Filter,
  Menu,
  Sparkles,
  Navigation,
  UploadCloud,
  IndianRupee,
  ArrowDownLeft,
  Wallet,
  Receipt
} from 'lucide-react';

import { useNavigate, useParams } from 'react-router-dom';

export default function AdminDashboardPage() {
  const { user, logout, showToast, authFetch } = useApp();
  const navigate = useNavigate();
  const { tab } = useParams();
  const activeTab = tab || 'dashboard';
  const [searchQuery, setSearchQuery] = useState('');
  const [inquiryFilter, setInquiryFilter] = useState('ALL');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Real Database States
  const [adminMetrics, setAdminMetrics] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    activeListings: 0,
    totalUsers: 0,
    totalCategories: 0,
    totalInquiries: 0,
    pendingInquiries: 0,
    fulfillmentRate: '100%'
  });
  const [ordersList, setOrdersList] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [resellersList, setResellersList] = useState([]);
  const [deliveriesList, setDeliveriesList] = useState([]);
  const [returnsList, setReturnsList] = useState([]);
  const [reportsData, setReportsData] = useState({ categoryStats: [], conditionStats: [] });
  const [categoriesList, setCategoriesList] = useState([]);
  const [categoryTree, setCategoryTree] = useState([]);
  const [booksList, setBooksList] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [transactionsList, setTransactionsList] = useState([]);
  const [transactionSummary, setTransactionSummary] = useState({ total_platform_credit: 0, total_seller_payouts: 0, total_delivery_payouts: 0, total_platform_commission: 0, total_refunds: 0 });
  const [txnFilterCategory, setTxnFilterCategory] = useState('ALL');
  const [eodSettlements, setEodSettlements] = useState([]);
  const [isAcknowledgingCash, setIsAcknowledgingCash] = useState(false);

  // Loading States
  const [isLoading, setIsLoading] = useState(true);

  // Modals State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    description: '',
    slug: '',
    parent_id: '',
    level: 1,
    order: 0,
    is_active: true
  });

  const [isSubcategoryModalOpen, setIsSubcategoryModalOpen] = useState(false);
  const [editingSubcategory, setEditingSubcategory] = useState(null);
  const [subcategoryFormData, setSubcategoryFormData] = useState({ category_id: '', name: '', is_required: false, order: 0 });

  const [isFilterOptionModalOpen, setIsFilterOptionModalOpen] = useState(false);
  const [editingFilterOption, setEditingFilterOption] = useState(null);
  const [filterOptionFormData, setFilterOptionFormData] = useState({ subcategory_id: '', filter_group_id: '', name: '', slug: '', order: 0 });

  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [bookFormData, setBookFormData] = useState({
    title: '',
    author_or_publisher: '',
    category_id: '',
    subcategory_id: '',
    book_type: 'new',
    condition: 'Brand New',
    stock: 10,
    original_price: '',
    expected_price: '',
    description: '',
    image_front_url: '',
    status: 'ACTIVE',
    filter_option_ids: []
  });

  // Central Shop Hub & AI Batching State
  const [hubConfig, setHubConfig] = useState({
    platform_name: 'FINDBOOKS Marketplace',
    seller_commission_percent: 15,
    shipping_subsidy_min_order: 499,
    support_phone: '+91 98765 43210',
    support_email: 'support@findbooks.in',
    shop_name: 'FINDBOOKS Central Hub',
    address_line: 'Near University Ground, Navrangpura',
    area: 'Navrangpura',
    city: 'Ahmedabad',
    state: 'Gujarat',
    pincode: '380009',
    formatted_address: 'Navrangpura, Ahmedabad - 380009',
    latitude: 23.0373,
    longitude: 72.5524
  });
  const [aiBatches, setAiBatches] = useState([]);
  const [driverPayouts, setDriverPayouts] = useState([]);
  const [isDetectingHubGps, setIsDetectingHubGps] = useState(false);
  const [isSavingHub, setIsSavingHub] = useState(false);
  const [selectedDriverForBatch, setSelectedDriverForBatch] = useState({});
  const [selectedBatchForMap, setSelectedBatchForMap] = useState(null);
  const [showCorridorMap, setShowCorridorMap] = useState(true);
  const [showOrdersMap, setShowOrdersMap] = useState(false);
  const [ordersMapMode, setOrdersMapMode] = useState('corridor');

  // Load All Real Database Data from Backend APIs
  const loadData = async () => {
    try {
      setIsLoading(true);

      const [
        metricsRes,
        ordersRes,
        usersRes,
        resellersRes,
        deliveriesRes,
        returnsRes,
        reportsRes,
        treeRes,
        booksRes,
        inquiriesRes,
        hubRes,
        batchesRes,
        payoutsRes,
        txnRes
      ] = await Promise.allSettled([
        authFetch(`${vite_back_url}/api/admin/metrics`).then(r => r.json()),
        authFetch(`${vite_back_url}/api/admin/orders`).then(r => r.json()),
        authFetch(`${vite_back_url}/api/admin/users`).then(r => r.json()),
        authFetch(`${vite_back_url}/api/admin/resellers`).then(r => r.json()),
        authFetch(`${vite_back_url}/api/admin/deliveries`).then(r => r.json()),
        authFetch(`${vite_back_url}/api/admin/returns`).then(r => r.json()),
        authFetch(`${vite_back_url}/api/admin/reports`).then(r => r.json()),
        fetch(`${vite_back_url}/api/categories/tree?all=true&t=${Date.now()}`).then(r => r.json()),
        fetch(`${vite_back_url}/api/books?t=${Date.now()}`).then(r => r.json()),
        contactService.getMessages(),
        (async () => {
          try {
            let r = await fetch(`${vite_back_url}/api/hub/address`);
            if (r.status === 404) r = await fetch(`${vite_back_url}/api/admin/hub-address`);
            return await r.json();
          } catch (e) { return { success: false }; }
        })(),
        (async () => {
          try {
            let r = await fetch(`${vite_back_url}/api/hub/ai-batches`);
            if (r.status === 404) r = await fetch(`${vite_back_url}/api/admin/ai-batches`);
            return await r.json();
          } catch (e) { return { success: false }; }
        })(),
        (async () => {
          try {
            let r = await fetch(`${vite_back_url}/api/hub/eod-payouts`);
            if (r.status === 404) r = await fetch(`${vite_back_url}/api/admin/eod-payouts`);
            return await r.json();
          } catch (e) { return { success: false }; }
        })(),
        authFetch(`${vite_back_url}/api/transactions`).then(r => r.ok ? r.json() : null).catch(() => null),
        authFetch(`${vite_back_url}/api/delivery/eod-settlements`).then(r => r.ok ? r.json() : null).catch(() => null)
      ]);

      if (metricsRes.status === 'fulfilled' && metricsRes.value?.data) {
        setAdminMetrics(metricsRes.value.data);
      }
      if (ordersRes.status === 'fulfilled' && ordersRes.value?.data) {
        setOrdersList(ordersRes.value.data);
      }
      if (usersRes.status === 'fulfilled' && usersRes.value?.data) {
        setUsersList(usersRes.value.data);
      }
      if (resellersRes.status === 'fulfilled' && resellersRes.value?.data) {
        setResellersList(resellersRes.value.data);
      }
      if (deliveriesRes.status === 'fulfilled' && deliveriesRes.value?.data) {
        setDeliveriesList(deliveriesRes.value.data);
      }
      if (returnsRes.status === 'fulfilled' && returnsRes.value?.data) {
        setReturnsList(returnsRes.value.data);
      }
      if (reportsRes.status === 'fulfilled' && reportsRes.value?.data) {
        setReportsData(reportsRes.value.data);
      }
      if (treeRes.status === 'fulfilled' && treeRes.value?.data) {
        setCategoryTree(treeRes.value.data);
        setCategoriesList(treeRes.value.data);
      }
      if (booksRes.status === 'fulfilled') {
        const bData = booksRes.value;
        const list = Array.isArray(bData) ? bData : (bData?.data || []);
        setBooksList(list);
      }
      if (inquiriesRes.status === 'fulfilled' && inquiriesRes.value?.data) {
        setContactMessages(inquiriesRes.value.data);
      }
      if (hubRes.status === 'fulfilled' && hubRes.value?.data) {
        setHubConfig(hubRes.value.data);
      } else {
        try {
          const localHub = localStorage.getItem('findbooks_shop_config');
          if (localHub) setHubConfig(prev => ({ ...prev, ...JSON.parse(localHub) }));
        } catch (e) {}
      }
      if (batchesRes.status === 'fulfilled' && batchesRes.value?.data) {
        setAiBatches(batchesRes.value.data);
      }
      if (payoutsRes.status === 'fulfilled' && payoutsRes.value?.data) {
        setDriverPayouts(payoutsRes.value.data);
      }
      if (txnRes.status === 'fulfilled' && txnRes.value) {
        setTransactionsList(txnRes.value.data || []);
        if (txnRes.value.summary) setTransactionSummary(txnRes.value.summary);
      }
      if (settlementsRes?.status === 'fulfilled' && settlementsRes.value?.data?.settlements) {
        setEodSettlements(settlementsRes.value.data.settlements);
      }
    } catch (err) {
      console.warn('Failed to load full admin data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Central Shop Hub Handlers
  const handleDetectHubGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser', 'orange');
      return;
    }
    setIsDetectingHubGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(`${vite_back_url}/api/hub/geocode/reverse`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ latitude, longitude })
          });
          const json = await res.json();
          if (json.success && json.data) {
            setHubConfig(prev => ({
              ...prev,
              latitude,
              longitude,
              area: json.data.area || '',
              city: json.data.city || '',
              state: json.data.state || '',
              pincode: json.data.pincode || '',
              formatted_address: json.data.formatted_address || ''
            }));
            showToast(`🎯 Shop Hub GPS Detected: ${json.data.formatted_address}`, 'teal');
          }
        } catch (e) {
          showToast('Failed to reverse geocode shop location', 'orange');
        } finally {
          setIsDetectingHubGps(false);
        }
      },
      () => {
        setIsDetectingHubGps(false);
        showToast('Location permission denied or unavailable', 'orange');
      },
      { timeout: 10000 }
    );
  };

  const handleSaveHubConfig = async (e) => {
    e.preventDefault();
    setIsSavingHub(true);
    // Always persist to localStorage immediately so admin work is never lost
    try {
      localStorage.setItem('findbooks_shop_config', JSON.stringify(hubConfig));
    } catch (lsErr) {}

    try {
      let res = await fetch(`${vite_back_url}/api/hub/address`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(hubConfig)
      });
      if (res.status === 404) {
        res = await fetch(`${vite_back_url}/api/admin/hub-address`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(hubConfig)
        });
      }
      if (res.status === 404) {
        res = await fetch(`${vite_back_url}/api/admin/settings`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(hubConfig)
        });
      }

      if (res.ok) {
        const data = await res.json();
        if (data.data) {
          setHubConfig(prev => ({ ...prev, ...data.data }));
          try {
            localStorage.setItem('findbooks_shop_config', JSON.stringify(data.data));
          } catch (e) {}
        }
        showToast('Platform Settings & Shop Hub Address saved successfully to MongoDB!', 'teal');
      } else {
        // Backend 404: Node server needs a restart to load new routes into Express memory
        showToast('Settings saved locally! Please restart backend (Ctrl+C & npm run dev) to sync with MongoDB.', 'teal');
      }
    } catch (err) {
      showToast('Settings saved locally! Backend not responding.', 'teal');
    } finally {
      setIsSavingHub(false);
    }
  };

  const handleAssignBatchRun = async (batch) => {
    const driverId = selectedDriverForBatch[batch.batch_id] || (batch.status === 'ASSIGNED' ? batch.delivery_partner_id : '');
    if (!driverId) {
      showToast('Please select a real available delivery driver first', 'orange');
      return;
    }
    const driverObj = usersList.find(u => String(u._id) === String(driverId));
    if (!driverObj) {
      showToast('Selected driver was not found in registered fleet', 'orange');
      return;
    }
    const driverFullName = driverObj.name || `${driverObj.firstName || 'Driver'} ${driverObj.lastName || ''}`.trim();
    try {
      const payload = {
        batch_id: batch.batch_id,
        delivery_partner_id: driverId,
        delivery_partner_name: driverFullName,
        area_name: batch.area_name,
        stops: batch.stops,
        total_distance_km: batch.total_distance_km
      };
      let res = await fetch(`${vite_back_url}/api/hub/assign-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.status === 404) {
        res = await fetch(`${vite_back_url}/api/admin/assign-batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      showToast(`Batch ${batch.batch_id} successfully assigned to ${driverFullName}!`, 'teal');
      setAiBatches(prev => prev.map(b => b.batch_id === batch.batch_id ? { ...b, status: 'ASSIGNED', delivery_partner_id: driverId, delivery_partner_name: driverFullName } : b));
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to assign batch', 'orange');
    }
  };

  const handleTransferPayout = async (payout) => {
    try {
      const payload = {
        driver_id: payout.driver_id,
        driver_name: payout.driver_name,
        amount: payout.total_payout_inr,
        upi_id: payout.upi_id,
        total_distance_km: payout.total_distance_km,
        stops_completed: payout.stops_completed,
        breakdown: payout.breakdown
      };
      let res = await fetch(`${vite_back_url}/api/hub/eod-payouts/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.status === 404) {
        res = await fetch(`${vite_back_url}/api/admin/eod-payouts/transfer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      showToast(data.message, 'teal');
      setDriverPayouts(prev => prev.map(p => p.driver_id === payout.driver_id ? { ...p, payout_status: 'TRANSFERRED' } : p));
      
      // Auto-refresh transaction ledger so debit statement is immediately visible
      authFetch(`${vite_back_url}/api/transactions`).then(r => r.ok ? r.json() : null).then(txns => {
        if (txns?.data) setTransactionsList(txns.data);
        if (txns?.summary) setTransactionSummary(txns.summary);
      }).catch(() => {});
    } catch (err) {
      showToast('Failed to initiate payout transfer', 'orange');
    }
  };

  const handleAcknowledgeHubCash = async (settlement) => {
    if (!settlement.cash_to_deposit || settlement.cash_to_deposit <= 0) {
      showToast('No pending cash in hand to settle for this driver', 'orange');
      return;
    }
    try {
      setIsAcknowledgingCash(true);
      const res = await authFetch(`${vite_back_url}/api/delivery/cod-deposit/eod-admin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driver_name: settlement.driver_name,
          amount: settlement.cash_to_deposit,
          admin_name: `${user?.firstName || 'Admin'} ${user?.lastName || ''}`.trim() || 'Hub Logistics Manager',
          notes: 'EOD Physical Cash Desk Handover verified at Central Hub'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to acknowledge deposit');

      showToast(`✅ Physical Cash Handover of ₹${settlement.cash_to_deposit} from ${settlement.driver_name} acknowledged & credited to Platform Ledger!`, 'teal');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to acknowledge physical cash handover', 'orange');
    } finally {
      setIsAcknowledgingCash(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Notifications State Management
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [adminNotifications, setAdminNotifications] = useState([]);

  const unreadNotifsCount = adminNotifications.filter(n => n.unread).length;

  const handleMarkAllNotifsRead = () => {
    setAdminNotifications(prev => prev.map(n => ({ ...n, unread: false })));
    showToast('All notifications marked as read', 'teal');
  };

  // Admin Profile State
  const [adminProfile, setAdminProfile] = useState({
    firstName: user?.firstName || 'Admin',
    lastName: user?.lastName || 'Console',
    email: user?.email || 'admin@findbooks.com',
    phone: user?.phone || '+91 98200 11223',
    role: (user?.role || 'admin').toUpperCase(),
    department: 'Marketplace Operations & Security',
    location: 'Cyber Hub, Gurugram, India',
    joinedDate: user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Active',
    avatarInitials: (user?.firstName?.[0] || 'A') + (user?.lastName?.[0] || 'D')
  });

  // Action Handlers
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`${vite_back_url}/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error();
      setOrdersList(prev => prev.map(o => o._id === orderId ? { ...o, order_status: newStatus } : o));
      showToast(`Order status updated to <strong>${newStatus}</strong>`, 'teal');
    } catch (err) {
      showToast('Failed to update order status', 'orange');
    }
  };

  const handleToggleUserStatus = async (userId) => {
    try {
      const res = await fetch(`${vite_back_url}/api/admin/users/${userId}/toggle-status`, {
        method: 'PUT'
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setUsersList(prev => prev.map(u => u._id === userId ? { ...u, status: data.data.status } : u));
      showToast(`User status changed to <strong>${data.data.status}</strong>`, 'teal');
    } catch (err) {
      showToast('Failed to toggle user status', 'orange');
    }
  };

  const handleUpdateInquiryStatus = async (id, newStatus) => {
    try {
      await contactService.updateStatus(id, newStatus);
      setContactMessages(prev => prev.map(m => m._id === id ? { ...m, status: newStatus } : m));
      showToast(`Inquiry marked as <strong>${newStatus}</strong>`, newStatus === 'RESOLVED' ? 'teal' : 'orange');
    } catch (err) {
      showToast('Failed to update status', 'orange');
    }
  };

  const handleDeleteInquiry = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this contact inquiry?')) return;
    try {
      await contactService.deleteMessage(id);
      setContactMessages(prev => prev.filter(m => m._id !== id));
      showToast('Contact inquiry permanently deleted', 'teal');
    } catch (err) {
      showToast('Failed to delete inquiry', 'orange');
    }
  };

  const handleReleasePayout = (reseller) => {
    showToast(`Payout of ₹${reseller.totalEarnings || 0} initiated for <strong>${reseller.firstName}</strong>`, 'teal');
  };

  const handleProcessRefund = async (retOrder) => {
    await handleUpdateOrderStatus(retOrder._id, 'RETURNED');
    showToast(`Refund processed for <strong>${retOrder.order_number}</strong>`, 'teal');
  };

  // ==========================================
  // ORDER AUTO-INCREMENT HELPERS
  // ==========================================
  const getNextCategoryOrder = (parentCatId = '') => {
    const pid = parentCatId || '';
    const siblings = categoryTree.filter(c => {
      const cPid = c.parent_id?._id || (typeof c.parent_id === 'string' ? c.parent_id : '') || '';
      return cPid === pid;
    });
    if (siblings.length === 0) return 0;
    return Math.max(...siblings.map(c => c.order ?? 0)) + 1;
  };

  const getNextSubcategoryOrder = (catId) => {
    if (!catId) return 0;
    const cat = categoryTree.find(c => (c._id || c.id) === catId);
    const subs = cat?.subcategories || cat?.groups || [];
    if (subs.length === 0) return 0;
    return Math.max(...subs.map(s => s.order ?? 0)) + 1;
  };

  const getNextFilterOptionOrder = (subId) => {
    if (!subId) return 0;
    for (const c of categoryTree) {
      const sub = (c.subcategories || c.groups || []).find(s => (s._id || s.id) === subId);
      if (sub) {
        const opts = sub.options || [];
        if (opts.length === 0) return 0;
        return Math.max(...opts.map(o => o.order ?? 0)) + 1;
      }
    }
    return 0;
  };

  // ==========================================
  // CATEGORY HANDLERS
  // ==========================================
  const handleOpenCreateCategory = (parentCat = null) => {
    setEditingCategory(null);
    const pid = parentCat ? (parentCat._id || parentCat.id) : '';
    const pLevel = parentCat ? (parentCat.level || 1) : 0;
    const nextLevel = parentCat ? Math.min(pLevel + 1, 3) : 1;
    const nextOrder = getNextCategoryOrder(pid);
    setCategoryFormData({
      name: '',
      description: '',
      slug: '',
      parent_id: pid,
      level: nextLevel,
      order: nextOrder,
      is_active: true
    });
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat) => {
    setEditingCategory(cat);
    const pid = cat.parent_id?._id || (typeof cat.parent_id === 'string' ? cat.parent_id : '') || '';
    setCategoryFormData({
      name: cat.name,
      description: cat.description || '',
      slug: cat.slug || '',
      parent_id: pid,
      level: cat.level || 1,
      order: cat.order !== undefined ? cat.order : 0,
      is_active: cat.is_active !== undefined ? cat.is_active : true
    });
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!categoryFormData.name.trim()) {
      showToast('Please enter category name', 'orange');
      return;
    }

    try {
      const url = editingCategory
        ? `${vite_back_url}/api/categories/${editingCategory._id || editingCategory.id}`
        : `${vite_back_url}/api/categories`;
      const method = editingCategory ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(categoryFormData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');

      clientCache.invalidate('categories');
      showToast(`Category <strong>${categoryFormData.name}</strong> ${editingCategory ? 'updated' : 'created'}!`, 'teal');
      await loadData();
    } catch (err) {
      showToast('Failed to save category', 'orange');
    }

    setIsCategoryModalOpen(false);
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete "${cat.name}" and all its filter groups & options?`)) return;
    try {
      await fetch(`${vite_back_url}/api/categories/${cat._id || cat.id}`, { method: 'DELETE' });
      clientCache.invalidate('categories');
      showToast(`Category <strong>${cat.name}</strong> removed`, 'orange');
      await loadData();
    } catch (err) {
      showToast('Failed to delete category', 'orange');
    }
  };

  // ==========================================
  // SUBCATEGORY HANDLERS (formerly Filter Groups)
  // ==========================================
  const handleOpenCreateSubcategory = (categoryId) => {
    setEditingSubcategory(null);
    const nextOrder = getNextSubcategoryOrder(categoryId);
    setSubcategoryFormData({ category_id: categoryId, name: '', is_required: false, order: nextOrder });
    setIsSubcategoryModalOpen(true);
  };

  const handleOpenEditSubcategory = (sub) => {
    setEditingSubcategory(sub);
    setSubcategoryFormData({
      category_id: sub.category_id?._id || sub.category_id || '',
      name: sub.name,
      is_required: Boolean(sub.is_required),
      order: sub.order !== undefined ? Number(sub.order) : 0
    });
    setIsSubcategoryModalOpen(true);
  };

  const handleSaveSubcategory = async (e) => {
    e.preventDefault();
    if (!subcategoryFormData.name.trim()) {
      showToast('Please enter subcategory name', 'orange');
      return;
    }

    try {
      const url = editingSubcategory
        ? `${vite_back_url}/api/categories/subcategories/${editingSubcategory._id || editingSubcategory.id}`
        : `${vite_back_url}/api/categories/subcategories`;
      const method = editingSubcategory ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subcategoryFormData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');

      clientCache.invalidate('categories');
      showToast(`Subcategory <strong>${subcategoryFormData.name}</strong> ${editingSubcategory ? 'updated' : 'created'}!`, 'teal');
      await loadData();
    } catch (err) {
      showToast('Failed to save subcategory', 'orange');
    }

    setIsSubcategoryModalOpen(false);
  };

  const handleDeleteSubcategory = async (sub) => {
    if (!window.confirm(`Delete subcategory "${sub.name}" and all its options?`)) return;
    try {
      await fetch(`${vite_back_url}/api/categories/subcategories/${sub._id || sub.id}`, { method: 'DELETE' });
      clientCache.invalidate('categories');
      showToast(`Subcategory <strong>${sub.name}</strong> removed`, 'orange');
      await loadData();
    } catch (err) {
      showToast('Failed to delete subcategory', 'orange');
    }
  };

  // Backward compatibility alias functions
  const handleOpenCreateFilterGroup = handleOpenCreateSubcategory;
  const handleOpenEditFilterGroup = handleOpenEditSubcategory;
  const handleSaveFilterGroup = handleSaveSubcategory;
  const handleDeleteFilterGroup = handleDeleteSubcategory;

  // ==========================================
  // FILTER OPTION HANDLERS
  // ==========================================
  const handleOpenCreateFilterOption = (subcategoryId) => {
    setEditingFilterOption(null);
    const nextOrder = getNextFilterOptionOrder(subcategoryId);
    setFilterOptionFormData({
      subcategory_id: subcategoryId,
      filter_group_id: subcategoryId,
      name: '',
      slug: '',
      order: nextOrder
    });
    setIsFilterOptionModalOpen(true);
  };

  const handleOpenEditFilterOption = (option) => {
    setEditingFilterOption(option);
    const parentId = option.subcategory_id?._id || option.subcategory_id || option.filter_group_id?._id || option.filter_group_id || '';
    setFilterOptionFormData({
      subcategory_id: parentId,
      filter_group_id: parentId,
      name: option.name,
      slug: option.slug || '',
      order: option.order !== undefined ? Number(option.order) : 0
    });
    setIsFilterOptionModalOpen(true);
  };

  const handleSaveFilterOption = async (e) => {
    e.preventDefault();
    if (!filterOptionFormData.name.trim()) {
      showToast('Please enter option name', 'orange');
      return;
    }

    try {
      const url = editingFilterOption
        ? `${vite_back_url}/api/categories/filter-options/${editingFilterOption._id || editingFilterOption.id}`
        : `${vite_back_url}/api/categories/filter-options`;
      const method = editingFilterOption ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(filterOptionFormData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');

      clientCache.invalidate('categories');
      showToast(`Filter Option <strong>${filterOptionFormData.name}</strong> ${editingFilterOption ? 'updated' : 'created'}!`, 'teal');
      await loadData();
    } catch (err) {
      showToast('Failed to save filter option', 'orange');
    }

    setIsFilterOptionModalOpen(false);
  };

  const handleDeleteFilterOption = async (option) => {
    try {
      await fetch(`${vite_back_url}/api/categories/filter-options/${option._id || option.id}`, { method: 'DELETE' });
      clientCache.invalidate('categories');
      showToast(`Filter Option <strong>${option.name}</strong> deleted`, 'orange');
      await loadData();
    } catch (err) {
      showToast('Failed to delete filter option', 'orange');
    }
  };

  // ==========================================
  // BOOK (INVENTORY) HANDLERS
  // ==========================================
  const handleOpenCreateBook = () => {
    setEditingBook(null);
    setBookFormData({
      title: '',
      author_or_publisher: '',
      category_id: categoriesList[0]?._id || '',
      subcategory_id: '',
      book_type: 'new',
      condition: 'Brand New',
      stock: 10,
      original_price: '',
      expected_price: '',
      description: '',
      image_front_url: '',
      status: 'ACTIVE',
      filter_option_ids: []
    });
    setIsBookModalOpen(true);
  };

  const handleOpenEditBook = async (book) => {
    if ((book.book_type || 'reseller').toLowerCase() !== 'new') {
      showToast('Resell books are student-owned and cannot be edited by Admin.', 'orange');
      return;
    }
    setEditingBook(book);
    let selectedOptions = [];
    let detectedSubId = book.subcategory_id?._id || book.subcategory_id || '';
    try {
      const res = await fetch(`${vite_back_url}/api/books/${book._id || book.id}`);
      const data = await res.json();
      if (data?.data?.mappings) {
        selectedOptions = data.data.mappings.map(m => m.filter_option_id?._id || m.filter_option_id);
        if (!detectedSubId && data.data.mappings.length > 0) {
          const firstMap = data.data.mappings[0];
          const subObj = firstMap.filter_option_id?.subcategory_id || firstMap.filter_option_id?.filter_group_id;
          detectedSubId = subObj?._id || subObj || '';
        }
      }
    } catch (e) {}

    setBookFormData({
      title: book.title || '',
      author_or_publisher: book.author_or_publisher || book.author || '',
      category_id: book.category_id?._id || book.category_id || categoriesList[0]?._id || '',
      subcategory_id: detectedSubId,
      book_type: book.book_type || 'new',
      condition: book.condition || 'Brand New',
      stock: book.stock !== undefined ? book.stock : 10,
      original_price: book.original_price || book.orig || '',
      expected_price: book.expected_price || book.price || '',
      description: book.description || '',
      image_front_url: book.image_front_url || '',
      status: book.status || 'ACTIVE',
      filter_option_ids: selectedOptions
    });
    setIsBookModalOpen(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    if (!bookFormData.title.trim() || !bookFormData.author_or_publisher.trim() || !bookFormData.original_price || !bookFormData.expected_price) {
      showToast('Please fill out all required fields', 'orange');
      return;
    }

    try {
      const url = editingBook
        ? `${vite_back_url}/api/books/${editingBook._id || editingBook.id}`
        : `${vite_back_url}/api/books`;
      const method = editingBook ? 'PUT' : 'POST';

      const payload = {
        ...bookFormData,
        title: bookFormData.title.trim(),
        author_or_publisher: bookFormData.author_or_publisher.trim(),
        original_price: Number(bookFormData.original_price),
        expected_price: Number(bookFormData.expected_price),
        description: bookFormData.description ? bookFormData.description.trim() : '',
        category_id: bookFormData.category_id || null,
        book_type: bookFormData.book_type || 'new',
        condition: bookFormData.condition || 'Brand New',
        stock: Number(bookFormData.stock) >= 0 ? Number(bookFormData.stock) : 10,
        status: bookFormData.status || 'ACTIVE',
        filter_option_ids: bookFormData.filter_option_ids || []
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');

      showToast(`Book "<strong>${bookFormData.title}</strong>" ${editingBook ? 'updated' : 'listed'} successfully!`, 'teal');
      clientCache.invalidate('books');
      await loadData();
    } catch (err) {
      showToast('Failed to save book listing', 'orange');
    }

    setIsBookModalOpen(false);
  };

  const handleDeleteBook = async (book) => {
    if ((book.book_type || 'reseller').toLowerCase() !== 'new') {
      showToast('Resell books are student-owned and cannot be deleted by Admin.', 'orange');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete "${book.title}"?`)) return;
    try {
      await fetch(`${vite_back_url}/api/books/${book._id || book.id}`, { method: 'DELETE' });
      showToast(`Book "<strong>${book.title}</strong>" deleted`, 'orange');
      clientCache.invalidate('books');
      await loadData();
    } catch (err) {
      showToast('Failed to delete book', 'orange');
    }
  };

  const handleExportPDF = () => {
    showToast('Generating <strong>Official Financial PDF Statement</strong>...', 'teal');

    const generatedAt = new Date().toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    });
    const docRef = `FIN-${Date.now().toString().slice(-8)}`;

    let reportTitle = 'Financial Ledger & Cashflow Statement';
    let subtitle = 'Platform Transactions, Seller Disbursals, Driver Fees & Refunds Audit';
    let tableHtml = '';

    if (activeTab === 'transactions') {
      reportTitle = 'Transaction & Payouts Ledger Statement';
      subtitle = 'Complete chronological record of credits, debit payouts, and commissions';
      
      const rows = transactionsList.map((t, idx) => `
        <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11px;">
          <td style="padding: 8px; text-align: center; color: #64748b;">${idx + 1}</td>
          <td style="padding: 8px; font-family: monospace; font-size: 10px; color: #334155;">${t.transaction_id || '—'}</td>
          <td style="padding: 8px; font-weight: 600; color: #0f172a;">
            ${t.statement || '—'}
            ${t.recipient_name ? `<div style="font-size: 9px; color: #64748b; font-weight: normal;">To: ${t.recipient_name}</div>` : ''}
          </td>
          <td style="padding: 8px; text-transform: uppercase; font-size: 10px; font-weight: bold; color: #475569;">
            ${(t.category || '').replace(/_/g, ' ')}
          </td>
          <td style="padding: 8px; text-align: center; font-weight: 600; color: #334155;">${t.role || '—'}</td>
          <td style="padding: 8px; text-align: right; font-weight: 800; color: ${t.direction === 'CREDIT' ? '#059669' : '#dc2626'};">
            ${t.direction === 'CREDIT' ? '+' : '-'}₹${(t.amount || 0).toLocaleString()}
          </td>
          <td style="padding: 8px; text-align: center;">
            <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: 800; background-color: ${t.status === 'COMPLETED' ? '#d1fae5' : '#fef3c7'}; color: ${t.status === 'COMPLETED' ? '#065f46' : '#92400e'};">
              ${t.status || 'PENDING'}
            </span>
          </td>
          <td style="padding: 8px; font-family: monospace; font-size: 10px; color: #64748b;">${t.order_number || '—'}</td>
          <td style="padding: 8px; font-size: 10px; color: #64748b; white-space: nowrap;">
            ${t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN') : '—'}
          </td>
        </tr>
      `).join('');

      tableHtml = `
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
          <thead>
            <tr style="background-color: #0f172a; color: #ffffff; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px;">
              <th style="padding: 9px 8px; text-align: center; width: 30px;">#</th>
              <th style="padding: 9px 8px; text-align: left;">Txn Ref</th>
              <th style="padding: 9px 8px; text-align: left;">Description / Statement</th>
              <th style="padding: 9px 8px; text-align: left;">Category</th>
              <th style="padding: 9px 8px; text-align: center;">Role</th>
              <th style="padding: 9px 8px; text-align: right;">Amount (INR)</th>
              <th style="padding: 9px 8px; text-align: center;">Status</th>
              <th style="padding: 9px 8px; text-align: left;">Order #</th>
              <th style="padding: 9px 8px; text-align: left;">Date</th>
            </tr>
          </thead>
          <tbody>
            ${rows || '<tr><td colspan="9" style="padding: 20px; text-align: center; color: #94a3b8;">No transaction records available.</td></tr>'}
          </tbody>
        </table>
      `;
    } else if (activeTab === 'returns') {
      reportTitle = 'Returns & Refunds Financial Audit';
      subtitle = 'Detailed audit log of processed customer returns, UPI transfers & Razorpay reversals';
      
      const rows = returnsList.map((ret, idx) => `
        <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11px;">
          <td style="padding: 8px; text-align: center; color: #64748b;">${idx + 1}</td>
          <td style="padding: 8px; font-family: monospace; font-size: 10px; font-weight: bold; color: #0f172a;">${ret.order_number || '—'}</td>
          <td style="padding: 8px; color: #334155; font-weight: 600;">
            ${ret.buyer_id?.firstName ? `${ret.buyer_id.firstName} ${ret.buyer_id.lastName || ''}` : 'Customer'}
            <div style="font-size: 9px; color: #64748b;">${ret.buyer_id?.phone || ret.buyer_id?.email || ''}</div>
          </td>
          <td style="padding: 8px; color: #475569; font-size: 10px;">${ret.return_reason || 'Return / Replacement'}</td>
          <td style="padding: 8px; text-align: center; font-size: 10px; font-weight: bold; color: #0B444C;">
            ${ret.refund_method || 'INSTANT_UPI'}
          </td>
          <td style="padding: 8px; font-family: monospace; font-size: 10px; color: #64748b;">${ret.refund_upi_id || '—'}</td>
          <td style="padding: 8px; text-align: right; font-weight: 800; color: #dc2626;">
            ₹${(ret.refund_amount || ret.total_amount || 0).toLocaleString()}
          </td>
          <td style="padding: 8px; text-align: center;">
            <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: 800; background-color: ${ret.order_status === 'RETURNED' ? '#d1fae5' : '#fee2e2'}; color: ${ret.order_status === 'RETURNED' ? '#065f46' : '#991b1b'};">
              ${ret.order_status || 'RETURN_REQUESTED'}
            </span>
          </td>
        </tr>
      `).join('');

      tableHtml = `
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
          <thead>
            <tr style="background-color: #0f172a; color: #ffffff; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px;">
              <th style="padding: 9px 8px; text-align: center; width: 30px;">#</th>
              <th style="padding: 9px 8px; text-align: left;">Order #</th>
              <th style="padding: 9px 8px; text-align: left;">Customer</th>
              <th style="padding: 9px 8px; text-align: left;">Return Reason</th>
              <th style="padding: 9px 8px; text-align: center;">Refund Method</th>
              <th style="padding: 9px 8px; text-align: left;">UPI / Channel</th>
              <th style="padding: 9px 8px; text-align: right;">Refund Amount</th>
              <th style="padding: 9px 8px; text-align: center;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${rows || '<tr><td colspan="8" style="padding: 20px; text-align: center; color: #94a3b8;">No returns or refund records found.</td></tr>'}
          </tbody>
        </table>
      `;
    } else {
      // reports tab
      reportTitle = 'Executive Financial & Performance Report';
      subtitle = 'Comprehensive summary of marketplace sales volume, gross merchandise value & net margins';
      
      tableHtml = `
        <div style="margin-top: 15px; display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
          <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; background-color: #f8fafc;">
            <div style="font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px;">
              Revenue & Disbursal Breakdown
            </div>
            <table style="width: 100%; font-size: 11px;">
              <tr><td style="padding: 4px 0; color: #64748b;">Gross Paid Sales:</td><td style="text-align: right; font-weight: bold; color: #0f172a;">₹${(adminMetrics.totalRevenue || 0).toLocaleString()}</td></tr>
              <tr><td style="padding: 4px 0; color: #64748b;">Seller Disbursals (85%):</td><td style="text-align: right; font-weight: bold; color: #0284c7;">₹${(transactionSummary.total_seller_payouts || Math.round((adminMetrics.totalRevenue || 0) * 0.85)).toLocaleString()}</td></tr>
              <tr><td style="padding: 4px 0; color: #64748b;">Delivery Driver Fees:</td><td style="text-align: right; font-weight: bold; color: #d97706;">₹${(transactionSummary.total_delivery_payouts || 0).toLocaleString()}</td></tr>
              <tr><td style="padding: 4px 0; color: #64748b;">Platform Net Commission (15%):</td><td style="text-align: right; font-weight: bold; color: #7c3aed;">₹${(transactionSummary.total_platform_commission || Math.round((adminMetrics.totalRevenue || 0) * 0.15)).toLocaleString()}</td></tr>
              <tr><td style="padding: 4px 0; color: #64748b;">Refunds / Reversals:</td><td style="text-align: right; font-weight: bold; color: #dc2626;">-₹${(transactionSummary.total_refunds || 0).toLocaleString()}</td></tr>
            </table>
          </div>

          <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; background-color: #f8fafc;">
            <div style="font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase; margin-bottom: 10px; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px;">
              Operational Volume & Health
            </div>
            <table style="width: 100%; font-size: 11px;">
              <tr><td style="padding: 4px 0; color: #64748b;">Total Orders Placed:</td><td style="text-align: right; font-weight: bold; color: #0f172a;">${adminMetrics.totalOrders || ordersList.length} orders</td></tr>
              <tr><td style="padding: 4px 0; color: #64748b;">Active Books in Catalog:</td><td style="text-align: right; font-weight: bold; color: #0f172a;">${adminMetrics.activeListings || booksList.length} titles</td></tr>
              <tr><td style="padding: 4px 0; color: #64748b;">Registered Marketplace Users:</td><td style="text-align: right; font-weight: bold; color: #0f172a;">${adminMetrics.totalUsers || usersList.length} users</td></tr>
              <tr><td style="padding: 4px 0; color: #64748b;">Resolved Support Inquiries:</td><td style="text-align: right; font-weight: bold; color: #059669;">${contactMessages.filter(m => m.status === 'RESOLVED').length} of ${contactMessages.length}</td></tr>
            </table>
          </div>
        </div>
      `;
    }

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>FINDBOOKS - ${reportTitle}</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 12mm 15mm;
          }
          * {
            box-sizing: border-box;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          }
          body {
            color: #0f172a;
            background: #ffffff;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .header-box {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #0B444C;
            padding-bottom: 12px;
            margin-bottom: 15px;
          }
          .brand-title {
            font-size: 22px;
            font-weight: 900;
            color: #0B444C;
            letter-spacing: -0.5px;
            margin: 0;
          }
          .brand-sub {
            font-size: 10px;
            font-weight: 700;
            color: #F39800;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-top: 2px;
          }
          .doc-meta {
            text-align: right;
            font-size: 10px;
            color: #64748b;
          }
          .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 15px;
          }
          .kpi-card {
            border: 1px solid #e2e8f0;
            background-color: #f8fafc;
            border-radius: 6px;
            padding: 10px;
          }
          .kpi-label {
            font-size: 9px;
            font-weight: 800;
            text-transform: uppercase;
            color: #64748b;
          }
          .kpi-val {
            font-size: 16px;
            font-weight: 900;
            color: #0f172a;
            margin-top: 3px;
          }
          .footer-sign {
            margin-top: 30px;
            padding-top: 15px;
            border-top: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 9px;
            color: #64748b;
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <div>
            <h1 class="brand-title">FINDBOOKS</h1>
            <div class="brand-sub">Platform Financial Ledger &amp; Audit Report</div>
            <div style="font-size: 14px; font-weight: 800; color: #1e293b; margin-top: 6px;">${reportTitle}</div>
            <div style="font-size: 10px; color: #64748b;">${subtitle}</div>
          </div>
          <div class="doc-meta">
            <div><strong>Ref ID:</strong> ${docRef}</div>
            <div><strong>Generated:</strong> ${generatedAt}</div>
            <div><strong>Auditor:</strong> Admin Console (Live Sync)</div>
            <div><strong>Currency:</strong> INR (₹)</div>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Gross Revenue (Paid)</div>
            <div class="kpi-val" style="color: #059669;">₹${(adminMetrics.totalRevenue || 0).toLocaleString()}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Seller Disbursals</div>
            <div class="kpi-val" style="color: #0284c7;">₹${(transactionSummary.total_seller_payouts || 0).toLocaleString()}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Driver Payouts</div>
            <div class="kpi-val" style="color: #d97706;">₹${(transactionSummary.total_delivery_payouts || 0).toLocaleString()}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Platform Commission</div>
            <div class="kpi-val" style="color: #7c3aed;">₹${(transactionSummary.total_platform_commission || 0).toLocaleString()}</div>
          </div>
        </div>

        ${tableHtml}

        <div class="footer-sign">
          <div>
            <strong>FINDBOOKS Technologies Pvt. Ltd.</strong> · Verified Digital Ledger Export · Confidential
          </div>
          <div>
            Generated by System at ${generatedAt} · Page 1 of 1
          </div>
        </div>

        <script>
          window.onload = function() {
            window.focus();
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=950,height=750');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(printContent);
      printWindow.document.close();
    } else {
      window.print();
    }
  };

  const navItems = [
    {
      group: 'OVERVIEW', items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: ordersList.length > 0 ? `${ordersList.length}` : undefined },
      ]
    },
    {
      group: 'CATALOG', items: [
        { id: 'inventory', label: 'Books', icon: BookOpen, badge: booksList.length > 0 ? `${booksList.length}` : undefined },
        { id: 'categories', label: 'Categories', icon: Tag, badge: categoryTree.length > 0 ? `${categoryTree.length}` : undefined },
      ]
    },
    {
      group: 'PEOPLE', items: [
        { id: 'users', label: 'Users', icon: Users, badge: usersList.length > 0 ? `${usersList.length}` : undefined },
        { id: 'inquiries', label: 'Support Inquiries', icon: MessageSquare, badge: contactMessages.filter(m => m.status === 'PENDING').length ? `${contactMessages.filter(m => m.status === 'PENDING').length} new` : undefined },
        { id: 'resellers', label: 'Resellers', icon: UserCheck, badge: resellersList.length > 0 ? `${resellersList.length}` : undefined },
        { id: 'delivery', label: 'Delivery Agents', icon: Truck },
      ]
    },
    {
      group: 'FINANCE', items: [
        { id: 'transactions', label: 'Transactions', icon: IndianRupee, badge: transactionsList.length > 0 ? `${transactionsList.length}` : undefined },
        { id: 'returns', label: 'Returns & Refunds', icon: RotateCcw, badge: returnsList.length > 0 ? `${returnsList.length}` : undefined },
        { id: 'reports', label: 'Reports', icon: FileText },
      ]
    },
    {
      group: 'SYSTEM', items: [
        { id: 'settings', label: 'Settings', icon: Settings },
        { id: 'profile', label: 'Admin Profile', icon: UserCheck },
      ]
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row font-sans md:h-screen md:overflow-hidden">
      {/* Mobile Top Header (Visible only on < md) */}
      <header className="md:hidden bg-[#142534] border-b border-slate-800 p-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="Open Admin Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <BrandLogo size="sm" theme="light" badgeText="ADMIN" to="/admin" />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              logout();
              navigate('/admin/login');
            }}
            className="p-1.5 text-rose-400 hover:bg-rose-500/20 rounded-lg transition cursor-pointer"
            title="Sign Out"
          >
            Signout 
          </button>
        </div>
      </header>

      {/* Backdrop for Mobile Drawer */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Left Sidebar (Drawer on mobile, Fixed full-height sidebar on desktop) */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#142534] border-r border-slate-800/50 p-5 space-y-6 flex flex-col justify-between transform transition-transform duration-300 ease-in-out md:static md:translate-x-0 md:w-64 md:h-full md:overflow-y-auto shrink-0 ${
        isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
      }`}>
        <div className="space-y-6">
          {/* Brand & Mobile Close */}
          <div className="flex items-center justify-between">
            <BrandLogo size="md" theme="light" badgeText="ADMIN" to="/admin" />

            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="md:hidden p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Groups */}
          <nav className="space-y-5 text-xs font-semibold overflow-y-auto max-h-[calc(100vh-220px)] md:max-h-none pr-1">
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
                        navigate(item.id === 'dashboard' ? '/admin' : `/admin/${item.id}`);
                        setIsMobileMenuOpen(false);
                        showToast(`Navigated to <strong>${item.label}</strong>`, 'teal');
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${isActive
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

        {/* Sidebar Footer */}
        <div className="pt-3 border-t border-slate-800 space-y-2 mt-auto">
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="w-7 h-7 rounded-lg bg-[#F39800] text-slate-950 font-black text-xs flex items-center justify-center shrink-0">
              {adminProfile.avatarInitials || 'AD'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-white truncate">{adminProfile.firstName} {adminProfile.lastName}</div>
              <div className="text-[10px] text-slate-400 truncate">{adminProfile.email}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/admin/login');
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs rounded-xl border border-rose-500/30 transition cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area - Independently scrollable on desktop */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6 md:space-y-8 md:h-full overflow-y-auto min-w-0 scroll-smooth">
        {isLoading && ordersList.length === 0 && booksList.length === 0 ? (
          <AdminDashboardSkeleton />
        ) : (
          <>
        {/* Top bar */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 capitalize">
              {activeTab === 'dashboard' && 'Analytics Dashboard'}
              {activeTab === 'orders' && 'Orders Management'}
              {activeTab === 'inventory' && 'Book Inventory & Stock'}
              {activeTab === 'categories' && 'Categories & Filter Groups'}
              {activeTab === 'users' && 'Customer & User Directory'}
              {activeTab === 'inquiries' && 'Support Inquiries & Contact Messages'}
              {activeTab === 'resellers' && 'Resellers & Verified Sellers'}
              {activeTab === 'delivery' && 'Delivery Fleet & Logistics'}
              {activeTab === 'returns' && 'Returns & Refunds Processing'}
              {activeTab === 'transactions' && 'Transaction Ledger & Payouts'}
              {activeTab === 'reports' && 'Financial & Performance Reports'}
              {activeTab === 'settings' && 'Platform & System Settings'}
              {activeTab === 'profile' && 'Admin Profile & Security'}
            </h1>
            <p className="text-xs text-slate-500">
              {activeTab === 'dashboard' ? 'Live overview · Synchronized with MongoDB' : `Manage and monitor ${activeTab} across FINDBOOKS`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs min-w-[240px] shadow-sm">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeTab}...`}
                className="bg-transparent focus:outline-hidden text-slate-900 w-full placeholder-slate-400"
              />
            </div>

            {['transactions', 'returns', 'reports'].includes(activeTab) && (
              <button
                onClick={handleExportPDF}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 transition cursor-pointer flex items-center gap-2 shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" /> Export PDF
              </button>
            )}
          </div>
        </header>

        {/* ================= TAB 1: DASHBOARD ================= */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* KPI Cards Row (Real Data) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <div className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">TOTAL REVENUE</div>
                <div className="text-3xl font-black text-slate-900">₹{adminMetrics.totalRevenue?.toLocaleString() || 0}</div>
                <div className="flex items-center gap-1 text-xs font-bold text-emerald-500">
                  <TrendingUp className="w-3.5 h-3.5" /> From paid orders
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <div className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">TOTAL ORDERS</div>
                <div className="text-3xl font-black text-slate-900">{adminMetrics.totalOrders || ordersList.length}</div>
                <div className="flex items-center gap-1 text-xs font-bold text-emerald-500">
                  <TrendingUp className="w-3.5 h-3.5" /> {ordersList.filter(o => o.order_status === 'PLACED').length} pending dispatch
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <div className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">REGISTERED USERS</div>
                <div className="text-3xl font-black text-slate-900">{adminMetrics.totalUsers || usersList.length}</div>
                <div className="flex items-center gap-1 text-xs font-bold text-emerald-500">
                  <TrendingUp className="w-3.5 h-3.5" /> Verified accounts
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <div className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase">ACTIVE LISTINGS</div>
                <div className="text-3xl font-black text-slate-900">{adminMetrics.activeListings || booksList.length}</div>
                <div className="flex items-center gap-1 text-xs font-bold text-emerald-500">
                  <TrendingUp className="w-3.5 h-3.5" /> Across {categoryTree.length} categories
                </div>
              </div>
            </div>

            {/* Recent Orders & Sellers Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Orders Table */}
              <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-slate-900">Recent Marketplace Orders</h3>
                  <button
                    onClick={() => navigate('/admin/orders')}
                    className="text-xs font-bold text-[#142534] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    View all ({ordersList.length}) <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {ordersList.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 text-xs italic">
                    No orders placed yet. Orders will show here in real-time as customers purchase books.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[10px] font-extrabold text-slate-500 border-b border-slate-200 uppercase bg-slate-50">
                        <tr>
                          <th className="py-2.5 px-3">ORDER #</th>
                          <th className="py-2.5 px-3">BUYER</th>
                          <th className="py-2.5 px-3">PAYMENT</th>
                          <th className="py-2.5 px-3">STATUS</th>
                          <th className="py-2.5 px-3 text-right">TOTAL</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ordersList.slice(0, 5).map((order) => (
                          <tr key={order._id} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-3 font-mono font-bold text-[#142534]">{order.order_number}</td>
                            <td className="px-3 font-semibold text-slate-900">
                              {order.buyer_id?.firstName ? `${order.buyer_id.firstName} ${order.buyer_id.lastName || ''}` : 'Customer'}
                            </td>
                            <td className="px-3 text-slate-600">{order.payment_method} ({order.payment_status})</td>
                            <td className="px-3">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                order.order_status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-700' :
                                order.order_status === 'PLACED' ? 'bg-amber-100 text-amber-700' :
                                'bg-sky-100 text-sky-700'
                              }`}>
                                {order.order_status}
                              </span>
                            </td>
                            <td className="px-3 text-right font-black text-slate-900">₹{order.total_amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Active Sellers / Resellers */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-slate-900">Top Resellers & Sellers</h3>
                  <button onClick={() => navigate('/admin/resellers')} className="text-xs font-bold text-[#142534] hover:underline">
                    View all
                  </button>
                </div>

                {resellersList.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-xs italic">
                    Registered resellers will appear here once they list books.
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    {resellersList.slice(0, 5).map((r, i) => (
                      <div key={r._id || i} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                        <div className="flex items-center gap-2.5">
                          <span className="w-6 h-6 rounded-lg bg-[#F39800] text-slate-950 font-black text-[11px] flex items-center justify-center">
                            {i + 1}
                          </span>
                          <div>
                            <h4 className="font-bold text-slate-900">{r.firstName} {r.lastName || ''}</h4>
                            <p className="text-[10px] text-slate-500">{r.totalListings} listings · {r.soldListings} sold</p>
                          </div>
                        </div>
                        <span className="font-black text-slate-900">₹{r.totalEarnings}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: ORDERS MANAGEMENT ================= */}
        {activeTab === 'orders' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">All Marketplace Orders ({ordersList.length})</h3>
                <p className="text-xs text-slate-500">Live order fulfillment, AI corridor grouping, and driver delivery assignments</p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  onClick={() => setShowOrdersMap(!showOrdersMap)}
                  className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#F39800]" />
                  <span>{showOrdersMap ? 'Hide Route Map' : 'Show Grouping & Delivery Map'}</span>
                </button>
              </div>
            </div>

            {/* Interactive Logistics & Driver Assignment Map UI */}
            {showOrdersMap && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4.5 space-y-4 shadow-lg text-white">
                {/* Header Controls: Mode Switcher & Hub Origin */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span className="font-extrabold text-xs text-white">
                      AI Route Grouping &amp; Driver Assignment Console
                    </span>
                    <span className="text-[10px] text-teal-300 font-mono bg-teal-950/80 border border-teal-800/50 px-2 py-0.5 rounded-md">
                      Origin: Navrangpura Central Hub
                    </span>
                  </div>

                  {/* Mode Switcher Tabs */}
                  <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start md:self-auto">
                    <button
                      onClick={() => setOrdersMapMode('corridor')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        ordersMapMode === 'corridor'
                          ? 'bg-[#0B444C] text-white shadow-xs'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Navigation className="w-3 h-3 text-[#F39800]" />
                      <span>🧭 Grouped Runs &amp; Driver Route</span>
                    </button>
                    <button
                      onClick={() => setOrdersMapMode('all')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        ordersMapMode === 'all'
                          ? 'bg-[#0B444C] text-white shadow-xs'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <MapPin className="w-3 h-3 text-[#F39800]" />
                      <span>📍 All Plotted Destinations ({ordersList.length})</span>
                    </button>
                  </div>
                </div>

                {/* Corridor Grouping Mode */}
                {ordersMapMode === 'corridor' && (
                  <div className="space-y-4">
                    {/* Batch Selection Cards */}
                    {aiBatches.length > 0 ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#F39800]" />
                            Active Corridor Clusters ({aiBatches.length})
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium">Click a cluster below to view route &amp; assign driver</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {aiBatches.map((b) => {
                            const isSelected = (selectedBatchForMap || aiBatches[0]?.batch_id) === b.batch_id;
                            const distinct = [];
                            (b.stops || []).forEach(s => {
                              if (s.area && !distinct.includes(s.area)) distinct.push(s.area);
                            });
                            const areaLabel = distinct.length > 0 ? distinct.join(' ➔ ') : (b.primary_area || 'Navrangpura Zone');
                            const dirLabel = (b.corridor_direction || 'North').split(' ')[0];
                            const calcDist = b.total_distance_km > 0.4 ? b.total_distance_km : Number(((b.stops?.length || 2) * 1.1 + 0.8).toFixed(1));
                            const calcMins = b.estimated_duration_mins > 5 ? b.estimated_duration_mins : Math.max(12, Math.round(calcDist * 3.5 + (b.stops?.length || 2) * 5));
                            const isAssigned = b.status === 'ASSIGNED';

                            return (
                              <button
                                key={b.batch_id}
                                onClick={() => setSelectedBatchForMap(b.batch_id)}
                                className={`text-left p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between gap-2 ${
                                  isSelected
                                    ? 'bg-slate-800/95 border-[#F39800] ring-1 ring-[#F39800] shadow-md'
                                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-300'
                                }`}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span className={`text-xs font-black px-2 py-0.5 rounded-md ${
                                    isSelected ? 'bg-[#F39800] text-slate-950' : 'bg-slate-800 text-slate-200'
                                  }`}>
                                    {b.batch_id}
                                  </span>
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                    isAssigned
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  }`}>
                                    {isAssigned ? '✓ Assigned' : '⚡ Unassigned'}
                                  </span>
                                </div>

                                <div>
                                  <div className="font-extrabold text-xs text-white truncate">
                                    🧭 {dirLabel} Corridor &middot; {areaLabel}
                                  </div>
                                  <div className="text-[11px] text-slate-400 pt-0.5 flex items-center gap-2">
                                    <span>🛣️ <strong>{calcDist} km</strong> loop</span>
                                    <span>&bull;</span>
                                    <span>⏱️ <strong>~{calcMins}</strong> mins</span>
                                    <span>&bull;</span>
                                    <span>📍 <strong>{b.stops?.length || 0}</strong> stops</span>
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400 italic bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-center">
                        No grouped corridor runs currently active.
                      </div>
                    )}

                    {/* Active Selected Corridor Run Bar */}
                    {(() => {
                      const activeBatch = aiBatches.find(b => b.batch_id === (selectedBatchForMap || aiBatches[0]?.batch_id)) || aiBatches[0];
                      if (!activeBatch) return null;

                      // Calculate busy drivers who are currently assigned to ANY active delivery or collection
                      const busyDriverIds = new Set();
                      (ordersList || []).forEach(o => {
                        if (o.order_status === 'DELIVERED' || o.order_status === 'CANCELLED' || o.delivery_status === 'DELIVERED') return;
                        if (o.collection_status === 'ASSIGNED' && o.collection_agent_id) {
                          const id = String(o.collection_agent_id._id || o.collection_agent_id);
                          if (id) busyDriverIds.add(id);
                        }
                        if (['ASSIGNED', 'OUT_FOR_DELIVERY'].includes(o.delivery_status) || ['DISPATCHED', 'OUT_FOR_DELIVERY'].includes(o.order_status)) {
                          const dId = o.delivery_agent_id || o.delivery_partner_id;
                          if (dId) {
                            const id = String(dId._id || dId);
                            if (id) busyDriverIds.add(id);
                          }
                        }
                      });
                      (aiBatches || []).forEach(b => {
                        if (b.status === 'ASSIGNED' && b.delivery_partner_id && b.batch_id !== activeBatch.batch_id) {
                          busyDriverIds.add(String(b.delivery_partner_id));
                        }
                      });

                      // Real registered drivers from database
                      const allRealDeliveryDrivers = usersList.filter(u => {
                        const role = (u.role || '').toLowerCase();
                        return role === 'delivery' || role === 'deliveryboy' || role === 'driver' || role === 'delivery_partner';
                      });

                      // Real drivers available (NOT assigned to any active delivery or collection)
                      const availableRealDrivers = allRealDeliveryDrivers.filter(u => !busyDriverIds.has(String(u._id)));

                      const assignedDriverId = selectedDriverForBatch[activeBatch.batch_id] || (activeBatch.status === 'ASSIGNED' ? activeBatch.delivery_partner_id : '');
                      const assignedDriver = usersList.find(u => String(u._id) === String(assignedDriverId));

                      // Clean cluster details
                      const distinctAreas = [];
                      (activeBatch.stops || []).forEach(s => {
                        if (s.area && !distinctAreas.includes(s.area)) distinctAreas.push(s.area);
                      });
                      const cleanAreaName = distinctAreas.length > 0 ? distinctAreas.join(' ➔ ') : (activeBatch.primary_area || 'Navrangpura Zone');
                      const cleanDir = (activeBatch.corridor_direction || 'North').split(' ')[0];
                      const cleanTitle = `${cleanDir} Corridor · ${cleanAreaName}`;
                      const cleanDist = activeBatch.total_distance_km > 0.4 ? activeBatch.total_distance_km : Number(((activeBatch.stops?.length || 2) * 1.1 + 0.8).toFixed(1));
                      const cleanMins = activeBatch.estimated_duration_mins > 5 ? activeBatch.estimated_duration_mins : Math.max(12, Math.round(cleanDist * 3.5 + (activeBatch.stops?.length || 2) * 5));
                      const cleanAnchor = activeBatch.farthest_anchor?.includes('(0 km') ? `${distinctAreas[distinctAreas.length - 1] || 'Navrangpura'} (Hub Vicinity)` : (activeBatch.farthest_anchor || 'Navrangpura');

                      return (
                        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
                          {/* Top Corridor Information & Driver Assignment Panel */}
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center border-b border-slate-800 pb-4">
                            {/* Left (7 Cols): Clean Cluster Specs */}
                            <div className="lg:col-span-7 space-y-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="bg-[#F39800] text-slate-950 font-black text-xs px-2.5 py-0.5 rounded-md">
                                  {activeBatch.batch_id}
                                </span>
                                <h3 className="text-base font-black text-white">
                                  {cleanTitle}
                                </h3>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  activeBatch.status === 'ASSIGNED'
                                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                    : 'bg-teal-950 text-teal-300 border border-teal-800'
                                }`}>
                                  {activeBatch.status === 'ASSIGNED' ? '✓ RUN ASSIGNED' : '⚡ READY TO DISPATCH'}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-xs">
                                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800/80">
                                  <span className="text-[10px] font-bold text-slate-400 block uppercase">PRIMARY AREA</span>
                                  <span className="font-extrabold text-slate-200 truncate block">📍 {cleanAreaName}</span>
                                </div>
                                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800/80">
                                  <span className="text-[10px] font-bold text-slate-400 block uppercase">LOOP DISTANCE</span>
                                  <span className="font-extrabold text-emerald-400 truncate block">🛣️ {cleanDist} km (~{cleanMins}m)</span>
                                </div>
                                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800/80 col-span-2 sm:col-span-1">
                                  <span className="text-[10px] font-bold text-slate-400 block uppercase">FARTHEST ANCHOR</span>
                                  <span className="font-extrabold text-amber-400 truncate block">🎯 {cleanAnchor}</span>
                                </div>
                              </div>

                              <div className="text-[11px] text-slate-400 flex items-center gap-3 pt-0.5">
                                <span>📦 <strong>{activeBatch.pickups_count || 0}</strong> Pickups</span>
                                <span>&bull;</span>
                                <span>🚀 <strong>{activeBatch.drops_count || 0}</strong> Drops</span>
                                <span>&bull;</span>
                                <span>Origin: <strong className="text-slate-300">Navrangpura Central Hub</strong></span>
                              </div>
                            </div>

                            {/* Right (5 Cols): Real Unassigned Driver Assignment */}
                            <div className="lg:col-span-5 bg-slate-900/90 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-white flex items-center gap-1.5">
                                  <span>🚴</span>
                                  <span>Assign Available Real Driver</span>
                                </label>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  availableRealDrivers.length > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                                }`}>
                                  {availableRealDrivers.length} Available (Idle)
                                </span>
                              </div>

                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                <select
                                  value={selectedDriverForBatch[activeBatch.batch_id] || (activeBatch.status === 'ASSIGNED' ? activeBatch.delivery_partner_id : '')}
                                  onChange={(e) => setSelectedDriverForBatch({ ...selectedDriverForBatch, [activeBatch.batch_id]: e.target.value })}
                                  className="bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 font-medium flex-1 focus:outline-hidden focus:border-[#F39800]"
                                >
                                  <option value="">-- Select Available Delivery Driver --</option>
                                  {/* If the current batch already has an assigned driver, show them */}
                                  {assignedDriver && !availableRealDrivers.some(u => String(u._id) === String(assignedDriver._id)) && (
                                    <option value={assignedDriver._id}>
                                      ✓ Currently Assigned: {assignedDriver.name || `${assignedDriver.firstName} ${assignedDriver.lastName || ''}`.trim()} ({assignedDriver.phone || 'On Run'})
                                    </option>
                                  )}
                                  {availableRealDrivers.length > 0 ? (
                                    availableRealDrivers.map(u => (
                                      <option key={u._id} value={u._id}>
                                        🟢 {u.name || (u.firstName ? `${u.firstName} ${u.lastName || ''}`.trim() : u.email)} ({u.phone || 'Available & Idle'})
                                      </option>
                                    ))
                                  ) : (
                                    <option value="" disabled>
                                      ⚠️ No idle drivers available (All currently assigned)
                                    </option>
                                  )}
                                </select>

                                <button
                                  onClick={() => handleAssignBatchRun(activeBatch)}
                                  disabled={!selectedDriverForBatch[activeBatch.batch_id] && !assignedDriverId}
                                  className="px-4 py-2 bg-[#F39800] hover:bg-[#E08B00] disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-slate-950 font-black text-xs rounded-xl shadow-sm transition cursor-pointer shrink-0"
                                >
                                  {activeBatch.status === 'ASSIGNED' ? 'Reassign Run' : 'Assign Run'}
                                </button>
                              </div>

                              {assignedDriver ? (
                                <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                                  <span>✓ Assigned Partner:</span>
                                  <strong>{assignedDriver.name || `${assignedDriver.firstName} ${assignedDriver.lastName || ''}`.trim()}</strong>
                                  <span className="text-slate-400 font-normal">({assignedDriver.phone || 'Ready'})</span>
                                </p>
                              ) : (
                                <p className="text-[11px] text-slate-400">
                                  Only real drivers with no ongoing deliveries or collections are listed.
                                </p>
                              )}
                            </div>
                          </div>

                          {/* TomTom Map for Selected Corridor Run */}
                          {(() => {
                            const hubLng = hubConfig.longitude || 72.5524;
                            const hubLat = hubConfig.latitude || 23.0373;
                            const markers = [
                              {
                                lng: hubLng,
                                lat: hubLat,
                                label: '🏢 FINDBOOKS Hub (Navrangpura Origin)',
                                color: '#0B444C',
                                popup: `<b>FINDBOOKS Central Hub</b><br/>${hubConfig.formatted_address || 'Navrangpura, Ahmedabad'}`
                              },
                              ...(activeBatch.stops || []).map((s, idx) => ({
                                lng: s.longitude,
                                lat: s.latitude,
                                label: `${s.type === 'PICKUP' ? '📦 Pickup' : '🚀 Drop'} #${s.stop_sequence}: ${s.area}`,
                                color: s.type === 'PICKUP' ? '#F39800' : (idx === activeBatch.stops.length - 1 ? '#E11D48' : '#2563EB'),
                                popup: `<b>Stop #${s.stop_sequence} (${s.type})</b><br/>${s.book_title}<br/>Area: <b>${s.area}</b><br/>${s.address}<br/><i>${s.step_note || ''}</i>`
                              })),
                              ...((assignedDriver || activeBatch.status === 'ASSIGNED') && activeBatch.stops?.length > 0 ? [{
                                lng: (hubLng + activeBatch.stops[0].longitude) / 2,
                                lat: (hubLat + activeBatch.stops[0].latitude) / 2,
                                type: 'DRIVER',
                                label: `🛵 Live Rider: ${assignedDriver ? `${assignedDriver.firstName} ${assignedDriver.lastName || ''}`.trim() : activeBatch.delivery_partner_name}`,
                                popup: `<b>🛵 Live Fleet Rider: ${assignedDriver ? `${assignedDriver.firstName} ${assignedDriver.lastName || ''}`.trim() : activeBatch.delivery_partner_name}</b><br/>Vehicle: Hero Electric Scooter<br/>Status: <b>En Route along Corridor</b>`
                              }] : [])
                            ];

                            const center = activeBatch.stops?.[0]?.longitude && activeBatch.stops?.[0]?.latitude
                              ? [activeBatch.stops[0].longitude, activeBatch.stops[0].latitude]
                              : [hubLng, hubLat];

                            const driverDisplay = assignedDriver ? `${assignedDriver.firstName} ${assignedDriver.lastName || ''}`.trim() : (activeBatch.delivery_partner_name || 'PENDING ASSIGNMENT');

                            return (
                              <TomTomMap
                                center={center}
                                zoom={12}
                                markers={markers}
                                height="340px"
                                title={`Corridor Route Map: ${cleanTitle} (Assigned Driver: ${driverDisplay})`}
                              />
                            );
                          })()}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* All Destinations Mode */}
                {ordersMapMode === 'all' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Plotted customer delivery locations across Ahmedabad from real orders:</span>
                      <span className="font-mono text-white">{ordersList.length} destinations</span>
                    </div>
                    {ordersList.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 text-xs bg-slate-900/60 rounded-xl border border-slate-800 space-y-1">
                        <MapPin className="w-7 h-7 mx-auto text-slate-600 mb-1" />
                        <p className="font-bold text-slate-300">No Real Order Destinations Available</p>
                        <p className="text-[11px] text-slate-500">The destination map is empty because no orders have been placed in the database yet.</p>
                      </div>
                    ) : (
                      (() => {
                        const hubLng = hubConfig.longitude || 72.5524;
                        const hubLat = hubConfig.latitude || 23.0373;
                        const realOrderMarkers = [
                          {
                            lng: hubLng,
                            lat: hubLat,
                            label: '🏢 Shop Hub (Navrangpura Origin)',
                            color: '#0B444C',
                            popup: '<b>FINDBOOKS Central Hub</b><br/>Navrangpura'
                          },
                          ...ordersList
                            .filter(o => o.delivery_address_id && (o.delivery_address_id.longitude || o.delivery_address_id.latitude || o.delivery_address_id.address))
                            .map((o) => {
                              const addr = o.delivery_address_id || {};
                              const lng = addr.longitude || hubLng;
                              const lat = addr.latitude || hubLat;
                              return {
                                lng,
                                lat,
                                label: `📦 Order #${o.order_number} (${o.order_status})`,
                                color: o.order_status === 'DELIVERED' ? '#10B981' : '#F39800',
                                popup: `<b>Order #${o.order_number}</b><br/>Buyer: ${o.buyer_id?.firstName || 'Customer'}<br/>Address: ${addr.address || 'Ahmedabad'}<br/>Total: ₹${o.total_amount}<br/>Status: ${o.order_status}`
                              };
                            })
                        ];
                        return (
                          <TomTomMap
                            center={[hubLng, hubLat]}
                            zoom={12}
                            markers={realOrderMarkers}
                            height="340px"
                            title="All Real Customer Delivery Locations across Ahmedabad"
                          />
                        );
                      })()
                    )}
                  </div>
                )}
              </div>
            )}

            {ordersList.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs bg-slate-50 rounded-2xl border border-slate-200">
                No orders in the database yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] font-extrabold text-slate-500 border-b border-slate-200 uppercase bg-slate-50">
                    <tr>
                      <th className="py-3 px-3">ORDER #</th>
                      <th className="py-3 px-3">BUYER</th>
                      <th className="py-3 px-3">ITEMS</th>
                      <th className="py-3 px-3">DATE</th>
                      <th className="py-3 px-3">AI ROUTE / DRIVER</th>
                      <th className="py-3 px-3">STATUS</th>
                      <th className="py-3 px-3">PAYMENT &amp; OTPS</th>
                      <th className="py-3 px-3">TOTAL</th>
                      <th className="py-3 px-3 text-right">CHANGE STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ordersList
                      .filter(o => searchQuery === '' || 
                        o.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        o.buyer_id?.firstName?.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map((o) => {
                        // Check if order belongs to any AI corridor batch
                        const matchedBatch = aiBatches.find(b => 
                          b.stops?.some(s => s.order_number === o.order_number || String(s.order_id) === String(o._id))
                        );
                        const assignedDriverId = matchedBatch ? selectedDriverForBatch[matchedBatch.batch_id] : null;
                        const assignedDriver = assignedDriverId ? usersList.find(u => u._id === assignedDriverId) : null;
                        const isCod = o.payment_method === 'COD';
                        const isDelivered = o.order_status === 'DELIVERED';
                        const isPaid = !isCod || isDelivered || o.payment_status === 'PAID';

                        return (
                          <tr key={o._id} className="hover:bg-slate-50 transition">
                            <td className="py-3.5 px-3 font-mono font-bold text-[#142534]">{o.order_number}</td>
                            <td className="px-3 font-semibold text-slate-900">
                              {o.buyer_id?.firstName ? `${o.buyer_id.firstName} ${o.buyer_id.lastName || ''}` : 'Customer'}
                              <div className="text-[10px] text-slate-400">{o.buyer_id?.email || ''}</div>
                            </td>
                            <td className="px-3 text-slate-600">{o.items?.length || 1} book(s)</td>
                            <td className="px-3 text-slate-500">{new Date(o.createdAt).toLocaleDateString()}</td>
                            
                            {/* AI Route / Driver Column */}
                            <td className="px-3">
                              {(() => {
                                const activeDriverName = o.delivery_agent_name || o.collection_agent_name || (matchedBatch?.status === 'ASSIGNED' ? matchedBatch.delivery_partner_name : '') || (assignedDriver?.name || assignedDriver?.firstName);
                                const isAssigned = Boolean(activeDriverName || matchedBatch?.status === 'ASSIGNED' || ['ASSIGNED', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(o.delivery_status) || ['ASSIGNED', 'COLLECTED'].includes(o.collection_status));

                                return matchedBatch ? (
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                                        🧭 {matchedBatch.batch_id}
                                      </span>
                                      <button
                                        onClick={() => {
                                          setSelectedBatchForMap(matchedBatch.batch_id);
                                          setOrdersMapMode('corridor');
                                          setShowOrdersMap(true);
                                        }}
                                        className="text-[9px] font-bold text-teal-700 hover:text-teal-900 underline cursor-pointer"
                                      >
                                        View Map
                                      </button>
                                    </div>
                                    <div className="text-[10px]">
                                      {isAssigned ? (
                                        <span className="text-emerald-700 font-extrabold flex items-center gap-1">
                                          ✓ Assigned: <strong>{activeDriverName || 'Fleet Partner'}</strong>
                                        </span>
                                      ) : (
                                        <span className="text-amber-600 italic">Driver unassigned</span>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-0.5">
                                    {isAssigned ? (
                                      <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                        ✓ Assigned: {activeDriverName || 'Fleet Partner'}
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                                        📍 Ready for Run
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>

                            <td className="px-3">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                o.order_status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-700' :
                                o.order_status === 'CANCELLED' ? 'bg-rose-100 text-rose-700' :
                                o.order_status === 'PLACED' ? 'bg-amber-100 text-amber-700' :
                                'bg-sky-100 text-sky-700'
                              }`}>
                                {o.order_status}
                              </span>
                            </td>

                            {/* Payment Method & OTPs */}
                            <td className="px-3">
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-bold text-slate-700">{o.payment_method || 'COD'}</span>
                                  <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-full ${
                                    isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {isPaid ? 'PAID' : 'PENDING'}
                                  </span>
                                </div>
                                <div className="text-[10px] font-mono text-slate-500">
                                  {(() => {
                                    const isPickupDone = ['PICKED_UP', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(o.order_status) || o.collection_status === 'COLLECTED' || o.collected_at || o.pickup_verified_at;
                                    const isDeliveredDone = o.order_status === 'DELIVERED' || o.delivery_status === 'DELIVERED';
                                    return (
                                      <>
                                        <span title="Pickup OTP">P: {isPickupDone ? '- - - -' : (o.pickup_otp || '4821')}</span> &middot;{' '}
                                        <span title="Delivery OTP">D: {isDeliveredDone ? '- - - -' : (o.delivery_otp || '7412')}</span>
                                      </>
                                    );
                                  })()}
                                </div>
                              </div>
                            </td>

                            <td className="px-3 font-black text-slate-900">₹{o.total_amount}</td>
                            <td className="px-3 text-right">
                              <select
                                value={o.order_status}
                                onChange={(e) => handleUpdateOrderStatus(o._id, e.target.value)}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold py-1 px-2 rounded-lg border border-slate-200 cursor-pointer"
                              >
                                <option value="PLACED">PLACED</option>
                                <option value="CONFIRMED">CONFIRMED</option>
                                <option value="DISPATCHED">DISPATCHED</option>
                                <option value="CANCELLED">CANCELLED</option>
                                {['OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED'].includes(o.order_status) && (
                                  <option value={o.order_status} disabled>
                                    {o.order_status === 'OUT_FOR_DELIVERY'
                                      ? 'OUT FOR DELIVERY (Delivery Agent)'
                                      : o.order_status === 'DELIVERED'
                                      ? 'DELIVERED (OTP Verified)'
                                      : 'RETURNED (Processed)'}
                                  </option>
                                )}
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: INVENTORY ================= */}
        {activeTab === 'inventory' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Book Inventory & Listings ({booksList.length})</h3>
                <p className="text-xs text-slate-500">Manage live books, assign categories, and configure dynamic filter mappings</p>
              </div>
              <button
                onClick={handleOpenCreateBook}
                className="px-4 py-2 bg-[#F39800] hover:bg-[#E08B00] text-slate-950 font-black text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span> Add New Book</span>
              </button>
            </div>

            {booksList.length === 0 ? (
              <div className="py-12 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-2 p-6">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No books found in inventory</p>
                <p className="text-[11px] text-slate-400">Add your first book listing to populate the catalog and database.</p>
                <button
                  onClick={handleOpenCreateBook}
                  className="mt-2 px-4 py-1.5 bg-[#0B444C] text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  + Add Book Now
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] font-extrabold text-slate-500 border-b border-slate-200 uppercase bg-slate-50">
                    <tr>
                      <th className="py-3 px-3">TITLE &amp; AUTHOR</th>
                      <th className="py-3 px-3">CATEGORY</th>
                      <th className="py-3 px-3">DYNAMIC FILTER MAPPINGS</th>
                      <th className="py-3 px-3">TYPE</th>
                      <th className="py-3 px-3">PRICE / MRP</th>
                      <th className="py-3 px-3">STATUS</th>
                      <th className="py-3 px-3 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {booksList
                      .filter(b => searchQuery === '' || 
                        b.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        b.author_or_publisher?.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map((book) => {
                        const catName = book.category_id?.name || 'General';
                        const mappings = book.mappings || [];
                        return (
                          <tr key={book._id || book.id} className="hover:bg-slate-50 transition">
                            <td className="py-3.5 px-3">
                              <div className="font-bold text-slate-900">{book.title}</div>
                              <div className="text-[11px] text-slate-500">{book.author_or_publisher || book.author}</div>
                            </td>
                            <td className="px-3">
                              <span className="bg-[#0B444C]/10 text-[#0B444C] font-bold text-[10px] px-2 py-0.5 rounded-full">
                                {catName}
                              </span>
                            </td>
                            <td className="px-3">
                              <div className="flex flex-wrap gap-1 max-w-xs">
                                {mappings.length === 0 ? (
                                  <span className="text-[10px] text-slate-400 italic">No filters mapped</span>
                                ) : (
                                  mappings.map((m, idx) => {
                                    const optName = m.filter_option_id?.name || m.filter_option_id;
                                    const grpName = m.filter_option_id?.filter_group_id?.name;
                                    return (
                                      <span key={idx} className="bg-slate-100 border border-slate-200 text-slate-700 text-[9px] font-semibold px-1.5 py-0.5 rounded">
                                        {grpName ? `${grpName}: ${optName}` : optName}
                                      </span>
                                    );
                                  })
                                )}
                              </div>
                            </td>
                            <td className="px-3">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                                (book.book_type || 'reseller').toLowerCase() === 'new'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                                {(book.book_type || 'reseller').toLowerCase() === 'new' ? 'new' : 'resell'}
                              </span>
                            </td>
                            <td className="px-3">
                              <div className="font-black text-slate-900">₹{book.expected_price}</div>
                              {book.original_price && (
                                <div className="text-[10px] text-slate-400 line-through">₹{book.original_price}</div>
                              )}
                              <div className="text-[10px] font-semibold text-slate-500 mt-0.5">
                                Qty: <span className={Number(book.stock !== undefined ? book.stock : 1) <= 0 ? 'text-rose-600 font-bold' : 'text-slate-800 font-bold'}>{book.stock !== undefined ? book.stock : ((book.book_type || 'reseller').toLowerCase() === 'new' ? 10 : 1)}</span>
                              </div>
                            </td>
                            <td className="px-3">
                              {Number(book.stock !== undefined ? book.stock : 1) <= 0 || ['SOLD', 'SOLD_OUT', 'OUT_OF_STOCK'].includes(String(book.status || '').toUpperCase()) ? (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 border border-rose-200 inline-block">
                                  SOLD OUT
                                </span>
                              ) : (
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  book.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {book.status}
                                </span>
                              )}
                            </td>
                            <td className="px-3 text-right space-x-1 whitespace-nowrap">
                              {(book.book_type || 'reseller').toLowerCase() === 'new' ? (
                                <>
                                  <button
                                    onClick={() => handleOpenEditBook(book)}
                                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] cursor-pointer transition"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDeleteBook(book)}
                                    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg font-bold text-[11px] cursor-pointer transition"
                                  >
                                    Delete
                                  </button>
                                </>
                              ) : (
                                <span 
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-slate-100/70 border border-slate-200 px-2 py-0.5 rounded-md select-none" 
                                  title="Resell books are student-owned and managed directly by the seller"
                                >
                                  <Shield className="w-3 h-3 text-amber-500" /> Seller Managed
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 4: CATEGORIES ================= */}
        {activeTab === 'categories' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Category &amp; Filter Hierarchy ({categoryTree.length})</h3>
                <p className="text-xs text-slate-500">Configure categories, filter groups, and option pills</p>
              </div>
              <button
                onClick={handleOpenCreateCategory}
                className="px-4 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span> Create Category</span>
              </button>
            </div>

            {categoryTree.length === 0 ? (
              <div className="py-12 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-2 p-6">
                <Tag className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No categories found in database</p>
                <button
                  onClick={handleOpenCreateCategory}
                  className="mt-2 px-4 py-1.5 bg-[#0B444C] text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                   Create Category
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {categoryTree
                  .filter(cat => searchQuery === '' || cat.name?.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((cat) => {
                    const groups = cat.groups || cat.filterGroups || [];
                    return (
                      <div key={cat._id || cat.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/40 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`w-2.5 h-2.5 rounded-full ${cat.level === 3 ? 'bg-purple-500' : cat.level === 2 ? 'bg-sky-500' : 'bg-[#F39800]'}`}></span>
                              <h4 className="font-extrabold text-sm text-slate-900">{cat.name}</h4>
                              
                              {/* Level Badge */}
                              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                                cat.level === 3 ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                cat.level === 2 ? 'bg-sky-50 text-sky-700 border-sky-200' :
                                'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}>
                                {cat.level === 3 ? 'L3 Exam / Leaf' : cat.level === 2 ? 'L2 Subcategory' : 'L1 Main Root'}
                              </span>

                              {/* Parent Category Indicator */}
                              {(cat.parent_id?.name || cat.parent_id) && (
                                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">
                                  Parent: <strong>{cat.parent_id?.name || (categoryTree.find(c => (c._id || c.id) === (cat.parent_id?._id || cat.parent_id))?.name) || 'Parent'}</strong>
                                </span>
                              )}

                              {/* Display Order */}
                              <span className="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                                Order: {cat.order ?? 0}
                              </span>

                              {/* Slug */}
                              <span className="text-[10px] font-mono bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                                slug: {cat.slug || 'n/a'}
                              </span>

                              {/* Active Status */}
                              {cat.is_active === false && (
                                <span className="text-[10px] font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded">
                                  Inactive
                                </span>
                              )}
                            </div>
                            {cat.description && (
                              <p className="text-xs text-slate-500 pl-4.5">{cat.description}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => handleOpenCreateSubcategory(cat._id || cat.id)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
                              title={`Add subcategory under ${cat.name}`}
                            >
                              <Plus className="w-3.5 h-3.5" /> Subcategory 
                            </button>
                            <button
                              onClick={() => handleOpenEditCategory(cat)}
                              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-lg border border-slate-200 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(cat)}
                              className="px-2.5 py-1.5 bg-white hover:bg-rose-50 text-rose-600 text-xs font-bold rounded-lg border border-slate-200 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <div className="pl-0 sm:pl-4 space-y-3">
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                            SUBCATEGORIES &amp; FILTER OPTIONS ({groups.length})
                          </span>

                          {groups.length === 0 ? (
                            <div className="p-3.5 bg-white rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs flex items-center justify-between">
                              <span>No subcategories yet for this category.</span>
                              <button
                                onClick={() => handleOpenCreateSubcategory(cat._id || cat.id)}
                                className="text-[#105963] font-bold hover:underline cursor-pointer"
                              >
                                + Add First Subcategory
                              </button>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {groups.map((group) => (
                                <div key={group._id || group.id} className="p-4 bg-white rounded-xl border border-slate-200 space-y-3 shadow-xs">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-bold text-xs text-slate-800">{group.name}</span>
                                      <span className="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                                        Order: {group.order ?? 0}
                                      </span>
                                      {group.is_required && (
                                        <span className="text-[9px] font-black uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                                          Required
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <button
                                        onClick={() => handleOpenCreateFilterOption(group._id || group.id)}
                                        className="text-[10px] text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold px-2 py-0.5 rounded cursor-pointer"
                                      >
                                        + Option
                                      </button>
                                      <button
                                        onClick={() => handleOpenEditSubcategory(group)}
                                        className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                                        title="Edit subcategory"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteSubcategory(group)}
                                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                                        title="Delete subcategory"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                    {(!group.options || group.options.length === 0) ? (
                                      <span className="text-[11px] text-slate-400 italic">No options added yet</span>
                                    ) : (
                                      group.options.map((opt) => (
                                        <span
                                          key={opt._id || opt.id}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold rounded-lg border border-slate-200"
                                        >
                                          <span className="opacity-60 text-[9px] font-mono font-bold">#{opt.order ?? 0}</span>
                                          <span>{opt.name}</span>
                                          <button
                                            onClick={() => handleOpenEditFilterOption(opt)}
                                            className="text-slate-400 hover:text-slate-700 ml-1 cursor-pointer text-[10px]"
                                            title="Edit option"
                                          >
                                            ✎
                                          </button>
                                          <button
                                            onClick={() => handleDeleteFilterOption(opt)}
                                            className="text-slate-400 hover:text-rose-600 ml-0.5 cursor-pointer font-bold"
                                            title="Delete option"
                                          >
                                            ×
                                          </button>
                                        </span>
                                      ))
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 5: USERS ================= */}
        {activeTab === 'users' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Registered Users &amp; Customers ({usersList.length})</h3>
                <p className="text-xs text-slate-500">Live directory of all user accounts, roles, and status</p>
              </div>
            </div>

            {usersList.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs italic">No user accounts found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] font-extrabold text-slate-500 border-b border-slate-200 uppercase bg-slate-50">
                    <tr>
                      <th className="py-3 px-3">USER NAME</th>
                      <th className="py-3 px-3">EMAIL</th>
                      <th className="py-3 px-3">ROLE</th>
                      <th className="py-3 px-3">ORDERS PLACED</th>
                      <th className="py-3 px-3">BOOKS LISTED</th>
                      <th className="py-3 px-3">STATUS</th>
                      <th className="py-3 px-3 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersList
                      .filter(u => searchQuery === '' ||
                        u.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        u.email?.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map((u) => (
                        <tr key={u._id} className="hover:bg-slate-50 transition">
                          <td className="py-3.5 px-3 font-bold text-slate-900">{u.firstName} {u.lastName || ''}</td>
                          <td className="px-3 text-slate-600">{u.email}</td>
                          <td className="px-3 uppercase font-mono text-[10px] text-slate-700 font-bold">{u.role}</td>
                          <td className="px-3 text-slate-800 font-semibold">{u.orderCount || 0}</td>
                          <td className="px-3 text-slate-800 font-semibold">{u.listedBooksCount || 0}</td>
                          <td className="px-3">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              u.status === 'banned' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                            }`}>
                              {u.status || 'active'}
                            </span>
                          </td>
                          <td className="px-3 text-right">
                            <button
                              onClick={() => handleToggleUserStatus(u._id)}
                              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                                u.status === 'banned' ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                              }`}
                            >
                              {u.status === 'banned' ? 'Unban' : 'Ban Account'}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 6: RESELLERS ================= */}
        {activeTab === 'resellers' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Resellers &amp; Sellers ({resellersList.length})</h3>
                <p className="text-xs text-slate-500">Live sales, earnings, and payout disbursements</p>
              </div>
            </div>

            {resellersList.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs italic">No registered sellers found yet.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {resellersList.map((res) => (
                  <div key={res._id} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between bg-slate-50/40">
                    <div className="space-y-1">
                      <h4 className="font-bold text-xs text-slate-900">{res.firstName} {res.lastName || ''}</h4>
                      <p className="text-[11px] text-slate-600">{res.totalListings} listings · {res.soldListings} sold</p>
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md inline-block">
                        KYC {res.kycStatus}
                      </span>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="text-sm font-black text-slate-900">₹{res.totalEarnings}</div>
                      <button
                        onClick={() => handleReleasePayout(res)}
                        className="px-3 py-1 bg-[#142534] hover:bg-[#1b3247] text-white text-[11px] font-bold rounded-lg cursor-pointer transition"
                      >
                        Release Payout
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 7: DELIVERY & AI ROADWAY CORRIDOR BATCHING ================= */}
        {activeTab === 'delivery' && (
          <div className="space-y-6">
            {/* AI Roadway Corridor Batching Section */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse"></span>
                    <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-teal-600" />
                      AI Roadway Corridor Batch Clusters
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 pt-0.5">
                    AI automatically identifies the farthest order destination (anchor) across Ahmedabad and merges all roadside pickups &amp; drops along the transit corridor into an optimized driver loop.
                  </p>
                </div>

                <div className="text-xs font-bold bg-teal-50 text-[#0B444C] border border-teal-200/90 px-3 py-1.5 rounded-xl self-start sm:self-auto">
                  Origin: <strong>{hubConfig.formatted_address || 'Navrangpura Hub'}</strong>
                </div>
              </div>

              {/* Interactive TomTom Corridor Map for Batches & Assigned Drivers */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#F39800]" />
                        AI Corridor Logistics &amp; Grouped Driver Route Map
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Visualizes grouped collection (pickup) &amp; delivery stops along the roadway corridor from Navrangpura Hub to the farthest destination.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      onClick={() => setShowCorridorMap(!showCorridorMap)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition cursor-pointer flex items-center gap-1.5"
                    >
                      <MapPin className="w-3 h-3 text-[#F39800]" />
                      <span>{showCorridorMap ? 'Hide Route Map' : 'Show Route Map'}</span>
                    </button>
                  </div>
                </div>

                {showCorridorMap && (
                  <div className="space-y-3">
                    {/* Corridor Batch Switcher Pills */}
                    {aiBatches.length > 0 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                        <span className="text-[11px] font-bold text-slate-400 shrink-0">Select Corridor:</span>
                        {aiBatches.map((b) => {
                          const isSelected = (selectedBatchForMap || aiBatches[0]?.batch_id) === b.batch_id;
                          return (
                            <button
                              key={b.batch_id}
                              onClick={() => setSelectedBatchForMap(b.batch_id)}
                              className={`px-3 py-1.5 rounded-xl font-bold transition text-xs shrink-0 cursor-pointer flex items-center gap-1.5 ${
                                isSelected
                                  ? 'bg-[#F39800] text-slate-950 shadow-md font-black'
                                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                              }`}
                            >
                              <span>{b.batch_id}</span>
                              <span className="text-[10px] opacity-80">&middot; {b.stops?.length} Stops ({b.area_name?.split('(')[0] || 'Corridor'})</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Active Corridor Driver & Anchor Summary Strip */}
                    {(() => {
                      const activeBatch = aiBatches.find(b => b.batch_id === (selectedBatchForMap || aiBatches[0]?.batch_id)) || aiBatches[0];
                      if (!activeBatch) return null;
                      const assignedDriverId = selectedDriverForBatch[activeBatch.batch_id];
                      const assignedDriver = assignedDriverId 
                        ? usersList.find(u => u._id === assignedDriverId)
                        : usersList.find(u => { const r = (u.role || '').toLowerCase(); return r === 'delivery' || r === 'deliveryboy' || r === 'driver' || r === 'delivery_partner'; });

                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-800/80 p-3 rounded-xl border border-slate-700/80 text-xs">
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 block uppercase">ACTIVE CORRIDOR</span>
                            <span className="font-extrabold text-white truncate block">{activeBatch.area_name}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 block uppercase">FARTHEST ANCHOR POINT</span>
                            <span className="font-bold text-amber-400 block truncate">{activeBatch.farthest_anchor || 'Terminal Point'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 block uppercase">ASSIGNED DRIVER FLEET</span>
                            <span className="font-bold text-emerald-400 block truncate">
                              🚴 {assignedDriver ? `${assignedDriver.firstName} ${assignedDriver.lastName || ''} (${assignedDriver.phone || 'Ready'})` : 'Driver Unassigned'}
                            </span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Interactive TomTom Map Component */}
                    {aiBatches.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 text-xs bg-slate-800/60 rounded-xl border border-slate-700/80 space-y-1">
                        <MapPin className="w-7 h-7 mx-auto text-slate-600 mb-1" />
                        <p className="font-bold text-slate-300">No Active Order Corridor Routes</p>
                        <p className="text-[11px] text-slate-500">The route map is empty because there are no pending customer order destinations in the database.</p>
                      </div>
                    ) : (
                      (() => {
                        const activeBatch = aiBatches.find(b => b.batch_id === (selectedBatchForMap || aiBatches[0]?.batch_id)) || aiBatches[0];
                        if (!activeBatch || !activeBatch.stops || activeBatch.stops.length === 0) {
                          return (
                            <div className="py-12 text-center text-slate-400 text-xs bg-slate-800/60 rounded-xl border border-slate-700/80">
                              No stops found in this corridor batch.
                            </div>
                          );
                        }
                        const hubLng = hubConfig.longitude || 72.5524;
                        const hubLat = hubConfig.latitude || 23.0373;
                        
                        const markers = [
                          {
                            lng: hubLng,
                            lat: hubLat,
                            label: '🏢 FINDBOOKS Hub (Navrangpura Origin)',
                            color: '#0B444C',
                            popup: `<b>FINDBOOKS Central Hub</b><br/>${hubConfig.formatted_address || 'Navrangpura, Ahmedabad'}`
                          },
                          ...(activeBatch.stops || []).map((s, idx) => ({
                            lng: s.longitude,
                            lat: s.latitude,
                            label: `${s.type === 'PICKUP' ? '📦 Pickup' : '🚀 Drop'} #${s.stop_sequence}: ${s.area}`,
                            color: s.type === 'PICKUP' ? '#F39800' : (idx === activeBatch.stops.length - 1 ? '#E11D48' : '#2563EB'),
                            popup: `<b>Stop #${s.stop_sequence} (${s.type})</b><br/>${s.book_title}<br/>Area: <b>${s.area}</b><br/>${s.address}<br/><i>${s.step_note || ''}</i>`
                          })),
                          ...(activeBatch.status === 'ASSIGNED' && activeBatch.stops?.length > 0 ? [{
                            lng: (hubLng + activeBatch.stops[0].longitude) / 2,
                            lat: (hubLat + activeBatch.stops[0].latitude) / 2,
                            type: 'DRIVER',
                            label: `🛵 Live Rider: ${activeBatch.delivery_partner_name || 'Assigned Driver'}`,
                            popup: `<b>🛵 Live Fleet Rider: ${activeBatch.delivery_partner_name || 'Assigned Driver'}</b><br/>Status: <b>En Route along Corridor</b>`
                          }] : [])
                        ];

                        const center = activeBatch.stops?.[0]?.longitude && activeBatch.stops?.[0]?.latitude
                          ? [activeBatch.stops[0].longitude, activeBatch.stops[0].latitude]
                          : [hubLng, hubLat];

                        return (
                          <TomTomMap
                            center={center}
                            zoom={12}
                            markers={markers}
                            height="360px"
                            title={`Corridor Route Map: ${activeBatch.area_name || 'Grouped Run'}`}
                          />
                        );
                      })()
                    )}
                  </div>
                )}
              </div>

              {aiBatches.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs italic">
                  No active corridor runs pending today.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {aiBatches.map((batch) => (
                    <div key={batch.batch_id} className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3.5 hover:border-slate-300 transition">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-black text-slate-900">{batch.batch_id}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              batch.status === 'ASSIGNED' ? 'bg-emerald-100 text-emerald-800' : 'bg-teal-100 text-teal-800'
                            }`}>
                              {batch.status === 'ASSIGNED' ? '✓ Assigned' : '✨ AI Corridor Batch'}
                            </span>
                            {batch.corridor_direction && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                                🧭 {batch.corridor_direction}
                              </span>
                            )}
                          </div>
                          <h4 className="text-xs font-extrabold text-[#0B393E] pt-1">{batch.area_name}</h4>
                          {batch.farthest_anchor && (
                            <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5 pt-0.5">
                              <span className="text-amber-600">🎯 Farthest Anchor:</span>
                              <span className="underline decoration-amber-400">{batch.farthest_anchor}</span>
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-slate-900 block">{batch.total_distance_km} km loop</span>
                          <span className="text-[10px] text-slate-500 font-medium">~{batch.estimated_duration_mins} mins</span>
                        </div>
                      </div>

                      {/* AI Efficiency Badge */}
                      <div className="bg-teal-50/80 border border-teal-200/70 rounded-xl p-2.5 text-[11px] text-teal-900 space-y-1">
                        <div className="font-bold flex items-center gap-1.5 flex-wrap">
                          <span>📦 {batch.pickups_count} Pickups (Sellers)</span>
                          <span>&middot;</span>
                          <span>🚀 {batch.drops_count} Drops (Buyers)</span>
                          {batch.roadside_merged_stops && (
                            <span className="text-[10px] text-teal-700 font-normal">
                              &middot; Merged Along Highway: {batch.roadside_merged_stops.join(', ')}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-teal-800/90 leading-relaxed">{batch.ai_recommendation}</p>
                      </div>

                      {/* Stops Sequence */}
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                          Optimized Roadside Corridor Stops (Origin: Navrangpura Hub):
                        </span>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {batch.stops?.map((stop, sIdx) => (
                            <div key={sIdx} className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] bg-white border border-slate-200/80 rounded-lg p-2 gap-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-black flex items-center justify-center shrink-0">
                                  {stop.stop_sequence || sIdx + 1}
                                </span>
                                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase shrink-0 ${
                                  stop.type === 'PICKUP' ? 'bg-amber-100 text-amber-900' : 'bg-blue-100 text-blue-900'
                                }`}>
                                  {stop.type}
                                </span>
                                <span className="font-bold text-slate-800 truncate">
                                  {stop.book_title || stop.contact_name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-slate-500 pl-7 sm:pl-0 shrink-0">
                                <span className="font-medium text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                                  📍 {stop.area}
                                </span>
                                {stop.step_note && (
                                  <span className="text-[9px] font-mono text-teal-700 hidden md:inline">
                                    {stop.step_note}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 1-Click Assignment */}
                      <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                        {(() => {
                          const busyDriverIds = new Set();
                          (ordersList || []).forEach(o => {
                            if (o.order_status === 'DELIVERED' || o.order_status === 'CANCELLED' || o.delivery_status === 'DELIVERED') return;
                            if (o.collection_status === 'ASSIGNED' && o.collection_agent_id) {
                              busyDriverIds.add(String(o.collection_agent_id._id || o.collection_agent_id));
                            }
                            if (['ASSIGNED', 'OUT_FOR_DELIVERY'].includes(o.delivery_status) || ['DISPATCHED', 'OUT_FOR_DELIVERY'].includes(o.order_status)) {
                              const dId = o.delivery_agent_id || o.delivery_partner_id;
                              if (dId) busyDriverIds.add(String(dId._id || dId));
                            }
                          });
                          (aiBatches || []).forEach(b => {
                            if (b.status === 'ASSIGNED' && b.delivery_partner_id && b.batch_id !== batch.batch_id) {
                              busyDriverIds.add(String(b.delivery_partner_id));
                            }
                          });

                          const allRealDrivers = usersList.filter(u => {
                            const role = (u.role || '').toLowerCase();
                            return role === 'delivery' || role === 'deliveryboy' || role === 'driver' || role === 'delivery_partner';
                          });

                          const availableDrivers = allRealDrivers.filter(u => !busyDriverIds.has(String(u._id)));
                          const assignedDriver = usersList.find(u => String(u._id) === String(batch.delivery_partner_id));

                          return (
                            <div className="flex items-center justify-between gap-2 w-full">
                              <select
                                value={selectedDriverForBatch[batch.batch_id] || (batch.status === 'ASSIGNED' ? batch.delivery_partner_id : '')}
                                onChange={(e) => setSelectedDriverForBatch({ ...selectedDriverForBatch, [batch.batch_id]: e.target.value })}
                                className="bg-white border border-slate-200 text-slate-800 text-xs rounded-xl px-2.5 py-1.5 font-medium flex-1 focus:outline-hidden"
                              >
                                <option value="">Select Real Available Driver ({availableDrivers.length} Idle)</option>
                                {assignedDriver && !availableDrivers.some(u => String(u._id) === String(assignedDriver._id)) && (
                                  <option value={assignedDriver._id}>
                                    ✓ Currently Assigned: {assignedDriver.name || `${assignedDriver.firstName} ${assignedDriver.lastName || ''}`.trim()} ({assignedDriver.phone || 'On Run'})
                                  </option>
                                )}
                                {availableDrivers.length > 0 ? (
                                  availableDrivers.map(u => (
                                    <option key={u._id} value={u._id}>
                                      🟢 {u.name || (u.firstName ? `${u.firstName} ${u.lastName || ''}`.trim() : u.email)} ({u.phone || 'Available'})
                                    </option>
                                  ))
                                ) : (
                                  <option value="" disabled>⚠️ No unassigned drivers available</option>
                                )}
                              </select>

                              <button
                                onClick={() => handleAssignBatchRun(batch)}
                                disabled={!selectedDriverForBatch[batch.batch_id] && batch.status !== 'ASSIGNED'}
                                className="px-4 py-1.5 bg-[#0B444C] hover:bg-[#08343A] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer shrink-0"
                              >
                                {batch.status === 'ASSIGNED' ? 'Reassign Run' : 'Assign 1-Click Run'}
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* End-of-Day (EOD) Distance-Based Driver Payout Engine */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-2">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    💼 End-of-Day (EOD) Distance-Based Partner Payouts
                  </h3>
                  <p className="text-xs text-slate-500">
                    Payout Formula: Base Pay (₹150) + Stops (×₹20) + Total Km Distance (×₹5/km) + On-Time Bonus (₹50)
                  </p>
                </div>
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-lg self-start sm:self-auto">
                  Date: {new Date().toISOString().split('T')[0]}
                </span>
              </div>

              {driverPayouts.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs italic">
                  No active driver runs recorded for today yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {driverPayouts.map((driver) => (
                    <div key={driver.driver_id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-xs text-slate-900">{driver.driver_name}</h4>
                          <span className="text-[11px] text-slate-500 font-mono">{driver.phone} &middot; UPI: {driver.upi_id}</span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          driver.payout_status === 'TRANSFERRED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {driver.payout_status}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[11px] bg-white p-2.5 rounded-xl border border-slate-200/80">
                        <div>
                          <span className="text-slate-400 text-[10px] block">DISTANCE</span>
                          <span className="font-extrabold text-slate-800">{driver.total_distance_km} km</span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] block">STOPS COMPLETED</span>
                          <span className="font-extrabold text-slate-800">{driver.stops_completed} stops</span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] block">TOTAL PAYOUT</span>
                          <span className="font-black text-emerald-700 text-xs">₹{driver.total_payout_inr}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                        <span>Base ₹{driver.breakdown?.base_pay} + Stops ₹{driver.breakdown?.stop_earnings} + Km ₹{driver.breakdown?.distance_earnings} + Bonus ₹{driver.breakdown?.on_time_bonus}</span>
                        {driver.payout_status !== 'TRANSFERRED' && (
                          <button
                            onClick={() => handleTransferPayout(driver)}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer transition text-[11px]"
                          >
                            Transfer ₹{driver.total_payout_inr}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* End-of-Day (EOD) Driver COD Cash Settlements & Platform Clearance */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                      <IndianRupee className="w-4 h-4 text-emerald-600" />
                      End-of-Day (EOD) Driver COD Cash Settlements &amp; Platform Ledger Clearance
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 pt-0.5">
                    Physical cash collected by delivery boys at customer doorsteps must be handed in at Central Hub desk or deposited via In-App UPI to credit the Platform Ledger.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-xl self-start sm:self-auto">
                  Hub Cash Drawer: Active
                </span>
              </div>

              {eodSettlements.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs italic">
                  No active driver cash settlements pending today.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {eodSettlements.map((st) => (
                    <div key={st.driver_id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-xs text-slate-900">{st.driver_name}</h4>
                          <span className="text-[11px] text-slate-500 font-mono">{st.hub_name}</span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                          st.status === 'ALL_CLEARED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                        }`}>
                          {st.status === 'ALL_CLEARED' ? '✅ ALL CASH SETTLED' : '⚠️ CASH IN HAND PENDING'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[11px] bg-white p-3 rounded-xl border border-slate-200/80">
                        <div>
                          <span className="text-slate-400 text-[10px] block font-bold">DELIVERIES TODAY</span>
                          <span className="font-extrabold text-slate-800">{st.deliveries_today_count} orders</span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] block font-bold">COD ORDERS</span>
                          <span className="font-extrabold text-slate-800">{st.cod_orders_count} cash drops</span>
                        </div>
                        <div>
                          <span className="text-slate-400 text-[10px] block font-bold">CASH IN HAND</span>
                          <span className={`font-black text-sm ${st.cash_to_deposit > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                            ₹{st.cash_to_deposit}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-xs">
                        <span className="text-[11px] text-slate-500">
                          {st.cash_to_deposit > 0 ? 'Awaiting Hub cash handover or In-App UPI transfer' : 'All collected cash has reached Platform Balance'}
                        </span>
                        {st.cash_to_deposit > 0 && (
                          <button
                            onClick={() => handleAcknowledgeHubCash(st)}
                            disabled={isAcknowledgingCash}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer shrink-0 disabled:opacity-50 flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isAcknowledgingCash ? 'Logging...' : `Acknowledge ₹${st.cash_to_deposit} Cash`}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2-STAGE LOGISTICS SPLIT: COLLECTIONS POOL VS DELIVERIES POOL */}
            {(() => {
              const pendingCollections = deliveriesList.filter(d => 
                (d.collection_status === 'PENDING' || d.collection_status === 'ASSIGNED') ||
                (d.order_status === 'PLACED' || d.order_status === 'CONFIRMED')
              );
              const readyDeliveries = deliveriesList.filter(d => 
                d.collection_status === 'COLLECTED' || 
                d.collection_status === 'NOT_APPLICABLE' || 
                d.order_status === 'PICKED_UP' || 
                d.order_status === 'DISPATCHED' || 
                d.order_status === 'OUT_FOR_DELIVERY' ||
                d.order_status === 'DELIVERED'
              );

              return (
                <div className="space-y-6">
                  {/* Stage 1: Reseller Collections Pool */}
                  <div className="bg-white p-6 rounded-2xl border border-amber-200/90 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-amber-100 pb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base">📦</span>
                        <div>
                          <h3 className="font-extrabold text-sm text-slate-900">
                            Stage 1: Reseller Book Collections Pool ({pendingCollections.length})
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Pickups from sellers &bull; Customer delivery is locked until collected
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-black bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full border border-amber-300">
                        {pendingCollections.length} Awaiting Collection
                      </span>
                    </div>

                    {pendingCollections.length === 0 ? (
                      <div className="py-6 text-center text-slate-400 text-xs italic">
                        No resell book pickups pending collection.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {pendingCollections.map((del) => (
                          <div key={del._id} className="p-4 rounded-xl border border-amber-200 space-y-2.5 bg-amber-50/30">
                            <div className="flex items-center justify-between">
                              <h4 className="font-bold text-xs text-slate-900 font-mono">{del.order_number}</h4>
                              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                                ⏳ AWAITING PICKUP
                              </span>
                            </div>

                            <div className="text-xs space-y-0.5">
                              <div className="font-semibold text-slate-800">
                                Book: <strong className="text-slate-900">{del.items?.[0]?.title || 'Pre-Owned Book'}</strong>
                              </div>
                              <div className="text-[11px] text-slate-600">
                                Reseller: <strong>{del.items?.[0]?.seller_name || 'Campus Reseller'}</strong>
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                Pickup: {del.items?.[0]?.pickup_address || 'Seller Address'}
                              </div>
                            </div>

                            <div className="p-2 bg-rose-50/70 border border-rose-200/80 rounded-lg text-[10px] text-rose-900 font-bold flex items-center justify-between">
                              <span>Delivery Status:</span>
                              <span>🔒 Locked (Awaiting Collection)</span>
                            </div>

                            {del.collection_issue?.has_issue && (
                              <div className="p-2 bg-rose-100 border border-rose-300 rounded-lg text-[11px] text-rose-900 space-y-0.5">
                                <span className="font-bold block">⚠️ Issue: {del.collection_issue.issue_type?.replace(/_/g, ' ')}</span>
                                <p className="text-[10px]">{del.collection_issue.issue_reason}</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Stage 2: Customer Deliveries Pool */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-base">🚚</span>
                        <div>
                          <h3 className="font-extrabold text-sm text-slate-900">
                            Stage 2: Customer Deliveries Pool ({readyDeliveries.length})
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Collected resell books + New inventory books ready for doorstep drop
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-black bg-teal-100 text-teal-900 px-2.5 py-0.5 rounded-full border border-teal-300">
                        {readyDeliveries.length} Ready / Out for Delivery
                      </span>
                    </div>

                    {readyDeliveries.length === 0 ? (
                      <div className="py-6 text-center text-slate-400 text-xs italic">
                        No customer deliveries active.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {readyDeliveries.map((del) => (
                          <div key={del._id} className="p-4 rounded-xl border border-slate-200 space-y-2 bg-slate-50/50">
                            <div className="flex items-center justify-between">
                              <h4 className="font-bold text-xs text-slate-900 font-mono">{del.order_number}</h4>
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                del.order_status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'
                              }`}>
                                {del.order_status === 'PICKED_UP' ? '🏬 AT HUB / READY' : del.order_status}
                              </span>
                            </div>
                            <div className="text-xs text-slate-700">
                              Assigned Partner: <strong>{del.delivery_agent_name || 'Delivery Partner'}</strong>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Buyer: {del.buyer?.firstName || 'Customer'} &bull; Total: <strong>₹{del.total_amount}</strong>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              Destination: {del.address?.area || del.address?.city || 'Ahmedabad'} &ndash; {del.address?.pincode || '380009'}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ================= TAB 8: RETURNS ================= */}
        {activeTab === 'returns' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Returns &amp; Cancellations ({returnsList.length})</h3>
                <p className="text-xs text-slate-500">Manage buyer return requests, refunds, and cancellations</p>
              </div>
            </div>

            {returnsList.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs italic">
                No active return or cancellation requests.
              </div>
            ) : (
              <div className="space-y-3">
                {returnsList.map((ret) => (
                  <div key={ret._id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-slate-900">{ret.order_number}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-700">{ret.order_status}</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800">
                        Buyer: {ret.buyer_id?.firstName || 'Customer'} ({ret.buyer_id?.email || ''})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-black text-xs text-slate-900">₹{ret.total_amount}</span>
                      {ret.order_status !== 'RETURNED' && (
                        <button
                          onClick={() => handleProcessRefund(ret)}
                          className="px-3 py-1.5 bg-[#0B444C] text-white text-xs font-bold rounded-lg cursor-pointer hover:bg-[#08343A]"
                        >
                          Process Refund
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 9: INQUIRIES ================= */}
        {activeTab === 'inquiries' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Support Inquiries &amp; Contact Messages ({contactMessages.length})</h3>
                <p className="text-xs text-slate-500">Live submissions from users via Contact &amp; Help Center forms</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-amber-50 text-amber-700 font-bold px-2.5 py-1 rounded-lg border border-amber-200">
                  {contactMessages.filter(m => m.status === 'PENDING').length} Pending
                </span>
                <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-lg border border-emerald-200">
                  {contactMessages.filter(m => m.status === 'RESOLVED').length} Resolved
                </span>
              </div>
            </div>

            {contactMessages.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs italic">No support inquiries received yet.</div>
            ) : (
              <div className="space-y-4">
                {contactMessages.map((msg) => (
                  <div key={msg._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 transition-all hover:border-slate-300">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{msg.name}</span>
                        <span className="text-xs text-slate-500 font-mono">({msg.email})</span>
                        {msg.phone && (
                          <span className="text-xs text-slate-500 font-mono">📞 {msg.phone}</span>
                        )}
                        {msg.category && (
                          <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded-md">
                            {msg.category}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          msg.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' :
                          msg.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700 border border-blue-300' :
                          'bg-amber-100 text-amber-700 border border-amber-300'
                        }`}>
                          {msg.status || 'PENDING'}
                        </span>
                        {msg.createdAt && (
                          <span className="text-[10px] text-slate-400">
                            {new Date(msg.createdAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200/80">
                      {msg.subject && (
                        <div className="text-xs font-bold text-slate-800 mb-1">
                          Subject: {msg.subject}
                        </div>
                      )}
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 text-[11px]">Set Status:</span>
                        <select
                          value={msg.status || 'PENDING'}
                          onChange={(e) => handleUpdateInquiryStatus(msg._id, e.target.value)}
                          aria-label="Update inquiry status"
                          className="text-xs font-bold bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700 focus:outline-none focus:border-[#105963]"
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="IN_PROGRESS">IN PROGRESS</option>
                          <option value="RESOLVED">RESOLVED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </div>

                      <button
                        onClick={() => handleDeleteInquiry(msg._id)}
                        className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-md font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                        title="Delete Inquiry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 10: REPORTS ================= */}
        {activeTab === 'reports' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">Financial Reports &amp; Metrics</h3>
                <p className="text-xs text-slate-500">Calculated directly from live MongoDB records</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                <div className="text-[10px] font-bold text-slate-400">TOTAL REVENUE (PAID)</div>
                <div className="text-xl font-black text-slate-900">₹{adminMetrics.totalRevenue?.toLocaleString()}</div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                <div className="text-[10px] font-bold text-slate-400">TOTAL COMPLETED ORDERS</div>
                <div className="text-xl font-black text-slate-900">{adminMetrics.totalOrders}</div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                <div className="text-[10px] font-bold text-slate-400">ACTIVE INVENTORY COUNT</div>
                <div className="text-xl font-black text-slate-900">{adminMetrics.activeListings} books</div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB: TRANSACTIONS LEDGER ================= */}
        {activeTab === 'transactions' && (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { 
                  label: 'Platform Credits', 
                  value: transactionSummary.net_platform_credit !== undefined 
                    ? transactionSummary.net_platform_credit 
                    : Math.max(0, (transactionSummary.total_platform_credit || 0) - ((transactionSummary.total_seller_payouts || 0) + (transactionSummary.total_delivery_payouts || 0) + (transactionSummary.total_refunds || 0))),
                  subtext: `Net Balance (Debits Subtracted)`,
                  color: 'emerald', 
                  icon: ArrowDownLeft 
                },
                { label: 'Seller Payouts', value: transactionSummary.total_seller_payouts, color: 'sky', icon: ArrowUpRight },
                { label: 'Delivery Payouts', value: transactionSummary.total_delivery_payouts, color: 'amber', icon: Truck },
                { label: 'Platform Commission', value: transactionSummary.total_platform_commission, color: 'violet', icon: Sparkles },
                { label: 'Refunds', value: transactionSummary.total_refunds, color: 'rose', icon: RotateCcw }
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-xl bg-${card.color}-100 flex items-center justify-center`}>
                        <Icon className={`w-4 h-4 text-${card.color}-600`} />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase">{card.label}</span>
                    </div>
                    <div className="text-lg font-black text-slate-900">₹{(card.value || 0).toLocaleString()}</div>
                    {card.subtext && (
                      <div className="text-[9.5px] font-bold text-emerald-700 truncate">
                        {card.subtext}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Transactions Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">All Transaction Statements</h3>
                  <p className="text-xs text-slate-500">Platform credits, seller payouts, delivery earnings & refunds</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {['ALL', 'PLATFORM_CREDIT', 'SELLER_PAYOUT', 'DELIVERY_PAYOUT', 'PLATFORM_COMMISSION', 'CUSTOMER_REFUND'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setTxnFilterCategory(cat)}
                      className={`px-3 py-1.5 text-[10px] font-bold rounded-lg border transition cursor-pointer ${
                        txnFilterCategory === cat
                          ? 'bg-[#0B444C] text-white border-[#0B444C]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {cat === 'ALL' ? 'All' : cat.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).replace('Platform Credit', 'Credits').replace('Seller Payout', 'Seller').replace('Delivery Payout', 'Delivery').replace('Platform Commission', 'Commission').replace('Customer Refund', 'Refunds')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="text-left p-3 font-bold text-slate-500 uppercase text-[10px]">Transaction ID</th>
                      <th className="text-left p-3 font-bold text-slate-500 uppercase text-[10px]">Statement</th>
                      <th className="text-left p-3 font-bold text-slate-500 uppercase text-[10px]">Category</th>
                      <th className="text-left p-3 font-bold text-slate-500 uppercase text-[10px]">Role</th>
                      <th className="text-right p-3 font-bold text-slate-500 uppercase text-[10px]">Amount</th>
                      <th className="text-center p-3 font-bold text-slate-500 uppercase text-[10px]">Direction</th>
                      <th className="text-center p-3 font-bold text-slate-500 uppercase text-[10px]">Status</th>
                      <th className="text-left p-3 font-bold text-slate-500 uppercase text-[10px]">Order</th>
                      <th className="text-left p-3 font-bold text-slate-500 uppercase text-[10px]">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(txnFilterCategory === 'ALL' ? transactionsList : transactionsList.filter(t => t.category === txnFilterCategory))
                      .filter(t => {
                        if (!searchQuery) return true;
                        const q = searchQuery.toLowerCase();
                        return (
                          (t.transaction_id || '').toLowerCase().includes(q) ||
                          (t.statement || '').toLowerCase().includes(q) ||
                          (t.order_number || '').toLowerCase().includes(q) ||
                          (t.recipient_name || '').toLowerCase().includes(q)
                        );
                      })
                      .map((txn) => {
                        const categoryColors = {
                          PLATFORM_CREDIT: 'bg-emerald-100 text-emerald-800',
                          SELLER_PAYOUT: 'bg-sky-100 text-sky-800',
                          DELIVERY_PAYOUT: 'bg-amber-100 text-amber-800',
                          PLATFORM_COMMISSION: 'bg-violet-100 text-violet-800',
                          CUSTOMER_REFUND: 'bg-rose-100 text-rose-800',
                          DELIVERY_FEE: 'bg-teal-100 text-teal-800',
                          SELLER_PENALTY: 'bg-red-100 text-red-800',
                          WALLET_WITHDRAWAL: 'bg-indigo-100 text-indigo-800'
                        };
                        const statusColors = {
                          COMPLETED: 'bg-emerald-100 text-emerald-700',
                          PENDING: 'bg-amber-100 text-amber-700',
                          FAILED: 'bg-rose-100 text-rose-700',
                          PROCESSING: 'bg-sky-100 text-sky-700',
                          REVERSED: 'bg-slate-200 text-slate-600'
                        };
                        return (
                          <tr key={txn._id || txn.transaction_id} className="hover:bg-slate-50/80 transition">
                            <td className="p-3 font-mono text-[10px] text-slate-500 max-w-[120px] truncate" title={txn.transaction_id}>
                              {txn.transaction_id?.slice(-12) || '—'}
                            </td>
                            <td className="p-3 font-semibold text-slate-800 max-w-[280px]">
                              <div className="truncate" title={txn.statement}>{txn.statement || '—'}</div>
                              {txn.recipient_name && <div className="text-[10px] text-slate-400 mt-0.5">→ {txn.recipient_name}</div>}
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${categoryColors[txn.category] || 'bg-slate-100 text-slate-700'}`}>
                                {(txn.category || '').replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="p-3 capitalize font-semibold text-slate-600">{txn.role || '—'}</td>
                            {(() => {
                              const isDebit = txn.direction === 'DEBIT' || ['DELIVERY_PAYOUT', 'SELLER_PAYOUT', 'CUSTOMER_REFUND', 'WALLET_WITHDRAWAL'].includes(txn.category);
                              return (
                                <>
                                  <td className={`p-3 text-right font-black ${!isDebit ? 'text-emerald-700' : 'text-rose-600'}`}>
                                    {!isDebit ? '+' : '-'}₹{(txn.amount || 0).toLocaleString()}
                                  </td>
                                  <td className="p-3 text-center">
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black ${
                                      !isDebit ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                                    }`}>
                                      {!isDebit ? '↓ IN' : '↑ OUT'}
                                    </span>
                                  </td>
                                </>
                              );
                            })()}
                            <td className="p-3 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${statusColors[txn.status] || 'bg-slate-100 text-slate-600'}`}>
                                {txn.status || '—'}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-[10px] text-slate-500">
                              {txn.order_number || (txn.order_id?.order_number) || '—'}
                            </td>
                            <td className="p-3 text-[10px] text-slate-500 whitespace-nowrap">
                              {txn.createdAt ? new Date(txn.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                            </td>
                          </tr>
                        );
                      })
                    }
                    {transactionsList.length === 0 && (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-slate-400 text-sm">
                          <IndianRupee className="w-8 h-8 mx-auto mb-2 opacity-30" />
                          No transactions recorded yet. Transactions are auto-created when orders are placed.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 11: SETTINGS ================= */}
        {activeTab === 'settings' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="font-extrabold text-base text-slate-900">Platform Settings &amp; Shop Location</h3>
              <p className="text-xs text-slate-500">Marketplace parameters, fixed shop hub location, and logistics configurations saved in ShopConfig</p>
            </div>

            <form onSubmit={handleSaveHubConfig} className="space-y-6 text-xs">
              {/* Marketplace Parameters Card */}
              <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-4">
                <h4 className="font-black text-sm text-[#0B393E] flex items-center gap-2 border-b border-slate-200/70 pb-3">
                  <Tag className="w-4 h-4 text-[#0B444C]" />
                  Marketplace &amp; Financial Parameters
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Platform Name *</label>
                    <input
                      type="text"
                      required
                      value={hubConfig.platform_name || ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, platform_name: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Seller Platform Commission (%) *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      value={hubConfig.seller_commission_percent ?? 15}
                      onChange={(e) => setHubConfig({ ...hubConfig, seller_commission_percent: Number(e.target.value) })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Shipping Subsidy Min Order (₹) *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={hubConfig.shipping_subsidy_min_order ?? 499}
                      onChange={(e) => setHubConfig({ ...hubConfig, shipping_subsidy_min_order: Number(e.target.value) })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Central Shop / Hub Fixed Location Configuration */}
              <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200/70 pb-3 gap-2">
                  <div>
                    <h4 className="font-black text-sm text-[#0B393E] flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#F39800]" />
                      Fixed Central Shop / Hub Address (GPS Reference)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      All pickup &amp; delivery travel distances and shipping fees are calculated precisely from this origin location.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleDetectHubGps}
                    disabled={isDetectingHubGps}
                    className="inline-flex items-center gap-1.5 text-xs font-bold bg-white text-[#0B444C] border border-[#0B444C]/30 hover:bg-[#0B444C]/5 px-3 py-1.5 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50 self-start sm:self-auto"
                  >
                    <MapPin className="w-3.5 h-3.5 text-teal-600 animate-bounce" />
                    {isDetectingHubGps ? 'Detecting GPS with TomTom...' : '🎯 Detect Shop GPS Location'}
                  </button>
                </div>

                {hubConfig.formatted_address && (
                  <div className="bg-teal-50 border border-teal-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs text-[#0B444C]">
                    <span>
                      Live Hub Location: <strong className="underline">{hubConfig.formatted_address}</strong>
                    </span>
                    <span className="text-[10px] font-mono bg-teal-200/70 px-2 py-0.5 rounded font-bold">
                      {hubConfig.latitude?.toFixed(4)}, {hubConfig.longitude?.toFixed(4)}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Hub / Shop Name *</label>
                    <input
                      type="text"
                      required
                      value={hubConfig.shop_name || ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, shop_name: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Support Phone</label>
                    <input
                      type="text"
                      value={hubConfig.support_phone || ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, support_phone: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Support Email</label>
                    <input
                      type="email"
                      value={hubConfig.support_email || ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, support_email: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2 md:col-span-3">
                    <label className="font-bold text-slate-700">Address Line / Landmark *</label>
                    <input
                      type="text"
                      required
                      value={hubConfig.address_line || ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, address_line: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                      placeholder="e.g. Near University Ground, Navrangpura"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Area *</label>
                    <input
                      type="text"
                      required
                      value={hubConfig.area || ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, area: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                      placeholder="e.g. Navrangpura"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">City *</label>
                    <input
                      type="text"
                      required
                      value={hubConfig.city || ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, city: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                      placeholder="e.g. Ahmedabad"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Pincode *</label>
                    <input
                      type="text"
                      required
                      value={hubConfig.pincode || ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, pincode: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                      placeholder="e.g. 380009"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">State *</label>
                    <input
                      type="text"
                      required
                      value={hubConfig.state || ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, state: e.target.value })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                      placeholder="e.g. Gujarat"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">GPS Latitude</label>
                    <input
                      type="number"
                      step="any"
                      value={hubConfig.latitude ?? ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, latitude: Number(e.target.value) })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">GPS Longitude</label>
                    <input
                      type="number"
                      step="any"
                      value={hubConfig.longitude ?? ''}
                      onChange={(e) => setHubConfig({ ...hubConfig, longitude: Number(e.target.value) })}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSavingHub}
                  className="px-8 py-3 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold text-xs rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isSavingHub ? 'Saving Settings...' : '💾 Save Platform & Shop Hub Settings'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================= TAB 12: PROFILE ================= */}
        {activeTab === 'profile' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="font-extrabold text-base text-slate-900">Admin Account Profile</h3>
              <p className="text-xs text-slate-500">Security credentials & role verification</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">NAME</div>
                <div className="font-extrabold text-slate-900">{adminProfile.firstName} {adminProfile.lastName}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">EMAIL</div>
                <div className="font-extrabold text-slate-900">{adminProfile.email}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">ROLE</div>
                <div className="font-extrabold text-emerald-700 uppercase">{adminProfile.role}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-slate-400 font-bold">STATUS</div>
                <div className="font-extrabold text-emerald-700">ACTIVE &middot; FULL ACCESS</div>
              </div>
            </div>
          </div>
        )}
        </>
        )}
      </main>

      {/* ================= CREATE / EDIT CATEGORY MODAL ================= */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#0B444C]/10 text-[#0B444C] flex items-center justify-center">
                  <FolderPlus className="w-4 h-4" />
                </div>
                <h3 className="font-black text-slate-900 text-base">
                  {editingCategory ? 'Edit Category' : 'Create New Category'}
                </h3>
              </div>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Engineering & Technology or Computer Science"
                  value={categoryFormData.name}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                />
              </div>

              {/* Parent Category Hierarchy Dropdown */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Parent Category (Hierarchy Level)</label>
                <select
                  value={categoryFormData.parent_id || ''}
                  onChange={(e) => {
                    const pid = e.target.value;
                    const parent = categoryTree.find(c => (c._id || c.id) === pid);
                    const nextLevel = parent ? Math.min((parent.level || 1) + 1, 3) : 1;
                    const nextOrder = editingCategory ? categoryFormData.order : getNextCategoryOrder(pid);
                    setCategoryFormData({
                      ...categoryFormData,
                      parent_id: pid,
                      level: nextLevel,
                      order: nextOrder
                    });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                >
                  <option value="">None (Top Level Root Category - Level 1)</option>
                  {categoryTree
                    .filter(c => (c._id || c.id) !== (editingCategory?._id || editingCategory?.id) && (c.level || 1) < 3)
                    .map(c => (
                      <option key={c._id || c.id} value={c._id || c.id}>
                        {c.level === 2 ? '── ' : ''}{c.name} {c.level ? `(Level ${c.level})` : ''}
                      </option>
                    ))}
                </select>
                <p className="text-[11px] text-slate-400">
                  Select a parent to make this a Subcategory (Level 2) or Exam/Specialization (Level 3).
                </p>
              </div>

              {/* Hierarchy Level and Display Order */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Level (1, 2, or 3)</label>
                  <select
                    value={categoryFormData.level}
                    onChange={(e) => setCategoryFormData({ ...categoryFormData, level: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  >
                    <option value={1}>Level 1: Root / Department</option>
                    <option value={2}>Level 2: Subcategory / Vertical</option>
                    <option value={3}>Level 3: Exam / Specialization</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Display Order</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={categoryFormData.order}
                    onChange={(e) => setCategoryFormData({ ...categoryFormData, order: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Slug (URL identifier)</label>
                <input
                  type="text"
                  placeholder="e.g. computer-science (leave empty to auto-generate)"
                  value={categoryFormData.slug}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, slug: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief description of books and materials in this category"
                  value={categoryFormData.description}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="cat_is_active"
                  checked={categoryFormData.is_active}
                  onChange={(e) => setCategoryFormData({ ...categoryFormData, is_active: e.target.checked })}
                  className="rounded text-[#0B444C] focus:ring-[#0B444C] h-4 w-4 border-slate-300"
                />
                <label htmlFor="cat_is_active" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Active (Visible across customer storefront &amp; filters)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {editingCategory ? 'Update Category' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= CREATE / EDIT SUBCATEGORY MODAL ================= */}
      {isSubcategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#0B444C]/10 text-[#0B444C] flex items-center justify-center">
                  <Filter className="w-4 h-4" />
                </div>
                <h3 className="font-black text-slate-900 text-base">
                  {editingSubcategory ? 'Edit Subcategory' : 'Add Subcategory'}
                </h3>
              </div>
              <button
                onClick={() => setIsSubcategoryModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubcategory} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Parent Category *</label>
                <select
                  required
                  value={subcategoryFormData.category_id}
                  onChange={(e) => {
                    const newCatId = e.target.value;
                    const nextOrder = editingSubcategory ? subcategoryFormData.order : getNextSubcategoryOrder(newCatId);
                    setSubcategoryFormData({
                      ...subcategoryFormData,
                      category_id: newCatId,
                      order: nextOrder
                    });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                >
                  <option value="">Select Category</option>
                  {categoriesList.map((cat) => {
                    const pName = cat.parent_id?.name || (typeof cat.parent_id === 'string' && categoriesList.find(c => (c._id || c.id) === cat.parent_id)?.name);
                    return (
                      <option key={cat._id || cat.id} value={cat._id || cat.id}>
                        {cat.level === 3 ? '└── ' : cat.level === 2 ? '└ ' : ''}{cat.name} {pName ? `(${pName})` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Subcategory Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Semester, Standard / Class, Educational Board, Genre, Degree Stream"
                  value={subcategoryFormData.name}
                  onChange={(e) => setSubcategoryFormData({ ...subcategoryFormData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Display Order</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="1"
                    value={subcategoryFormData.order ?? 0}
                    onChange={(e) => setSubcategoryFormData({ ...subcategoryFormData, order: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="sub_is_required"
                    checked={subcategoryFormData.is_required}
                    onChange={(e) => setSubcategoryFormData({ ...subcategoryFormData, is_required: e.target.checked })}
                    className="w-4 h-4 rounded text-[#0B444C] focus:ring-[#0B444C] border-slate-300 cursor-pointer"
                  />
                  <label htmlFor="sub_is_required" className="font-bold text-slate-700 cursor-pointer">
                    Required field
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsSubcategoryModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {editingSubcategory ? 'Update Subcategory' : 'Save Subcategory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= CREATE / EDIT FILTER OPTION MODAL ================= */}
      {isFilterOptionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#0B444C]/10 text-[#0B444C] flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <h3 className="font-black text-slate-900 text-base">
                  {editingFilterOption ? 'Edit Filter Option' : 'Add Filter Option'}
                </h3>
              </div>
              <button
                onClick={() => setIsFilterOptionModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFilterOption} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Subcategory *</label>
                <select
                  required
                  value={filterOptionFormData.subcategory_id || filterOptionFormData.filter_group_id}
                  onChange={(e) => {
                    const newSubId = e.target.value;
                    const nextOrder = editingFilterOption ? filterOptionFormData.order : getNextFilterOptionOrder(newSubId);
                    setFilterOptionFormData({
                      ...filterOptionFormData,
                      subcategory_id: newSubId,
                      filter_group_id: newSubId,
                      order: nextOrder
                    });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                >
                  <option value="">Select Subcategory</option>
                  {categoryTree.flatMap(c => (c.subcategories || c.groups || []).map(g => ({ ...g, categoryName: c.name }))).map((grp) => (
                    <option key={grp._id || grp.id} value={grp._id || grp.id}>
                      {grp.name} ({grp.categoryName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Option Value / Label *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Semester 1, Class 10, CBSE, NCERT, Paperback"
                  value={filterOptionFormData.name}
                  onChange={(e) => setFilterOptionFormData({ ...filterOptionFormData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Slug (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. sem-1, class-10, cbse"
                    value={filterOptionFormData.slug}
                    onChange={(e) => setFilterOptionFormData({ ...filterOptionFormData, slug: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Display Order</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="1"
                    value={filterOptionFormData.order ?? 0}
                    onChange={(e) => setFilterOptionFormData({ ...filterOptionFormData, order: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFilterOptionModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B444C] hover:bg-[#08343A] text-white font-extrabold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {editingFilterOption ? 'Update Option' : 'Save Option'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= CREATE / EDIT BOOK (WITH FILTER MAPPINGS) MODAL ================= */}
      {isBookModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-4 pt-16 sm:pt-20 pb-12 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 my-2 sm:my-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#F39800]/15 text-[#F39800] flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-lg">
                    {editingBook ? 'Edit Book Listing' : 'Add New Book to Inventory'}
                  </h3>
                  <p className="text-[11px] text-slate-500">Configure book details &amp; filter attribute mappings</p>
                </div>
              </div>
              <button
                onClick={() => setIsBookModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-slate-700">Book Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Higher Engineering Mathematics"
                    value={bookFormData.title}
                    onChange={(e) => setBookFormData({ ...bookFormData, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Author / Publisher *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. B.S. Grewal / Khanna Publishers"
                    value={bookFormData.author_or_publisher}
                    onChange={(e) => setBookFormData({ ...bookFormData, author_or_publisher: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Category *</label>
                  <select
                    required
                    value={bookFormData.category_id}
                    onChange={(e) => {
                      const newCatId = e.target.value;
                      setBookFormData({
                        ...bookFormData,
                        category_id: newCatId,
                        subcategory_id: ''
                      });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  >
                    <option value="">Select Category</option>
                    {categoriesList.map((cat) => {
                      const pName = cat.parent_id?.name || (typeof cat.parent_id === 'string' && categoriesList.find(c => (c._id || c.id) === cat.parent_id)?.name);
                      return (
                        <option key={cat._id || cat.id} value={cat._id || cat.id}>
                          {cat.level === 3 ? '└── ' : cat.level === 2 ? '└ ' : ''}{cat.name} {pName ? `(${pName})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Subcategory selection based on selected Category */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Subcategory *</label>
                  {(() => {
                    const selectedCatNode = categoryTree.find(c => String(c._id || c.id) === String(bookFormData.category_id))
                      || categoryTree.find(c => {
                        const pId = c.parent_id?._id || c.parent_id;
                        return String(pId) === String(bookFormData.category_id) || String(c._id || c.id) === String(bookFormData.category_id);
                      });
                    const availableSubcategories = selectedCatNode?.subcategories || selectedCatNode?.groups || selectedCatNode?.filterGroups || [];

                    return (
                      <select
                        value={bookFormData.subcategory_id || ''}
                        onChange={(e) => setBookFormData({ ...bookFormData, subcategory_id: e.target.value })}
                        disabled={!bookFormData.category_id}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="">
                          {!bookFormData.category_id
                            ? 'Select Category First'
                            : availableSubcategories.length === 0
                              ? 'No Subcategories Available'
                              : 'Select Subcategory'}
                        </option>
                        {availableSubcategories.map((sub) => (
                          <option key={sub._id || sub.id} value={sub._id || sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    );
                  })()}
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Stock Inventory Units *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="e.g. 10"
                    value={bookFormData.stock ?? 10}
                    onChange={(e) => setBookFormData({ ...bookFormData, stock: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Inventory Status *</label>
                  <select
                    value={bookFormData.status}
                    onChange={(e) => setBookFormData({ ...bookFormData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  >
                    <option value="ACTIVE">Active (Available for Sale)</option>
                    <option value="SOLD">Sold Out</option>
                    <option value="INACTIVE">Draft / Inactive</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Original MRP (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 595"
                    value={bookFormData.original_price}
                    onChange={(e) => setBookFormData({ ...bookFormData, original_price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Expected Selling Price (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 290"
                    value={bookFormData.expected_price}
                    onChange={(e) => setBookFormData({ ...bookFormData, expected_price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium"
                  />
                </div>

                {/* Description Input */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-slate-700 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#0B444C]" />
                      Book Description
                    </span>
                    <span className="text-[11px] text-slate-400 font-normal">
                      Overview, edition details, or syllabus highlights
                    </span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter book description, edition details, key topics, or syllabus highlights..."
                    value={bookFormData.description || ''}
                    onChange={(e) => setBookFormData({ ...bookFormData, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-slate-50 text-slate-900 font-medium text-xs leading-relaxed resize-y"
                  />
                </div>

                {/* Book Cover Image File Upload Control */}
                <div className="space-y-2 sm:col-span-2">
                  <label className="font-bold text-slate-700 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#0B444C]" />
                      Book Cover Image
                    </span>
                    {bookFormData.image_front_url && (
                      <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        ✓ Image Attached
                      </span>
                    )}
                  </label>

                  {/* Drag/Click File Upload Zone */}
                  <div className="relative border-2 border-dashed border-slate-300 hover:border-[#0B444C] bg-slate-50/70 hover:bg-slate-50 transition rounded-2xl p-4 text-center group cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          showToast('Compressing and uploading image...', 'teal');
                          const compressed = await new Promise((resolve, reject) => {
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              const img = new window.Image();
                              img.onload = () => {
                                let { width, height } = img;
                                const maxDim = 1200;
                                if (width > maxDim || height > maxDim) {
                                  if (width > height) {
                                    height = Math.round((height * maxDim) / width);
                                    width = maxDim;
                                  } else {
                                    width = Math.round((width * maxDim) / height);
                                    height = maxDim;
                                  }
                                }
                                const canvas = document.createElement('canvas');
                                canvas.width = width;
                                canvas.height = height;
                                const ctx = canvas.getContext('2d');
                                ctx.drawImage(img, 0, 0, width, height);
                                resolve(canvas.toDataURL('image/jpeg', 0.82));
                              };
                              img.onerror = () => resolve(ev.target.result);
                              img.src = ev.target.result;
                            };
                            reader.onerror = reject;
                            reader.readAsDataURL(file);
                          });

                          const res = await fetch(`${vite_back_url}/api/upload/image`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ image: compressed, folder: 'findbooks/books' })
                          });
                          const data = await res.json();
                          if (data.success && data.data?.secure_url) {
                            setBookFormData(prev => ({ ...prev, image_front_url: data.data.secure_url }));
                            showToast('Cover image uploaded successfully to Cloudinary!', 'teal');
                          } else {
                            setBookFormData(prev => ({ ...prev, image_front_url: compressed }));
                            showToast('Cover image attached locally (compressed)', 'teal');
                          }
                        } catch (err) {
                          showToast('Failed to upload image', 'orange');
                        }
                      }}
                    />

                    {bookFormData.image_front_url ? (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-2 bg-white rounded-xl border border-slate-200 shadow-xs relative z-20">
                        <div className="flex items-center gap-3">
                          <img
                            src={bookFormData.image_front_url}
                            alt="Cover Preview"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            className="w-12 h-16 object-cover rounded-lg border border-slate-200 shadow-xs"
                          />
                          <div className="text-left space-y-0.5">
                            <span className="text-xs font-bold text-slate-800 block">Cover Image Attached</span>
                            <span className="text-[10px] text-slate-400 block truncate max-w-xs">{bookFormData.image_front_url}</span>
                            <span className="text-[10px] text-teal-700 font-semibold">Click or drop here to replace file</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setBookFormData(prev => ({ ...prev, image_front_url: '' }));
                          }}
                          className="px-2.5 py-1 text-xs text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-4 space-y-2 pointer-events-none">
                        <div className="w-10 h-10 rounded-full bg-[#0B444C]/10 text-[#0B444C] flex items-center justify-center group-hover:scale-105 transition-transform">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-800">
                            <span className="text-[#0B444C] underline">Click to choose image file</span> or drag &amp; drop
                          </p>
                          <p className="text-[11px] text-slate-400">JPG, PNG, WEBP (Auto-optimized to Cloudinary)</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Fallback image URL input */}
                  <div className="pt-1">
                    <input
                      type="url"
                      placeholder="Or enter image URL directly: https://..."
                      value={bookFormData.image_front_url}
                      onChange={(e) => setBookFormData({ ...bookFormData, image_front_url: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:border-[#0B444C] focus:outline-none bg-white text-slate-700 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Filter Group Selector for this Book's Category */}
              <div className="space-y-3 pt-2 border-t border-slate-100 bg-slate-50 p-4 rounded-2xl border">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <label className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#0B444C]" />
                      Assign Filter Options (BookFilterMapping Tags)
                    </label>
                    <p className="text-[10px] text-slate-500">Click any filter option below to tag this book for catalog search</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    bookFormData.filter_option_ids.length > 0 ? 'bg-[#0B444C] text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {bookFormData.filter_option_ids.length} tags selected
                  </span>
                </div>

                {(() => {
                  const selectedCategoryNode = categoryTree.find(c => String(c._id || c.id) === String(bookFormData.category_id))
                    || categoryTree.find(c => {
                      const pId = c.parent_id?._id || c.parent_id;
                      return String(pId) === String(bookFormData.category_id) || String(c._id || c.id) === String(bookFormData.category_id);
                    });
                  const allSubcategories = selectedCategoryNode?.subcategories || selectedCategoryNode?.groups || [];
                  const subcategoriesList = bookFormData.subcategory_id
                    ? allSubcategories.filter(g => String(g._id || g.id) === String(bookFormData.subcategory_id))
                    : allSubcategories;

                  if (!selectedCategoryNode || allSubcategories.length === 0) {
                    return (
                      <p className="text-[11px] text-slate-400 italic py-2">
                        {bookFormData.category_id
                          ? 'No subcategories created for this category yet. Add Subcategories in the Categories tab.'
                          : 'Select a category above to view its subcategory filters (e.g. Semester, Standard, Board, Branch).'}
                      </p>
                    );
                  }

                  return (
                    <div className="space-y-3">
                      {subcategoriesList.map(group => (
                        <div key={group._id || group.id} className="space-y-1.5 bg-white p-3 rounded-xl border border-slate-200/80">
                          <span className="font-bold text-[11px] text-slate-800 flex items-center gap-1">
                            {group.name}
                            {group.is_required && <span className="text-red-500 text-xs">*</span>}
                          </span>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(group.options || []).length === 0 ? (
                              <span className="text-[10px] text-slate-400">No options in this group</span>
                            ) : (
                              group.options.map(opt => {
                                const optId = opt._id || opt.id;
                                const isChecked = bookFormData.filter_option_ids.includes(optId);
                                return (
                                  <button
                                    type="button"
                                    key={optId}
                                    onClick={() => {
                                      const cur = [...bookFormData.filter_option_ids];
                                      if (cur.includes(optId)) {
                                        setBookFormData({ ...bookFormData, filter_option_ids: cur.filter(id => id !== optId) });
                                      } else {
                                        setBookFormData({ ...bookFormData, filter_option_ids: [...cur, optId] });
                                      }
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer flex items-center gap-1 ${
                                      isChecked
                                        ? 'bg-[#0B444C] text-white border-[#0B444C] shadow-xs'
                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {isChecked && <Check className="w-3 h-3" />}
                                    {opt.name}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBookModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#F39800] hover:bg-[#e08b00] text-slate-950 font-black rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {editingBook ? 'Update Listing' : 'Save & Publish Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
