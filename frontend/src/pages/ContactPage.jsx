import { Clock, ExternalLink, Globe, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import WhatsAppButton from '../components/WhatsAppButton.jsx';
import {
  formatBusinessAddress,
  formatBusinessHours,
  useBusinessProfile,
} from '../context/BusinessProfileContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useSEO } from '../utils/seo.js';

export default function ContactPage() {
  const { t } = useLanguage();
  const { businessProfile } = useBusinessProfile();
  const businessName = businessProfile?.businessName || 'RDS COMPUTER';
  const fullAddress = formatBusinessAddress(businessProfile);
  const hoursText = formatBusinessHours(businessProfile);
  const phone = businessProfile?.supportPhone || businessProfile?.mobileNumber || '';
  const whatsapp = businessProfile?.supportWhatsapp || businessProfile?.whatsappNumber || '';
  const email = businessProfile?.supportEmail || '';
  const mapsUrl = businessProfile?.googleMapsUrl || '';
  const websiteUrl = businessProfile?.websiteUrl || '';

  useSEO({
    title: `Contact Us | ${businessName}`,
    description: `Get in touch with ${businessName} for laptop, desktop, repair, and accessory enquiries.`,
  });

  return (
    <main className="min-h-[75vh] bg-[#0A0A0B] pt-28 pb-24">
      <div className="container-rds">
        <div className="mb-12 max-w-2xl border-b border-white/10 pb-8">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5C16]">
            {t('contact.eyebrow')}
          </span>
          <h1 className="mt-3 font-display text-[clamp(2rem,4vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">
            {t('contact.title')}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#B8BCC5]">
            {t('contact.subtitle')}
          </p>
        </div>

        <div className="grid gap-px border border-white/10 bg-white/10 md:grid-cols-3">
          {whatsapp && (
            <section className="flex flex-col bg-[#0A0A0B] p-8">
              <MessageCircle size={22} className="text-[#FF5C16]" />
              <h2 className="mt-6 font-display text-xl font-semibold text-white">
                {t('contact.whatsappTitle')}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#B8BCC5]">
                {t('contact.whatsappDesc')}
              </p>
              <div className="mt-8">
                <WhatsAppButton className="w-full" />
              </div>
            </section>
          )}

          {(fullAddress || hoursText || mapsUrl) && (
            <section className="flex flex-col bg-[#0A0A0B] p-8">
              <MapPin size={22} className="text-[#FF5C16]" />
              <h2 className="mt-6 font-display text-xl font-semibold text-white">
                {t('contact.visitTitle')}
              </h2>
              {fullAddress && (
                <p className="mt-2 text-sm leading-relaxed text-[#B8BCC5]">{fullAddress}</p>
              )}
              {hoursText && (
                <p className="mt-3 flex items-center gap-2 font-mono text-xs text-[#B8BCC5]/80">
                  <Clock size={14} className="shrink-0 text-[#FF5C16]" />
                  <span>{hoursText}</span>
                </p>
              )}
              {mapsUrl && (
                <div className="mt-auto pt-8">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-luxury-outline w-full !py-2.5 !text-xs"
                  >
                    <MapPin size={14} />
                    <span>{t('action.directions')}</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </section>
          )}

          {(phone || email || websiteUrl) && (
            <section className="flex flex-col bg-[#0A0A0B] p-8">
              <Phone size={22} className="text-[#FF5C16]" />
              <h2 className="mt-6 font-display text-xl font-semibold text-white">
                {t('contact.directTitle')}
              </h2>
              <div className="mt-3 flex-1 space-y-2.5 font-mono text-xs text-[#B8BCC5]">
                {phone && <p className="text-sm text-white">{phone}</p>}
                {email && <p className="break-all">{email}</p>}
                {websiteUrl && (
                  <p className="truncate text-[#FF5C16]">
                    {websiteUrl.replace(/^https?:\/\//i, '')}
                  </p>
                )}
              </div>
              <div className="mt-8 flex flex-wrap gap-2.5">
                {phone && (
                  <a
                    href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                    className="btn-luxury flex-1 !py-2.5 !text-xs"
                  >
                    <Phone size={14} />
                    <span>{t('action.callNow')}</span>
                  </a>
                )}
                {email && (
                  <a href={`mailto:${email}`} className="btn-luxury-outline flex-1 !py-2.5 !text-xs">
                    <Mail size={14} />
                    <span>{t('action.emailUs')}</span>
                  </a>
                )}
                {websiteUrl && (
                  <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-luxury-outline w-full !py-2.5 !text-xs"
                  >
                    <Globe size={14} />
                    <span>{t('action.website')}</span>
                  </a>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
