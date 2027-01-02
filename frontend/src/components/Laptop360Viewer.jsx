import { useEffect, useRef, useState } from 'react';
import { MoveHorizontal, RotateCw } from 'lucide-react';

/**
 * Flipkart-style manual 360-degree laptop image sequence (24 frames, ~15° per frame).
 * Zero auto-rotation; rotates only on manual mouse drag, touch swipe, or arrow keys.
 */
export const LAPTOP_360_FRAMES = Array.from(
  { length: 24 },
  (_, i) => `/images/laptop-360/frame-${String(i + 1).padStart(2, '0')}.png`
);

export default function Laptop360Viewer({
  frames = LAPTOP_360_FRAMES,
  fallbackImage,
  alt = 'Laptop Showcase',
  macroZoom = false,
  onToggleZoom,
}) {
  const containerRef = useRef(null);
  const imgRef = useRef(null);
  const decodedCacheRef = useRef([]);
  const frameIndexRef = useRef(0);
  const rafRef = useRef(0);
  const pendingFrameRef = useRef(null);

  const dragState = useRef({
    active: false,
    lockedAxis: null, // null | 'x' | 'y'
    pointerType: 'mouse',
    startX: 0,
    startY: 0,
    startFrame: 0,
  });

  const [validFrames, setValidFrames] = useState([]);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [firstFrameLoaded, setFirstFrameLoaded] = useState(false);

  // Preload frame-01 immediately for instant initial display, then preload remaining frames
  useEffect(() => {
    let active = true;
    const candidates = Array.isArray(frames) ? frames.filter(Boolean) : [];
    decodedCacheRef.current = [];
    setFirstFrameLoaded(false);

    if (candidates.length === 0) {
      setValidFrames([]);
      frameIndexRef.current = 0;
      setFrameIndex(0);
      return undefined;
    }

    const loadSingle = (src, highPriority = false) =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        if (highPriority) img.fetchPriority = 'high';
        img.onload = async () => {
          try {
            if (typeof img.decode === 'function') {
              await img.decode();
            }
          } catch {
            // Ignore decode rejection; image is still usable once loaded
          }
          resolve({ src, img });
        };
        img.onerror = () => resolve(null);
        img.src = src;
      });

    loadSingle(candidates[0], true).then((firstResult) => {
      if (!active) return;
      if (firstResult) {
        decodedCacheRef.current = [firstResult.img];
        setFirstFrameLoaded(true);
      }

      if (candidates.length < 2) {
        setValidFrames([]);
        return;
      }

      Promise.all(candidates.slice(1).map((src) => loadSingle(src, false))).then((rest) => {
        if (!active) return;
        const all = [firstResult, ...rest].filter(Boolean);
        if (all.length >= 2) {
          decodedCacheRef.current = all.map((item) => item.img);
          setValidFrames(all.map((item) => item.src));
        } else {
          setValidFrames([]);
        }
        frameIndexRef.current = 0;
        setFrameIndex(0);
      });
    });

    return () => {
      active = false;
      decodedCacheRef.current = [];
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [frames]);

  const has360Sequence = validFrames.length >= 2;

  function applyFrameImmediate(nextIndex) {
    if (nextIndex === frameIndexRef.current) return;
    frameIndexRef.current = nextIndex;
    pendingFrameRef.current = nextIndex;

    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      const idx = pendingFrameRef.current;
      if (idx === null || !validFrames[idx]) return;
      if (imgRef.current && imgRef.current.getAttribute('src') !== validFrames[idx]) {
        imgRef.current.src = validFrames[idx];
      }
      if (containerRef.current) {
        containerRef.current.setAttribute('aria-valuenow', String(idx + 1));
      }
    });
  }

  function handlePointerDown(e) {
    if (!has360Sequence) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragState.current = {
      active: true,
      lockedAxis: e.pointerType === 'mouse' ? 'x' : null,
      pointerType: e.pointerType || 'mouse',
      startX: e.clientX,
      startY: e.clientY,
      startFrame: frameIndexRef.current,
    };
    setIsDragging(true);
  }

  function handlePointerMove(e) {
    const state = dragState.current;
    if (!has360Sequence || !state.active) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (state.lockedAxis === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      state.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (state.lockedAxis === 'y') {
        state.active = false;
        setIsDragging(false);
        return;
      }
    }

    if (state.lockedAxis !== 'x') return;

    const width = containerRef.current?.clientWidth || 360;
    const total = validFrames.length;
    const dragSpan = Math.max(width * 1.15, total * 14);
    const frameDelta = Math.round((dx / dragSpan) * total);
    const next = (((state.startFrame + frameDelta) % total) + total) % total;

    applyFrameImmediate(next);
  }

  function handlePointerEnd(e) {
    if (!dragState.current.active && !isDragging) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    dragState.current.active = false;
    dragState.current.lockedAxis = null;
    setIsDragging(false);
    setFrameIndex(frameIndexRef.current);
  }

  function handleKeyDown(e) {
    if (!has360Sequence) return;
    const total = validFrames.length;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (frameIndexRef.current + 1) % total;
      applyFrameImmediate(next);
      setFrameIndex(next);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = (frameIndexRef.current - 1 + total) % total;
      applyFrameImmediate(next);
      setFrameIndex(next);
    }
  }

  // Always show frame-01 immediately when sequence is configured; never render a non-laptop fallback
  const initialFrameSrc = Array.isArray(frames) && frames[0] ? frames[0] : fallbackImage;
  const activeSrc = has360Sequence ? validFrames[frameIndex] : initialFrameSrc;

  return (
    <div
      ref={containerRef}
      tabIndex={has360Sequence ? 0 : undefined}
      role={has360Sequence ? 'slider' : undefined}
      aria-label={has360Sequence ? `${alt} 360 degree view` : undefined}
      aria-valuemin={has360Sequence ? 1 : undefined}
      aria-valuemax={has360Sequence ? validFrames.length : undefined}
      aria-valuenow={has360Sequence ? frameIndex + 1 : undefined}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      style={has360Sequence ? { touchAction: 'pan-y' } : undefined}
      className={`relative flex aspect-[4/3] w-full select-none items-center justify-center overflow-hidden focus:outline-none ${
        has360Sequence
          ? isDragging
            ? 'cursor-grabbing'
            : 'cursor-grab'
          : ''
      }`}
    >
      {activeSrc ? (
        <img
          ref={imgRef}
          src={activeSrc}
          alt={alt}
          fetchPriority="high"
          decoding="async"
          draggable={false}
          onLoad={() => setFirstFrameLoaded(true)}
          onClick={!has360Sequence ? onToggleZoom : undefined}
          className={`max-h-full max-w-full object-contain will-change-contents drop-shadow-[0_32px_48px_rgba(0,0,0,0.85)] transition-opacity duration-300 ${
            firstFrameLoaded || has360Sequence ? 'opacity-100' : 'opacity-0'
          } ${
            !has360Sequence
              ? `transition-transform duration-500 ease-out ${
                  macroZoom ? 'scale-125 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
                }`
              : ''
          }`}
        />
      ) : (
        <div className="h-full w-full bg-[#0A0A0B]" aria-hidden="true" />
      )}

      {has360Sequence && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-[#0A0A0B]/85 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white backdrop-blur-sm">
          <RotateCw size={12} className="shrink-0 text-[#FF5C16]" />
          <MoveHorizontal size={12} className="shrink-0 text-[#B8BCC5]" />
          <span>Drag to explore 360° view</span>
        </div>
      )}
    </div>
  );
}
