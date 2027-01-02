import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const SHOP_IMAGES = [
  { src: '/images/shop image 1.jpg', alt: 'RDS Computer Showroom Interior' },
  { src: '/images/shop image 2.jpg', alt: 'RDS Computer Hardware Display' },
];

const AUTOPLAY_INTERVAL_MS = 5000;

export default function ShopPhotoCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [missingMap, setMissingMap] = useState({});
  const touchStartX = useRef(null);

  const total = SHOP_IMAGES.length;

  const goTo = useCallback(
    (nextIndex) => {
      setIndex(((nextIndex % total) + total) % total);
    },
    [total]
  );

  const nextSlide = useCallback(() => goTo(index + 1), [goTo, index]);
  const prevSlide = useCallback(() => goTo(index - 1), [goTo, index]);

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

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="region"
      aria-roledescription="carousel"
      aria-label="RDS Computer Showroom Gallery"
      className="group relative w-full select-none overflow-hidden bg-[#18181B]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        {SHOP_IMAGES.map((item, i) => {
          const active = i === index;
          const isMissing = Boolean(missingMap[item.src]);
          return (
            <div
              key={item.src}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                active ? 'opacity-100 scale-100 z-10' : 'opacity-0 scale-105 z-0 pointer-events-none'
              }`}
            >
              {!isMissing ? (
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  onError={() => setMissingMap((prev) => ({ ...prev, [item.src]: true }))}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              ) : (
                <div className="h-full w-full bg-[#18181B]" />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0B]/70 via-transparent to-transparent" />
            </div>
          );
        })}

        {/* Controls */}
        <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous showroom photo"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-[#0A0A0B]/80 text-white backdrop-blur-sm transition-colors hover:border-[#FF5C16] hover:bg-[#FF5C16]"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next showroom photo"
            className="grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-[#0A0A0B]/80 text-white backdrop-blur-sm transition-colors hover:border-[#FF5C16] hover:bg-[#FF5C16]"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Slide Indicator */}
        <div className="absolute bottom-6 left-5 z-20 flex items-center gap-3">
          <span className="font-mono text-xs font-medium text-white">
            0{index + 1} / 0{total}
          </span>
          <div className="flex items-center gap-1.5">
            {SHOP_IMAGES.map((slot, i) => (
              <button
                key={slot.src}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`View showroom photo ${i + 1}`}
                aria-current={i === index ? 'true' : 'false'}
                className={`h-1 transition-all duration-300 ${
                  i === index ? 'w-8 bg-[#FF5C16]' : 'w-3 bg-white/35 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
