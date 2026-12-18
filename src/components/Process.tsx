import { Link } from 'react-router-dom';
import { PROCESS } from '../constants';

export default function Process() {
  return (
    <section id="surec" className="bg-background border-t border-border">
      <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
          <div>
            <div className="section-label mb-5">Sürecimiz</div>
            <h2 className="section-title-dark">
              Fikirden yayına,
              <br />
              üç net adım.
            </h2>
          </div>
          <p className="max-w-md text-[15px] leading-relaxed text-secondary">
            Önce ihtiyacı netleştirir, sonra tasarlar ve geliştirir; son kontrollerin
            ardından projenizi yayına alırız.
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 border-y border-border md:mt-16 md:grid-cols-3">
          {PROCESS.map((step, index) => (
            <li
              key={step.title}
              className="border-b border-border py-6 last:border-b-0 md:border-b-0 md:border-r md:px-8 md:py-8 md:first:pl-0 md:last:border-r-0 md:last:pr-0"
            >
              <div className="mb-5 flex items-center justify-between gap-4">
                <span className="font-mono text-[11px] tracking-[0.16em] text-highlight">
                  ADIM {String(index + 1).padStart(2, '0')}
                </span>
                <img
                  src={step.image}
                  alt={step.imageAlt}
                  className="h-14 w-[84px] shrink-0 border border-border object-cover sm:h-16 sm:w-24"
                  style={{ borderRadius: '2px' }}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <h3 className="font-display text-[21px] font-semibold tracking-[-0.03em] text-primary">
                {step.title}
              </h3>
              <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-secondary">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] text-secondary">Projenizin ilk adımını birlikte atalım.</p>
          <Link
            to="/iletisim"
            className="inline-flex h-11 items-center justify-center bg-highlight px-6 text-[13px] font-semibold text-on-highlight transition-transform duration-200 hover:-translate-y-0.5"
            style={{ borderRadius: '2px' }}
          >
            Projenizi konuşalım
          </Link>
        </div>
      </div>
    </section>
  );
}
