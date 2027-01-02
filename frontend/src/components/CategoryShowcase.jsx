import {
  ArrowUpRight,
  Camera,
  Cpu,
  Headphones,
  Keyboard,
  Laptop,
  Monitor,
  MonitorSpeaker,
  Mouse,
  Package,
  Printer,
  Speaker,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CategorySkeletonGrid } from './RdsLoader.jsx';

function getCategoryIcon(slug = '', name = '') {
  const key = `${slug} ${name}`.toLowerCase();
  if (key.includes('laptop')) return Laptop;
  if (key.includes('desktop')) return MonitorSpeaker;
  if (key.includes('cpu') || key.includes('processor')) return Cpu;
  if (key.includes('keyboard')) return Keyboard;
  if (key.includes('mouse')) return Mouse;
  if (key.includes('monitor')) return Monitor;
  if (key.includes('printer')) return Printer;
  if (key.includes('cctv') || key.includes('camera')) return Camera;
  if (key.includes('speaker')) return Speaker;
  if (key.includes('headphone')) return Headphones;
  if (key.includes('accessor')) return Wrench;
  return Package;
}

export default function CategoryShowcase({ categories, loading, tone = 'ivory' }) {
  if (loading) return <CategorySkeletonGrid count={8} />;

  const isIvory = tone === 'ivory';

  return (
    <div
      className={`grid grid-cols-1 gap-px min-[420px]:grid-cols-2 lg:grid-cols-4 ${
        isIvory ? 'border border-[#0A0A0B]/15 bg-[#0A0A0B]/15' : 'border border-white/10 bg-white/10'
      }`}
    >
      {categories.map((category, idx) => {
        const Icon = getCategoryIcon(category.slug, category.name);
        return (
          <Link
            key={category._id}
            to={`/category/${category.slug}`}
            className={`category-reveal-item group relative flex items-center justify-between gap-4 p-6 transition-colors duration-300 ${
              isIvory
                ? 'bg-[#F5F2EB] text-[#0A0A0B] hover:bg-[#0A0A0B] hover:text-white'
                : 'bg-[#0A0A0B] text-white hover:bg-[#18181B]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-4">
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center border transition-colors duration-300 ${
                  isIvory
                    ? 'border-[#0A0A0B]/15 text-[#0A0A0B] group-hover:border-[#FF5C16] group-hover:text-[#FF5C16]'
                    : 'border-white/15 text-[#B8BCC5] group-hover:border-[#FF5C16] group-hover:text-[#FF5C16]'
                }`}
              >
                <Icon size={20} strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-50">
                  {String(idx + 1).padStart(2, '0')}
                </div>
                <div className="mt-0.5 truncate font-display text-base font-semibold tracking-tight">
                  {category.name}
                </div>
              </div>
            </div>

            <ArrowUpRight
              size={18}
              className="shrink-0 opacity-40 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF5C16] group-hover:opacity-100"
            />
          </Link>
        );
      })}
    </div>
  );
}
