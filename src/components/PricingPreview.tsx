import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { PRICING_PLANS } from '../constants';

export default function PricingPreview() {
  return (
    <section
      id="fiyatlar"
      style={{ backgroundColor: 'var(--color-light)', borderTop: '1px solid var(--color-light-border)' }}
    >
      <div className="max-w-7xl mx-auto px-6 py-24 md:py-32">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-8">
          <div>
            <div className="section-label-light mb-6">Fiyatlar</div>
            <h2
              className="font-bold leading-[1.02]"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-light-text)',
                fontSize: 'clamp(1.9rem, 3.8vw, 3.4rem)',
                letterSpacing: '-0.04em',
              }}
            >
              İhtiyacınıza uygun,
              <br />
              açık başlangıç fiyatları.
            </h2>
          </div>
          <Link
            to="/fiyatlar"
            className="inline-flex items-center gap-2 text-[13px] font-semibold transition-opacity hover:opacity-60"
            style={{ color: 'var(--color-light-text)' }}
          >
            Tüm fiyatları incele <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="grid border-t border-b md:grid-cols-2 lg:grid-cols-4" style={{ borderColor: 'var(--color-light-border)' }}>
          {PRICING_PLANS.map((plan, index) => (
            <motion.div
              key={plan.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ delay: index * 0.07, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className={[
                index > 0 ? 'border-t' : '',
                index % 2 === 1 ? 'md:border-l' : '',
                index >= 2 ? 'md:border-t' : '',
                index > 0 ? 'lg:border-t-0' : '',
                index % 4 !== 0 ? 'lg:border-l' : '',
              ].join(' ')}
              style={{
                borderColor: 'var(--color-light-border)',
              }}
            >
              <Link
                to={plan.href}
                className="group flex min-h-[290px] h-full flex-col p-7 transition-colors duration-200"
                style={
                  plan.featured
                    ? { backgroundColor: 'var(--color-highlight)', color: 'var(--color-on-highlight)' }
                    : { color: 'var(--color-light-text)' }
                }
              >
                <div className="flex items-start justify-between gap-4">
                  <span
                    className="font-mono text-[9px] uppercase tracking-[0.18em]"
                    style={{ opacity: 0.58 }}
                  >
                    0{index + 1}
                  </span>
                  {plan.featured && (
                    <span
                      className="border px-2 py-1 font-mono text-[8px] uppercase tracking-[0.14em]"
                      style={{ borderColor: 'rgba(15,15,14,0.25)', borderRadius: '2px' }}
                    >
                      En popüler
                    </span>
                  )}
                </div>

                <h3 className="mt-10 font-display text-[20px] font-bold">{plan.title}</h3>
                <p
                  className="mt-3 min-h-[44px] text-[13px] leading-relaxed"
                  style={{ color: plan.featured ? 'rgba(15,15,14,0.68)' : 'var(--color-light-secondary)' }}
                >
                  {plan.description}
                </p>

                <div className="mt-auto flex items-end justify-between gap-4 pt-8">
                  <div>
                    <p className="mb-1 font-mono text-[8px] uppercase tracking-[0.16em]" style={{ opacity: 0.58 }}>
                      Başlayan fiyat
                    </p>
                    <p className="font-condensed text-[32px] font-bold leading-none">{plan.price}</p>
                  </div>
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center border transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    style={{
                      borderRadius: '2px',
                      borderColor: plan.featured ? 'rgba(15,15,14,0.25)' : 'var(--color-light-border)',
                    }}
                  >
                    <ArrowUpRight size={14} />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
