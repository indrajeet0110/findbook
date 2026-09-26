import React, { useState, useEffect } from 'react';
import { useApp, getCookie } from '../../context/AppContext';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Bell, Package, Tag, Info, Check, CheckCircle2, Trash2 } from 'lucide-react';
import { NotificationsSkeleton } from '../../components/skeletons';

export default function NotificationsPage() {
  const { showToast, user, accessToken, setUnreadNotificationsCount } = useApp();
  const [notifs, setNotifs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const getHeaders = () => {
    const token = accessToken || user?.token || getCookie('accessToken') || getCookie('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const loadNotifications = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('http://localhost:5000/api/notifications', {
        headers: getHeaders()
      });
      const data = await res.json();
      if (data?.data && Array.isArray(data.data)) {
        setNotifs(data.data);
        const unread = data.data.filter(n => !n.is_read && n.unread !== false).length;
        if (setUnreadNotificationsCount) setUnreadNotificationsCount(unread);
      } else {
        setNotifs([]);
        if (setUnreadNotificationsCount) setUnreadNotificationsCount(0);
      }
    } catch (err) {
      console.warn('Failed to fetch notifications:', err);
      setNotifs([]);
      if (setUnreadNotificationsCount) setUnreadNotificationsCount(0);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  const markAllAsRead = async () => {
    try {
      await fetch('http://localhost:5000/api/notifications/read-all', {
        method: 'PUT',
        headers: getHeaders()
      });
    } catch (e) {
      // Local state update fallback
    }
    setNotifs(prev => prev.map(n => ({ ...n, is_read: true, unread: false })));
    if (setUnreadNotificationsCount) setUnreadNotificationsCount(0);
    showToast('All notifications marked as read', 'teal');
  };

  const markAsRead = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: getHeaders()
      });
    } catch (e) {
      // Local state update fallback
    }
    setNotifs(prev => {
      const updated = prev.map(n => (n._id === id || n.id === id) ? { ...n, is_read: true, unread: false } : n);
      const unread = updated.filter(n => !n.is_read && n.unread !== false).length;
      if (setUnreadNotificationsCount) setUnreadNotificationsCount(unread);
      return updated;
    });
  };

  const deleteNotification = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/notifications/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
    } catch (e) {
      // Local state fallback
    }
    setNotifs(prev => {
      const updated = prev.filter(n => (n._id !== id && n.id !== id));
      const unread = updated.filter(n => !n.is_read && n.unread !== false).length;
      if (setUnreadNotificationsCount) setUnreadNotificationsCount(unread);
      return updated;
    });
    showToast('Notification deleted', 'teal');
  };

  const handleViewDetails = (notif) => {
    markAsRead(notif._id || notif.id);
    showToast(`Viewing details for: <strong>${notif.title}</strong>`, 'teal');
  };

  const unreadCount = notifs.filter(n => !n.is_read && n.unread !== false).length;

  if (isLoading && notifs.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
        <Header />
        <NotificationsSkeleton />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-800 flex flex-col">
      <Header />
      
      {/* Breadcrumbs */}
      <div className="bg-slate-100 border-b border-slate-200 py-2.5 px-4 text-xs text-slate-500">
        <div className="max-w-[1000px] mx-auto flex items-center gap-1.5">
          <span className="cursor-pointer hover:text-slate-900" onClick={() => window.location.href = '/'}>Home</span>
          <span>&rsaquo;</span>
          <span className="font-bold text-slate-900">Notifications</span>
        </div>
      </div>

      <main className="flex-1 max-w-[1000px] mx-auto w-full px-4 py-8 space-y-6">
        {/* Header Title Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#0B444C]/10 text-[#0B444C] flex items-center justify-center relative">
              <Bell className="w-6 h-6" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#F39800] text-slate-950 font-black text-[11px] rounded-full flex items-center justify-center border-2 border-white shadow-xs">
                  {unreadCount}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#0B393E]">Your Notifications</h1>
              <p className="text-xs text-slate-500">Stay updated on orders, price drops, and seller payouts</p>
            </div>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer self-start sm:self-auto"
            >
              <Check className="w-4 h-4" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="py-16 text-center text-slate-400 text-xs font-bold bg-white rounded-2xl border border-slate-200">
              Loading notifications...
            </div>
          ) : notifs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Bell className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-700 text-sm">No notifications right now</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">We'll alert you when there are updates on your listings, orders, or delivery status.</p>
            </div>
          ) : (
            notifs.map((notif) => {
              const notifId = notif._id || notif.id;
              const isUnread = !notif.is_read && notif.unread !== false;
              const IconComponent = notif.type === 'ORDER_UPDATE' || notif.type === 'order' ? Package : notif.type === 'PROMO' || notif.type === 'promo' ? Tag : Info;

              return (
                <div
                  key={notifId}
                  className={`p-4 sm:p-5 rounded-2xl border transition flex items-start gap-4 ${
                    isUnread 
                      ? 'bg-white border-[#0B444C]/30 shadow-xs ring-1 ring-[#0B444C]/10' 
                      : 'bg-slate-50/50 border-slate-200 opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className={`p-3 rounded-xl shrink-0 ${isUnread ? 'bg-[#0B444C]/10 text-[#0B444C]' : 'bg-slate-200 text-slate-600'}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`text-sm ${isUnread ? 'font-extrabold text-slate-900' : 'font-bold text-slate-700'}`}>
                        {notif.title}
                      </h3>
                      <span className="text-[11px] text-slate-400 shrink-0 font-medium">
                        {notif.createdAt ? new Date(notif.createdAt).toLocaleDateString() : (notif.time || 'Recent')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {notif.message}
                    </p>

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        onClick={() => handleViewDetails(notif)}
                        className="text-xs font-bold text-[#105963] hover:underline cursor-pointer"
                      >
                        View Details &rarr;
                      </button>

                      {isUnread && (
                        <button
                          onClick={() => markAsRead(notifId)}
                          className="text-xs font-medium text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          Mark as read
                        </button>
                      )}

                      <button
                        onClick={() => deleteNotification(notifId)}
                        className="text-slate-400 hover:text-rose-600 ml-auto p-1 cursor-pointer transition"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
