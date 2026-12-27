import { useState } from 'react';

export default function ShopPhotoCarousel() {
  const [imageMissing, setImageMissing] = useState(false);

  return (
    <div
      role="region"
      aria-label="RDS Computer Shop"
      className="relative w-full overflow-hidden rounded-3xl border border-white/15 bg-[#070f22] shadow-[0_24px_60px_-15px_rgba(2,6,23,0.85)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-[#0b1836] via-[#071128] to-[#040814]">
        {!imageMissing && (
          <img
            src="/images/shop-image.jpg"
            alt="RDS Computer Shop"
            onError={() => setImageMissing(true)}
            className="h-full w-full object-cover"
            draggable={false}
          />
        )}
      </div>
    </div>
  );
}
