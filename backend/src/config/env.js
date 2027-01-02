import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const BACKEND_ENV_PATH = path.resolve(currentDir, '../../.env');

dotenv.config({ path: BACKEND_ENV_PATH });

export function validateSupabaseUrl(rawUrl) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) {
    throw new Error('SUPABASE_URL must be configured in backend/.env.');
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('SUPABASE_URL in backend/.env is not a valid URL.');
  }

  const isLocalHost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(isLocalHost && parsed.protocol === 'http:')) {
    throw new Error('SUPABASE_URL must use https:// (http:// is only allowed for localhost).');
  }

  if (!parsed.hostname) {
    throw new Error('SUPABASE_URL must include a valid hostname.');
  }

  return parsed.origin;
}
