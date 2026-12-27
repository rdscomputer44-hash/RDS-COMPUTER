import { useState } from 'react';
import { Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBusinessProfile } from '../context/BusinessProfileContext.jsx';

const OFFICIAL_LOGO_PATH = '/images/brand-logo.png';

export default function Brand({ compact = false }) {
  const { businessProfile } = useBusinessProfile();
  const [logoFailed, setLogoFailed] = useState(false);

  const businessName = businessProfile?.businessName || 'RDS COMPUTER';
  const tagline = businessProfile?.tagline || 'Powering Your Digital World';
  const isDefaultName = businessName.toUpperCase() === 'RDS COMPUTER';

  return (
    <Link
      to="/"
      className="group inline-flex min-w-0 items-center gap-2.5 focus:outline-none sm:gap-3"
      aria-label={`${businessName} home`}
    >
      {!logoFailed ? (
        <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-cyan-400/25 bg-[#050b1b] p-0.5 shadow-glow-blue transition-transform duration-300 group-hover:scale-105 sm:h-11 sm:w-11">
          <img
            src={OFFICIAL_LOGO_PATH}
            alt={`${businessName} logo`}
            onError={() => setLogoFailed(true)}
            className="h-full w-full rounded-lg object-contain"
          />
        </span>
      ) : (
        <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-400 text-white shadow-glow-blue transition-transform duration-300 group-hover:scale-105 sm:h-11 sm:w-11">
          <Cpu size={21} strokeWidth={2.2} />
        </span>
      )}

      <span className="flex min-w-0 flex-col leading-none">
        <span className="truncate font-display text-sm font-extrabold tracking-tight text-white sm:text-base">
          {isDefaultName ? (
            <>
              RDS <span className="text-cyan-400">COMPUTER</span>
            </>
          ) : (
            businessName
          )}
        </span>
        {!compact && (
          <span className="mt-1 hidden truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400 min-[375px]:block">
            {tagline}
          </span>
        )}
      </span>
    </Link>
  );
}
