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
  const dragState = useRef({
    dragging: false,
    startX: 0,
    startFrame: 0,
  });

  const [validFrames, setValidFrames] = useState([]);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Preload all sequence frames so manual scrubbing is instant and flicker-free
  useEffect(() => {
    let active = true;
    const candidates = Array.isArray(frames) ? frames.filter(Boolean) : [];
    if (candidates.length < 2) {
      setValidFrames([]);
      setFrameIndex(0);
      return undefined;
    }

    Promise.all(
      candidates.map(
        (src) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(src);
            img.onerror = () => resolve(null);
            img.src = src;
          })
      )
    ).then((loaded) => {
      if (!active) return;
      const ok = loaded.filter(Boolean);
      setValidFrames(ok.length >= 2 ? ok : []);
      setFrameIndex(0);
    });

    return () => {
      active = false;
    };
  }, [frames]);

  const has360Sequence = validFrames.length >= 2;

  function handlePointerDown(e) {
    if (!has360Sequence) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragState.current = {
      dragging: true,
      startX: e.clientX,
      startFrame: frameIndex,
    };
    setIsDragging(true);
  }

  function handlePointerMove(e) {
    if (!has360Sequence || !dragState.current.dragging) return;
    const width = containerRef.current?.clientWidth || 360;
    const deltaX = e.clientX - dragState.current.startX;
    const total = validFrames.length;
    // Full container width drag = one full 360° rotation; stops at exact angle on release
    const frameDelta = Math.round((deltaX / width) * total);
    const next = (((dragState.current.startFrame + frameDelta) % total) + total) % total;
    setFrameIndex(next);
  }

  function handlePointerEnd(e) {
    if (!dragState.current.dragging) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    dragState.current.dragging = false;
    setIsDragging(false);
  }

  function handleKeyDown(e) {
    if (!has360Sequence) return;
    const total = validFrames.length;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setFrameIndex((prev) => (prev + 1) % total);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setFrameIndex((prev) => (prev - 1 + total) % total);
    }
  }

  const activeSrc = has360Sequence ? validFrames[frameIndex] : fallbackImage;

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
          src={activeSrc}
          alt={alt}
          fetchPriority="high"
          draggable={false}
          onClick={!has360Sequence ? onToggleZoom : undefined}
          className={`max-h-full max-w-full object-contain drop-shadow-[0_32px_48px_rgba(0,0,0,0.85)] ${
            !has360Sequence
              ? `transition-transform duration-500 ease-out ${
                  macroZoom ? 'scale-125 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
                }`
              : ''
          }`}
        />
      ) : (
        <div className="grid h-full w-full place-items-center border border-white/10 bg-[#18181B]/40 font-mono text-xs uppercase tracking-widest text-[#B8BCC5]">
          Laptop Showroom
        </div>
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
