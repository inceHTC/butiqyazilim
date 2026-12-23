import { lazy, Suspense } from 'react';
import Hero from './Hero';
import { useSEO } from '../hooks/useSEO';

const Services = lazy(() => import('./Services'));
const NewServices = lazy(() => import('./NewServices'));
const Process = lazy(() => import('./Process'));
const Projects = lazy(() => import('./Projects'));
const FoldPhoneShowcase = lazy(() => import('./FoldPhoneShowcase'));
const Faq = lazy(() => import('./Faq'));
const PricingPreview = lazy(() => import('./PricingPreview'));

function Placeholder({ light = false }: { light?: boolean }) {
  return (
    <div
      className="py-24 border-t"
      style={{
        backgroundColor: light ? 'var(--color-light)' : 'var(--color-background)',
        borderColor: light ? 'var(--color-light-border)' : 'var(--color-border)',
      }}
    />
  );
}

export default function Home() {
  useSEO({
    title: 'Web Sitesi Yaptırma & Web Tasarım İstanbul',
    description:
      'Web sitesi yaptırmak isteyen işletmeler için kurumsal site, e-ticaret, özel yazılım, logo ve marka kimliği, motion ve 3D video. Ücretsiz teklif alın.',
    path: '/',
  });

  return (
    <>
      {/* 1 — Statik hero vitrini */}
      <Hero />


      {/* 2 — Hizmetler (krem) */}
      <div id="hizmetler">
        <Suspense fallback={<Placeholder light />}>
          <Services />
        </Suspense>
      </div>

      {/* 2b — Yeni hizmetler: logo/marka kimliği, motion ve 3D (krem) */}
      <Suspense fallback={<Placeholder light />}>
        <NewServices />
      </Suspense>

      {/* 3 — Katlanabilir telefon vitrini: projeler telefonda */}
      <Suspense fallback={<Placeholder />}>
        <FoldPhoneShowcase />
      </Suspense>

      {/* 4 — Süreç (koyu) */}
      <Suspense fallback={<Placeholder />}>
        <Process />
      </Suspense>

      {/* 5 — Fiyat özeti (krem) */}
      <Suspense fallback={<Placeholder light />}>
        <PricingPreview />
      </Suspense>

      {/* 6 — Projeler (koyu) */}
      <Suspense fallback={<Placeholder />}>
        <Projects />
      </Suspense>

      {/* 7 — SSS (krem) */}
      <Suspense fallback={<Placeholder light />}>
        <Faq />
      </Suspense>
    </>
  );
}
