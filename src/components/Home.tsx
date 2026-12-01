import { lazy, Suspense } from 'react';
import Hero from './Hero';
import ParallaxImage from './ParallaxImage';
import { useSEO } from '../hooks/useSEO';

const Services = lazy(() => import('./Services'));
const Process = lazy(() => import('./Process'));
const Projects = lazy(() => import('./Projects'));
const FoldPhoneShowcase = lazy(() => import('./FoldPhoneShowcase'));
const Faq = lazy(() => import('./Faq'));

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
    title: 'Web Tasarım & Özel Yazılım Geliştirme İstanbul',
    description:
      'İstanbul merkezli Butiq Yazılım ile profesyonel web tasarımı, e-ticaret çözümleri, kurumsal web siteleri ve mobil uygulama geliştirme hizmetleri alın. React, Next.js uzmanı dijital ajans.',
    path: '/',
  });

  return (
    <>
      {/* 1 — Tam ekran slider */}
      <Hero />


      {/* 2 — Hizmetler (krem) */}
      <div id="hizmetler">
        <Suspense fallback={<Placeholder light />}>
          <Services />
        </Suspense>
      </div>

      {/* 3 — Parallax görseli #1 */}
      <ParallaxImage
        image="/sanat.png"
        label="Tasarım Felsefemiz"
        title="Estetik ile işlevsellik arasındaki hassas denge"
        subtitle="Her piksel bir amaca hizmet eder. Her satır kod bir değer taşır."
        ctaHref="#surec"
        height="65vh"
      />

      {/* 4 — Süreç (koyu) */}
      <Suspense fallback={<Placeholder />}>
        <Process />
      </Suspense>

      {/* 5 — Katlanabilir telefon vitrini: projeler telefonda */}
      <Suspense fallback={<Placeholder />}>
        <FoldPhoneShowcase />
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
