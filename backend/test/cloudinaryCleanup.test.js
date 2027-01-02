import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanupUnusedProductImages, extractPublicIds, isManagedProductPublicId } from '../src/config/cloudinary.js';

function createMockSupabase(remainingProducts = [], shouldError = false) {
  return {
    from() {
      return {
        select() {
          return {
            async neq() {
              if (shouldError) {
                return { data: null, error: { message: 'DB read failed' } };
              }
              return { data: remainingProducts, error: null };
            }
          };
        }
      };
    }
  };
}

test('extractPublicIds deduplicates valid publicId values', () => {
  const ids = extractPublicIds([
    { url: 'https://res.cloudinary.com/demo/image/upload/a.jpg', publicId: 'rds-computer/products/a' },
    { url: 'https://res.cloudinary.com/demo/image/upload/a.jpg', publicId: 'rds-computer/products/a' },
    { url: 'https://res.cloudinary.com/demo/image/upload/b.jpg', publicId: '' },
    { url: 'https://res.cloudinary.com/demo/image/upload/c.jpg' }
  ]);
  assert.deepEqual(ids, ['rds-computer/products/a']);
});

test('isManagedProductPublicId blocks unrelated shop, logo, and banner assets', () => {
  assert.equal(isManagedProductPublicId('rds-computer/products/laptop-1'), true);
  assert.equal(isManagedProductPublicId('rds-computer/shop/shop-1'), false);
  assert.equal(isManagedProductPublicId('rds-computer/logo/brand-logo'), false);
  assert.equal(isManagedProductPublicId('banner-hero'), false);
});

test('cleanupUnusedProductImages deletes unused product images and handles missing Cloudinary assets', async () => {
  const destroyed = [];
  const cloudinaryClient = {
    uploader: {
      async destroy(publicId) {
        destroyed.push(publicId);
        if (publicId === 'rds-computer/products/missing') {
          return { result: 'not found' };
        }
        return { result: 'ok' };
      }
    }
  };

  const result = await cleanupUnusedProductImages({
    adminSupabase: createMockSupabase([]),
    productId: 'prod-1',
    candidatePublicIds: ['rds-computer/products/p1', 'rds-computer/products/missing'],
    cloudinaryClient,
    sleep: async () => {}
  });

  assert.deepEqual(destroyed, ['rds-computer/products/p1', 'rds-computer/products/missing']);
  assert.deepEqual(result.deleted, ['rds-computer/products/p1']);
  assert.deepEqual(result.alreadyMissing, ['rds-computer/products/missing']);
  assert.deepEqual(result.failed, []);
});

test('cleanupUnusedProductImages preserves images still used by another product and skips unrelated assets', async () => {
  const destroyed = [];
  const cloudinaryClient = {
    uploader: {
      async destroy(publicId) {
        destroyed.push(publicId);
        return { result: 'ok' };
      }
    }
  };

  const remainingProducts = [
    { id: 'prod-2', images: [{ url: 'https://example.com/shared.jpg', publicId: 'rds-computer/products/shared' }] }
  ];

  const result = await cleanupUnusedProductImages({
    adminSupabase: createMockSupabase(remainingProducts),
    productId: 'prod-1',
    candidatePublicIds: [
      'rds-computer/products/shared',
      'rds-computer/products/only-mine',
      'rds-computer/shop/interior'
    ],
    cloudinaryClient,
    sleep: async () => {}
  });

  assert.deepEqual(destroyed, ['rds-computer/products/only-mine']);
  assert.deepEqual(result.deleted, ['rds-computer/products/only-mine']);
  assert.deepEqual(result.skipped, [
    { publicId: 'rds-computer/shop/interior', reason: 'unrelated_asset' },
    { publicId: 'rds-computer/products/shared', reason: 'in_use_by_other_product' }
  ]);
  assert.deepEqual(result.failed, []);
});

test('cleanupUnusedProductImages retries transient errors and reports persistent failures', async () => {
  let attempts = 0;
  const cloudinaryClient = {
    uploader: {
      async destroy() {
        attempts += 1;
        throw new Error('Cloudinary API timeout');
      }
    }
  };

  const result = await cleanupUnusedProductImages({
    adminSupabase: createMockSupabase([]),
    productId: 'prod-1',
    candidatePublicIds: ['rds-computer/products/fail-img'],
    cloudinaryClient,
    sleep: async () => {}
  });

  assert.equal(attempts, 2);
  assert.deepEqual(result.deleted, []);
  assert.equal(result.failed.length, 1);
  assert.equal(result.failed[0].publicId, 'rds-computer/products/fail-img');
  assert.match(result.failed[0].error, /Cloudinary API timeout/);
});
