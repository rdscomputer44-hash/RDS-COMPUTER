import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Image as ImageIcon, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';

export default function ProductImageZoom({ src, alt }) {
  const containerRef = useRef(null);
  const imgRef = useRef(null);
  const [canHoverZoom, setCanHoverZoom] = useState(false);
  const [zoomActive, setZoomActive] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50, lensX: 0, lensY: 0 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxScale, setLightboxScale] = useState(1);

  useEffect(() => {
    function checkCapability() {
      const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      const isDesktop = window.innerWidth >= 1024;
      setCanHoverZoom(finePointer && isDesktop);
      if (!finePointer || !isDesktop) {
        setZoomActive(false);
      }
    }
    checkCapability();
    window.addEventListener('resize', checkCapability);
    return () => window.removeEventListener('resize', checkCapability);
  }, []);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setLightboxScale(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  function handleMouseMove(e) {
    if (!canHoverZoom || !containerRef.current || !imgRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const imgRect = imgRef.current.getBoundingClientRect();

    // Clamp cursor to the rendered image bounds so aspect-ratio letterboxing maps cleanly
    const relX = Math.min(Math.max(e.clientX - imgRect.left, 0), imgRect.width);
    const relY = Math.min(Math.max(e.clientY - imgRect.top, 0), imgRect.height);

    const xPct = imgRect.width > 0 ? (relX / imgRect.width) * 100 : 50;
    const yPct = imgRect.height > 0 ? (relY / imgRect.height) * 100 : 50;

    const lensW = 120;
    const lensH = 120;
    const lensX = Math.min(
      Math.max(e.clientX - containerRect.left - lensW / 2, 0),
      Math.max(containerRect.width - lensW, 0)
    );
    const lensY = Math.min(
      Math.max(e.clientY - containerRect.top - lensH / 2, 0),
      Math.max(containerRect.height - lensH, 0)
    );

    setPos({ x: xPct, y: yPct, lensX, lensY });
  }

  function handleMouseEnter(e) {
    if (!canHoverZoom || !src) return;
    setZoomActive(true);
    handleMouseMove(e);
  }

  function handleMouseLeave() {
    setZoomActive(false);
  }

  function handleImageClick() {
    if (!src) return;
    if (!canHoverZoom) {
      setLightboxScale(1);
      setLightboxOpen(true);
    }
  }

  return (
    <div className="relative">
      {/* Main Image Frame */}
      <div
        ref={containerRef}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleImageClick}
        className={`glass-card relative flex h-[320px] items-center justify-center overflow-hidden rounded-3xl p-4 sm:h-[420px] lg:h-[460px] ${
          src ? (canHoverZoom ? 'cursor-crosshair' : 'cursor-zoom-in') : ''
        }`}
      >
        <AnimatePresence mode="wait">
          {src ? (
            <motion.img
              ref={imgRef}
              key={src}
              src={src}
              alt={alt}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="max-h-full max-w-full select-none rounded-xl object-contain"
              draggable={false}
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-slate-600">
              <ImageIcon size={56} />
            </div>
          )}
        </AnimatePresence>

        {/* Desktop Magnifying Lens */}
        {canHoverZoom && zoomActive && src && (
          <div
            className="pointer-events-none absolute z-20 h-[120px] w-[120px] rounded-xl border border-cyan-400/70 bg-cyan-400/15 shadow-[0_0_20px_rgba(34,211,238,0.25)] backdrop-blur-[1px]"
            style={{
              left: `${pos.lensX}px`,
              top: `${pos.lensY}px`,
            }}
          />
        )}

        {/* Mobile / Tablet Tap-to-Zoom Hint */}
        {!canHoverZoom && src && (
          <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#040814]/80 px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md">
            <Maximize2 size={12} className="text-cyan-400" />
            <span>Tap to zoom</span>
          </span>
        )}
      </div>

      {/* Desktop Side Magnified Preview Panel */}
      {canHoverZoom && zoomActive && src && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-full z-40 ml-6 hidden h-[460px] w-[min(500px,44vw)] overflow-hidden rounded-3xl border border-cyan-400/30 bg-[#050a18] p-2 shadow-[0_24px_60px_rgba(2,6,23,0.9)] lg:block"
        >
          <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#040814]">
            <img
              src={src}
              alt=""
              className="h-full w-full select-none object-contain transition-transform duration-75 ease-out"
              style={{
                transform: 'scale(2.4)',
                transformOrigin: `${pos.x}% ${pos.y}%`,
              }}
              draggable={false}
            />
          </div>
          <div className="pointer-events-none absolute right-4 bottom-4 rounded-full border border-white/10 bg-[#040814]/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-300 backdrop-blur-md">
            2.4x Zoom
          </div>
        </div>
      )}

      {/* Mobile / Tablet Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && src && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setLightboxOpen(false);
              setLightboxScale(1);
            }}
            className="fixed inset-0 z-50 flex flex-col bg-[#02050d]/95 p-4 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-3 pb-3">
              <span className="truncate text-xs font-semibold text-slate-300">{alt}</span>
              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setLightboxScale((s) => (s === 1 ? 2 : 1))}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white"
                  aria-label={lightboxScale === 1 ? 'Zoom in' : 'Zoom out'}
                >
                  {lightboxScale === 1 ? <ZoomIn size={15} /> : <ZoomOut size={15} />}
                  <span>{lightboxScale === 1 ? '2x' : '1x'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxOpen(false);
                    setLightboxScale(1);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 bg-white/10 text-white"
                  aria-label="Close image preview"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div
              onClick={(e) => {
                e.stopPropagation();
                setLightboxScale((s) => (s === 1 ? 2 : 1));
              }}
              className="flex flex-1 items-center justify-center overflow-auto rounded-2xl"
            >
              <img
                src={src}
                alt={alt}
                className="max-h-full max-w-full rounded-xl object-contain transition-transform duration-200"
                style={{ transform: `scale(${lightboxScale})` }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
