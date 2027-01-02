import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useSEO } from '../utils/seo.js';

export default function NotFoundPage() {
  const { t } = useLanguage();

  useSEO({
    title: `${t('notFound.title')} | RDS COMPUTER`,
    description: t('notFound.desc'),
  });

  return (
    <main className="grid min-h-[75vh] place-items-center bg-[#0A0A0B] px-4 pt-24 pb-16 text-center">
      <div className="max-w-md border border-white/10 bg-[#18181B]/60 p-10">
        <span className="font-display text-7xl font-bold text-[#FF5C16]">404</span>
        <h1 className="mt-3 font-display text-2xl font-bold text-white">{t('notFound.title')}</h1>
        <p className="mt-2 text-sm text-[#B8BCC5]">{t('notFound.desc')}</p>
        <Link to="/" className="btn-luxury mt-6">
          <ArrowLeft size={16} />
          <span>{t('notFound.btn')}</span>
        </Link>
      </div>
    </main>
  );
}
