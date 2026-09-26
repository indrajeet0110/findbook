import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AppContext = createContext();

// Keys considered sensitive that must NEVER be kept in localStorage or sessionStorage
const SENSITIVE_STORAGE_KEYS = [
  'accessToken',
  'token',
  'refreshToken',
  'user',
  'findbooks_user',
  'findbooks_access_token',
  'auth_token',
  'jwt'
];

// Purge any sensitive data currently in localStorage or sessionStorage
export const purgeSensitiveStorage = () => {
  if (typeof window === 'undefined') return;
  try {
    SENSITIVE_STORAGE_KEYS.forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
  } catch (e) {
    console.warn('Storage purge warning:', e);
  }
};

// Immediate cleanup on script load
purgeSensitiveStorage();

// Cookie helper functions with custom expiration (in minutes or days)
export const setCookie = (name, value, days = 7) => {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax${secure}`;
};

export const setMinutesCookie = (name, value, minutes = 15) => {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + minutes * 60 * 1000).toUTCString();
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax${secure}`;
};

export const getCookie = (name) => {
  if (typeof document === 'undefined') return null;
  const cookieArr = document.cookie ? document.cookie.split('; ') : [];
  for (const cookie of cookieArr) {
    const [cookieName, ...cookieVal] = cookie.split('=');
    if (cookieName === name) {
      return decodeURIComponent(cookieVal.join('='));
    }
  }
  return null;
};

export const deleteCookie = (name) => {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
};

// In-memory helper to decode basic payload from JWT without persisting to localStorage
const decodeJwtPayload = (jwtToken) => {
  if (!jwtToken || typeof jwtToken !== 'string') return null;
  try {
    const parts = jwtToken.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload;
    }
  } catch (e) {}
  return null;
};

export function AppProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [layoutMode, setLayoutMode] = useState('grid');

  const showToast = useCallback((message, type = 'teal') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Ensure any lingering sensitive data is wiped on startup
  useEffect(() => {
    purgeSensitiveStorage();
  }, []);

  // JWT Tokens stored strictly in Cookies - NEVER in localStorage or sessionStorage
  const [accessToken, setAccessToken] = useState(() => getCookie('accessToken') || getCookie('token') || null);
  const [refreshToken, setRefreshToken] = useState(() => getCookie('refreshToken') || null);

  // Auth State - in-memory only, initialized via JWT cookie
  const [user, setUser] = useState(() => {
    const token = getCookie('accessToken') || getCookie('token');
    if (!token) return null;
    const decoded = decodeJwtPayload(token);
    if (decoded && (decoded._id || decoded.id)) {
      return {
        _id: decoded._id || decoded.id,
        id: decoded._id || decoded.id,
        role: decoded.role || 'user'
      };
    }
    return null;
  });

  const logout = useCallback(() => {
    const currentRefreshToken = refreshToken || getCookie('refreshToken');
    if (currentRefreshToken) {
      fetch('http://localhost:5000/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: currentRefreshToken })
      }).catch(() => {});
    }

    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);

    // Delete JWT cookies
    deleteCookie('accessToken');
    deleteCookie('refreshToken');
    deleteCookie('token');

    // Wipe any sensitive storage traces
    purgeSensitiveStorage();

    showToast('You have been logged out.', 'orange');
  }, [refreshToken, showToast]);

  // Helper to refresh access token automatically
  const refreshSession = useCallback(async () => {
    const currentRefreshToken = refreshToken || getCookie('refreshToken');
    if (!currentRefreshToken) return null;

    try {
      const response = await fetch('http://localhost:5000/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: currentRefreshToken })
      });

      if (!response.ok) {
        logout();
        return null;
      }

      const data = await response.json();
      setAccessToken(data.accessToken);
      setMinutesCookie('accessToken', data.accessToken, 15);
      setCookie('token', data.accessToken, 7);

      if (data.refreshToken) {
        setRefreshToken(data.refreshToken);
        setCookie('refreshToken', data.refreshToken, 7);
      }

      return data.accessToken;
    } catch (err) {
      logout();
      return null;
    }
  }, [refreshToken, logout]);

  // Helper for per-user separate cart storage key (ensures each user has an isolated cart)
  const getCartStorageKey = useCallback((u) => {
    const uId = u?._id || u?.id;
    return uId ? `findbooks_cart_${uId}` : null;
  }, []);

  // Dynamic cart scoped strictly to the authenticated user
  const [cart, setCart] = useState(() => {
    try {
      const key = user?._id || user?.id ? `findbooks_cart_${user._id || user.id}` : null;
      if (!key) return [];
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const cartCount = cart.reduce((sum, item) => sum + (item.qty || 1), 0);

  // Sync cart to the user's isolated localStorage slot
  useEffect(() => {
    const key = getCartStorageKey(user);
    if (key) {
      localStorage.setItem(key, JSON.stringify(cart));
    }
  }, [cart, user, getCartStorageKey]);

  // When user switches or logs in, load that user's separate cart and sync with MongoDB /api/cart
  useEffect(() => {
    const key = getCartStorageKey(user);
    if (!key) {
      setCart([]);
      return;
    }

    // 1. Instant local load
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        setCart(JSON.parse(saved));
      } else {
        setCart([]);
      }
    } catch (e) {
      setCart([]);
    }

    // 2. Server synchronization from user's unified Cart document in MongoDB
    const token = accessToken || getCookie('accessToken') || getCookie('token');
    if (token) {
      fetch('http://localhost:5000/api/cart', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.ok ? res.json() : null)
      .then(result => {
        if (result?.data?.items && Array.isArray(result.data.items)) {
          const remoteCart = result.data.items.map(item => {
            const b = item.book_id || {};
            const bookId = String(b._id || b.id || item.book_id);
            return {
              _id: bookId,
              id: bookId,
              title: b.title || 'Book',
              price: Number(item.price ?? b.expected_price ?? b.price ?? 0),
              origPrice: Number(b.original_price ?? item.price ?? 0),
              book_type: b.book_type || 'reseller',
              seller: b.seller_id?.firstName ? `${b.seller_id.firstName} ${b.seller_id.lastName || ''}`.trim() : 'Verified Seller',
              coverBg: b.color || 'bg-teal-800',
              image_front_url: b.image_front_url || '',
              qty: Number(item.qty || 1)
            };
          });
          setCart(remoteCart);
        }
      })
      .catch(err => {
        console.warn('Backend cart sync skipped:', err);
      });
    }
  }, [user?._id || user?.id, accessToken, getCartStorageKey]);

  // Cart Helper Operations with Strict Authentication Checks
  const addToCart = (book) => {
    if (!book) return false;

    // 1. Strict Authentication Check: Block unauthenticated users
    if (!user) {
      showToast('Please <strong>sign in</strong> to add items to your cart', 'orange');
      if (typeof window !== 'undefined') {
        const currentPath = window.location.pathname + window.location.search;
        window.location.href = `/auth?redirect=${encodeURIComponent(currentPath)}`;
      }
      return false;
    }

    const bookId = String(book._id || book.id);
    const itemPrice = Number(book.expected_price ?? book.price ?? 0);
    const origPrice = Number(book.original_price ?? book.orig ?? itemPrice);

    // 2. Add or increment book inside user's single cart array
    setCart(prev => {
      const existing = prev.find(item => String(item._id || item.id) === bookId);
      if (existing) {
        return prev.map(item => 
          String(item._id || item.id) === bookId ? { ...item, qty: (item.qty || 1) + 1 } : item
        );
      }
      return [...prev, {
        _id: bookId,
        id: bookId,
        title: book.title || 'Book',
        price: itemPrice,
        origPrice,
        book_type: book.book_type || 'reseller',
        seller: book.seller_id?.firstName ? `${book.seller_id.firstName} ${book.seller_id.lastName || ''}`.trim() : 'Verified Seller',
        coverBg: book.color || 'bg-teal-800',
        image_front_url: book.image_front_url || '',
        qty: 1
      }];
    });

    showToast(`Added <strong>${book.title || 'Book'}</strong> to Cart`, 'teal');

    // 3. Sync to user's unified cart document in MongoDB
    const token = accessToken || getCookie('accessToken') || getCookie('token');
    if (token) {
      fetch('http://localhost:5000/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          book_id: bookId,
          qty: 1,
          price: itemPrice
        })
      }).catch(e => console.warn('Failed to sync added cart item with server:', e));
    }

    return true;
  };

  const removeFromCart = (bookId) => {
    setCart(prev => prev.filter(item => String(item._id || item.id) !== String(bookId)));

    const token = accessToken || getCookie('accessToken') || getCookie('token');
    if (token) {
      fetch(`http://localhost:5000/api/cart/${bookId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }).catch(e => console.warn('Failed to sync removed cart item with server:', e));
    }
  };

  const updateCartQty = (bookId, qty) => {
    if (qty <= 0) {
      removeFromCart(bookId);
      return;
    }
    setCart(prev => prev.map(item => 
      String(item._id || item.id) === String(bookId) ? { ...item, qty } : item
    ));

    const token = accessToken || getCookie('accessToken') || getCookie('token');
    if (token) {
      fetch(`http://localhost:5000/api/cart/${bookId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ qty })
      }).catch(e => console.warn('Failed to sync updated cart qty with server:', e));
    }
  };

  const clearCart = () => {
    setCart([]);
    const token = accessToken || getCookie('accessToken') || getCookie('token');
    if (token) {
      fetch('http://localhost:5000/api/cart', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }).catch(e => console.warn('Failed to clear cart on server:', e));
    }
  };

  // Synchronize authentic profile strictly from MongoDB database
  useEffect(() => {
    const tokenToUse = accessToken || getCookie('accessToken') || getCookie('token');
    if (!tokenToUse) {
      setUser(null);
      return;
    }

    fetch('http://localhost:5000/api/auth/profile', {
      headers: { Authorization: `Bearer ${tokenToUse}` }
    })
      .then(async (res) => {
        if (res.status === 401) {
          const newAccess = await refreshSession();
          if (newAccess) {
            return fetch('http://localhost:5000/api/auth/profile', {
              headers: { Authorization: `Bearer ${newAccess}` }
            }).then((r) => (r.ok ? r.json() : null));
          } else {
            logout();
            return null;
          }
        }
        if (!res.ok) {
          logout();
          return null;
        }
        return res.json();
      })
      .then((data) => {
        const profile = data?.user || data?.data || data;
        if (profile && profile._id && ['user', 'admin', 'deliveryboy'].includes(profile.role)) {
          setUser(profile);
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        setUser(null);
      });
  }, [accessToken, refreshSession, logout]);

  // Real unread notifications count from MongoDB
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  useEffect(() => {
    const token = accessToken || getCookie('accessToken') || getCookie('token') || user?.token;
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    fetch('http://localhost:5000/api/notifications', { headers })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.data && Array.isArray(data.data)) {
          const unread = data.data.filter(n => !n.is_read && n.unread !== false).length;
          setUnreadNotificationsCount(unread);
        } else {
          setUnreadNotificationsCount(0);
        }
      })
      .catch(() => {
        setUnreadNotificationsCount(0);
      });
  }, [user, accessToken]);

  const login = (userData, tokenPayload) => {
    const finalUserData = {
      ...userData,
      role: userData.role || (userData.email?.includes('admin') ? 'admin' : userData.email?.includes('delivery') ? 'deliveryboy' : 'user')
    };

    // Keep user state in React state only
    setUser(finalUserData);

    const access = typeof tokenPayload === 'object' ? tokenPayload?.accessToken || tokenPayload?.token : tokenPayload;
    const refresh = typeof tokenPayload === 'object' ? tokenPayload?.refreshToken : null;

    // Store JWT strictly in Cookies with SameSite=Lax
    if (access) {
      setAccessToken(access);
      setMinutesCookie('accessToken', access, 15);
      setCookie('token', access, 7);
    }

    if (refresh) {
      setRefreshToken(refresh);
      setCookie('refreshToken', refresh, 7);
    }

    // Ensure no sensitive items were placed in localStorage or sessionStorage
    purgeSensitiveStorage();

    const displayName = finalUserData.firstName || finalUserData.name?.split(' ')[0] || 'User';
    showToast(`Welcome back, ${displayName}! (Role: ${(finalUserData.role || 'user').toUpperCase()})`, 'teal');
  };

  // Active Catalog Filters
  const [activeFilters, setActiveFilters] = useState({});
  const [paymentMethod, setPaymentMethod] = useState('upi');

  const removeFilter = (filterKey) => {
    setActiveFilters((prev) => {
      const next = { ...prev };
      delete next[filterKey];
      return next;
    });
    showToast(`Removed filter: <strong>${filterKey}</strong>`, 'teal');
  };

  const clearAllFilters = () => {
    setActiveFilters({});
    showToast('Cleared all active filters', 'orange');
  };

  const toggleFilter = (filterKey, filterValue = true) => {
    setActiveFilters((prev) => {
      const next = { ...prev };
      if (next[filterKey]) {
        delete next[filterKey];
        showToast(`Removed filter: <strong>${filterKey}</strong>`, 'teal');
      } else {
        next[filterKey] = filterValue;
        showToast(`Added filter: <strong>${filterKey}</strong>`, 'teal');
      }
      return next;
    });
  };

  const updateUser = (updatedProfile) => {
    if (updatedProfile) {
      setUser(prev => ({ ...(prev || {}), ...updatedProfile }));
    }
  };

  return (
    <AppContext.Provider
      value={{
        toast,
        showToast,
        cart,
        cartCount,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        unreadNotificationsCount,
        setUnreadNotificationsCount,
        layoutMode,
        setLayoutMode,
        activeFilters,
        setActiveFilters,
        toggleFilter,
        removeFilter,
        clearAllFilters,
        paymentMethod,
        setPaymentMethod,
        user,
        setUser,
        updateUser,
        role: user?.role || 'guest',
        isAdmin: user?.role === 'admin',
        isDeliveryBoy: user?.role === 'deliveryboy',
        isUser: user?.role === 'user',
        isAuthenticated: !!user,
        token: accessToken,
        accessToken,
        refreshToken,
        login,
        logout,
        refreshSession
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
