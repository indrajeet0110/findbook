import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

const AppContext = createContext();

// Centralized backend URL variable as requested
export const vite_back_url = import.meta.env.VITE_BACK_URL || 'http://localhost:5000';
export const VITE_BACK_URL = vite_back_url;

// Sensitive keys to purge (raw keys/passwords, legacy raw tokens)
const SENSITIVE_STORAGE_KEYS = [
  'auth_token',
  'jwt'
];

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
      const val = decodeURIComponent(cookieVal.join('='));
      return (val && val !== 'null' && val !== 'undefined') ? val : null;
    }
  }
  return null;
};

export const deleteCookie = (name) => {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
};

// Multi-storage Token Persistence: Cookie (15m/7d) with localStorage/sessionStorage fallback
export const getStoredAccessToken = () => {
  if (typeof window === 'undefined') return null;
  const t = getCookie('accessToken') || getCookie('token') || localStorage.getItem('findbooks_access_token') || sessionStorage.getItem('findbooks_access_token');
  return (t && t !== 'null' && t !== 'undefined') ? t : null;
};

export const getStoredRefreshToken = () => {
  if (typeof window === 'undefined') return null;
  const rt = getCookie('refreshToken') || localStorage.getItem('findbooks_refresh_token') || sessionStorage.getItem('findbooks_refresh_token');
  return (rt && rt !== 'null' && rt !== 'undefined') ? rt : null;
};

export const setStoredTokens = (access, refresh) => {
  if (access && access !== 'null' && access !== 'undefined') {
    setMinutesCookie('accessToken', access, 15);
    setMinutesCookie('token', access, 15);
    try {
      localStorage.setItem('findbooks_access_token', access);
      sessionStorage.setItem('findbooks_access_token', access);
    } catch (e) {}
  }
  if (refresh && refresh !== 'null' && refresh !== 'undefined') {
    setCookie('refreshToken', refresh, 7);
    try {
      localStorage.setItem('findbooks_refresh_token', refresh);
      sessionStorage.setItem('findbooks_refresh_token', refresh);
    } catch (e) {}
  }
};

export const clearStoredTokens = () => {
  deleteCookie('accessToken');
  deleteCookie('refreshToken');
  deleteCookie('token');
  try {
    localStorage.removeItem('findbooks_access_token');
    localStorage.removeItem('findbooks_refresh_token');
    sessionStorage.removeItem('findbooks_access_token');
    sessionStorage.removeItem('findbooks_refresh_token');
    localStorage.removeItem('findbooks_user_profile');
  } catch (e) {}
};

// Standardized Auth Headers
export const getAuthHeaders = (extraHeaders = {}) => {
  const token = getStoredAccessToken();
  const rToken = getStoredRefreshToken();
  let userProfile = null;
  try {
    userProfile = JSON.parse(localStorage.getItem('findbooks_user_profile') || 'null');
  } catch (e) {}

  const headers = { ...extraHeaders };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (rToken) headers['x-refresh-token'] = rToken;
  const uid = userProfile?._id || userProfile?.id || (typeof window !== 'undefined' ? window.__findbooks_user_id : null);
  if (uid) {
    headers['x-user-id'] = String(uid);
  }
  return headers;
};

// Universal authentic fetch wrapper with automatic silent retry on 401
export const authFetch = async (url, options = {}) => {
  let headers = getAuthHeaders(options.headers || {});
  let res;
  try {
    res = await fetch(url, { ...options, headers });
  } catch (err) {
    throw err;
  }

  // If 401 Unauthorized, automatically attempt silent refresh and retry request
  if (res.status === 401) {
    const rToken = getStoredRefreshToken();
    let refreshedToken = null;
    if (rToken) {
      try {
        const refreshRes = await fetch(`${vite_back_url}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-refresh-token': rToken },
          body: JSON.stringify({ refreshToken: rToken })
        });
        if (refreshRes.ok) {
          const data = await refreshRes.json();
          if (data.accessToken) {
            refreshedToken = data.accessToken;
            setStoredTokens(data.accessToken, data.refreshToken || rToken);
          }
        }
      } catch (err) {
        console.warn('Silent refresh retry failed:', err);
      }
    }

    // Retry the request with fresh headers
    headers = getAuthHeaders(options.headers || {});
    if (refreshedToken) {
      headers['Authorization'] = `Bearer ${refreshedToken}`;
    }
    try {
      res = await fetch(url, { ...options, headers });
    } catch (retryErr) {
      // Return original res
    }
  }

  // Seamlessly update access token if backend issued a fresh one in header
  const newTok = res.headers?.get ? res.headers.get('x-new-access-token') : null;
  if (newTok) {
    setStoredTokens(newTok);
  }

  return res;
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

  // JWT Tokens stored in Cookies with 7-day lifecycle and localStorage resilience
  const [accessToken, setAccessToken] = useState(() => getStoredAccessToken());
  const [refreshToken, setRefreshToken] = useState(() => getStoredRefreshToken());

  // Auth State - initialized from stored public profile or JWT cookie
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('findbooks_user_profile');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (parsed._id || parsed.id)) return parsed;
      }
    } catch (e) {}

    const token = getStoredAccessToken();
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

  // Keep globally accessible user id for instant fallback headers
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.__findbooks_user_id = user?._id || user?.id || null;
    }
  }, [user]);

  // Concurrency ref to prevent duplicate refresh calls
  const refreshPromiseRef = useRef(null);

  const logout = useCallback(() => {
    const currentRefreshToken = getStoredRefreshToken();
    if (currentRefreshToken) {
      fetch(`${vite_back_url}/api/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: currentRefreshToken })
      }).catch(() => {});
    }

    if (typeof window !== 'undefined') {
      delete window.__findbooks_user_id;
    }
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);

    // Thoroughly clear stored tokens and profile
    clearStoredTokens();

    showToast('You have been logged out.', 'orange');
  }, [showToast]);

  // Helper to refresh access token automatically using 7-day refresh token
  const refreshSession = useCallback(async () => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const currentRefreshToken = getStoredRefreshToken();
    if (!currentRefreshToken) return null;

    refreshPromiseRef.current = (async () => {
      try {
        const response = await fetch(`${vite_back_url}/api/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-refresh-token': currentRefreshToken
          },
          body: JSON.stringify({ refreshToken: currentRefreshToken })
        });

        if (!response.ok) {
          // If refresh token has actually expired after 7 days, log out cleanly
          if (response.status === 401 || response.status === 403) {
            logout();
          }
          return null;
        }

        const data = await response.json();
        if (data.accessToken) {
          setStoredTokens(data.accessToken, data.refreshToken || currentRefreshToken);
          setAccessToken(data.accessToken);
        }

        if (data.refreshToken) {
          setRefreshToken(data.refreshToken);
        }

        if (data.user) {
          setUser(data.user);
          try {
            localStorage.setItem('findbooks_user_profile', JSON.stringify(data.user));
          } catch (e) {}
        }

        return data.accessToken;
      } catch (err) {
        console.warn('Session refresh error:', err);
        return null;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    return refreshPromiseRef.current;
  }, [logout]);

  // On App Mount: Seamlessly validate & refresh session once if refreshToken exists
  useEffect(() => {
    const rToken = getStoredRefreshToken();
    if (rToken) {
      refreshSession();
    }
  }, [refreshSession]);

  // Background token refresh interval (every 10 minutes to keep session active)
  useEffect(() => {
    const interval = setInterval(() => {
      const rToken = getStoredRefreshToken();
      if (rToken) {
        refreshSession();
      }
    }, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [refreshSession]);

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
    if (user?._id || user?.id) {
      authFetch(`${vite_back_url}/api/cart`)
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
  }, [user?._id || user?.id, getCartStorageKey]);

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

    // 2. Check stock availability: Block sold-out books
    const isSoldOut = (book.stock !== undefined && Number(book.stock) <= 0) || 
                      ['SOLD', 'SOLD_OUT', 'OUT_OF_STOCK', 'INACTIVE'].includes(String(book.status || '').toUpperCase());
    if (isSoldOut) {
      showToast(`Sorry, <strong>${book.title || 'this book'}</strong> is Sold Out!`, 'orange');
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
        seller: book.seller_id?.firstName ? `${book.seller_id.firstName} ${book.seller_id.lastName || ''}`.trim() : (book.seller || 'Verified Seller'),
        coverBg: book.color || 'bg-teal-800',
        image_front_url: book.image_front_url || '',
        qty: 1
      }];
    });

    showToast(`Added <strong>${book.title || 'Book'}</strong> to Cart`, 'teal');

    // 3. Sync to user's unified cart document in MongoDB
    authFetch(`${vite_back_url}/api/cart`, {
      method: 'POST',
      body: JSON.stringify({
        book_id: bookId,
        qty: 1,
        price: itemPrice
      })
    }).catch(e => console.warn('Failed to sync added cart item with server:', e));

    return true;
  };

  const removeFromCart = (bookId) => {
    setCart(prev => prev.filter(item => String(item._id || item.id) !== String(bookId)));

    authFetch(`${vite_back_url}/api/cart/${bookId}`, {
      method: 'DELETE'
    }).catch(e => console.warn('Failed to sync removed cart item with server:', e));
  };

  const updateCartQty = (bookId, qty) => {
    if (qty <= 0) {
      removeFromCart(bookId);
      return;
    }
    setCart(prev => prev.map(item => 
      String(item._id || item.id) === String(bookId) ? { ...item, qty } : item
    ));

    authFetch(`${vite_back_url}/api/cart/${bookId}`, {
      method: 'PUT',
      body: JSON.stringify({ qty })
    }).catch(e => console.warn('Failed to sync updated cart qty with server:', e));
  };

  const clearCart = () => {
    setCart([]);
    authFetch(`${vite_back_url}/api/cart`, {
      method: 'DELETE'
    }).catch(e => console.warn('Failed to clear cart on server:', e));
  };

  // Synchronize authentic profile strictly from MongoDB database
  useEffect(() => {
    const tokenToUse = getStoredAccessToken();
    const rToken = getStoredRefreshToken();

    if (!tokenToUse && !rToken && !user) {
      return;
    }

    const fetchProfile = async () => {
      try {
        const res = await authFetch(`${vite_back_url}/api/auth/profile`);
        if (res.ok) {
          const retryData = await res.json();
          const profile = retryData?.user || retryData?.data || retryData;
          if (profile && profile._id) {
            setUser(profile);
            try { localStorage.setItem('findbooks_user_profile', JSON.stringify(profile)); } catch (e) {}
          }
        }
      } catch (e) {
        console.warn('Profile sync network error:', e);
      }
    };

    fetchProfile();
  }, [accessToken, refreshToken]);

  // Real unread notifications count from MongoDB
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadNotificationsCount(0);
      return;
    }

    authFetch(`${vite_back_url}/api/notifications`)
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

    // Keep user state in React state and non-sensitive user profile in localStorage
    setUser(finalUserData);
    try {
      localStorage.setItem('findbooks_user_profile', JSON.stringify(finalUserData));
    } catch (e) {}

    const access = typeof tokenPayload === 'object' ? tokenPayload?.accessToken || tokenPayload?.token : tokenPayload;
    const refresh = typeof tokenPayload === 'object' ? tokenPayload?.refreshToken : null;

    if (access) setAccessToken(access);
    if (refresh) setRefreshToken(refresh);

    // Save tokens across cookies and storage
    setStoredTokens(access, refresh);

    const displayName = finalUserData.firstName || finalUserData.name?.split(' ')[0] || 'User';
    showToast(`Welcome back, ${displayName}! (Role: ${(finalUserData.role || 'user').toUpperCase()})`, 'teal');
  };

  // Active Catalog Filters
  const [activeFilters, setActiveFilters] = useState({});
  const [paymentMethod, setPaymentMethod] = useState('razorpay');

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
        refreshSession,
        vite_back_url,
        authFetch,
        getAuthHeaders,
        getStoredAccessToken,
        getStoredRefreshToken
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
