import { cleanupUnusedProductImages, extractPublicIds } from '../config/cloudinary.js';
import { publicSupabase } from '../config/supabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isUuid, mapProduct, throwDatabaseError } from '../utils/database.js';

function badRequest(message) {
  throw Object.assign(new Error(message), { status: 400 });
}

function throwProductWriteError(error) {
  if (error?.code === '23503') badRequest('Select an existing category.');
  throwDatabaseError(error);
}

function parseImages(value, fallback = []) {
  if (value === undefined) return fallback;
  let images = value;
  if (typeof value === 'string') {
    try {
      images = JSON.parse(value);
    } catch {
      badRequest('Images must be a valid JSON array.');
    }
  }
  if (!Array.isArray(images) || images.length > 8) {
    badRequest('A product can have up to 8 images.');
  }
  for (const image of images) {
    if (
      !image
      || typeof image.url !== 'string'
      || !/^https?:\/\//i.test(image.url)
      || (image.publicId !== undefined && typeof image.publicId !== 'string')
    ) {
      badRequest('Each product image must include a valid URL.');
    }
  }
  return images.map(({ url, publicId = '' }) => ({ url, publicId }));
}

function parseBoolean(value, fallback = false) {
  if (value === undefined) return fallback;
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  badRequest('Featured must be true or false.');
}

function productInput(body = {}, existing = {}) {
  const name = String(body.name ?? existing.name ?? '').trim();
  const categoryId = body.category ?? body.category_id ?? existing.category_id ?? existing.category?._id ?? '';
  const priceValue = body.price ?? body.selling_price ?? existing.selling_price;
  const stockValue = body.stockQuantity ?? body.stock_quantity ?? existing.stock_quantity;
  const originalRaw = body.originalPrice === undefined
    ? (body.original_price === undefined ? existing.original_price : body.original_price)
    : body.originalPrice;
  const sellingPrice = priceValue === '' || priceValue === null || priceValue === undefined
    ? Number.NaN
    : Number(priceValue);
  const requestedStatus = typeof body.availability === 'string' ? body.availability.trim().toLowerCase() : '';
  const stockQuantityRaw = stockValue === '' || stockValue === null || stockValue === undefined
    ? Number.NaN
    : Number(stockValue);
  const stockQuantity = requestedStatus === 'out of stock' || body.inStock === false
    ? 0
    : stockQuantityRaw;
  const originalPrice = originalRaw === '' || originalRaw === null || originalRaw === undefined
    ? null
    : Number(originalRaw);
  const brand = String(body.brand ?? existing.brand ?? '').trim();
  const description = String(body.description ?? existing.description ?? '').trim();

  if (name.length < 2 || name.length > 120) badRequest('Product name must be between 2 and 120 characters.');
  if (!isUuid(categoryId)) badRequest('Select a valid product category.');
  if (!Number.isFinite(sellingPrice) || sellingPrice < 0) badRequest('Enter a valid selling price.');
  if (!Number.isInteger(stockQuantity) || stockQuantity < 0) badRequest('Stock must be a non-negative whole number.');
  if (originalPrice !== null && (!Number.isFinite(originalPrice) || originalPrice < 0)) {
    badRequest('Enter a valid original price.');
  }
  if (brand.length > 60) badRequest('Brand must not exceed 60 characters.');
  if (description.length > 3000) badRequest('Description must not exceed 3000 characters.');

  return {
    name,
    brand,
    category_id: categoryId,
    description,
    selling_price: sellingPrice,
    original_price: originalPrice,
    stock_quantity: stockQuantity,
    featured: parseBoolean(body.featured, existing.featured ?? false),
    images: parseImages(body.images, existing.images || [])
  };
}

export const listProducts = asyncHandler(async (req, res) => {
  const page = Math.min(1_000_000, Math.max(1, Number.parseInt(req.query.page, 10) || 1));
  const limit = Math.min(60, Math.max(1, Number.parseInt(req.query.limit, 10) || 24));
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim().slice(0, 100) : '';
  const featured = req.query.featured === undefined
    ? null
    : req.query.featured === 'true'
      ? true
      : req.query.featured === 'false'
        ? false
        : undefined;
  const availability = typeof req.query.availability === 'string' ? req.query.availability : '';
  if (featured === undefined) badRequest('Featured filter must be true or false.');
  if (availability && !['available', 'out-of-stock'].includes(availability)) {
    badRequest('Availability filter must be available or out-of-stock.');
  }

  const { data, error } = await publicSupabase.rpc('search_catalog_products', {
    p_search: search || null,
    p_category: category || null,
    p_featured: featured,
    p_availability: availability || null,
    p_limit: limit,
    p_offset: (page - 1) * limit
  });
  throwDatabaseError(error);
  if (!data || !Array.isArray(data.products)) throw new Error('Supabase returned an invalid product list.');
  res.json({ ...data, products: data.products });
});

export const getProduct = asyncHandler(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ message: 'Invalid product identifier.' });
  const { data, error } = await publicSupabase
    .from('products')
    .select('*,category:categories!products_category_id_fkey(id,name,slug)')
    .eq('id', req.params.id)
    .maybeSingle();
  throwDatabaseError(error);
  if (!data) return res.status(404).json({ message: 'Product not found.' });
  res.json(mapProduct(data));
});

export const createProduct = asyncHandler(async (req, res) => {
  const input = productInput(req.body);
  const { data, error } = await req.adminSupabase
    .from('products')
    .insert(input)
    .select('*,category:categories!products_category_id_fkey(id,name,slug)')
    .single();
  throwProductWriteError(error);
  res.status(201).json(mapProduct(data));
});

export const updateProduct = asyncHandler(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ message: 'Invalid product identifier.' });
  const { data: existing, error: findError } = await req.adminSupabase
    .from('products')
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();
  throwDatabaseError(findError);
  if (!existing) return res.status(404).json({ message: 'Product not found.' });

  const input = productInput(req.body, existing);
  const { data, error } = await req.adminSupabase
    .from('products')
    .update(input)
    .eq('id', req.params.id)
    .select('*,category:categories!products_category_id_fkey(id,name,slug)')
    .maybeSingle();
  throwProductWriteError(error);
  if (!data) return res.status(404).json({ message: 'Product not found.' });

  const nextIds = new Set(extractPublicIds(data.images));
  const removedIds = extractPublicIds(existing.images).filter((id) => !nextIds.has(id));
  const imageCleanup = removedIds.length > 0
    ? await cleanupUnusedProductImages({
        adminSupabase: req.adminSupabase,
        productId: req.params.id,
        candidatePublicIds: removedIds
      })
    : null;

  const response = mapProduct(data);
  if (imageCleanup) {
    response.imageCleanup = imageCleanup;
    if (imageCleanup.failed.length > 0) {
      response.imageCleanupWarning = 'Product updated, but some old Cloudinary images failed to delete.';
    }
  }
  res.json(response);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ message: 'Invalid product identifier.' });
  const { data, error } = await req.adminSupabase
    .from('products')
    .delete()
    .eq('id', req.params.id)
    .select('id, images')
    .maybeSingle();
  throwDatabaseError(error);
  if (!data) return res.status(404).json({ message: 'Product not found.' });

  const candidatePublicIds = extractPublicIds(data.images);
  const imageCleanup = await cleanupUnusedProductImages({
    adminSupabase: req.adminSupabase,
    productId: req.params.id,
    candidatePublicIds
  });

  const message = imageCleanup.failed.length > 0
    ? 'Product deleted, but some Cloudinary images failed to clean up.'
    : 'Product deleted.';

  res.json({ message, imageCleanup });
});
