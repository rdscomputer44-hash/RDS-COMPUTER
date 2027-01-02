import { Cpu } from 'lucide-react';

export function RdsBrandLoader({ label = 'Loading showroom...' }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-5 py-14 text-center">
      <div className="relative grid h-14 w-14 place-items-center">
        <div className="absolute inset-0 rounded-full border border-white/15" />
        <div className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-[#FF5C16]" />
        <Cpu size={20} className="text-white" />
      </div>
      <div className="space-y-1">
        <p className="font-display text-sm font-bold tracking-tight text-white">
          RDS <span className="text-[#FF5C16]">COMPUTER</span>
        </p>
        <p className="font-mono text-xs text-[#B8BCC5]">{label}</p>
      </div>
    </div>
  );
}

export function ProductSkeletonCard() {
  return (
    <div className="border border-white/10 bg-[#18181B]/40 p-4">
      <div className="skeleton-shimmer aspect-[4/3] w-full" />
      <div className="mt-4 space-y-3">
        <div className="skeleton-shimmer h-3 w-20" />
        <div className="skeleton-shimmer h-4 w-4/5" />
        <div className="skeleton-shimmer h-3 w-1/3" />
        <div className="flex items-center justify-between pt-2">
          <div className="skeleton-shimmer h-5 w-24" />
          <div className="skeleton-shimmer h-8 w-20 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ProductSkeletonGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <ProductSkeletonCard key={idx} />
      ))}
    </div>
  );
}

export function CategorySkeletonGrid({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 gap-px bg-white/10 min-[420px]:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex items-center gap-4 bg-[#F5F2EB] p-6">
          <div className="h-10 w-10 shrink-0 bg-[#0A0A0B]/10" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-24 bg-[#0A0A0B]/10" />
            <div className="h-2.5 w-14 bg-[#0A0A0B]/10" />
          </div>
        </div>
      ))}
    </div>
  );
}
