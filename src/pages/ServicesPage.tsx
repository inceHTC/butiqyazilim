import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, Check } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { SERVICES } from '../constants';

const EASE = [0.16, 1, 0.3, 1] as const;

const serviceBenefits: Record<string, string[]> = {
  'e-commerce': [
    'Ürün ve kategori yönetimi',
    'Güvenli ödeme altyapısı',
    'Stok ve sipariş takibi',
  ],
  corporate: [
    'Markaya özel tasarım',
    'Kurumsal içerik yönetimi',
    'Teknik SEO ve hız optimizasyonu',
  ],
  personal: [
    'Özgün kişisel marka kimliği',
    'Portfolyo ve proje vitrini',
    'Mobil uyumlu iletişim alanları',
  ],
  'mobile-dev': [
    'Mobil öncelikli kullanıcı deneyimi',
    'Hızlı ve erişilebilir arayüz',
    'Telefon, tablet ve masaüstü uyumu',
  ],
  'ozel-yazilim': [
    'Randevu ve rezervasyon sistemleri',
    'Yönetim paneli ve raporlar',
    'Müşteri ve sipariş takibi',
  ],
  'logo-marka-kimligi': [
    'Logo, renk ve tipografi',
    'Kurumsal kimlik ve sosyal medya şablonları',
    'Logo animasyonu ve kullanım kılavuzu',
  ],
  'motion-3d-reklam-filmi': [
    'Sosyal medya motion videoları',
    '3D (CGI) ürün filmi ve görselleri',
    'Yapay zekâ destekli reklam filmi',
  ],
};

export default function ServicesPage() {
  useSEO({
    title: 'Web Tasarım ve Yazılım Hizmetleri',
    description: 'Butiq Yazılım e-ticaret, kurumsal web tasarım, kişisel web siteleri ve mobil çözümler, özel yazılım, logo ve marka kimliği, motion ve 3D reklam filmi alanlarında markaya özel hizmetler sunar.',
    path: '/hizmetler',
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border pt-28 pb-14 px-6">
        <div className="max-w-7xl mx-auto">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 font-mono text-[11px] text-secondary transition-colors hover:text-primary"
          >
            <ArrowLeft size={13} /> Ana Sayfa
          </Link>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="section-label mb-6"
          >
            Hizmetler
          </motion.div>

          <div className="grid xl:grid-cols-[1.35fr_0.65fr] gap-10 items-end">
            <div className="overflow-hidden">
              <motion.h1
                initial={{ y: '110%' }}
                animate={{ y: 0 }}
                transition={{ duration: 0.85, ease: EASE }}
                className="font-bold text-primary leading-[0.98]"
                style={{ fontSize: 'clamp(2.6rem, 7vw, 6.2rem)', letterSpacing: '-0.055em' }}
              >
                İhtiyacınıza özel
                <br />
                <span style={{ color: 'var(--color-highlight)' }}>dijital çözümler.</span>
              </motion.h1>
            </div>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.6, ease: EASE }}
              className="max-w-md pb-2 text-[15px] leading-[1.75] text-secondary"
            >
              Markanıza, iş modelinize ve hedeflerinize uygun web ve yazılım çözümlerini tasarlıyor,
              geliştiriyor ve yayına hazırlıyoruz.
            </motion.p>
          </div>
        </div>
      </header>

      <main style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <div className="grid md:grid-cols-2 border-t border-l" style={{ borderColor: 'var(--color-light-border)' }}>
            {SERVICES.map((service, index) => (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: (index % 2) * 0.07, duration: 0.65, ease: EASE }}
                className="border-b border-r"
                style={{ borderColor: 'var(--color-light-border)' }}
              >
                <Link to={`/hizmet/${service.id}`} className="group block h-full">
                  <div className="relative aspect-[16/9] overflow-hidden">
                    {service.image ? (
                      <img
                        src={service.image}
                        alt={service.title}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.035]"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center transition-transform duration-700 group-hover:scale-[1.035]" style={{ background: 'var(--color-light-text)' }} aria-hidden="true">
                        <service.icon size={72} strokeWidth={1.1} style={{ color: 'var(--color-highlight)' }} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                    <span
                      className="absolute left-5 top-5 font-mono text-[9px] uppercase tracking-[0.18em]"
                      style={{
                        background: 'var(--color-highlight)',
                        color: 'var(--color-on-highlight)',
                        borderRadius: '2px',
                        padding: '6px 9px',
                      }}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="p-7 sm:p-8">
                    <div className="flex items-start justify-between gap-5">
                      <h2
                        className="font-bold leading-[1.08]"
                        style={{
                          fontFamily: 'var(--font-display)',
                          color: 'var(--color-light-text)',
                          fontSize: 'clamp(1.45rem, 2.5vw, 2.1rem)',
                          letterSpacing: '-0.035em',
                        }}
                      >
                        {service.title}
                      </h2>
                      <span
                        className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center border transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        style={{ borderColor: 'var(--color-light-border)', borderRadius: '2px' }}
                      >
                        <ArrowUpRight size={14} style={{ color: 'var(--color-light-secondary)' }} />
                      </span>
                    </div>

                    <p
                      className="mt-4 max-w-xl text-[14px] leading-[1.75]"
                      style={{ color: 'var(--color-light-secondary)' }}
                    >
                      {service.details}
                    </p>

                    <ul className="mt-6 grid gap-2.5">
                      {serviceBenefits[service.id]?.map(item => (
                        <li
                          key={item}
                          className="flex items-center gap-2.5 text-[13px]"
                          style={{ color: 'var(--color-light-text)' }}
                        >
                          <Check size={14} strokeWidth={2.4} style={{ color: 'var(--color-highlight)' }} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Link>
              </motion.article>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, ease: EASE }}
            className="mt-10 flex flex-col gap-5 border p-7 sm:flex-row sm:items-center sm:justify-between sm:p-8"
            style={{ borderColor: 'var(--color-light-border)', borderRadius: '2px' }}
          >
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] mb-2" style={{ color: 'var(--color-light-secondary)' }}>
                İhtiyacınız net değil mi?
              </p>
              <h2 className="font-display text-[20px] font-bold" style={{ color: 'var(--color-light-text)' }}>
                Hedefinizi birlikte netleştirelim.
              </h2>
            </div>
            <Link
              to="/iletisim"
              className="h-12 px-7 inline-flex items-center justify-center gap-2 text-[13px] font-semibold shrink-0"
              style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: '2px' }}
            >
              Ücretsiz teklif al <ArrowUpRight size={14} />
            </Link>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
