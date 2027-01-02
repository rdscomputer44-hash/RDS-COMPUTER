import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import Brand from './Brand.jsx';
import {
  formatBusinessAddress,
  formatBusinessHours,
  useBusinessProfile,
} from '../context/BusinessProfileContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Footer() {
  const { t } = useLanguage();
  const { businessProfile } = useBusinessProfile();
  const businessName = businessProfile?.businessName || 'RDS COMPUTER';
  const address = formatBusinessAddress(businessProfile);
  const hours = formatBusinessHours(businessProfile);
  const phone = businessProfile?.supportPhone || businessProfile?.mobileNumber || '';
  const email = businessProfile?.supportEmail || '';

  return (
    <footer className="border-t border-white/10 bg-[#0A0A0B] text-[#B8BCC5]">
      <div className="container-rds py-14 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr_1fr]">
          <div>
            <Brand />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#B8BCC5]">
              {businessProfile?.description || t('footer.specialty')}
            </p>
          </div>

          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FF5C16]">
              Navigation
            </div>
            <nav aria-label="Footer navigation" className="mt-4 flex flex-col gap-2.5 text-sm">
              <Link to="/" className="inline-flex items-center gap-1 text-white/80 transition-colors hover:text-white">
                <span>{t('nav.home')}</span>
              </Link>
              <Link to="/products" className="inline-flex items-center gap-1 text-white/80 transition-colors hover:text-white">
                <span>{t('nav.products')}</span>
              </Link>
              <Link to="/about" className="inline-flex items-center gap-1 text-white/80 transition-colors hover:text-white">
                <span>{t('nav.about')}</span>
              </Link>
              <Link to="/contact" className="inline-flex items-center gap-1 text-white/80 transition-colors hover:text-white">
                <span>{t('nav.contact')}</span>
              </Link>
              <Link to="/admin/login" className="inline-flex items-center gap-1 text-[#B8BCC5]/70 transition-colors hover:text-white">
                <span>{t('nav.admin')}</span>
                <ArrowUpRight size={13} />
              </Link>
            </nav>
          </div>

          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FF5C16]">
              Showroom
            </div>
            <div className="mt-4 space-y-2.5 text-sm text-[#B8BCC5]">
              {address && (
                <p className="flex items-start gap-2.5">
                  <MapPin size={15} className="mt-1 shrink-0 text-[#FF5C16]" />
                  <span>{address}</span>
                </p>
              )}
              {phone && (
                <p className="flex items-center gap-2.5 font-mono text-xs">
                  <Phone size={14} className="shrink-0 text-[#FF5C16]" />
                  <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="hover:text-white">
                    {phone}
                  </a>
                </p>
              )}
              {email && (
                <p className="flex items-center gap-2.5 font-mono text-xs">
                  <Mail size={14} className="shrink-0 text-[#FF5C16]" />
                  <a href={`mailto:${email}`} className="break-all hover:text-white">
                    {email}
                  </a>
                </p>
              )}
              {hours && (
                <p className="pt-1 font-mono text-xs text-[#B8BCC5]/75">{hours}</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 font-mono text-xs text-[#B8BCC5]/70 sm:flex-row sm:items-center">
          <span>
            © {new Date().getFullYear()} {businessName}. {t('footer.rights')}
          </span>
          <span>{t('footer.specialty')}</span>
        </div>
      </div>
    </footer>
  );
}
