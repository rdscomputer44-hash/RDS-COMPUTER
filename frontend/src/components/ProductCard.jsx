import { ArrowUpRight, Image as ImageIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';

export default function ProductCard({ product }) {
  const { t } = useLanguage();
  const image = product.images?.[0]?.url;
  const inStock = product.stockQuantity > 0;
  const hasDiscount = product.originalPrice && Number(product.originalPrice) > Number(product.price);

  return (
    <article className="product-card-reveal group flex flex-col border border-white/10 bg-[#18181B]/45 transition-colors duration-300 hover:border-white/25 hover:bg-[#18181B]/80">
      {/* Product Visual */}
      <Link
        to={`/products/${product._id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-[#121214] p-6"
      >
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-[#B8BCC5]/30">
            <ImageIcon size={34} />
          </div>
        )}

        {/* Top Metadata */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          {product.featured ? (
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FF5C16]">
              {t('badge.featured')}
            </span>
          ) : (
            <span />
          )}

          <span
            className={`font-mono text-[10px] uppercase tracking-wider ${
              inStock ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {inStock ? t('badge.inStock') : t('badge.outOfStock')}
          </span>
        </div>
      </Link>

      {/* Product Details */}
      <div className="flex flex-1 flex-col border-t border-white/10 p-5">
        <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-[#B8BCC5]/75">
          <span className="truncate">{product.category?.name || 'Hardware'}</span>
          {product.brand && <span className="shrink-0">{product.brand}</span>}
        </div>

        <Link to={`/products/${product._id}`} className="mt-2.5 block">
          <h3 className="line-clamp-2 min-h-[2.75rem] font-display text-base font-semibold leading-snug text-white transition-colors group-hover:text-[#FF5C16]">
            {product.name}
          </h3>
        </Link>

        <div className="mt-auto pt-5">
          <div className="flex items-baseline gap-2.5">
            <strong className="font-mono text-lg font-semibold text-white">
              ₹{Number(product.price).toLocaleString('en-IN')}
            </strong>
            {hasDiscount && (
              <del className="font-mono text-xs text-[#B8BCC5]/50">
                ₹{Number(product.originalPrice).toLocaleString('en-IN')}
              </del>
            )}
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-4 flex items-center gap-2 border-t border-white/[0.08] pt-4"
          >
            {inStock ? (
              <WhatsAppButton product={product} compact className="flex-1" label={t('action.whatsapp')} />
            ) : (
              <span className="inline-flex flex-1 items-center justify-center rounded-full border border-white/10 py-2 text-xs font-medium text-[#B8BCC5]/60">
                {t('badge.outOfStock')}
              </span>
            )}
            <Link
              to={`/products/${product._id}`}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-white/15 px-3.5 text-xs font-medium text-white transition-colors hover:border-[#FF5C16] hover:text-[#FF5C16]"
              aria-label={`View details for ${product.name}`}
            >
              <span>{t('action.view')}</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
