import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const SHOP_IMAGES = [
  { src: '/images/shop image 1.jpg', alt: 'RDS Computer Shop 1' },
  { src: '/images/shop-image 2.jpg', alt: 'RDS Computer Shop 2' },
  { src: '/images/shop-image-3.jpg', alt: 'RDS Computer Shop 3' },
  { src: '/images/shop-image-4.jpg', alt: 'RDS Computer Shop 4' },
  { src: '/images/shop-image-5.jpg', alt: 'RDS Computer Shop 5' },
];

const AUTOPLAY_INTERVAL_MS = 5000;

export default function ShopPhotoCarousel() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const [missingMap, setMissingMap] = useState({});
  const touchStartX = useRef(null);
  const mouseStartX = useRef(null);

  const total = SHOP_IMAGES.length;

  const goTo = useCallback(
    (nextIndex, dir = 1) => {
      setDirection(dir);
      setIndex(((nextIndex % total) + total) % total);
    },
    [total]
  );

  const nextSlide = useCallback(() => {
    goTo(index + 1, 1);
  }, [goTo, index]);

  const prevSlide = useCallback(() => {
    goTo(index - 1, -1);
  }, [goTo, index]);

  useEffect(() => {
    if (paused || total <= 1) return undefined;
    const timer = setInterval(nextSlide, AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [paused, total, index, nextSlide]);

  function handleTouchStart(e) {
    touchStartX.current = e.changedTouches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) nextSlide();
    else prevSlide();
  }

  function handleMouseDown(e) {
    mouseStartX.current = e.clientX;
  }

  function handleMouseUp(e) {
    if (mouseStartX.current === null) return;
    const delta = e.clientX - mouseStartX.current;
    mouseStartX.current = null;
    if (Math.abs(delta) < 50) return;
    if (delta < 0) nextSlide();
    else prevSlide();
  }

  const current = SHOP_IMAGES[index];
  const isMissing = Boolean(missingMap[current.src]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        mouseStartX.current = null;
      }}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      role="region"
      aria-roledescription="carousel"
      aria-label="RDS Computer Shop Gallery"
      className="group relative w-full select-none overflow-hidden rounded-3xl border border-white/15 bg-[#070f22] shadow-[0_24px_60px_-15px_rgba(2,6,23,0.85)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#0b1836] via-[#071128] to-[#040814]">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={current.src}
            custom={direction}
            initial={{ x: direction > 0 ? '100%' : '-100%' }}
            animate={{ x: '0%' }}
            exit={{ x: direction > 0 ? '-100%' : '100%' }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 h-full w-full"
          >
            {!isMissing ? (
              <img
                src={current.src}
                alt={current.alt}
                onError={() => setMissingMap((prev) => ({ ...prev, [current.src]: true }))}
                className="h-full w-full object-cover"
                draggable={false}
              />
            ) : (
              <div
                aria-label={`Empty shop image slot ${index + 1}`}
                className="h-full w-full bg-gradient-to-br from-[#0b1836] via-[#071128] to-[#040814]"
              />
            )}

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#040814]/80 via-[#040814]/25 to-transparent" />
          </motion.div>
        </AnimatePresence>

        {/* Previous / Next Controls */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            prevSlide();
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          aria-label="Previous shop photo"
          className="absolute top-1/2 left-3 z-30 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-[#040814]/75 text-white backdrop-blur-md transition-all hover:border-cyan-400/60 hover:bg-blue-600/80 sm:h-10 sm:w-10 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
        >
          <ChevronLeft size={18} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            nextSlide();
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          aria-label="Next shop photo"
          className="absolute top-1/2 right-3 z-30 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-[#040814]/75 text-white backdrop-blur-md transition-all hover:border-cyan-400/60 hover:bg-blue-600/80 sm:h-10 sm:w-10 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
        >
          <ChevronRight size={18} />
        </button>

        {/* 5 Pagination Dots */}
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="absolute inset-x-0 bottom-3.5 z-30 flex items-center justify-center gap-2"
        >
          {SHOP_IMAGES.map((slot, i) => {
            const active = i === index;
            return (
              <button
                key={slot.src}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goTo(i, i > index ? 1 : -1);
                }}
                aria-label={`View shop photo ${i + 1}`}
                aria-current={active ? 'true' : 'false'}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? 'w-6 bg-cyan-400 shadow-[0_0_10px_#22d3ee]'
                    : 'w-2 bg-white/40 hover:bg-white/75'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
