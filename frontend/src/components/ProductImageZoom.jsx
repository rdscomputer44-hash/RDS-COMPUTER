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
      <div
        ref={containerRef}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleImageClick}
        className={`relative flex h-[320px] items-center justify-center overflow-hidden border border-white/10 bg-[#18181B]/60 p-6 sm:h-[420px] lg:h-[480px] ${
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
              className="max-h-full max-w-full select-none object-contain"
              draggable={false}
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-[#B8BCC5]/30">
              <ImageIcon size={52} />
            </div>
          )}
        </AnimatePresence>

        {canHoverZoom && zoomActive && src && (
          <div
            className="pointer-events-none absolute z-20 h-[120px] w-[120px] border border-[#FF5C16] bg-[#FF5C16]/10"
            style={{
              left: `${pos.lensX}px`,
              top: `${pos.lensY}px`,
            }}
          />
        )}

        {!canHoverZoom && src && (
          <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0A0B]/85 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-white">
            <Maximize2 size={11} className="text-[#FF5C16]" />
            <span>Tap to zoom</span>
          </span>
        )}
      </div>

      {canHoverZoom && zoomActive && src && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-full z-40 ml-6 hidden h-[480px] w-[min(500px,44vw)] overflow-hidden border border-white/15 bg-[#0A0A0B] p-2 shadow-studio lg:block"
        >
          <div className="relative h-full w-full overflow-hidden bg-[#121214]">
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
          <div className="pointer-events-none absolute right-4 bottom-4 border border-white/15 bg-[#0A0A0B]/90 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FF5C16]">
            2.4x Macro
          </div>
        </div>
      )}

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
            className="fixed inset-0 z-50 flex flex-col bg-[#0A0A0B]/95 p-4 backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-3 pb-3">
              <span className="truncate text-xs font-medium text-[#B8BCC5]">{alt}</span>
              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setLightboxScale((s) => (s === 1 ? 2 : 1))}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#18181B] px-3.5 text-xs font-medium text-white"
                  aria-label={lightboxScale === 1 ? 'Zoom in' : 'Zoom out'}
                >
                  {lightboxScale === 1 ? <ZoomIn size={14} /> : <ZoomOut size={14} />}
                  <span>{lightboxScale === 1 ? '2x' : '1x'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxOpen(false);
                    setLightboxScale(1);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-[#18181B] text-white"
                  aria-label="Close image preview"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div
              onClick={(e) => {
                e.stopPropagation();
                setLightboxScale((s) => (s === 1 ? 2 : 1));
              }}
              className="flex flex-1 items-center justify-center overflow-auto"
            >
              <img
                src={src}
                alt={alt}
                className="max-h-full max-w-full object-contain transition-transform duration-200"
                style={{ transform: `scale(${lightboxScale})` }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
