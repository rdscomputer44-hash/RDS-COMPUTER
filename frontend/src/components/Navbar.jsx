import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, ChevronDown, Languages, Menu, Search, X } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Brand from './Brand.jsx';
import { InstallAppButton } from './PwaManager.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { cachedGet, prefetchStoreData } from '../services/api.js';

const navLinks = [
  { key: 'nav.home', to: '/' },
  { key: 'nav.products', to: '/products', labelFallback: 'All Products' },
  { key: 'home.newTitle', to: '/new-products', labelFallback: 'New Products' },
  { key: 'nav.about', to: '/about' },
  { key: 'nav.contact', to: '/contact' },
];

export default function Navbar() {
  const { language, setLanguage, t } = useLanguage();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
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
  const productsTimeoutRef = useRef(null);
  const catTimeoutRef = useRef(null);
  const langRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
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

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setProductsOpen(false);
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
            ? 'border-b border-white/10 bg-[#0A0A0B]/92 backdrop-blur-md'
            : 'border-b border-white/[0.06] bg-[#0A0A0B]/60 backdrop-blur-sm'
        }`}
      >
        <div className="container-rds flex h-[64px] items-center justify-between gap-3 sm:h-[70px]">
          <div className="min-w-0 flex-1 lg:flex-initial">
            <Brand />
          </div>

          {/* Center Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `relative px-4 py-2 text-[13px] font-medium tracking-wide transition-colors ${
                  isActive ? 'text-white' : 'text-[#B8BCC5] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{t('nav.home')}</span>
                  {isActive && (
                    <span className="absolute inset-x-4 bottom-0.5 h-[2px] bg-[#FF5C16]" />
                  )}
                </>
              )}
            </NavLink>

            {/* Products Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => {
                clearTimeout(productsTimeoutRef.current);
                prefetchStoreData();
                setProductsOpen(true);
              }}
              onMouseLeave={() => {
                productsTimeoutRef.current = setTimeout(() => setProductsOpen(false), 150);
              }}
            >
              <button
                type="button"
                onClick={() => setProductsOpen((o) => !o)}
                className={`relative inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium tracking-wide transition-colors ${
                  pathname === '/products' || pathname === '/new-products'
                    ? 'text-white'
                    : 'text-[#B8BCC5] hover:text-white'
                }`}
                aria-expanded={productsOpen}
              >
                <span>{t('nav.products')}</span>
                <ChevronDown size={14} className={`transition-transform duration-200 ${productsOpen ? 'rotate-180' : ''}`} />
                {(pathname === '/products' || pathname === '/new-products') && (
                  <span className="absolute inset-x-4 bottom-0.5 h-[2px] bg-[#FF5C16]" />
                )}
              </button>

              <AnimatePresence>
                {productsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16 }}
                    className="absolute left-0 top-full z-50 w-56 pt-2"
                  >
                    <div className="border border-white/15 bg-[#0A0A0B] p-2 shadow-studio">
                      <Link
                        to="/products"
                        onClick={() => setProductsOpen(false)}
                        className={`flex items-center justify-between px-3 py-2.5 text-xs font-medium transition-colors ${
                          pathname === '/products'
                            ? 'bg-[#18181B] text-[#FF5C16]'
                            : 'text-[#B8BCC5] hover:bg-[#18181B] hover:text-white'
                        }`}
                      >
                        <span>All Products</span>
                        <ArrowUpRight size={12} className="shrink-0 opacity-50" />
                      </Link>
                      <Link
                        to="/new-products"
                        onClick={() => setProductsOpen(false)}
                        className={`flex items-center justify-between px-3 py-2.5 text-xs font-medium transition-colors ${
                          pathname === '/new-products'
                            ? 'bg-[#18181B] text-[#FF5C16]'
                            : 'text-[#B8BCC5] hover:bg-[#18181B] hover:text-white'
                        }`}
                      >
                        <span>New Products</span>
                        <ArrowUpRight size={12} className="shrink-0 opacity-50" />
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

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
                className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium tracking-wide text-[#B8BCC5] transition-colors hover:text-white"
                aria-expanded={catOpen}
              >
                <span>{t('nav.categories')}</span>
                <ChevronDown size={14} className={`transition-transform duration-200 ${catOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {catOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16 }}
                    className="absolute left-0 top-full z-50 w-[420px] pt-2"
                  >
                    <div className="border border-white/15 bg-[#0A0A0B] p-4 shadow-studio">
                      <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FF5C16]">
                          {t('nav.browseCategories')}
                        </span>
                        <Link
                          to="/products"
                          onClick={() => setCatOpen(false)}
                          className="text-xs font-medium text-[#B8BCC5] transition-colors hover:text-white"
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
                            className="flex items-center justify-between px-3 py-2 text-xs font-medium text-[#B8BCC5] transition-colors hover:bg-[#18181B] hover:text-white"
                          >
                            <span className="truncate">{cat.name}</span>
                            <ArrowUpRight size={12} className="shrink-0 opacity-50" />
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
                `relative px-4 py-2 text-[13px] font-medium tracking-wide transition-colors ${
                  isActive ? 'text-white' : 'text-[#B8BCC5] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{t('nav.about')}</span>
                  {isActive && (
                    <span className="absolute inset-x-4 bottom-0.5 h-[2px] bg-[#FF5C16]" />
                  )}
                </>
              )}
            </NavLink>

            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `relative px-4 py-2 text-[13px] font-medium tracking-wide transition-colors ${
                  isActive ? 'text-white' : 'text-[#B8BCC5] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{t('nav.contact')}</span>
                  {isActive && (
                    <span className="absolute inset-x-4 bottom-0.5 h-[2px] bg-[#FF5C16]" />
                  )}
                </>
              )}
            </NavLink>
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setLangOpen(false);
                setSearchOpen(true);
              }}
              className="inline-flex h-9 w-9 items-center justify-center gap-2 rounded-full border border-white/15 bg-[#18181B] text-[#B8BCC5] transition-colors hover:border-white/35 hover:text-white sm:h-9 sm:w-auto sm:px-3.5"
              aria-label="Open product search"
            >
              <Search size={15} />
              <span className="hidden text-xs xl:inline">{t('nav.search')}</span>
              <kbd className="hidden font-mono text-[10px] text-[#B8BCC5]/70 xl:inline">
                ⌘K
              </kbd>
            </button>

            <div className="hidden lg:block">
              <InstallAppButton />
            </div>

            <div className="hidden lg:block">
              <WhatsAppButton compact />
            </div>

            <Link
              to="/admin/login"
              className="hidden h-9 items-center rounded-full border border-white/15 px-3.5 text-xs font-medium text-[#B8BCC5] transition-colors hover:border-white/40 hover:text-white lg:inline-flex"
            >
              {t('nav.admin')}
            </Link>

            {/* Language Selector */}
            <div className="relative" ref={langRef}>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setLangOpen((o) => !o);
                }}
                aria-expanded={langOpen}
                aria-label="Select website language"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#18181B] px-3 text-xs font-medium text-white transition-colors hover:border-white/35"
              >
                <Languages size={14} className="shrink-0 text-[#FF5C16]" />
                <span className="hidden min-[390px]:inline">
                  {language === 'hinglish' ? 'Hinglish' : 'English'}
                </span>
                <ChevronDown
                  size={12}
                  className={`shrink-0 text-[#B8BCC5] transition-transform duration-200 ${langOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-full z-50 mt-2 w-36 border border-white/15 bg-[#0A0A0B] p-1 shadow-studio"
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
                          className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#18181B] text-[#FF5C16]'
                              : 'text-[#B8BCC5] hover:bg-[#18181B] hover:text-white'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check size={13} className="text-[#FF5C16]" />}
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
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-[#18181B] text-white transition-colors hover:border-white/40 lg:hidden"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-white/10 bg-[#0A0A0B] lg:hidden"
            >
              <div className="container-rds flex flex-col gap-1 py-5">
                {navLinks.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between border-b border-white/[0.06] px-2 py-3.5 text-base font-medium transition-colors ${
                        isActive ? 'text-[#FF5C16]' : 'text-white hover:text-[#FF5C16]'
                      }`
                    }
                  >
                    <span>{item.labelFallback || t(item.key)}</span>
                    <ArrowUpRight size={16} className="opacity-40" />
                  </NavLink>
                ))}

                {categories.length > 0 && (
                  <div className="pt-4">
                    <div className="px-2 pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FF5C16]">
                      {t('nav.categories')}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {categories.slice(0, 12).map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setMobileOpen(false)}
                          className="border border-white/[0.07] bg-[#18181B]/60 px-3 py-2.5 text-xs text-[#B8BCC5] transition-colors hover:border-white/25 hover:text-white"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2.5 pt-2">
                  <InstallAppButton className="min-w-[130px]" onAfterClick={() => setMobileOpen(false)} />
                  <WhatsAppButton compact className="min-w-[140px] flex-1" />
                  <Link
                    to="/admin/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full border border-white/15 bg-[#18181B] px-5 py-2.5 text-center text-xs font-semibold text-white"
                  >
                    {t('nav.admin')}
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
            className="fixed inset-0 z-50 flex items-start justify-center bg-[#0A0A0B]/85 px-3 pt-16 backdrop-blur-md sm:px-4 sm:pt-24"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl overflow-hidden border border-white/15 bg-[#0A0A0B] shadow-studio"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
                <Search size={18} className="shrink-0 text-[#FF5C16]" />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={t('nav.searchPlaceholder')}
                  className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder-[#B8BCC5]/60 outline-none"
                  aria-label="Instant product search"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="p-1 text-[#B8BCC5] hover:text-white"
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
                <button
                  type="submit"
                  className="rounded-full bg-[#FF5C16] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff6d2e]"
                >
                  {t('nav.searchBtn')}
                </button>
              </form>

              <div className="max-h-[60vh] overflow-y-auto p-3">
                {!query.trim() ? (
                  <div className="p-2">
                    <div className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B8BCC5]">
                      {t('nav.popularCategories')}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {categories.slice(0, 8).map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="rounded-full border border-white/15 bg-[#18181B] px-3.5 py-1.5 text-xs font-medium text-[#B8BCC5] transition-colors hover:border-[#FF5C16] hover:text-white"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : searching ? (
                  <div className="space-y-2 p-2">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="skeleton-shimmer h-14 w-full" />
                    ))}
                  </div>
                ) : results.length > 0 ? (
                  <div className="space-y-1">
                    {results.map((item, idx) => {
                      const img = item.images?.[0]?.url;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => {
                            navigate(`/products/${item._id}`);
                            setSearchOpen(false);
                            setQuery('');
                          }}
                          className={`flex w-full items-center gap-3 p-2.5 text-left transition-colors ${
                            isActive ? 'bg-[#18181B]' : 'hover:bg-[#18181B]/70'
                          }`}
                        >
                          <div className="h-12 w-12 shrink-0 overflow-hidden bg-[#18181B]">
                            {img ? (
                              <img src={img} alt={item.name} className="h-full w-full object-cover" />
                            ) : (
                              <div className="grid h-full w-full place-items-center text-xs text-[#B8BCC5]">
                                —
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium text-white">{item.name}</div>
                            <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[#B8BCC5]">
                              <span>{item.category?.name || 'Hardware'}</span>
                              {item.brand && <span>· {item.brand}</span>}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="font-mono text-sm font-semibold text-white">
                              ₹{Number(item.price).toLocaleString('en-IN')}
                            </div>
                            <div className={`text-[10px] font-medium ${item.stockQuantity > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {item.stockQuantity > 0 ? t('badge.inStock') : t('badge.outOfStock')}
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        navigate(`/products?search=${encodeURIComponent(query.trim())}`);
                        setSearchOpen(false);
                      }}
                      className="mt-2 flex w-full items-center justify-center gap-2 border-t border-white/10 py-3 text-xs font-semibold text-[#FF5C16] hover:text-white"
                    >
                      <span>{t('nav.viewAllResults', { query: query.trim() })}</span>
                    </button>
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <p className="text-sm font-medium text-white">
                      {t('nav.noSearchResults', { query: query.trim() })}
                    </p>
                    <p className="mt-1 text-xs text-[#B8BCC5]">{t('nav.noSearchHint')}</p>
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
