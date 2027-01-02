import { supabase } from './supabase.js';
import { getNetworkErrorCode, isNetworkFailure } from '../utils/retryingFetch.js';

const DNS_ERROR_CODES = new Set(['EAI_AGAIN', 'EAI_FAIL', 'ENOTFOUND']);

function getSupabaseHost() {
  try {
    return new URL(process.env.SUPABASE_URL || '').hostname || 'configured Supabase host';
  } catch {
    return 'configured Supabase host';
  }
}

export async function checkTable(client, table, column, migrationPath, limit) {
  try {
    const { error } = await client.from(table).select(column).limit(limit);
    if (error) throw error;
  } catch (error) {
    if (['PGRST204', 'PGRST205'].includes(error?.code)) {
      const schemaError = new Error(
        `Supabase startup check failed: public.${table}.${column} is unavailable in the PostgREST schema cache (${error.code}). Apply ${migrationPath}. If the table or column already exists, run NOTIFY pgrst, 'reload schema'; in the Supabase SQL Editor.`,
        { cause: error }
      );
      schemaError.isRetryable = false;
      throw schemaError;
    }

    const networkCode = getNetworkErrorCode(error);
    const networkFailure = isNetworkFailure(error);
    let reason;
    if (DNS_ERROR_CODES.has(networkCode)) {
      reason = `DNS resolution failed (${networkCode}) for ${getSupabaseHost()}`;
    } else if (networkFailure) {
      reason = `network request failed${networkCode ? ` (${networkCode})` : ''}`;
    } else {
      reason = error?.message || 'Unknown Supabase error.';
    }

    const wrapped = new Error(`Supabase startup check failed for public.${table}: ${reason}`, { cause: error });
    wrapped.isRetryable = networkFailure;
    throw wrapped;
  }
}

export async function connectDatabase({
  client = supabase,
  maxAttempts = 3,
  baseDelayMs = 400,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
} = {}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await checkTable(
        client,
        'categories',
        'id',
        'backend/supabase/migrations/20260311000000_initial_schema.sql',
        1
      );
      await checkTable(
        client,
        'admin_settings',
        'admin_email',
        'backend/supabase/migrations/20261227000200_admin_email_assignment.sql',
        0
      );
      console.log('Supabase connection and required tables verified.');
      return;
    } catch (error) {
      if (!error.isRetryable || attempt === maxAttempts) {
        throw error;
      }
      await sleep(baseDelayMs * (2 ** (attempt - 1)));
    }
  }
}
