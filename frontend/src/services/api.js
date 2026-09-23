import { APP_CONFIG } from '../config';
import { cachedFetch, clientCache } from '../utils/cache';

const BASE_URL = APP_CONFIG.apiBaseUrl;

export const apiClient = {
  async get(endpoint) {
    const res = await fetch(`${BASE_URL}${endpoint}`);
    if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
    return res.json();
  },

  async getCached(endpoint, ttl = 180, tag = 'general') {
    return cachedFetch(`${BASE_URL}${endpoint}`, {}, { ttl, tag });
  },

  async post(endpoint, data) {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`API Error: ${res.statusText}`);
    return res.json();
  },
};

export { cachedFetch, clientCache };
export default apiClient;
