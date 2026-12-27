import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Globe,
  Headphones,
  Layers,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import HeroSection from '../components/HeroSection.jsx';
import CategoryShowcase from '../components/CategoryShowcase.jsx';
import ProductGrid from '../components/ProductGrid.jsx';
import WhatsAppButton from '../components/WhatsAppButton.jsx';
import AnimatedCounter from '../components/AnimatedCounter.jsx';
import {
  formatBusinessAddress,
  formatBusinessHours,
  useBusinessProfile,
} from '../context/BusinessProfileContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { cachedGet, getErrorMessage } from '../services/api.js';
import { useSEO } from '../utils/seo.js';

export default function HomePage() {
  const { t } = useLanguage();
  const { businessProfile } = useBusinessProfile();
  const businessName = businessProfile?.businessName || 'RDS COMPUTER';
  const fullAddress = formatBusinessAddress(businessProfile);
  const hoursText = formatBusinessHours(businessProfile);
  const phone = businessProfile?.supportPhone || businessProfile?.mobileNumber || '';
  const email = businessProfile?.supportEmail || '';
  const mapsUrl = businessProfile?.googleMapsUrl || '';
  const websiteUrl = businessProfile?.websiteUrl || '';

  useSEO({
    title: `${businessName} | Your Technology. Your Future.`,
    description:
      businessProfile?.description ||
      'Discover premium computers, laptops, CPUs, monitors, printers, CCTV cameras and accessories at RDS COMPUTER.',
  });

  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      cachedGet('/categories', {}, 0),
      cachedGet('/products', { featured: 'true', limit: 4 }, 0),
      cachedGet('/products', { limit: 8 }, 0),
    ])
      .then(([cats, featureRes, latestRes]) => {
        if (!active) return;
        setCategories(Array.isArray(cats) ? cats : []);
        setFeatured(featureRes?.products || []);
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

  return (
    <main className="bg-[#040814]">
      <HeroSection />

      {/* Category Showcase */}
      <section id="categories" className="container-rds scroll-mt-24 py-16 sm:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-400">
              {t('home.categoriesEyebrow')}
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {t('home.categoriesTitle')}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              {t('home.categoriesSubtitle')}
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 transition-colors hover:text-cyan-200"
          >
            <span>{t('home.viewAll')}</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        {error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
            {error}
          </div>
        ) : (
          <CategoryShowcase categories={categories} loading={loading} />
        )}
      </section>

      {/* Featured Products */}
      <section className="relative border-y border-white/[0.06] bg-[#060c1d]/70 py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-tech-grid opacity-40" />
        <div className="container-rds relative z-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-cyan-400">
                <Sparkles size={13} /> {t('home.topPicksEyebrow')}
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                {t('home.popularTitle')}
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                {t('home.popularSubtitle')}
              </p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 transition-colors hover:text-cyan-200"
            >
              <span>{t('home.viewProducts')}</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          <ProductGrid products={featured} loading={loading} error={error} skeletonCount={4} />
        </div>
      </section>

      {/* Showroom Metrics Strip */}
      <section className="container-rds py-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="glass-card grid grid-cols-1 gap-6 rounded-2xl p-6 sm:grid-cols-3 sm:p-8"
        >
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-500/15 text-cyan-300 border border-cyan-400/20">
              <Layers size={22} />
            </span>
            <div>
              <div className="font-display text-2xl font-extrabold text-white">
                <AnimatedCounter value={categories.length || 12} />
              </div>
              <div className="text-xs text-slate-400">{t('home.statCategories')}</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-400/20">
              <Zap size={22} />
            </span>
            <div>
              <div className="font-display text-2xl font-extrabold text-white">
                <AnimatedCounter value={totalProducts} suffix="+" />
              </div>
              <div className="text-xs text-slate-400">{t('home.statProducts')}</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/20">
              <ShieldCheck size={22} />
            </span>
            <div>
              <div className="font-display text-2xl font-extrabold text-white">{t('home.statSupportTitle')}</div>
              <div className="text-xs text-slate-400">{t('home.statSupportSub')}</div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Latest Arrivals */}
      <section className="container-rds py-10 sm:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-400">
              {t('home.newEyebrow')}
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {t('home.newTitle')}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              {t('home.newSubtitle')}
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 transition-colors hover:text-cyan-200"
          >
            <span>{t('home.viewAll')}</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        <ProductGrid products={latest} loading={loading} error={error} skeletonCount={4} />
      </section>

      {/* Connect With Us / Business Profile Section */}
      <section className="container-rds pb-20 pt-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-r from-[#0a1836] via-[#0e224d] to-[#081530] p-6 shadow-glow sm:p-10"
        >
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl" />
          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center lg:gap-8">
            <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row">
              {businessProfile?.businessLogoUrl ? (
                <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/15 bg-[#040814]/80 p-1.5 shadow-glow-blue">
                  <img
                    src={businessProfile.businessLogoUrl}
                    alt={businessName}
                    className="h-full w-full object-contain"
                  />
                </span>
              ) : (
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-glow-blue">
                  <Headphones size={26} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                  {t('home.connectEyebrow')}
                </span>
                <h2 className="mt-1 break-words font-display text-xl font-extrabold text-white sm:text-2xl">
                  {businessProfile?.tagline || t('home.connectDefaultTitle')}
                </h2>
                <p className="mt-1.5 max-w-xl text-sm text-slate-300">
                  {businessProfile?.description || t('home.connectDefaultDesc')}
                </p>

                {(fullAddress || hoursText) && (
                  <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                    {fullAddress && (
                      <p className="flex items-start gap-2">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-cyan-400" />
                        <span>{fullAddress}</span>
                      </p>
                    )}
                    {hoursText && (
                      <p className="flex items-start gap-2">
                        <Clock size={14} className="mt-0.5 shrink-0 text-cyan-400" />
                        <span>{hoursText}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center lg:justify-end">
              <WhatsAppButton label={t('action.whatsapp')} hideIfEmpty />
              {phone && (
                <a
                  href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                  className="btn-primary-tech py-3 text-sm"
                >
                  <Phone size={16} />
                  <span>{t('action.callNow')}</span>
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="btn-ghost-tech py-3 text-sm">
                  <Mail size={16} />
                  <span>{t('action.emailUs')}</span>
                </a>
              )}
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost-tech py-3 text-sm"
                >
                  <MapPin size={16} />
                  <span>{t('action.directions')}</span>
                </a>
              )}
              {websiteUrl && (
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost-tech py-3 text-sm"
                >
                  <Globe size={16} />
                  <span>{t('action.website')}</span>
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
