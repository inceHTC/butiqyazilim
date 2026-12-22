import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

export default function Hero() {
  return (
    <section
      className="relative w-full overflow-hidden bg-background"
      style={{ minHeight: '100svh' }}
    >
      <div
        className="absolute inset-0 opacity-[0.035]"
        aria-hidden="true"
        style={{
          backgroundImage:
            'linear-gradient(rgba(242,239,233,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(242,239,233,.5) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 pt-24 pb-8 sm:px-6 sm:pt-28 sm:pb-10">
        <div className="grid min-h-[calc(100svh-8rem)] items-center gap-8 md:gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[620px]"
          >
            <div className="section-label mb-5 sm:mb-6">
              Web Tasarım & Özel Yazılım
            </div>

            <h1
              className="text-[clamp(2.25rem,8.5vw,3rem)] font-bold leading-[0.92] text-primary md:text-[clamp(3.2rem,5.2vw,5rem)]"
              style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.065em' }}
            >
              İşletmeniz için
              <br />
              <span style={{ color: 'var(--color-highlight)' }}>web tasarım</span>
              <br />
              ve yazılım.
            </h1>

            <p
              className="mt-5 max-w-[520px] text-[15px] leading-relaxed text-secondary sm:mt-6 md:text-[16px]"
            >
              İhtiyacınıza göre tasarlanan kurumsal siteler, e-ticaret mağazaları
              ve özel yazılımlar geliştiriyoruz.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
              <Link
                to="/iletisim"
                className="group inline-flex h-12 w-full items-center justify-center gap-2.5 px-6 text-[14px] font-semibold transition-[transform,opacity] duration-200 hover:-translate-y-0.5 active:translate-y-0 sm:w-auto sm:px-7"
                style={{
                  background: 'var(--color-highlight)',
                  color: 'var(--color-on-highlight)',
                  borderRadius: '2px',
                }}
              >
                Projeni konuşalım
                <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/projeler"
                className="group inline-flex h-12 w-full items-center justify-center gap-2 px-6 text-[14px] font-medium text-primary transition-colors duration-200 sm:w-auto"
              >
                Projeleri incele
                <ArrowUpRight size={14} className="text-secondary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>

            <div
              className="mt-7 flex flex-wrap gap-x-4 gap-y-2 border-t pt-4 text-[11px] text-secondary sm:mt-9 sm:gap-x-6 sm:gap-y-3 sm:pt-5 sm:text-[12px]"
              style={{ borderColor: 'var(--color-border)' }}
            >
              <span>Kurumsal Siteler</span>
              <span>E-Ticaret</span>
              <span>Özel Yazılım</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="relative mx-auto w-full max-w-[680px]"
          >
            <div
              className="relative overflow-hidden border"
              style={{
                aspectRatio: '16 / 11',
                borderColor: 'rgba(242,239,233,.16)',
                background: 'var(--color-surface)',
                borderRadius: '4px',
              }}
            >
              <div
                className="flex h-10 items-center justify-between px-4"
                style={{ borderBottom: '1px solid var(--color-border)' }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#ff6458]" />
                  <span className="h-2 w-2 rounded-full bg-[#f5bd4f]" />
                  <span className="h-2 w-2 rounded-full bg-[#65c466]" />
                </div>
                <div
                  className="h-5 w-[42%] rounded-full"
                  style={{ background: 'rgba(242,239,233,.06)' }}
                />
                <span className="w-8" />
              </div>

              <div className="absolute inset-x-0 bottom-0 top-10 grid grid-cols-[1.55fr_1fr] grid-rows-2 gap-2 p-2">
                <div className="group relative row-span-2 overflow-hidden" style={{ borderRadius: '2px' }}>
                  <img
                    src="/e-tic.webp"
                    alt="E-ticaret mağaza çalışması"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    fetchPriority="high"
                    loading="eager"
                    decoding="async"
                    style={{ objectPosition: '55% center' }}
                  />
                </div>

                <div className="group relative overflow-hidden" style={{ borderRadius: '2px' }}>
                  <img
                    src="/tasarim.webp"
                    alt="Web tasarım ve kullanıcı deneyimi çalışması"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    loading="eager"
                    decoding="async"
                    style={{ objectPosition: '58% center' }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="group relative overflow-hidden" style={{ borderRadius: '2px' }}>
                    <img
                      src="/hero-mobil.webp"
                      alt="Telefonda mobil e-ticaret uygulamasıyla alışveriş"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      loading="lazy"
                      decoding="async"
                      style={{ objectPosition: '60% 60%' }}
                    />
                  </div>
                  <div className="group relative overflow-hidden" style={{ borderRadius: '2px' }}>
                    <img
                      src="/hero-magaza.webp"
                      alt="Butik mağaza sahibi online siparişleri telefondan takip ediyor"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      loading="lazy"
                      decoding="async"
                      style={{ objectPosition: '68% 50%' }}
                    />
                  </div>
                </div>
              </div>

            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
