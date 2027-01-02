import { v2 as cloudinary } from 'cloudinary';

const UNRELATED_ASSET_PATTERN = /^(?:rds-computer\/)?(?:shop|logo|banner|branding)(?:\/|-|_|$)/i;

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

export function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured. Set its credentials in backend/.env.');
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
  return cloudinary;
}

export function extractPublicIds(images = []) {
  if (!Array.isArray(images)) return [];
  const ids = new Set();
  for (const img of images) {
    const id = typeof img?.publicId === 'string' ? img.publicId.trim() : '';
    if (id) ids.add(id);
  }
  return Array.from(ids);
}

export function isManagedProductPublicId(publicId) {
  if (typeof publicId !== 'string') return false;
  const trimmed = publicId.trim();
  if (!trimmed) return false;
  if (UNRELATED_ASSET_PATTERN.test(trimmed)) return false;
  return true;
}

async function findReferencedPublicIds(adminSupabase, excludeProductId, candidateIds) {
  if (!adminSupabase || candidateIds.length === 0) return new Set();
  const candidateSet = new Set(candidateIds);
  const { data, error } = await adminSupabase
    .from('products')
    .select('id, images')
    .neq('id', excludeProductId);

  if (error) {
    throw new Error(`Failed to verify shared product image references: ${error.message || 'Database error'}`);
  }

  const referenced = new Set();
  for (const row of data || []) {
    for (const id of extractPublicIds(row.images)) {
      if (candidateSet.has(id)) referenced.add(id);
    }
  }
  return referenced;
}

async function destroyWithRetry(
  cloudinaryClient,
  publicId,
  { maxAttempts = 2, baseDelayMs = 150, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}
) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await cloudinaryClient.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true
      });
      const result = response?.result;
      if (result === 'ok') return { status: 'deleted', publicId };
      if (result === 'not found') return { status: 'already_missing', publicId };
      throw new Error(`Unexpected Cloudinary destroy result: ${result || 'unknown'}`);
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        await sleep(baseDelayMs * (2 ** (attempt - 1)));
      }
    }
  }
  throw lastError;
}

export async function cleanupUnusedProductImages({
  adminSupabase,
  productId,
  candidatePublicIds = [],
  cloudinaryClient,
  sleep
}) {
  const uniqueIds = Array.from(
    new Set(candidatePublicIds.map((id) => (typeof id === 'string' ? id.trim() : '')).filter(Boolean))
  );

  const summary = {
    deleted: [],
    alreadyMissing: [],
    skipped: [],
    failed: []
  };

  if (uniqueIds.length === 0) return summary;

  const eligibleIds = [];
  for (const publicId of uniqueIds) {
    if (!isManagedProductPublicId(publicId)) {
      summary.skipped.push({ publicId, reason: 'unrelated_asset' });
    } else {
      eligibleIds.push(publicId);
    }
  }

  if (eligibleIds.length === 0) return summary;

  let referencedIds;
  try {
    referencedIds = await findReferencedPublicIds(adminSupabase, productId, eligibleIds);
  } catch (error) {
    console.error('[Cloudinary Cleanup Error]', {
      productId,
      message: error.message
    });
    for (const publicId of eligibleIds) {
      summary.failed.push({ publicId, error: error.message });
    }
    return summary;
  }

  const toDelete = [];
  for (const publicId of eligibleIds) {
    if (referencedIds.has(publicId)) {
      summary.skipped.push({ publicId, reason: 'in_use_by_other_product' });
    } else {
      toDelete.push(publicId);
    }
  }

  if (toDelete.length === 0) return summary;

  let client;
  try {
    client = cloudinaryClient || configureCloudinary();
  } catch (error) {
    console.error('[Cloudinary Cleanup Error]', {
      productId,
      message: error.message
    });
    for (const publicId of toDelete) {
      summary.failed.push({ publicId, error: error.message });
    }
    return summary;
  }

  for (const publicId of toDelete) {
    try {
      const outcome = await destroyWithRetry(client, publicId, { sleep });
      if (outcome.status === 'deleted') {
        summary.deleted.push(publicId);
      } else {
        summary.alreadyMissing.push(publicId);
      }
    } catch (error) {
      console.error('[Cloudinary Cleanup Error]', {
        productId,
        publicId,
        message: error?.message || 'Cloudinary deletion failed'
      });
      summary.failed.push({
        publicId,
        error: error?.message || 'Cloudinary deletion failed'
      });
    }
  }

  return summary;
}
