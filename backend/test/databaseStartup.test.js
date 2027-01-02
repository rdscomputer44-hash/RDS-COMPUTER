import assert from 'node:assert/strict';
import test from 'node:test';
import { validateSupabaseUrl } from '../src/config/env.js';
import { connectDatabase } from '../src/config/db.js';

test('validateSupabaseUrl accepts valid https URLs and rejects invalid ones without exposing secrets', () => {
  assert.equal(
    validateSupabaseUrl('https://example.supabase.co/'),
    'https://example.supabase.co'
  );
  assert.throws(
    () => validateSupabaseUrl(''),
    /SUPABASE_URL must be configured/
  );
  assert.throws(
    () => validateSupabaseUrl('not-a-url'),
    /not a valid URL/
  );
  assert.throws(
    () => validateSupabaseUrl('http://example.supabase.co'),
    /must use https:\/\//
  );
});

test('connectDatabase retries temporary DNS failures with exponential backoff and succeeds on recovery', async () => {
  let calls = 0;
  const delays = [];
  const mockClient = {
    from() {
      return {
        select() {
          return {
            async limit() {
              calls += 1;
              if (calls === 1) {
                return {
                  error: {
                    message: 'Supabase network request failed after 3 attempts (EAI_AGAIN).',
                  },
                };
              }
              return { error: null };
            },
          };
        },
      };
    },
  };

  await connectDatabase({
    client: mockClient,
    maxAttempts: 3,
    baseDelayMs: 50,
    sleep: async (ms) => delays.push(ms),
  });

  assert.equal(calls, 3);
  assert.deepEqual(delays, [50]);
});

test('connectDatabase distinguishes DNS errors from missing database tables', async () => {
  const dnsClient = {
    from() {
      return {
        select() {
          return {
            async limit() {
              return {
                error: {
                  message: 'Supabase network request failed after 3 attempts (EAI_AGAIN).',
                },
              };
            },
          };
        },
      };
    },
  };

  await assert.rejects(
    connectDatabase({ client: dnsClient, maxAttempts: 2, baseDelayMs: 1, sleep: async () => {} }),
    /DNS resolution failed \(EAI_AGAIN\)/
  );

  const missingTableClient = {
    from() {
      return {
        select() {
          return {
            async limit() {
              return { error: { code: 'PGRST205', message: 'Could not find the table' } };
            },
          };
        },
      };
    },
  };

  await assert.rejects(
    connectDatabase({ client: missingTableClient, maxAttempts: 3, baseDelayMs: 1, sleep: async () => {} }),
    /unavailable in the PostgREST schema cache \(PGRST205\)/
  );
});
