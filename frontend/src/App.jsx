import { Suspense, lazy, useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import PwaStatusPrompts from './components/PwaManager.jsx';
import { RdsBrandLoader } from './components/RdsLoader.jsx';
import { BusinessProfileProvider } from './context/BusinessProfileContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import AdminRoute from './admin/AdminRoute.jsx';
import AdminAuthProvider from './admin/AdminAuthProvider.jsx';

import { useLenisScroll } from './utils/gsapSetup.js';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const ProductsPage = lazy(() => import('./pages/ProductsPage.jsx'));
const ProductDetailsPage = lazy(() => import('./pages/ProductDetailsPage.jsx'));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

const AdminLoginPage = lazy(() => import('./admin/AdminLoginPage.jsx'));
const AdminProfilePage = lazy(() => import('./admin/AdminProfilePage.jsx'));
const AdminLayout = lazy(() => import('./admin/AdminLayout.jsx'));
const DashboardPage = lazy(() => import('./admin/DashboardPage.jsx'));
const ProductsAdminPage = lazy(() => import('./admin/ProductsAdminPage.jsx'));
const ProductFormPage = lazy(() => import('./admin/ProductFormPage.jsx'));
const CategoriesAdminPage = lazy(() => import('./admin/CategoriesAdminPage.jsx'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="min-h-[75vh] bg-[#0A0A0B] pt-28">
      <RdsBrandLoader label="Loading showroom..." />
    </div>
  );
}

function StoreLayout({ children }) {
  useLenisScroll(true);

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0A0B] text-white">
      <Navbar />
      <div className="flex-1">
        <Suspense fallback={<PageFallback />}>{children}</Suspense>
      </div>
      <Footer />
    </div>
  );
}

function CategoryProductsRoute() {
  const { categorySlug } = useParams();
  return (
    <StoreLayout>
      <ProductsPage categorySlug={categorySlug} />
    </StoreLayout>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <BusinessProfileProvider>
          <ScrollToTop />
          <PwaStatusPrompts />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<StoreLayout><HomePage /></StoreLayout>} />
              <Route path="/products" element={<StoreLayout><ProductsPage /></StoreLayout>} />
              <Route path="/new-products" element={<StoreLayout><ProductsPage newOnly /></StoreLayout>} />
              <Route path="/products/:id" element={<StoreLayout><ProductDetailsPage /></StoreLayout>} />
              <Route path="/category/:categorySlug" element={<CategoryProductsRoute />} />
              <Route path="/about" element={<StoreLayout><AboutPage /></StoreLayout>} />
              <Route path="/contact" element={<StoreLayout><ContactPage /></StoreLayout>} />
              <Route path="/admin" element={<AdminAuthProvider />}>
                <Route path="login/*" element={<AdminLoginPage />} />
                <Route element={<AdminRoute />}>
                  <Route element={<AdminLayout />}>
                    <Route index element={<Navigate to="/admin/dashboard" replace />} />
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="products" element={<ProductsAdminPage />} />
                    <Route path="products/new" element={<ProductFormPage />} />
                    <Route path="products/:id/edit" element={<ProductFormPage />} />
                    <Route path="categories" element={<CategoriesAdminPage />} />
                    <Route path="profile/*" element={<AdminProfilePage />} />
                  </Route>
                </Route>
              </Route>
              <Route path="*" element={<StoreLayout><NotFoundPage /></StoreLayout>} />
            </Routes>
          </Suspense>
        </BusinessProfileProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}
