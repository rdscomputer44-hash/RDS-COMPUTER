import axios from 'axios';
import { getClerkToken } from './authToken.js';

function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 30000,
});

api.interceptors.request.use(async (config) => {
  const authorization = config.headers.get?.('Authorization')
    || config.headers.Authorization
    || config.headers.authorization;
  if (authorization) return config;

  const token = await getClerkToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  return config;
});

const responseCache = new Map();
const inflightRequests = new Map();

function buildCacheKey(url, params = {}) {
  const sorted = Object.keys(params)
    .sort()
    .reduce((acc, key) => {
      if (params[key] !== undefined && params[key] !== '') {
        acc[key] = params[key];
      }
      return acc;
    }, {});
  return `${url}?${JSON.stringify(sorted)}`;
}

export async function cachedGet(url, params = {}, ttlMs = 45000) {
  const key = buildCacheKey(url, params);
  const cached = responseCache.get(key);
  if (cached && Date.now() - cached.ts < ttlMs) {
    return cached.data;
  }
  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }
  const request = api
    .get(url, { params })
    .then(({ data }) => {
      responseCache.set(key, { data, ts: Date.now() });
      return data;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, request);
  return request;
}

export function invalidateApiCache() {
  responseCache.clear();
}

export function prefetchStoreData() {
  cachedGet('/categories', {}, 0).catch(() => {});
  cachedGet('/products', { limit: 60 }, 0).catch(() => {});
}

export function getErrorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong. Please try again.';
}

export default api;
