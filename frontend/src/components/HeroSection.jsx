import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, ZoomIn, ZoomOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { gsap, isDesktopFinePointer, prefersReducedMotion } from '../utils/gsapSetup.js';

const HeroStudioCanvas = lazy(() => import('./HeroStudioCanvas.jsx'));

const HERO_FALLBACK_IMAGE = '/images/shop image 1.jpg';

export default function HeroSection({ heroProducts = [] }) {
  const { t } = useLanguage();
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const productWrapRef = useRef(null);
  const backdropTextRef = useRef(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [macroZoom, setMacroZoom] = useState(false);

  const activeProduct = heroProducts[activeIdx] || null;
  const heroImage = activeProduct?.images?.[0]?.url || HERO_FALLBACK_IMAGE;
  const heroAlt = activeProduct?.name || 'RDS COMPUTER Showroom';

  // GSAP Scene 1 — Hero Entrance & Scroll Parallax
  useEffect(() => {
    const root = sectionRef.current;
    if (!root || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.hero-line-inner',
        { yPercent: 110, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.1 }
      )
        .fromTo(
          '.hero-fade-in',
          { y: 22, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, stagger: 0.08 },
          '-=0.5'
        )
        .fromTo(
          productWrapRef.current,
          { scale: 0.92, y: 28, opacity: 0 },
          { scale: 1, y: 0, opacity: 1, duration: 1.0, ease: 'power3.out' },
          '-=0.7'
        );

      if (backdropTextRef.current) {
        gsap.to(backdropTextRef.current, {
          yPercent: 18,
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, root);

    return () => ctx.revert();
  }, []);

  // Layer 5 — Smooth 2.5D pointer tilt on desktop
  useEffect(() => {
    const stage = stageRef.current;
    const productEl = productWrapRef.current;
    if (!stage || !productEl || !isDesktopFinePointer()) return undefined;

    const rotX = gsap.quickTo(productEl, 'rotationX', { duration: 0.45, ease: 'power2.out' });
    const rotY = gsap.quickTo(productEl, 'rotationY', { duration: 0.45, ease: 'power2.out' });
    const moveX = gsap.quickTo(productEl, 'x', { duration: 0.45, ease: 'power2.out' });
    const moveY = gsap.quickTo(productEl, 'y', { duration: 0.45, ease: 'power2.out' });

    const onMove = (e) => {
      const rect = stage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      rotY(nx * 10);
      rotX(-ny * 8);
      moveX(nx * 14);
      moveY(ny * 10);
    };

    const onLeave = () => {
      rotX(0);
      rotY(0);
      moveX(0);
      moveY(0);
    };

    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    return () => {
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[92vh] overflow-hidden bg-[#0A0A0B] pt-20 pb-12 sm:pt-28 sm:pb-20 lg:flex lg:min-h-screen lg:items-center"
    >
      {/* Layer 2 & 4 — Low-Key Three.js Studio Lighting Stage */}
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 72% 45%, rgba(255, 92, 22, 0.22) 0%, rgba(24, 24, 27, 0.4) 38%, #0A0A0B 78%)',
            }}
          />
        }
      >
        <HeroStudioCanvas />
      </Suspense>

      {/* Layer 3 — Oversized Architectural Display Typography Behind Product */}
      <div
        ref={backdropTextRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 select-none overflow-hidden text-center opacity-[0.045]"
      >
        <span className="block whitespace-nowrap font-display text-[clamp(5.5rem,18vw,16rem)] font-bold leading-none tracking-[-0.05em] text-white">
          RDS COMPUTER
        </span>
      </div>

      {/* Layer 1 — Full-Bleed Asymmetric Product Composition */}
      <div className="container-rds relative z-10 grid items-center gap-8 sm:gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
        {/* Product Visual — Below Hero Content on Mobile, Right Column on Desktop */}
        <div
          ref={stageRef}
          className="relative order-2 flex flex-col items-center justify-center lg:order-2"
          style={{ perspective: '1200px' }}
        >
          {/* Low-Key Warm Studio Spotlight & Contact Shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF5C16]/20 blur-[95px] sm:h-[420px] sm:w-[420px]"
          />

          <div
            ref={productWrapRef}
            className="relative z-10 w-full max-w-[600px] will-change-transform"
          >
            <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden">
              <img
                src={heroImage}
                alt={heroAlt}
                fetchPriority="high"
                className={`max-h-full max-w-full object-contain transition-transform duration-500 ease-out drop-shadow-[0_32px_48px_rgba(0,0,0,0.85)] ${
                  macroZoom ? 'scale-125 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
                }`}
                onClick={() => setMacroZoom((z) => !z)}
              />
            </div>

            {/* Realistic Ground Contact Shadow */}
            <div
              aria-hidden="true"
              className="mx-auto -mt-4 h-6 w-3/4 rounded-full bg-black/80 blur-xl"
            />

            {/* Layer 6 — Editorial Callout Strip (Real Catalog Metadata Only) */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FF5C16]">
                  {activeProduct?.category?.name || 'SHOWROOM EDITION'}
                </div>
                <div className="mt-0.5 truncate font-display text-sm font-semibold text-white sm:text-base">
                  {activeProduct ? activeProduct.name : 'RDS COMPUTER SHOWROOM'}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {activeProduct && (
                  <span className="font-mono text-sm font-semibold text-[#F5F2EB]">
                    ₹{Number(activeProduct.price).toLocaleString('en-IN')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setMacroZoom((z) => !z)}
                  aria-label={macroZoom ? 'Reset product zoom' : 'Zoom into product'}
                  className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-[#18181B] text-[#B8BCC5] transition-colors hover:border-[#FF5C16] hover:text-white"
                >
                  {macroZoom ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
                </button>
                {activeProduct && (
                  <Link
                    to={`/products/${activeProduct._id}`}
                    aria-label={`Inspect ${activeProduct.name}`}
                    className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-[#18181B] text-white transition-colors hover:border-[#FF5C16] hover:bg-[#FF5C16]"
                  >
                    <ArrowUpRight size={14} />
                  </Link>
                )}
              </div>
            </div>

            {/* Selector if multiple featured products exist */}
            {heroProducts.length > 1 && (
              <div className="mt-3 flex items-center gap-2">
                {heroProducts.slice(0, 4).map((item, idx) => (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => {
                      setActiveIdx(idx);
                      setMacroZoom(false);
                    }}
                    aria-label={`Preview ${item.name}`}
                    className={`h-1 flex-1 transition-colors duration-300 ${
                      idx === activeIdx ? 'bg-[#FF5C16]' : 'bg-white/15 hover:bg-white/35'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Left Editorial Column — First on Mobile, Left Column on Desktop */}
        <div className="order-1 min-w-0 max-w-xl lg:order-1">
          <div className="hero-fade-in inline-flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#B8BCC5]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF5C16]" />
            <span>{t('hero.badge')}</span>
          </div>

          <h1 className="mt-4 font-display text-[clamp(2.15rem,9vw,4.75rem)] font-bold leading-[0.98] tracking-[-0.04em] text-white sm:mt-5 sm:text-[clamp(2.5rem,5.4vw,4.75rem)]">
            <span className="block overflow-hidden">
              <span className="hero-line-inner block">TECHNOLOGY.</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-line-inner block text-[#B8BCC5]">
                BUILT FOR <span className="text-[#FF5C16]">YOU.</span>
              </span>
            </span>
          </h1>

          <p className="hero-fade-in mt-4 max-w-md text-[clamp(0.95rem,1.25vw,1.1rem)] leading-relaxed text-[#B8BCC5] sm:mt-6">
            {t('hero.subtitle')}
          </p>

          <div className="hero-fade-in mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
            <Link to="/products" className="btn-luxury w-full sm:w-auto">
              <span>{t('hero.shopNow')}</span>
              <ArrowRight size={17} />
            </Link>
            <a href="#categories" className="btn-luxury-outline w-full sm:w-auto">
              <span>{t('hero.viewCategories')}</span>
            </a>
          </div>

          <div className="hero-fade-in mt-7 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 sm:mt-10 sm:gap-4 sm:pt-6">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#FF5C16]">01</div>
              <div className="mt-1 text-xs font-medium text-white">{t('hero.trust1')}</div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#FF5C16]">02</div>
              <div className="mt-1 text-xs font-medium text-white">{t('hero.trust2')}</div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#FF5C16]">03</div>
              <div className="mt-1 text-xs font-medium text-white">{t('hero.trust3')}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
