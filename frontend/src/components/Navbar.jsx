import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Languages, Menu, Search, Sparkles, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Brand from './Brand.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { cachedGet, prefetchStoreData } from '../services/api.js';

const navLinks = [
  { key: 'nav.home', to: '/' },
  { key: 'nav.products', to: '/products' },
  { key: 'nav.about', to: '/about' },
  { key: 'nav.contact', to: '/contact' },
];

export default function Navbar() {
  const { language, setLanguage, t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const catTimeoutRef = useRef(null);
  const langRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    cachedGet('/categories', {}, 0)
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    } else {
      setActiveIndex(-1);
    }
  }, [searchOpen]);

  // Global Cmd/Ctrl+K shortcut to open search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setCatOpen(false);
        setLangOpen(false);
        setMobileOpen(false);
      }
    };
    const onOutside = (e) => {
      if (langRef.current && !langRef.current.contains(e.target)) {
        setLangOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onOutside);
    };
  }, []);

  // Debounced instant search against real backend
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      setActiveIndex(-1);
      return undefined;
    }

    setSearching(true);
    const timer = setTimeout(() => {
      cachedGet('/products', { search: trimmed, limit: 7 }, 0)
        .then((data) => {
          setResults(data?.products || []);
          setActiveIndex(-1);
        })
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (activeIndex >= 0 && results[activeIndex]) {
      navigate(`/products/${results[activeIndex]._id}`);
      setSearchOpen(false);
      setQuery('');
      return;
    }
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
      setSearchOpen(false);
    }
  }

  function handleSearchKeyDown(e) {
    if (!results.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    }
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'border-b border-white/10 bg-[#040814]/85 backdrop-blur-xl shadow-[0_10px_35px_rgba(2,6,23,0.65)]'
            : 'border-b border-white/[0.04] bg-[#040814]/35 backdrop-blur-md'
        }`}
      >
        <div className="container-rds flex h-[70px] items-center justify-between gap-2 sm:h-[74px] sm:gap-4">
          <div className="min-w-0 flex-1 lg:flex-initial">
            <Brand />
          </div>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-white/10 text-cyan-300' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {t('nav.home')}
            </NavLink>

            <NavLink
              to="/products"
              onMouseEnter={prefetchStoreData}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-white/10 text-cyan-300' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {t('nav.products')}
            </NavLink>

            {/* Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => {
                clearTimeout(catTimeoutRef.current);
                setCatOpen(true);
              }}
              onMouseLeave={() => {
                catTimeoutRef.current = setTimeout(() => setCatOpen(false), 150);
              }}
            >
              <button
                type="button"
                onClick={() => setCatOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                aria-expanded={catOpen}
              >
                <span>{t('nav.categories')}</span>
                <ChevronDown size={15} className={`transition-transform duration-200 ${catOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {catOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute left-0 top-full z-50 w-[420px] pt-2"
                  >
                    <div className="rounded-2xl border border-white/10 bg-[#070f24]/95 p-3 backdrop-blur-2xl shadow-card">
                      <div className="mb-2 flex items-center justify-between px-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                          {t('nav.browseCategories')}
                        </span>
                        <Link
                          to="/products"
                          onClick={() => setCatOpen(false)}
                          className="text-xs font-medium text-slate-400 hover:text-white"
                        >
                          {t('nav.viewAllArrow')}
                        </Link>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {categories.map((cat) => (
                          <Link
                            key={cat._id}
                            to={`/category/${cat.slug}`}
                            onClick={() => setCatOpen(false)}
                            className="rounded-xl px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-blue-500/15 hover:text-cyan-200"
                          >
                            {cat.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <NavLink
              to="/about"
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-white/10 text-cyan-300' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {t('nav.about')}
            </NavLink>
            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-white/10 text-cyan-300' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {t('nav.contact')}
            </NavLink>
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setLangOpen(false);
                setSearchOpen(true);
              }}
              className="inline-flex h-9 w-9 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-all hover:border-cyan-400/40 hover:bg-white/10 hover:text-white sm:h-10 sm:w-auto sm:px-3"
              aria-label="Open product search"
            >
              <Search size={17} />
              <span className="hidden text-xs text-slate-400 xl:inline">{t('nav.search')}</span>
              <kbd className="hidden rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300 xl:inline">
                Ctrl K
              </kbd>
            </button>

            <div className="hidden lg:block">
              <WhatsAppButton compact />
            </div>

            <Link
              to="/admin/login"
              className="hidden rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-slate-400 transition-colors hover:border-white/20 hover:text-white lg:inline-flex"
            >
              {t('nav.admin')}
            </Link>

            {/* Language Translator Dropdown (immediately beside Admin button) */}
            <div className="relative" ref={langRef}>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setLangOpen((o) => !o);
                }}
                aria-expanded={langOpen}
                aria-label="Select website language"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/40 hover:bg-white/10 hover:text-white sm:h-10 sm:gap-1.5 sm:px-3"
              >
                <Languages size={15} className="shrink-0 text-cyan-400" />
                <span className="hidden min-[375px]:inline">
                  {language === 'hinglish' ? 'Hinglish' : 'English'}
                </span>
                <ChevronDown
                  size={13}
                  className={`shrink-0 text-slate-400 transition-transform duration-200 ${langOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-xl border border-white/15 bg-[#070f24]/95 p-1.5 shadow-2xl backdrop-blur-2xl"
                  >
                    {[
                      { id: 'en', label: 'English' },
                      { id: 'hinglish', label: 'Hinglish' },
                    ].map((opt) => {
                      const active = language === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setLanguage(opt.id);
                            setLangOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-blue-600/25 text-cyan-300'
                              : 'text-slate-300 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check size={14} className="text-cyan-400" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => {
                setLangOpen(false);
                setMobileOpen((o) => !o);
              }}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:border-cyan-400/50 sm:h-10 sm:w-10 lg:hidden"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="max-h-[calc(100dvh-70px)] overflow-y-auto border-t border-white/10 bg-[#060d20]/98 backdrop-blur-2xl lg:hidden"
            >
              <div className="container-rds flex flex-col gap-1 py-4">
                {navLinks.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                        isActive ? 'bg-blue-600/20 text-cyan-300' : 'text-slate-200 hover:bg-white/5'
                      }`
                    }
                  >
                    {t(item.key)}
                  </NavLink>
                ))}

                {categories.length > 0 && (
                  <div className="mt-2 border-t border-white/10 pt-3">
                    <div className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                      {t('nav.categories')}
                    </div>
                    <div className="grid grid-cols-1 gap-1 px-2 min-[380px]:grid-cols-2">
                      {categories.slice(0, 12).map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setMobileOpen(false)}
                          className="rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-white/5 hover:text-white"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  <WhatsAppButton compact className="min-w-[140px] flex-1" />
                  <Link
                    to="/admin/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-center text-xs font-semibold text-slate-300"
                  >
                    Admin
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Instant Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-[#02050d]/80 px-3 pt-16 backdrop-blur-md sm:px-4 sm:pt-28"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#081026]/95 shadow-2xl backdrop-blur-2xl"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
                <Search size={19} className="shrink-0 text-cyan-400" />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={t('nav.searchPlaceholder')}
                  className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder-slate-400 outline-none"
                  aria-label="Instant product search"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  {t('nav.searchBtn')}
                </button>
              </form>

              <div className="max-h-[380px] overflow-y-auto p-3">
                {!query.trim() ? (
                  <div className="space-y-3 p-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <Sparkles size={13} className="text-cyan-400" />
                      <span>{t('nav.popularCategories')}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {categories.slice(0, 8).map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : searching ? (
                  <div className="space-y-2 p-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="skeleton-shimmer h-14 rounded-xl" />
                    ))}
                  </div>
                ) : results.length > 0 ? (
                  <div className="space-y-1">
                    {results.map((item, idx) => (
                      <Link
                        key={item._id}
                        to={`/products/${item._id}`}
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className={`flex items-center gap-3.5 rounded-xl p-2.5 transition-colors ${
                          idx === activeIndex ? 'bg-blue-600/25 border border-cyan-400/30' : 'hover:bg-white/5'
                        }`}
                      >
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-900 border border-white/10">
                          {item.images?.[0]?.url ? (
                            <img src={item.images[0].url} alt={item.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="grid h-full w-full place-items-center text-[10px] text-slate-500">RDS</div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-white">{item.name}</div>
                          <div className="flex items-center gap-2 text-xs text-slate-400">
                            <span>{item.category?.name || 'Hardware'}</span>
                            {item.brand && <span>• {item.brand}</span>}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-cyan-300">
                            ₹{Number(item.price).toLocaleString('en-IN')}
                          </div>
                          <div
                            className={`text-[10px] font-semibold ${
                              item.stockQuantity > 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {item.stockQuantity > 0 ? t('badge.inStock') : t('badge.outOfStock')}
                          </div>
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-semibold text-cyan-300 hover:bg-white/10"
                    >
                      {t('nav.viewAllResults', { query: query.trim() })}
                    </button>
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <p className="text-sm font-medium text-slate-300">
                      {t('nav.noSearchResults', { query: query.trim() })}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{t('nav.noSearchHint')}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
