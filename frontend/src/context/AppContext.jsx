import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AppContext = createContext();

// Cookie helper functions with custom expiration (in minutes or days)
const setCookie = (name, value, days = 7) => {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
};

const setMinutesCookie = (name, value, minutes = 15) => {
  const expires = new Date(Date.now() + minutes * 60 * 1000).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
};

const getCookie = (name) => {
  const cookieArr = document.cookie ? document.cookie.split('; ') : [];
  for (const cookie of cookieArr) {
    const [cookieName, ...cookieVal] = cookie.split('=');
    if (cookieName === name) {
      return decodeURIComponent(cookieVal.join('='));
    }
  }
  return null;
};

const deleteCookie = (name) => {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
};

export function AppProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [cartCount, setCartCount] = useState(3);
  const [layoutMode, setLayoutMode] = useState('grid');
  
  // Auth State
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  const [accessToken, setAccessToken] = useState(() => getCookie('accessToken') || getCookie('token') || localStorage.getItem('accessToken') || null);
  const [refreshToken, setRefreshToken] = useState(() => getCookie('refreshToken') || localStorage.getItem('refreshToken') || null);

  // Helper to refresh access token automatically
  const refreshSession = useCallback(async () => {
    const currentRefreshToken = refreshToken || getCookie('refreshToken') || localStorage.getItem('refreshToken');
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
      localStorage.setItem('accessToken', data.accessToken);

      if (data.refreshToken) {
        setRefreshToken(data.refreshToken);
        setCookie('refreshToken', data.refreshToken, 7);
        localStorage.setItem('refreshToken', data.refreshToken);
      }

      return data.accessToken;
    } catch (err) {
      console.error('Failed to refresh access token:', err);
      return null;
    }
  }, [refreshToken]);

  // Synchronize authentic profile directly from MongoDB database
  useEffect(() => {
    const tokenToUse = accessToken || getCookie('accessToken') || getCookie('token');
    if (tokenToUse) {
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
              // Token is invalid/expired and cannot be refreshed -> clear and treat as guest
              logout();
              return null;
            }
          }
          return res.ok ? res.json() : null;
        })
        .then((data) => {
          if (data && data._id) {
            setUser(data);
            localStorage.setItem('user', JSON.stringify(data));
          } else if (data === null && !tokenToUse) {
            setUser(null);
          }
        })
        .catch(() => {
          // If server error, maintain cached stored user if available, otherwise guest
        });
    } else {
      // No token provided -> strictly treat as Guest User
      const storedUser = localStorage.getItem('user');
      if (!storedUser) {
        setUser(null);
      }
    }
  }, [accessToken, refreshSession]);

  const login = (userData, tokenPayload) => {
    // Ensure role exists, default to 'user'
    const finalUserData = {
      ...userData,
      role: userData.role || (userData.email?.includes('admin') ? 'admin' : userData.email?.includes('delivery') ? 'deliveryboy' : 'user')
    };

    setUser(finalUserData);

    const access = typeof tokenPayload === 'object' ? tokenPayload?.accessToken || tokenPayload?.token : tokenPayload;
    const refresh = typeof tokenPayload === 'object' ? tokenPayload?.refreshToken : null;

    if (access) {
      setAccessToken(access);
      setMinutesCookie('accessToken', access, 15);
      setCookie('token', access, 7);
      localStorage.setItem('accessToken', access);
      localStorage.setItem('token', access);
    }

    if (refresh) {
      setRefreshToken(refresh);
      setCookie('refreshToken', refresh, 7);
      localStorage.setItem('refreshToken', refresh);
    }

    localStorage.setItem('user', JSON.stringify(finalUserData));
    showToast(`Welcome back, ${finalUserData.firstName}! (Role: ${finalUserData.role.toUpperCase()})`, 'teal');
  };

  const logout = () => {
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

    // Remove cookies
    deleteCookie('accessToken');
    deleteCookie('refreshToken');
    deleteCookie('token');

    // Remove localStorage and session state
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('token');
    sessionStorage.removeItem('findbooks_admin_opened');

    showToast('You have been logged out.', 'orange');
  };

  // Active Catalog Filters
  const [activeFilters, setActiveFilters] = useState({
    cbse: true,
    class10: true,
    likenew: true,
    good: true,
    price: '₹50 - ₹450'
  });

  const [paymentMethod, setPaymentMethod] = useState('upi');

  const showToast = (message, type = 'teal') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3200);
  };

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

  return (
    <AppContext.Provider
      value={{
        toast,
        showToast,
        cartCount,
        setCartCount,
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
