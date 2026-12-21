import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check } from 'lucide-react';
import PhoneFrame from './PhoneFrame';

/*
  Mobil hizmet sayfasında öne çıkan proje: gerçek cihazdan alınmış ekran kaydı telefon çerçevesinde
  oynar. Kayıt public/videos altında; durum çubuğu kayıttan kırpıldı, çerçeve kendi çubuğunu uygulama
  zemini renginde çizer.
*/

const FEATURES = [
  'Ana sayfa, kategori ve koleksiyon sayfaları',
  'Renk ve beden seçimli ürün detayı',
  'Sepet, kupon ve ödeme akışı',
  'Sipariş takibi ve iade talebi',
  'Web yönetim paneli: ürün, banner, sipariş',
  'Açık / koyu tema ve erişilebilirlik',
];

const TAGS = ['React Native', 'Expo', 'TypeScript', 'Supabase', 'Next.js'];

export default function MobileVideoShowcase() {
  return (
    <section style={{ backgroundColor: 'var(--color-light)' }}>
      <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
        <div className="grid lg:grid-cols-[auto_1fr] gap-14 lg:gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex justify-center lg:pl-6"
          >
            <div
              aria-hidden
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto rounded-full"
              style={{
                width: 360,
                height: 360,
                background: 'radial-gradient(circle, rgba(253,208,59,0.32) 0%, rgba(253,208,59,0) 68%)',
              }}
            />
            <div className="relative">
              <PhoneFrame
                video
                src="/videos/tunybaby-demo.mp4"
                poster="/videos/tunybaby-demo-poster.jpg"
                alt="Tuny Baby mobil uygulamasının ekran kaydı: ana sayfa, ürün detayı, sepet ve giriş"
                width={280}
                statusBarBg="#F7F2EA"
                statusBarFg="#2B2118"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="section-label-light mb-6">Öne çıkan proje</div>
            <h2
              className="font-bold leading-[1.02]"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-light-text)',
                fontSize: 'clamp(2rem,4vw,3.5rem)',
                letterSpacing: '-0.045em',
              }}
            >
              Tuny Baby
              <br />
              bebek giyim mağazası
            </h2>
            <p className="mt-6 max-w-xl text-[16px] leading-[1.8]" style={{ color: 'var(--color-light-secondary)' }}>
              Sıfırdan geliştirdiğimiz uçtan uca e-ticaret uygulaması. Müşteri ürünleri keşfeder, renk ve
              beden seçer, sepetini tamamlar ve siparişini takip eder. Ürünler, kampanya görselleri ve
              siparişler web tabanlı yönetim panelinden yönetilir.
            </p>

            <ul className="mt-8 grid sm:grid-cols-2 gap-x-6 gap-y-3">
              {FEATURES.map(feature => (
                <li
                  key={feature}
                  className="flex items-start gap-2.5 text-[14px] leading-snug"
                  style={{ color: 'var(--color-light-text)' }}
                >
                  <Check size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--color-light-text)' }} strokeWidth={2.4} />
                  {feature}
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-2 mt-8">
              {TAGS.map(tag => (
                <span
                  key={tag}
                  className="font-mono text-[9px] uppercase tracking-[0.15em] px-2.5 py-1"
                  style={{ background: 'var(--color-light-alt)', color: 'var(--color-light-secondary)', borderRadius: '2px' }}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/iletisim"
                className="h-11 px-5 inline-flex items-center gap-6 text-[12px] font-semibold transition-opacity hover:opacity-85"
                style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: '2px' }}
              >
                Benzer bir uygulama için teklif alın <ArrowUpRight size={14} />
              </Link>
            </div>
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.14em]" style={{ color: 'var(--color-light-secondary)' }}>
              Portfolyo projesi · ödemeler simülasyondur
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
