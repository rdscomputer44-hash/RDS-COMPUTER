import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ImagePlus,
  Plus,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth as useClerkAuth } from '@clerk/react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage, invalidateApiCache } from '../services/api.js';

const blank = {
  name: '',
  category: '',
  brand: '',
  description: '',
  price: '',
  originalPrice: '',
  stockQuantity: '0',
  featured: false,
};

export default function ProductFormPage() {
  const { id } = useParams();
  const edit = Boolean(id);
  const navigate = useNavigate();
  const { getToken, isLoaded } = useClerkAuth();
  const { admin } = useAuth();

  const [form, setForm] = useState(blank);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [categoryNotice, setCategoryNotice] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryError, setNewCategoryError] = useState('');
  const [newCategoryBusy, setNewCategoryBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteUsageLoading, setDeleteUsageLoading] = useState(false);
  const [deleteProductCount, setDeleteProductCount] = useState(0);
  const [reassignTo, setReassignTo] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [images, setImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const lastPositiveStock = useRef(1);
  const newCategoryInputRef = useRef(null);
  const dropdownRef = useRef(null);

  const loadCategories = useCallback(async (signal) => {
    setCategoriesLoading(true);
    setCategoriesError('');
    try {
      const { data } = await api.get('/categories', { signal });
      setCategories(Array.isArray(data) ? data : []);
    } catch (e) {
      if (e?.name === 'CanceledError' || e?.code === 'ERR_CANCELED') return;
      setCategories([]);
      setCategoriesError(getErrorMessage(e));
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCategories(controller.signal);
    return () => controller.abort();
  }, [loadCategories]);

  useEffect(() => {
    if (!edit || !isLoaded) return undefined;
    let active = true;

    async function loadProduct() {
      try {
        const token = await getToken();
        const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
        const { data } = await api.get(`/products/${id}`, { headers });
        if (!active || !data) return;
        const stockQty = Number(data.stockQuantity) || 0;
        if (stockQty > 0) lastPositiveStock.current = stockQty;
        setForm({
          name: data.name,
          category: data.category?.id || data.category?._id || data.category || '',
          brand: data.brand || '',
          description: data.description || '',
          price: data.price,
          originalPrice: data.originalPrice ?? '',
          stockQuantity: String(stockQty),
          featured: data.featured,
        });
        setImages(data.images || []);
      } catch (e) {
        if (active) setError(getErrorMessage(e));
      }
    }

    loadProduct();
    return () => {
      active = false;
    };
  }, [id, edit, isLoaded, getToken]);

  // Close category dropdown on outside click or Escape
  useEffect(() => {
    if (!dropdownOpen) return undefined;
    function handleOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === 'Escape') setDropdownOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [dropdownOpen]);

  function field(name, value) {
    if (name === 'stockQuantity') {
      if (value === '') {
        setForm((current) => ({ ...current, stockQuantity: '' }));
        return;
      }
      const parsed = Math.max(0, Math.floor(Number(value)));
      if (Number.isNaN(parsed)) return;
      if (parsed > 0) lastPositiveStock.current = parsed;
      setForm((current) => ({ ...current, stockQuantity: String(parsed) }));
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  }

  function setStockStatus(inStock) {
    if (inStock) {
      const nextQty = Number(form.stockQuantity) > 0 ? Number(form.stockQuantity) : lastPositiveStock.current || 1;
      setForm((current) => ({ ...current, stockQuantity: String(nextQty) }));
    } else {
      const currentQty = Number(form.stockQuantity);
      if (currentQty > 0) lastPositiveStock.current = currentQty;
      setForm((current) => ({ ...current, stockQuantity: '0' }));
    }
  }

  const isInStock = Number(form.stockQuantity) > 0;
  const selectedCategory = categories.find((c) => (c.id || c._id) === form.category);

  function openNewCategory() {
    setDropdownOpen(false);
    setCreatingCategory(true);
    setNewCategoryName('');
    setNewCategoryError('');
    setCategoryNotice('');
    setTimeout(() => newCategoryInputRef.current?.focus(), 20);
  }

  function closeNewCategory() {
    setCreatingCategory(false);
    setNewCategoryName('');
    setNewCategoryError('');
  }

  async function handleCreateCategory() {
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setNewCategoryError('Category name must be between 2 and 60 characters.');
      return;
    }

    const duplicate = categories.some(
      (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setNewCategoryError(`Category "${trimmed}" already exists.`);
      return;
    }

    setNewCategoryBusy(true);
    setNewCategoryError('');
    try {
      const token = await getToken();
      if (!token) {
        throw new Error('Authentication session expired. Please sign in again.');
      }
      const { data: created } = await api.post(
        '/categories',
        { name: trimmed },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      invalidateApiCache();

      const createdId = created.id || created._id;
      const { data: refreshed } = await api.get('/categories');
      setCategories(
        Array.isArray(refreshed)
          ? refreshed
          : [...categories, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      setForm((current) => ({ ...current, category: createdId }));
      setCategoryNotice(`Category "${created.name}" created and selected.`);
      closeNewCategory();
    } catch (e) {
      setNewCategoryError(getErrorMessage(e));
    } finally {
      setNewCategoryBusy(false);
    }
  }

  async function openDeleteDialog(category) {
    if (!admin) return;
    const targetId = category.id || category._id;
    setDropdownOpen(false);
    setDeleteTarget(category);
    setDeleteUsageLoading(true);
    setDeleteProductCount(0);
    setReassignTo('');
    setDeleteError('');
    setCategoryNotice('');

    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication session expired. Please sign in again.');
      const { data } = await api.get(`/categories/${targetId}/usage`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const count = Number(data?.productCount) || 0;
      setDeleteProductCount(count);
      if (count > 0) {
        const firstOther = categories.find((c) => (c.id || c._id) !== targetId);
        setReassignTo(firstOther ? firstOther.id || firstOther._id : '');
      }
    } catch (e) {
      setDeleteError(getErrorMessage(e));
    } finally {
      setDeleteUsageLoading(false);
    }
  }

  function closeDeleteDialog() {
    if (deleteBusy) return;
    setDeleteTarget(null);
    setDeleteError('');
    setReassignTo('');
    setDeleteProductCount(0);
  }

  async function confirmDeleteCategory() {
    if (!deleteTarget || !admin) return;
    const targetId = deleteTarget.id || deleteTarget._id;

    if (deleteProductCount > 0 && !reassignTo) {
      setDeleteError('Select another category to reassign linked products before deleting.');
      return;
    }

    setDeleteBusy(true);
    setDeleteError('');
    try {
      const token = await getToken();
      if (!token) throw new Error('Authentication session expired. Please sign in again.');

      const config = {
        headers: { Authorization: `Bearer ${token}` },
        data: deleteProductCount > 0 ? { reassignTo } : undefined,
      };
      const { data } = await api.delete(`/categories/${targetId}`, config);
      invalidateApiCache();

      const { data: refreshed } = await api.get('/categories');
      setCategories(Array.isArray(refreshed) ? refreshed : []);

      setForm((current) => {
        if (current.category === targetId) {
          return { ...current, category: deleteProductCount > 0 ? reassignTo : '' };
        }
        return current;
      });

      setCategoryNotice(data?.message || `Category "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      setReassignTo('');
      setDeleteProductCount(0);
    } catch (e) {
      if (e.response?.status === 409 && e.response?.data?.productCount) {
        setDeleteProductCount(Number(e.response.data.productCount));
      }
      setDeleteError(getErrorMessage(e));
    } finally {
      setDeleteBusy(false);
    }
  }

  function pickImages(event) {
    const chosen = Array.from(event.target.files || []);
    if (images.length + files.length + chosen.length > 8) {
      setError('You can add up to 8 images.');
      return;
    }
    setFiles((current) => [...current, ...chosen]);
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.category) {
      setError('Select a product category.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) {
        throw new Error('Authentication session expired. Please sign in again.');
      }
      const headers = { Authorization: `Bearer ${token}` };

      let allImages = images;
      if (files.length) {
        const upload = new FormData();
        files.forEach((file) => upload.append('images', file));
        const { data } = await api.post('/uploads', upload, { headers });
        allImages = [...images, ...data.images];
      }
      const parsedStock = Math.max(0, Math.floor(Number(form.stockQuantity) || 0));
      const payload = {
        ...form,
        price: Number(form.price),
        originalPrice: form.originalPrice === '' ? null : Number(form.originalPrice),
        stockQuantity: parsedStock,
        availability: parsedStock > 0 ? 'Available' : 'Out of Stock',
        inStock: parsedStock > 0,
        images: allImages,
      };
      if (edit) await api.put(`/products/${id}`, payload, { headers });
      else await api.post('/products', payload, { headers });
      invalidateApiCache();
      navigate('/admin/products');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const otherCategories = deleteTarget
    ? categories.filter((c) => (c.id || c._id) !== (deleteTarget.id || deleteTarget._id))
    : [];

  return (
    <div className="space-y-5">
      <Link
        to="/admin/products"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-cyan-300"
      >
        <ArrowLeft size={15} />
        <span>Back to Products</span>
      </Link>

      <div>
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-400">
          Catalogue
        </span>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-white">
          {edit ? 'Edit Product' : 'Add a Product'}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Product information and stock are reflected on the storefront immediately.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <form className="glass-card max-w-4xl rounded-2xl p-5 sm:p-6" onSubmit={submit}>
        <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display text-sm font-bold text-white">Product Details</h2>
          <span className="text-[11px] text-slate-400">* Required</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-300">
            Product name *
            <input
              required
              minLength="2"
              maxLength="120"
              value={form.name}
              onChange={(e) => field('name', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
            />
          </label>

          {/* Custom Category Dropdown with Inline Create & Delete */}
          <div className="relative block min-w-0 text-xs font-semibold text-slate-300" ref={dropdownRef}>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="product-category-trigger">Category *</label>
              {!creatingCategory && !categoriesLoading && (
                <button
                  type="button"
                  onClick={openNewCategory}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  <Plus size={12} />
                  <span>Create New Category</span>
                </button>
              )}
            </div>

            <button
              id="product-category-trigger"
              type="button"
              disabled={categoriesLoading || Boolean(categoriesError)}
              aria-haspopup="listbox"
              aria-expanded={dropdownOpen}
              onClick={() => setDropdownOpen((o) => !o)}
              className="mt-1.5 flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-left text-xs text-white outline-none transition-colors focus:border-cyan-400/60 disabled:opacity-60"
            >
              <span className={`truncate ${selectedCategory ? 'text-white' : 'text-slate-400'}`}>
                {categoriesLoading
                  ? 'Loading categories...'
                  : categoriesError
                    ? 'Failed to load categories'
                    : selectedCategory
                      ? selectedCategory.name
                      : categories.length
                        ? 'Select category'
                        : 'No categories available'}
              </span>
              <ChevronDown
                size={15}
                className={`shrink-0 text-slate-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {dropdownOpen && (
              <div
                role="listbox"
                aria-label="Product categories"
                className="absolute right-0 left-0 z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-white/15 bg-[#070f24] p-1.5 shadow-2xl backdrop-blur-xl"
              >
                {categories.length === 0 ? (
                  <div className="px-3 py-2.5 text-[11px] text-slate-400">
                    No categories available.
                  </div>
                ) : (
                  categories.map((c) => {
                    const catId = c.id || c._id;
                    const isSelected = form.category === catId;
                    return (
                      <div
                        key={catId}
                        role="option"
                        aria-selected={isSelected}
                        className={`flex items-center justify-between gap-2 rounded-lg transition-colors ${
                          isSelected ? 'bg-blue-600/25 text-cyan-200' : 'text-slate-200 hover:bg-white/5'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            field('category', catId);
                            setDropdownOpen(false);
                            setCategoryNotice('');
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-xs font-medium"
                        >
                          <span className="truncate">{c.name}</span>
                          {isSelected && <Check size={13} className="shrink-0 text-cyan-400" />}
                        </button>

                        {admin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteDialog(c);
                            }}
                            aria-label={`Delete category ${c.name}`}
                            title={`Delete ${c.name}`}
                            className="mr-1.5 grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}

                <div className="mt-1 border-t border-white/10 pt-1">
                  <button
                    type="button"
                    onClick={openNewCategory}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-cyan-300 hover:bg-cyan-500/10"
                  >
                    <Plus size={14} />
                    <span>+ Create New Category</span>
                  </button>
                </div>
              </div>
            )}

            {creatingCategory && (
              <div
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (!newCategoryBusy) handleCreateCategory();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    closeNewCategory();
                  }
                }}
                className="mt-2.5 rounded-xl border border-cyan-400/30 bg-[#060f24] p-3"
              >
                <label htmlFor="new-category-name" className="block text-[11px] font-semibold text-cyan-300">
                  New Category Name
                </label>
                <input
                  ref={newCategoryInputRef}
                  id="new-category-name"
                  type="text"
                  maxLength={60}
                  placeholder="e.g. Monitor"
                  value={newCategoryName}
                  disabled={newCategoryBusy}
                  onChange={(e) => {
                    setNewCategoryName(e.target.value);
                    if (newCategoryError) setNewCategoryError('');
                  }}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#040814] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
                {newCategoryError && (
                  <p role="alert" className="mt-1.5 text-[11px] font-normal text-rose-300">
                    {newCategoryError}
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={newCategoryBusy}
                    onClick={handleCreateCategory}
                    className="btn-primary-tech px-3 py-1.5 text-[11px]"
                  >
                    {newCategoryBusy ? 'Adding…' : 'Add Category'}
                  </button>
                  <button
                    type="button"
                    disabled={newCategoryBusy}
                    onClick={closeNewCategory}
                    className="btn-ghost-tech px-3 py-1.5 text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {categoryNotice && (
              <p className="mt-1.5 text-[11px] font-normal text-emerald-300">{categoryNotice}</p>
            )}

            {categoriesError && (
              <span className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-normal text-rose-300">
                <span>Unable to load categories: {categoriesError}</span>
                <button
                  type="button"
                  onClick={() => loadCategories()}
                  className="font-semibold text-cyan-300 underline hover:text-cyan-200"
                >
                  Retry
                </button>
              </span>
            )}
          </div>

          <label className="block text-xs font-semibold text-slate-300">
            Brand
            <input
              maxLength="60"
              value={form.brand}
              onChange={(e) => field('brand', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
            />
          </label>

          <label className="block text-xs font-semibold text-slate-300">
            Selling price (₹) *
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(e) => field('price', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
            />
          </label>

          <label className="block text-xs font-semibold text-slate-300">
            Original price (₹)
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.originalPrice}
              onChange={(e) => field('originalPrice', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
            />
          </label>

          <label className="block text-xs font-semibold text-slate-300">
            Stock quantity *
            <input
              required
              type="number"
              min="0"
              step="1"
              value={form.stockQuantity}
              onChange={(e) => field('stockQuantity', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
            />
          </label>

          <div className="block text-xs font-semibold text-slate-300">
            Availability Status *
            <div
              role="group"
              aria-label="Product availability status"
              className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#050a18] p-1"
            >
              <button
                type="button"
                onClick={() => setStockStatus(true)}
                aria-pressed={isInStock}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                  isInStock
                    ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-300 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <CheckCircle2 size={14} />
                <span>In Stock</span>
              </button>
              <button
                type="button"
                onClick={() => setStockStatus(false)}
                aria-pressed={!isInStock}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                  !isInStock
                    ? 'border border-rose-400/40 bg-rose-500/20 text-rose-300 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <XCircle size={14} />
                <span>Out of Stock</span>
              </button>
            </div>
          </div>

          <label className="block text-xs font-semibold text-slate-300 sm:col-span-2">
            Description
            <textarea
              rows="4"
              maxLength="3000"
              value={form.description}
              onChange={(e) => field('description', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#050a18] px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400/60"
            />
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-200 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => field('featured', e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#050a18] text-cyan-500"
            />
            <span>Feature this product on the homepage</span>
          </label>
        </div>

        <div className="mt-7 mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display text-sm font-bold text-white">Product Images</h2>
          <span className="text-[11px] text-slate-400">JPEG, PNG or WebP · up to 8 images · 5 MB each</span>
        </div>

        <div className="flex flex-wrap gap-3">
          {images.map((image) => (
            <div className="relative h-20 w-20" key={image.publicId || image.url}>
              <img
                src={image.url}
                alt="Product"
                className="h-full w-full rounded-xl border border-white/10 object-cover"
              />
              <button
                type="button"
                onClick={() => setImages((current) => current.filter((entry) => entry.url !== image.url))}
                aria-label="Remove image"
                className="absolute -top-2 -right-2 grid h-6 w-6 place-items-center rounded-full bg-rose-600 text-white shadow"
              >
                <X size={13} />
              </button>
            </div>
          ))}

          {files.map((file, index) => (
            <div className="relative h-20 w-20" key={`${file.name}-${index}`}>
              <img
                src={URL.createObjectURL(file)}
                alt={file.name}
                className="h-full w-full rounded-xl border border-cyan-400/40 object-cover"
              />
              <button
                type="button"
                onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                aria-label="Remove image"
                className="absolute -top-2 -right-2 grid h-6 w-6 place-items-center rounded-full bg-rose-600 text-white shadow"
              >
                <X size={13} />
              </button>
            </div>
          ))}

          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-cyan-400/40 bg-cyan-500/5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/10">
            <ImagePlus size={20} />
            <span>Add</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={pickImages}
              className="hidden"
            />
          </label>
        </div>

        <div className="mt-7 flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:flex-wrap sm:justify-end">
          <Link to="/admin/products" className="btn-ghost-tech w-full py-2.5 text-xs sm:w-auto">
            Cancel
          </Link>
          <button className="btn-primary-tech w-full py-2.5 text-xs sm:w-auto" disabled={busy}>
            {busy ? 'Saving…' : edit ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </form>

      {/* Delete Category Confirmation & Reassignment Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-category-title"
          onClick={closeDeleteDialog}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#02050d]/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-card w-full max-w-md rounded-2xl border border-white/15 p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-300">
                  <Trash2 size={18} />
                </span>
                <div>
                  <h2 id="delete-category-title" className="font-display text-base font-bold text-white">
                    Delete “{deleteTarget.name}”
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Are you sure you want to delete this category?
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDeleteDialog}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            {deleteUsageLoading ? (
              <div className="mt-5 rounded-xl border border-white/10 bg-[#050a18] p-4 text-xs text-slate-400">
                Checking linked products…
              </div>
            ) : deleteProductCount > 0 ? (
              <div className="mt-5 space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <div className="flex items-start gap-2.5 text-xs text-amber-200">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-400" />
                  <span>
                    <strong>{deleteProductCount}</strong>{' '}
                    {deleteProductCount === 1 ? 'product is' : 'products are'} currently assigned to{' '}
                    <strong>{deleteTarget.name}</strong>. Reassign them to another category before
                    deleting.
                  </span>
                </div>

                {otherCategories.length > 0 ? (
                  <label className="block text-[11px] font-semibold text-slate-200">
                    Reassign products to *
                    <select
                      value={reassignTo}
                      onChange={(e) => setReassignTo(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#040814] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                    >
                      <option value="" className="bg-[#070d1f]">Select target category</option>
                      {otherCategories.map((c) => {
                        const cid = c.id || c._id;
                        return (
                          <option key={cid} value={cid} className="bg-[#070d1f]">
                            {c.name}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                ) : (
                  <p className="text-[11px] text-rose-300">
                    No other categories exist to reassign these products to. Create another category
                    first before deleting “{deleteTarget.name}”.
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-400">
                No products are linked to this category. This action cannot be undone.
              </p>
            )}

            {deleteError && (
              <p role="alert" className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={closeDeleteDialog}
                className="btn-ghost-tech px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  deleteBusy ||
                  deleteUsageLoading ||
                  (deleteProductCount > 0 && (!reassignTo || otherCategories.length === 0))
                }
                onClick={confirmDeleteCategory}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 size={14} />
                <span>
                  {deleteBusy
                    ? 'Deleting…'
                    : deleteProductCount > 0
                      ? 'Reassign & Delete'
                      : 'Delete'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
