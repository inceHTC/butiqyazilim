import { Suspense, lazy, Component, ReactNode } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, MotionConfig, useScroll, useSpring } from 'motion/react';
import Navbar from './components/Navbar';
import Home from './components/Home';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';

const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const AdminPanel  = lazy(() => import('./pages/AdminPanel'));
const Privacy     = lazy(() => import('./pages/Privacy'));
const Terms       = lazy(() => import('./pages/Terms'));
const NotFound    = lazy(() => import('./pages/NotFound'));
const ProjectsPage  = lazy(() => import('./pages/ProjectsPage'));
const ContactPage   = lazy(() => import('./pages/ContactPage'));
const AboutPage     = lazy(() => import('./pages/AboutPage'));
const PricingPage   = lazy(() => import('./pages/PricingPage'));
const CorporatePage = lazy(() => import('./pages/CorporatePage'));
const ServicesPage  = lazy(() => import('./pages/ServicesPage'));
const DemoRandevu   = lazy(() => import('./pages/DemoRandevu'));
const DemoOtel      = lazy(() => import('./pages/DemoOtel'));
const DemoRestoran  = lazy(() => import('./pages/DemoRestoran'));

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-6 py-20 text-primary">
          <section className="w-full max-w-xl border border-border bg-surface p-8 sm:p-12" role="alert">
            <span className="mb-5 block font-mono text-xs uppercase tracking-[0.2em] text-secondary">Butiq Yazılım</span>
            <h1 className="mb-4 font-display text-3xl font-bold sm:text-4xl">Bir şeyler ters gitti.</h1>
            <p className="mb-8 max-w-md text-base leading-relaxed text-secondary">
              Sayfa beklenmedik bir sorunla karşılaştı. Yenileyip tekrar deneyin.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-11 items-center justify-center bg-highlight px-6 font-semibold text-on-highlight transition-opacity hover:opacity-90"
            >
              Sayfayı yenile
            </button>
          </section>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 40 });
  return (
    <motion.div
      className="fixed top-0 left-0 right-0 z-[60] origin-left"
      style={{
        scaleX,
        height: '2px',
        background: 'var(--color-highlight)',
        transformOrigin: '0%',
      }}
    />
  );
}

function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  return (
    // initial={false}: ilk açılışta sayfa görünür gelir (ön render HTML'i opacity:0 ile gizlenmez);
    // geçiş animasyonu yalnızca site içi gezinmede oynar.
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

function AppShell() {
  const location = useLocation();
  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <ScrollProgressBar />
      <Navbar />
      <main>
        <Suspense fallback={<div className="min-h-screen bg-background" />}>
          <PageTransition>
            <Routes location={location}>
              <Route path="/"                     element={<Home />} />
              <Route path="/hizmetler"            element={<ServicesPage />} />
              <Route path="/hizmet/corporate"     element={<CorporatePage />} />
              <Route path="/hizmet/motion-3d-reklam-filmi" element={<Navigate to="/hizmetler" replace />} />
              <Route path="/hizmet/:serviceId"    element={<ProjectDetail />} />
              <Route path="/admin"                element={<AdminPanel />} />
              <Route path="/gizlilik"             element={<Privacy />} />
              <Route path="/kullanim-kosullari"   element={<Terms />} />
              <Route path="/projeler"             element={<ProjectsPage />} />
              <Route path="/urunler"              element={<Navigate to="/" replace />} />
              <Route path="/iletisim"             element={<ContactPage />} />
              <Route path="/hakkimizda"           element={<AboutPage />} />
              <Route path="/fiyatlar"             element={<PricingPage />} />
              <Route path="/demo/randevu"         element={<DemoRandevu />} />
              <Route path="/demo/otel"            element={<DemoOtel />} />
              <Route path="/demo/restoran"        element={<DemoRestoran />} />
              <Route path="*"                     element={<NotFound />} />
            </Routes>
          </PageTransition>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

/** Router dışarıdan sağlanır: tarayıcıda BrowserRouter (main.tsx), ön render'da StaticRouter (entry-server.tsx). */
export default function App() {
  return (
    <ErrorBoundary>
      {/* reducedMotion="user": ziyaretçi "hareketi azalt" seçtiyse kayma/ölçek animasyonları atlanır, yalnızca opaklık kalır. */}
      <MotionConfig reducedMotion="user">
        <ScrollToTop />
        <AppShell />
      </MotionConfig>
    </ErrorBoundary>
  );
}
