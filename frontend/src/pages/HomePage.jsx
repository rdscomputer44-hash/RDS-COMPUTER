import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Clock, ExternalLink, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import HeroSection from '../components/HeroSection.jsx';
import CategoryShowcase from '../components/CategoryShowcase.jsx';
import ProductGrid from '../components/ProductGrid.jsx';
import ShopPhotoCarousel from '../components/ShopPhotoCarousel.jsx';
import WhatsAppButton from '../components/WhatsAppButton.jsx';
import AnimatedCounter from '../components/AnimatedCounter.jsx';
import {
  formatBusinessAddress,
  formatBusinessHours,
  useBusinessProfile,
} from '../context/BusinessProfileContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { cachedGet, getErrorMessage } from '../services/api.js';
import { gsap, prefersReducedMotion } from '../utils/gsapSetup.js';
import { useSEO } from '../utils/seo.js';

export default function HomePage() {
  const { t } = useLanguage();
  const { businessProfile } = useBusinessProfile();
  const pageRef = useRef(null);
  const discoveryImgRef = useRef(null);

  const businessName = businessProfile?.businessName || 'RDS COMPUTER';
  const fullAddress = formatBusinessAddress(businessProfile);
  const hoursText = formatBusinessHours(businessProfile);
  const phone = businessProfile?.supportPhone || businessProfile?.mobileNumber || '';
  const email = businessProfile?.supportEmail || '';
  const mapsUrl = businessProfile?.googleMapsUrl || '';
  const websiteUrl = businessProfile?.websiteUrl || '';

  useSEO({
    title: `${businessName} | Technology. Built For You.`,
    description:
      businessProfile?.description ||
      'Curated laptops, custom desktops, CPUs, monitors, printers, CCTV cameras and accessories at RDS COMPUTER.',
  });

  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [laptops, setLaptops] = useState([]);
  const [latest, setLatest] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      cachedGet('/categories', {}, 0),
      cachedGet('/products', { featured: 'true', limit: 6 }, 0),
      cachedGet('/products', { category: 'laptops', limit: 4 }, 0).catch(() => null),
      cachedGet('/products', { limit: 8 }, 0),
    ])
      .then(([cats, featureRes, laptopRes, latestRes]) => {
        if (!active) return;
        setCategories(Array.isArray(cats) ? cats : []);
        setFeatured(featureRes?.products || []);
        setLaptops(laptopRes?.products || []);
        setLatest((latestRes?.products || []).slice(0, 4));
        setTotalProducts(latestRes?.total || 0);
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // GSAP ScrollTrigger Choreography for Scenes 2-6
  useEffect(() => {
    const root = pageRef.current;
    if (!root || loading || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      // Scene 2: Discovery image scale on scroll
      if (discoveryImgRef.current) {
        gsap.fromTo(
          discoveryImgRef.current,
          { scale: 0.92 },
          {
            scale: 1.04,
            ease: 'none',
            scrollTrigger: {
              trigger: discoveryImgRef.current,
              start: 'top 85%',
              end: 'bottom 20%',
              scrub: true,
            },
          }
        );
      }

      // Scene 2: Category names stagger reveal
      gsap.fromTo(
        '.category-reveal-item',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.04,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#categories',
            start: 'top 80%',
            once: true,
          },
        }
      );

      // Scene 3: Editorial featured rows reveal
      gsap.utils.toArray('.featured-story-row').forEach((row) => {
        gsap.fromTo(
          row,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: row,
              start: 'top 82%',
              once: true,
            },
          }
        );
      });

      // Scene 4: Product cards stagger
      gsap.fromTo(
        '.product-card-reveal',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.latest-grid-section',
            start: 'top 82%',
            once: true,
          },
        }
      );
    }, root);

    return () => ctx.revert();
  }, [loading, featured.length, categories.length]);

  const isLaptopItem = (item) =>
    /laptop/i.test(`${item?.category?.slug || ''} ${item?.category?.name || ''} ${item?.name || ''}`);
  const catalogLaptops = [
    ...laptops,
    ...featured.filter(isLaptopItem),
    ...latest.filter(isLaptopItem),
  ].filter((item, index, arr) => item?._id && arr.findIndex((p) => p._id === item._id) === index);

  const heroPool = catalogLaptops.length > 0 ? catalogLaptops : featured.length > 0 ? featured : latest;
  const discoveryProduct = featured[1] || featured[0] || latest[0] || null;
  const editorialShowcase = featured.slice(0, 3);

  return (
    <main ref={pageRef} className="bg-[#0A0A0B]">
      {/* SCENE 1 — 6-Layer Cinematic Hero */}
      <HeroSection heroProducts={heroPool} />

      {/* SCENE 2 — Product Discovery (Warm Ivory #F5F2EB Transition) */}
      <section
        id="categories"
        className="scroll-mt-20 bg-[#F5F2EB] py-20 text-[#0A0A0B] sm:py-28"
      >
        <div className="container-rds">
          <div className="grid items-center gap-10 border-b border-[#0A0A0B]/15 pb-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5C16]">
                01 / {t('home.categoriesEyebrow')}
              </span>
              <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.03em] text-[#0A0A0B]">
                {t('home.categoriesTitle')}
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-[#18181B]/75">
                {t('home.categoriesSubtitle')}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-[#0A0A0B]/15 pt-6 sm:max-w-sm">
                <div>
                  <div className="font-display text-3xl font-bold text-[#0A0A0B]">
                    <AnimatedCounter value={categories.length || 12} />
                  </div>
                  <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#18181B]/65">
                    {t('home.statCategories')}
                  </div>
                </div>
                <div>
                  <div className="font-display text-3xl font-bold text-[#0A0A0B]">
                    <AnimatedCounter value={totalProducts} suffix="+" />
                  </div>
                  <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#18181B]/65">
                    {t('home.statProducts')}
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Link to="/products" className="btn-luxury-dark">
                  <span>{t('home.viewAll')}</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            {/* Scaling Discovery Product Visual */}
            <div className="relative overflow-hidden bg-[#ECE8DF] p-8 sm:p-12">
              <div ref={discoveryImgRef} className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src={discoveryProduct?.images?.[0]?.url || '/images/shop image 2.jpg'}
                  alt={discoveryProduct?.name || 'RDS Computer Hardware'}
                  loading="lazy"
                  className="h-full w-full object-contain drop-shadow-[0_24px_36px_rgba(10,10,11,0.18)]"
                />
              </div>
              {discoveryProduct && (
                <div className="mt-4 flex items-center justify-between border-t border-[#0A0A0B]/10 pt-3">
                  <span className="truncate font-display text-sm font-semibold text-[#0A0A0B]">
                    {discoveryProduct.name}
                  </span>
                  <Link
                    to={`/products/${discoveryProduct._id}`}
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#FF5C16] hover:underline"
                  >
                    <span>{t('action.view')}</span>
                    <ArrowUpRight size={13} />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Scene 4 (Integrated) — Architectural Category Grid */}
          <div className="pt-14">
            {error ? (
              <div className="border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700">
                {error}
              </div>
            ) : (
              <CategoryShowcase categories={categories} loading={loading} tone="ivory" />
            )}
          </div>
        </div>
      </section>

      {/* SCENE 3 — Featured Electronics (Alternating Editorial Presentation) */}
      <section className="bg-[#0A0A0B] py-20 sm:py-28">
        <div className="container-rds">
          <div className="mb-14 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-8">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5C16]">
                02 / {t('home.topPicksEyebrow')}
              </span>
              <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,3rem)] font-bold tracking-[-0.03em] text-white">
                {t('home.popularTitle')}
              </h2>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#B8BCC5] transition-colors hover:text-[#FF5C16]"
            >
              <span>{t('home.viewProducts')}</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {editorialShowcase.length > 0 ? (
            <div className="space-y-16 sm:space-y-24">
              {editorialShowcase.map((item, idx) => {
                const reversed = idx % 2 === 1;
                const img = item.images?.[0]?.url;
                const inStock = item.stockQuantity > 0;
                return (
                  <article
                    key={item._id}
                    className="featured-story-row grid items-center gap-8 lg:grid-cols-2 lg:gap-16"
                  >
                    <Link
                      to={`/products/${item._id}`}
                      className={`group relative block overflow-hidden bg-[#18181B] p-8 sm:p-12 ${
                        reversed ? 'lg:order-2' : ''
                      }`}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        {img ? (
                          <img
                            src={img}
                            alt={item.name}
                            loading="lazy"
                            className="h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                        ) : (
                          <div className="grid h-full w-full place-items-center text-sm text-[#B8BCC5]">
                            {item.name}
                          </div>
                        )}
                      </div>
                    </Link>

                    <div className={reversed ? 'lg:order-1' : ''}>
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em]">
                        <span className="text-[#FF5C16]">
                          {String(idx + 1).padStart(2, '0')} · {item.category?.name || 'Hardware'}
                        </span>
                        {item.brand && <span className="text-[#B8BCC5]">/ {item.brand}</span>}
                      </div>

                      <h3 className="mt-4 font-display text-[clamp(1.6rem,2.8vw,2.5rem)] font-bold leading-tight tracking-[-0.025em] text-white">
                        {item.name}
                      </h3>

                      <p className="mt-4 line-clamp-3 max-w-lg text-sm leading-relaxed text-[#B8BCC5] sm:text-base">
                        {item.description || t('detail.fallbackDesc')}
                      </p>

                      <div className="mt-6 flex flex-wrap items-baseline gap-4 border-t border-white/10 pt-6">
                        <span className="font-mono text-2xl font-semibold text-white">
                          ₹{Number(item.price).toLocaleString('en-IN')}
                        </span>
                        <span
                          className={`font-mono text-xs uppercase tracking-wider ${
                            inStock ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {inStock ? t('badge.inStock') : t('badge.outOfStock')}
                        </span>
                      </div>

                      <div className="mt-7 flex flex-wrap items-center gap-3">
                        <Link to={`/products/${item._id}`} className="btn-luxury">
                          <span>{t('action.view')}</span>
                          <ArrowUpRight size={16} />
                        </Link>
                        {inStock && <WhatsAppButton product={item} />}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <ProductGrid products={featured} loading={loading} error={error} skeletonCount={4} />
          )}
        </div>
      </section>

      {/* SCENE 4 — Latest Showroom Arrivals */}
      <section className="latest-grid-section border-t border-white/10 bg-[#0A0A0B] py-20 sm:py-24">
        <div className="container-rds">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5C16]">
                03 / {t('home.newEyebrow')}
              </span>
              <h2 className="mt-3 font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold tracking-[-0.03em] text-white">
                {t('home.newTitle')}
              </h2>
              <p className="mt-2 text-sm text-[#B8BCC5]">{t('home.newSubtitle')}</p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#B8BCC5] transition-colors hover:text-[#FF5C16]"
            >
              <span>{t('home.viewAll')}</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <ProductGrid products={latest} loading={loading} error={error} skeletonCount={4} />
        </div>
      </section>

      {/* SCENE 5 — Shop Experience (Real Showroom Photographs) */}
      <section className="border-t border-white/10 bg-[#18181B] py-20 sm:py-28">
        <div className="container-rds">
          <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5C16]">
                04 / SHOWROOM
              </span>
              <h2 className="mt-3 font-display text-[clamp(1.85rem,3.5vw,3rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">
                {businessName}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#B8BCC5] sm:text-base">
                {businessProfile?.description || t('home.connectDefaultDesc')}
              </p>

              {(fullAddress || hoursText) && (
                <div className="mt-7 space-y-3 border-t border-white/10 pt-6 text-sm text-[#B8BCC5]">
                  {fullAddress && (
                    <p className="flex items-start gap-3">
                      <MapPin size={16} className="mt-0.5 shrink-0 text-[#FF5C16]" />
                      <span>{fullAddress}</span>
                    </p>
                  )}
                  {hoursText && (
                    <p className="flex items-start gap-3 font-mono text-xs">
                      <Clock size={15} className="mt-0.5 shrink-0 text-[#FF5C16]" />
                      <span>{hoursText}</span>
                    </p>
                  )}
                </div>
              )}

              {mapsUrl && (
                <div className="mt-7">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-luxury-outline"
                  >
                    <MapPin size={16} />
                    <span>{t('action.directions')}</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              )}
            </div>

            <ShopPhotoCarousel />
          </div>
        </div>
      </section>

      {/* SCENE 6 — Contact & WhatsApp */}
      <section className="border-t border-white/10 bg-[#0A0A0B] py-20 sm:py-24">
        <div className="container-rds">
          <div className="flex flex-col justify-between gap-8 border border-white/10 bg-[#18181B]/60 p-8 sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5C16]">
                05 / {t('home.connectEyebrow')}
              </span>
              <h2 className="mt-3 font-display text-[clamp(1.65rem,3vw,2.5rem)] font-bold tracking-[-0.03em] text-white">
                {t('home.connectDefaultTitle')}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#B8BCC5] sm:text-base">
                {t('home.connectDefaultDesc')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <WhatsAppButton label={t('action.whatsapp')} hideIfEmpty />
              {phone && (
                <a
                  href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                  className="btn-luxury-outline"
                >
                  <Phone size={16} />
                  <span>{t('action.callNow')}</span>
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="btn-luxury-outline">
                  <Mail size={16} />
                  <span>{t('action.emailUs')}</span>
                </a>
              )}
              {websiteUrl && (
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-luxury-outline"
                >
                  <Globe size={16} />
                  <span>{t('action.website')}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
