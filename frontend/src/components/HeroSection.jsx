import { motion } from 'framer-motion';
import { ArrowRight, Cpu, ShieldCheck, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import ShopPhotoCarousel from './ShopPhotoCarousel.jsx';

export default function HeroSection() {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden bg-[#040814] pt-24 pb-16 sm:pt-28 sm:pb-24 lg:min-h-[82vh] lg:flex lg:items-center">
      {/* Ambient Showroom Glows */}
      <div className="pointer-events-none absolute inset-0 bg-tech-grid opacity-70" />
      <div className="pointer-events-none absolute -top-32 right-[-10%] h-[520px] w-[520px] rounded-full bg-blue-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 left-[-8%] h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[110px]" />
      <div className="pointer-events-none absolute top-1/3 left-1/2 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-violet-600/10 blur-[110px]" />

      <div className="container-rds relative z-10 grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10">
        {/* Copy Column */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 max-w-2xl"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-cyan-300 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
            <span>{t('hero.badge')}</span>
          </div>

          <h1 className="mt-5 font-display text-[clamp(1.85rem,4.4vw,3.75rem)] font-extrabold leading-[1.1] tracking-tight text-white sm:mt-6">
            {t('hero.titlePart1')}{' '}
            <span className="text-gradient-electric block sm:inline">{t('hero.titlePart2')}</span>
          </h1>

          <p className="mt-5 max-w-xl text-[clamp(0.95rem,1.4vw,1.125rem)] leading-relaxed text-slate-300">
            {t('hero.subtitle')}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
            <Link to="/products" className="btn-primary-tech w-full px-6 py-3.5 text-sm sm:w-auto">
              <span>{t('hero.shopNow')}</span>
              <ArrowRight size={18} />
            </Link>
            <a href="#categories" className="btn-ghost-tech w-full px-6 py-3.5 text-sm sm:w-auto">
              <span>{t('hero.viewCategories')}</span>
            </a>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-3 border-t border-white/10 pt-6 min-[420px]:grid-cols-3 sm:mt-10 sm:max-w-lg">
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-500/15 text-cyan-400">
                <ShieldCheck size={16} />
              </span>
              <span className="font-medium leading-tight">{t('hero.trust1')}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cyan-500/15 text-cyan-400">
                <Cpu size={16} />
              </span>
              <span className="font-medium leading-tight">{t('hero.trust2')}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-violet-500/15 text-violet-300">
                <Zap size={16} />
              </span>
              <span className="font-medium leading-tight">{t('hero.trust3')}</span>
            </div>
          </div>
        </motion.div>

        {/* Local Shop Photo Carousel */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full min-w-0"
        >
          <ShopPhotoCarousel />
        </motion.div>
      </div>

      {/* Bottom Accent Line */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />
    </section>
  );
}
