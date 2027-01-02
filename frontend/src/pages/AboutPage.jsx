import { ArrowRight, HeartHandshake, ShieldCheck, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useSEO } from '../utils/seo.js';

export default function AboutPage() {
  const { t } = useLanguage();

  useSEO({
    title: 'About Us | RDS COMPUTER',
    description:
      'Learn about RDS COMPUTER — Computer and Laptop Sales, Repair and Accessories.',
  });

  return (
    <main className="min-h-[75vh] bg-[#0A0A0B] pt-28 pb-24">
      <div className="container-rds">
        <div className="mb-12 max-w-2xl border-b border-white/10 pb-8">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF5C16]">
            {t('about.eyebrow')}
          </span>
          <h1 className="mt-3 font-display text-[clamp(2rem,4vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">
            {t('about.title')}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#B8BCC5]">
            {t('about.subtitle')}
          </p>
        </div>

        <section className="grid items-center gap-10 border border-white/10 bg-[#18181B]/50 p-6 sm:p-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div className="overflow-hidden bg-[#0A0A0B]">
            <img
              src="/images/shop image 1.jpg"
              alt="RDS Computer Showroom"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FF5C16]">
              {t('about.storyEyebrow')}
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
              {t('about.storyTitle')}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#B8BCC5] sm:text-base">
              {t('about.storyP1')}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#B8BCC5]/80 sm:text-base">
              {t('about.storyP2')}
            </p>
            <div className="mt-7">
              <Link to="/products" className="btn-luxury">
                <span>{t('home.viewProducts')}</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-px border border-white/10 bg-white/10 md:grid-cols-3">
          {[
            { Icon: ShieldCheck, title: t('about.val1Title'), desc: t('about.val1Desc') },
            { Icon: Wrench, title: t('about.val2Title'), desc: t('about.val2Desc') },
            { Icon: HeartHandshake, title: t('about.val3Title'), desc: t('about.val3Desc') },
          ].map(({ Icon, title, desc }, idx) => (
            <article key={title} className="bg-[#0A0A0B] p-8">
              <div className="flex items-center justify-between">
                <Icon size={22} className="text-[#FF5C16]" />
                <span className="font-mono text-xs text-[#B8BCC5]/50">0{idx + 1}</span>
              </div>
              <h3 className="mt-6 font-display text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#B8BCC5]">{desc}</p>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
