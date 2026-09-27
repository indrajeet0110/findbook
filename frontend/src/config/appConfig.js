// Centralized API and Backend URL configuration
export const vite_back_url = import.meta.env.VITE_BACK_URL || 'http://localhost:5000';
export const VITE_BACK_URL = vite_back_url;
export const API_BASE_URL = `${vite_back_url}/api`;

export const APP_CONFIG = {
  appName: 'FINDBOOKS',
  backUrl: vite_back_url,
  apiBaseUrl: API_BASE_URL,
  version: '1.0.0',
};

export default APP_CONFIG;
