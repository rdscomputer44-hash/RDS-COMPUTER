import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid.jsx';
import ProductImageZoom from '../components/ProductImageZoom.jsx';
import { RdsBrandLoader } from '../components/RdsLoader.jsx';
import WhatsAppButton from '../components/WhatsAppButton.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { cachedGet, getErrorMessage } from '../services/api.js';
import { useProductJsonLd, useSEO } from '../utils/seo.js';

export default function ProductDetailsPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [image, setImage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setProduct(null);
    setRelated([]);
    setError('');

    cachedGet(`/products/${id}`, {}, 30000)
      .then((data) => {
        if (!active) return;
        setProduct(data);
        setImage(data.images?.[0]?.url || '');

        if (data.category?.slug || data.category?._id) {
          cachedGet(
            '/products',
            { category: data.category.slug || data.category._id, limit: 5 },
            45000
          )
            .then((rel) => {
              if (!active) return;
              setRelated((rel?.products || []).filter((p) => p._id !== data._id).slice(0, 4));
            })
            .catch(() => {});
        }
      })
      .catch((e) => {
        if (active) setError(getErrorMessage(e));
      });

    return () => {
      active = false;
    };
  }, [id]);

  useSEO({
    title: product ? `${product.name} | RDS COMPUTER` : 'Product Details | RDS COMPUTER',
    description:
      product?.description?.slice(0, 155) ||
      'View product specifications, pricing, and availability at RDS COMPUTER.',
  });
  useProductJsonLd(product);

  if (error) {
    return (
      <main className="min-h-[70vh] bg-[#0A0A0B] pt-28 pb-20">
        <div className="container-rds">
          <div className="mx-auto max-w-lg border border-white/10 bg-[#18181B]/60 p-10 text-center">
            <h1 className="font-display text-2xl font-bold text-white">{t('detail.unavailableTitle')}</h1>
            <p className="mt-2 text-sm text-[#B8BCC5]">{error}</p>
            <Link to="/products" className="btn-luxury mt-6">
              {t('detail.back')}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="min-h-[75vh] bg-[#0A0A0B] pt-28 pb-20">
        <div className="container-rds">
          <RdsBrandLoader label="Loading product specifications..." />
        </div>
      </main>
    );
  }

  const inStock = product.stockQuantity > 0;
  const hasDiscount = product.originalPrice && Number(product.originalPrice) > Number(product.price);

  return (
    <main className="min-h-[75vh] bg-[#0A0A0B] pt-28 pb-24">
      <div className="container-rds">
        <Link
          to="/products"
          className="mb-8 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#B8BCC5] transition-colors hover:text-[#FF5C16]"
        >
          <ArrowLeft size={14} />
          <span>{t('detail.back')}</span>
        </Link>

        <div className="grid gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:items-start lg:gap-14">
          {/* Interactive Macro Gallery */}
          <div className="min-w-0">
            <ProductImageZoom src={image} alt={product.name} />

            {product.images?.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {product.images.map((item, idx) => (
                  <button
                    key={item.publicId || item.url || idx}
                    type="button"
                    onClick={() => setImage(item.url)}
                    className={`h-16 w-16 overflow-hidden border p-1 transition-colors ${
                      image === item.url
                        ? 'border-[#FF5C16] bg-[#18181B]'
                        : 'border-white/10 bg-[#18181B]/40 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={item.url} alt="" className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Editorial Specification Panel */}
          <div className="min-w-0 border border-white/10 bg-[#18181B]/50 p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em]">
              <span className="text-[#FF5C16]">{product.category?.name || 'Hardware'}</span>
              {product.brand && <span className="text-[#B8BCC5]">/ {product.brand}</span>}
            </div>

            <h1 className="mt-3 font-display text-[clamp(1.65rem,2.8vw,2.5rem)] font-bold leading-tight tracking-[-0.025em] text-white">
              {product.name}
            </h1>

            <div className="mt-6 flex flex-wrap items-baseline gap-3 border-t border-white/10 pt-6">
              <span className="font-mono text-3xl font-semibold text-white">
                ₹{Number(product.price).toLocaleString('en-IN')}
              </span>
              {hasDiscount && (
                <del className="font-mono text-base text-[#B8BCC5]/50">
                  ₹{Number(product.originalPrice).toLocaleString('en-IN')}
                </del>
              )}
            </div>

            <div className="mt-4">
              <span
                className={`inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider ${
                  inStock ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {inStock ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                {inStock
                  ? t('detail.inStockCount', { count: product.stockQuantity })
                  : t('badge.outOfStock')}
              </span>
            </div>

            <div className="mt-6 border-t border-white/10 pt-6">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B8BCC5]">
                {t('detail.heading')}
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#B8BCC5]">
                {product.description || t('detail.fallbackDesc')}
              </p>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {inStock ? (
                <WhatsAppButton product={product} className="w-full sm:w-auto" />
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-full border border-white/10 px-6 py-3.5 text-sm font-medium text-[#B8BCC5]/60 sm:w-auto"
                >
                  {t('badge.outOfStock')}
                </button>
              )}
              <Link to="/contact" className="btn-luxury-outline w-full sm:w-auto">
                {t('nav.contact')}
              </Link>
            </div>

            <div className="mt-8 flex items-start gap-3 border-t border-white/10 pt-6 text-xs text-[#B8BCC5]">
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#FF5C16]" />
              <div>
                <div className="font-semibold text-white">{t('detail.questionTitle')}</div>
                <p className="mt-0.5">{t('detail.questionDesc')}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-20 border-t border-white/10 pt-14">
            <div className="mb-8">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FF5C16]">
                {t('detail.relatedEyebrow', { category: product.category?.name || 'Hardware' })}
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                {t('detail.relatedTitle')}
              </h2>
            </div>
            <ProductGrid products={related} loading={false} />
          </section>
        )}
      </div>
    </main>
  );
}
