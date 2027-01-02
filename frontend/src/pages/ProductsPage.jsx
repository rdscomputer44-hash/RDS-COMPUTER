import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { cachedGet, getErrorMessage } from '../services/api.js';
import { useSEO } from '../utils/seo.js';

export default function ProductsPage({ categorySlug, newOnly = false }) {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const [query, setQuery] = useState(search);
  const [category, setCategory] = useState(categorySlug || '');
  const [availability, setAvailability] = useState('');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setQuery(search);
  }, [search]);

  useEffect(() => {
    setCategory(categorySlug || '');
  }, [categorySlug]);

  useEffect(() => {
    cachedGet('/categories', {}, 0)
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch((e) => setError(getErrorMessage(e)));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = query.trim();
      if (trimmed !== search) {
        const next = new URLSearchParams(searchParams);
        if (trimmed) next.set('search', trimmed);
        else next.delete('search');
        setSearchParams(next, { replace: true });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, search, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = { limit: 60 };
    if (category) params.category = category;
    if (search) params.search = search;
    if (availability) params.availability = availability;

    cachedGet('/products', params, 0)
      .then((data) => {
        if (!active) return;
        const list = data?.products || [];
        const sorted = newOnly
          ? [...list].sort(
              (a, b) => new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime()
            )
          : list;
        setProducts(sorted);
        setTotal(data?.total || 0);
        setError('');
      })
      .catch((e) => {
        if (active) setError(getErrorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, search, availability, newOnly]);

  const activeCategoryName = category
    ? categories.find((item) => item.slug === category)?.name || t('products.defaultTitle')
    : newOnly
      ? t('home.newTitle')
      : t('products.defaultTitle');

  useSEO({
    title: `${activeCategoryName} | RDS COMPUTER`,
    description: newOnly
      ? 'Explore the latest laptops, desktops, printers, and accessories just added at RDS COMPUTER.'
      : `Browse ${activeCategoryName.toLowerCase()} at RDS COMPUTER. Real-time stock availability and direct WhatsApp enquiry.`,
  });

  function handleSubmit(event) {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (query.trim()) next.set('search', query.trim());
    else next.delete('search');
    setSearchParams(next);
  }

  return (
    <main className="min-h-[75vh] bg-[#0A0A0B] pt-28 pb-24">
      <div className="container-rds">
        <div className="mb-10 border-b border-white/10 pb-8">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5C16]">
            {newOnly ? t('home.newEyebrow') : t('products.eyebrow')}
          </span>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
            <h1 className="font-display text-[clamp(2rem,4vw,3.5rem)] font-bold tracking-[-0.03em] text-white">
              {activeCategoryName}
            </h1>
            {!loading && (
              <span className="font-mono text-xs text-[#B8BCC5]">
                {t('products.showing', { shown: products.length, total })}
              </span>
            )}
          </div>
          <p className="mt-2 max-w-2xl text-sm text-[#B8BCC5]">
            {newOnly ? t('home.newSubtitle') : t('products.subtitle')}
          </p>
        </div>

        {/* Architectural Filter Bar */}
        <div className="mb-10 flex flex-col gap-3 border border-white/10 bg-[#18181B]/50 p-3 md:flex-row md:items-center">
          <form
            onSubmit={handleSubmit}
            className="flex min-w-0 flex-1 items-center gap-2.5 border border-white/10 bg-[#0A0A0B] px-3.5 py-2.5 focus-within:border-[#FF5C16]"
          >
            <Search size={16} className="shrink-0 text-[#FF5C16]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('products.searchPlaceholder')}
              className="w-full bg-transparent text-sm text-white placeholder-[#B8BCC5]/50 outline-none"
              aria-label="Search products"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="p-1 text-[#B8BCC5] hover:text-white"
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </form>

          <div className="flex flex-col gap-3 min-[420px]:flex-row md:flex-nowrap">
            <div className="flex min-w-0 flex-1 items-center gap-2 border border-white/10 bg-[#0A0A0B] px-3.5 py-2.5 text-[#B8BCC5] md:flex-initial">
              <SlidersHorizontal size={14} className="shrink-0 text-[#FF5C16]" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter by category"
                className="w-full bg-transparent text-xs font-medium text-white outline-none"
              >
                <option value="" className="bg-[#0A0A0B]">
                  {t('products.allCategories')}
                </option>
                {categories.map((item) => (
                  <option key={item._id} value={item.slug} className="bg-[#0A0A0B]">
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              aria-label="Filter by availability"
              className="flex-1 border border-white/10 bg-[#0A0A0B] px-3.5 py-2.5 text-xs font-medium text-white outline-none sm:flex-initial"
            >
              <option value="" className="bg-[#0A0A0B]">
                {t('products.allItems')}
              </option>
              <option value="available" className="bg-[#0A0A0B]">
                {t('badge.inStock')}
              </option>
              <option value="out-of-stock" className="bg-[#0A0A0B]">
                {t('badge.outOfStock')}
              </option>
            </select>
          </div>
        </div>

        <ProductGrid products={products} loading={loading} error={error} skeletonCount={8} />
      </div>
    </main>
  );
}
