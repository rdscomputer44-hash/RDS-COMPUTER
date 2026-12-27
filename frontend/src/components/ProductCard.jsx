import { useRef, useState } from 'react';
import { ArrowUpRight, Image as ImageIcon, Sparkles, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';

export default function ProductCard({ product }) {
  const { t } = useLanguage();
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, hovering: false });

  const image = product.images?.[0]?.url;
  const inStock = product.stockQuantity > 0;
  const hasDiscount = product.originalPrice && Number(product.originalPrice) > Number(product.price);
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  function handleMouseMove(e) {
    if (
      !cardRef.current ||
      window.innerWidth < 1024 ||
      window.matchMedia('(pointer: coarse)').matches
    ) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 11;
    const rotateX = (0.5 - y) * 11;
    setTilt({
      rotateX,
      rotateY,
      glareX: x * 100,
      glareY: y * 100,
      hovering: true,
    });
  }

  function handleMouseLeave() {
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, hovering: false });
  }

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) ${
          tilt.hovering ? 'translateY(-6px)' : 'translateY(0px)'
        }`,
        transition: tilt.hovering ? 'transform 0.08s ease-out' : 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#0e1935]/90 to-[#060c1d]/95 shadow-card backdrop-blur-xl will-change-transform hover:border-cyan-400/35 hover:shadow-glow"
    >
      {/* Dynamic Light Reflection Glare */}
      <div
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(circle 240px at ${tilt.glareX}% ${tilt.glareY}%, rgba(56, 189, 248, 0.14), transparent 70%)`,
        }}
      />

      {/* Image Container */}
      <Link to={`/products/${product._id}`} className="relative block h-52 overflow-hidden bg-[#070f22]">
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#0b1530] to-[#050a18] text-slate-600">
            <ImageIcon size={36} />
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060c1d] via-transparent to-transparent opacity-60" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.featured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-[#040814]/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300 backdrop-blur-md">
              <Sparkles size={10} /> {t('badge.featured')}
            </span>
          )}
          {hasDiscount && discountPct > 0 && (
            <span className="rounded-full bg-blue-600/90 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
              -{discountPct}%
            </span>
          )}
        </div>

        <span
          className={`absolute top-3 right-3 rounded-full border px-2.5 py-1 text-[10px] font-bold backdrop-blur-md ${
            inStock
              ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
              : 'border-rose-400/30 bg-rose-500/15 text-rose-300'
          }`}
        >
          {inStock ? t('badge.inStock') : t('badge.outOfStock')}
        </span>
      </Link>

      {/* Body */}
      <div className="relative z-20 flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1.5 text-xs font-medium text-cyan-400/90">
          <Tag size={12} />
          <span className="truncate">{product.category?.name || 'Hardware'}</span>
        </div>

        <Link to={`/products/${product._id}`} className="mt-2 block">
          <h3 className="line-clamp-2 min-h-[2.75rem] font-display text-[15px] font-bold leading-snug text-white transition-colors group-hover:text-cyan-200 sm:text-base">
            {product.name}
          </h3>
        </Link>

        {product.brand && (
          <p className="mt-1 text-xs font-medium text-slate-400">{product.brand}</p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-baseline gap-2">
            <strong className="font-display text-lg font-extrabold text-white sm:text-xl">
              ₹{Number(product.price).toLocaleString('en-IN')}
            </strong>
            {hasDiscount && (
              <del className="text-xs text-slate-500">
                ₹{Number(product.originalPrice).toLocaleString('en-IN')}
              </del>
            )}
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-30 mt-3.5 flex items-center gap-2"
          >
            {inStock ? (
              <WhatsAppButton product={product} compact className="flex-1" label={t('action.whatsapp')} />
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex flex-1 cursor-not-allowed items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300/80 opacity-80"
              >
                {t('badge.outOfStock')}
              </button>
            )}
            <Link
              to={`/products/${product._id}`}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 transition-all hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-white"
              aria-label={`View details for ${product.name}`}
            >
              <span>{t('action.view')}</span>
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
