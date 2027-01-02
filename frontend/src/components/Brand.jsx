import { useState } from 'react';
import { Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBusinessProfile } from '../context/BusinessProfileContext.jsx';

const OFFICIAL_LOGO_PATH = '/images/brand-logo.png';

export default function Brand() {
  const { businessProfile } = useBusinessProfile();
  const [logoFailed, setLogoFailed] = useState(false);

  const businessName = businessProfile?.businessName || 'RDS COMPUTER';
  const isDefaultName = businessName.toUpperCase() === 'RDS COMPUTER';

  return (
    <Link
      to="/"
      className="group inline-flex min-w-0 items-center gap-3 focus:outline-none"
      aria-label={`${businessName} home`}
    >
      {!logoFailed ? (
        <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-white/15 bg-[#18181B] p-0.5 transition-transform duration-300 group-hover:scale-105 sm:h-10 sm:w-10">
          <img
            src={OFFICIAL_LOGO_PATH}
            alt={`${businessName} logo`}
            onError={() => setLogoFailed(true)}
            className="h-full w-full rounded-md object-contain"
          />
        </span>
      ) : (
        <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#FF5C16] text-white transition-transform duration-300 group-hover:scale-105 sm:h-10 sm:w-10">
          <Cpu size={19} strokeWidth={2} />
        </span>
      )}

      <span className="truncate font-display text-sm font-bold tracking-[-0.02em] text-white sm:text-base">
        {isDefaultName ? (
          <>
            RDS <span className="text-[#FF5C16]">COMPUTER</span>
          </>
        ) : (
          businessName
        )}
      </span>
    </Link>
  );
}
