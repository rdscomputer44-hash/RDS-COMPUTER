import './env.js';
import { createClient } from '@supabase/supabase-js';
import { validateSupabaseUrl } from './env.js';
import { createRetryingFetch } from '../utils/retryingFetch.js';

const url = validateSupabaseUrl(process.env.SUPABASE_URL);
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const fetchWithRetry = createRetryingFetch();

if (!publishableKey || !serviceRoleKey) {
  throw new Error('SUPABASE_PUBLISHABLE_KEY and SUPABASE_SERVICE_ROLE_KEY must be configured in backend/.env.');
}

export const supabase = createClient(url, serviceRoleKey, {
  global: { fetch: fetchWithRetry },
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false
  }
});

export const publicSupabase = createClient(url, publishableKey, {
  global: { fetch: fetchWithRetry },
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false
  }
});

export function createRequestSupabase(accessToken) {
  return createClient(url, publishableKey, {
    global: { fetch: fetchWithRetry },
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false
    },
    accessToken: async () => accessToken || null
  });
}
