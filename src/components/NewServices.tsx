import { motion, useInView } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import { useRef } from 'react';
import { SERVICES } from '../constants';

const EASE = [0.16, 1, 0.3, 1] as const;

/* Ana sayfada yeni eklenen görsel hizmetleri tanıtan alan. */
const ITEMS: { id: string; points: string[] }[] = [
  { id: 'logo-marka-kimligi', points: ['Logo, renk ve tipografi', 'Kurumsal kimlik ve sosyal medya şablonları', 'Logo animasyonu'] },
  { id: 'motion-3d-reklam-filmi', points: ['Sosyal medya motion videoları', '3D (CGI) ürün filmi ve görselleri', 'Yapay zekâ destekli reklam filmi'] },
];

export default function NewServices() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  const items = ITEMS.map(i => ({ ...i, service: SERVICES.find(s => s.id === i.id)! })).filter(i => i.service);

  return (
    <section style={{ backgroundColor: 'var(--color-light)', borderTop: '1px solid var(--color-light-border)' }}>
      <div className="max-w-7xl mx-auto px-6 py-24 md:py-32">
        <div ref={ref} className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14 md:mb-16">
          <div>
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.5 }}
              className="section-label-light mb-6"
            >
              Yeni hizmetlerimiz
            </motion.div>
            <div style={{ overflow: 'hidden' }}>
              <motion.h2
                initial={{ y: '100%' }}
                animate={inView ? { y: 0 } : {}}
                transition={{ duration: 0.85, delay: 0.08, ease: EASE }}
                className="font-bold leading-[1.02]"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--color-light-text)', fontSize: 'clamp(1.9rem, 3.8vw, 3.4rem)', letterSpacing: '-0.04em' }}
              >
                Markanızın görsel tarafı <br className="hidden md:block" />da artık bizde.
              </motion.h2>
            </div>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="max-w-sm"
          >
            <p className="text-[18px] sm:text-[14px] leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>
              Web sitenizle birlikte logonuzu, kurumsal kimliğinizi, sosyal medya videolarınızı ve 3D ürün görsellerinizi de hazırlıyoruz.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <img src="/oguz-kaya.webp" alt="" width={40} height={40} className="w-10 h-10 rounded-full object-cover shrink-0" loading="lazy" decoding="async" />
              <p className="text-[13px] leading-snug" style={{ color: 'var(--color-light-secondary)' }}>
                <span className="font-semibold" style={{ color: 'var(--color-light-text)' }}>Oğuz Kaya</span> yürütüyor<br />Görsel / Sanat Yönetmeni
              </p>
            </div>
          </motion.div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {items.map(({ service, points }, i) => (
            <motion.article
              key={service.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: i * 0.08, duration: 0.65, ease: EASE }}
            >
              <Link
                to={`/hizmet/${service.id}`}
                className="group flex flex-col h-full overflow-hidden border bg-white"
                style={{ borderColor: 'var(--color-light-border)', borderRadius: '16px' }}
              >
                <div className="relative aspect-[4/3] overflow-hidden" style={{ background: 'var(--color-light-text)' }}>
                  <img
                    src={service.image}
                    alt={service.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.035]"
                    loading="lazy"
                    decoding="async"
                  />
                  <span
                    className="absolute left-5 top-5 font-mono text-[9px] uppercase tracking-[0.18em]"
                    style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: '2px', padding: '6px 9px' }}
                  >
                    Yeni
                  </span>
                </div>
                <div className="flex flex-col flex-1 p-7 sm:p-8">
                  <div className="flex items-start justify-between gap-5">
                    <h3
                      className="font-bold leading-[1.08]"
                      style={{ fontFamily: 'var(--font-display)', color: 'var(--color-light-text)', fontSize: 'clamp(1.4rem, 2.3vw, 1.9rem)', letterSpacing: '-0.035em' }}
                    >
                      {service.title}
                    </h3>
                    <span
                      className="w-9 h-9 shrink-0 border flex items-center justify-center transition-colors group-hover:bg-[var(--color-highlight)] group-hover:border-[var(--color-highlight)]"
                      style={{ borderRadius: '2px', borderColor: 'var(--color-light-border)' }}
                    >
                      <ArrowUpRight size={15} style={{ color: 'var(--color-light-text)' }} />
                    </span>
                  </div>
                  <p className="mt-4 text-[15px] leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>{service.description}</p>
                  <ul className="mt-6 space-y-2.5">
                    {points.map(p => (
                      <li key={p} className="flex items-center gap-3 text-[14px]" style={{ color: 'var(--color-light-text)' }}>
                        <Check size={15} style={{ color: 'var(--color-highlight)' }} strokeWidth={2.4} />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </Link>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
