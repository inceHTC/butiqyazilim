import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, Plus } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { PRICING_PLANS } from '../constants';

const EASE = [0.16, 1, 0.3, 1] as const;

const included = [
  'Markanıza özel UI/UX tasarımı',
  'Geliştirilebilir yazılım bileşenleri',
  'Standart içerik yönetim sistemi',
  'Güvenli bulut barındırma altyapısı',
  'Gelişmiş teknik SEO',
  'Kurumsal e-posta kurulumu',
  'E-ticaret altyapısı',
  'Google Search Console entegrasyonu',
  'Google Analytics entegrasyonu',
  'Panel kullanımı eğitimi',
  '3 ay destek, izleme ve garanti',
  'Haftalık yedekleme ve bakım',
];

const faqs = [
  {
    question: 'Özel web tasarım ne kadar?',
    answer: 'Özel web tasarım 25.000 TL’den başlar. Sayfa sayısı, tasarım kapsamı, fonksiyonlar ve entegrasyonlar kesin teklifi belirler.',
  },
  {
    question: 'Fiyatlara alan adı ve barındırma dahil mi?',
    answer: 'Hayır. Alan adı, barındırma, kurumsal e-posta ve üçüncü taraf lisans ücretleri hizmet bedelinden ayrı listelenir.',
  },
  {
    question: 'Web tasarımı ile özel yazılım arasındaki fark nedir?',
    answer: 'Web tasarımında markanıza yönelik bir web sitesi tasarlanır ve geliştirilir. Özel yazılımda panel, CRM veya iş akışı gibi markanıza ait dijital bir işlev sıfırdan kurulur.',
  },
  {
    question: 'Yayından sonra destek var mı?',
    answer: 'Evet. Paket kapsamında 3 ay destek ve garanti sunulur. Bu süre boyunca teknik sorunlar, küçük düzeltmeler ve yayın takibi desteklenir.',
  },
];

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-70px' }}
      transition={{ duration: 0.65, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export default function PricingPage() {
  useSEO({
    title: 'Özel Web Tasarım Fiyatları',
    description: 'Butiq Yazılım ile markanıza özel, modern ve mobil uyumlu web tasarım hizmetini inceleyin. Başlangıç fiyatı, kapsam ve teklif süreci.',
    path: '/fiyatlar',
  });

  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <header className="border-b border-border pt-28 pb-14 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 text-[11px]" style={{ color: 'var(--color-secondary)' }}>
            Ana sayfa&nbsp; / &nbsp;Fiyatlar&nbsp; / &nbsp;<span style={{ color: 'var(--color-primary)' }}>Özel web tasarım fiyatları</span>
          </div>

          <div className="grid xl:grid-cols-[1.05fr_0.95fr] gap-10 xl:gap-16 items-center">
            <div>
              <div className="overflow-hidden">
                <motion.h1
                  initial={{ y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.85, ease: EASE }}
                  className="font-bold text-primary leading-[0.98]"
                  style={{ fontSize: 'clamp(2.6rem, 5.8vw, 5.7rem)', letterSpacing: '-0.055em' }}
                >
                  Özel web tasarım
                  <br />
                  <span style={{ color: 'var(--color-highlight)' }}>markanıza göre.</span>
                </motion.h1>
              </div>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18, duration: 0.6, ease: EASE }}
                className="mt-7 max-w-xl text-[16px] leading-[1.75]"
                style={{ color: 'var(--color-secondary)' }}
              >
                Markanıza özel, modern ve yaratıcı bir tasarım; ihtiyacınıza göre fonksiyonel bir web sitesi.
                Kesin kapsam, ücretsiz analizden sonra yazılı ve sabit olarak belirlenir.
              </motion.p>

              <motion.ul
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28, duration: 0.6, ease: EASE }}
                className="mt-8 space-y-3"
              >
                {['Markanıza özel UI/UX', '3 ay destek ve garanti', 'Küçük bütik ekip, hızlı iletişim'].map(item => (
                  <li key={item} className="flex items-center gap-3 text-[14px] text-primary">
                    <Check size={15} style={{ color: 'var(--color-highlight)' }} strokeWidth={2.4} />
                    {item}
                  </li>
                ))}
              </motion.ul>

            </div>

            {/* Visual mockup */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.85, ease: EASE }}
              className="relative"
            >
              <div
                className="overflow-hidden border"
                style={{ borderColor: 'var(--color-border)', borderRadius: '3px', background: '#111' }}
              >
                <div
                  className="h-10 flex items-center gap-2 px-4 border-b"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <span className="w-2 h-2 rounded-full bg-[#ff6458]" />
                  <span className="w-2 h-2 rounded-full bg-[#ffc867]" />
                  <span className="w-2 h-2 rounded-full bg-[#48b779]" />
                  <span className="ml-3 text-[9px] font-mono text-secondary">markaniz.com</span>
                </div>
                <div className="p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-5">
                    <span className="font-display font-bold text-primary text-[16px]">Markanız</span>
                    <div className="flex gap-3 text-[8px] font-mono text-secondary">
                      <span>Hakkımızda</span>
                      <span>Hizmetler</span>
                      <span>İletişim</span>
                    </div>
                  </div>
                  <div className="relative overflow-hidden aspect-[16/10]">
                    <img
                      src="/kurumsal1.jpg"
                      alt="Markaya özel web tasarım örneği"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/10 to-transparent" />
                    <div className="absolute left-5 sm:left-8 bottom-6 sm:bottom-8">
                      <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-white/70 mb-2">Özel web tasarım</p>
                      <p className="font-display text-[clamp(18px,3vw,34px)] font-bold text-white leading-tight">
                        Markanıza özel
                        <br />bir dijital deneyim
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="absolute -bottom-5 -right-3 sm:right-6 px-5 py-4 border"
                style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: '2px' }}
              >
                <p className="font-mono text-[8px] uppercase tracking-[0.16em] opacity-65 mb-1">Mobil uyumlu</p>
                <p className="font-display text-[16px] font-bold">Her ekrana özel</p>
              </div>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Main package */}
      <section id="paketler" style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <Reveal>
            <h2 className="section-title-light mb-12">Hizmet paketleri ve kapsamları.</h2>
          </Reveal>

          <div className="grid md:grid-cols-2 xl:grid-cols-4 border-t border-l" style={{ borderColor: 'var(--color-light-border)' }}>
            {PRICING_PLANS.map((plan, i) => (
              <Reveal key={plan.title} delay={i * 0.06}>
                <article
                  className="h-full min-h-[470px] border-b border-r p-7 flex flex-col"
                  style={{
                    borderColor: 'var(--color-light-border)',
                    background: plan.featured ? 'var(--color-highlight)' : '#fff',
                    color: plan.featured ? 'var(--color-on-highlight)' : 'var(--color-light-text)',
                  }}
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] opacity-60">0{i + 1} / Paket</p>
                  <h3 className="font-display text-[20px] font-bold mt-8 mb-3">{plan.title}</h3>
                  <p className="text-[13px] leading-[1.7] mb-7" style={{ color: plan.featured ? 'rgba(15,15,14,0.68)' : 'var(--color-light-secondary)' }}>
                    {plan.description}
                  </p>
                  <p className="font-mono text-[8px] uppercase tracking-[0.16em] mb-2 opacity-60">Başlangıç fiyatı</p>
                  <p className="font-condensed text-[36px] font-bold leading-none mb-7">{plan.price}</p>
                  <ul className="space-y-3 mb-8">
                    {plan.features.map(feature => (
                      <li key={feature} className="flex items-start gap-2.5 text-[12px] leading-[1.5]">
                        <Check size={13} strokeWidth={2.4} className="mt-0.5 shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={plan.href}
                    className="mt-auto h-11 px-5 inline-flex items-center justify-between gap-4 text-[12px] font-semibold"
                    style={{
                      background: plan.featured ? 'var(--color-on-highlight)' : 'var(--color-light-text)',
                      color: plan.featured ? 'var(--color-highlight)' : '#fff',
                      borderRadius: '2px',
                    }}
                  >
                    Hizmeti incele <ArrowUpRight size={14} />
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>
          <p className="mt-5 text-[12px]" style={{ color: 'var(--color-light-secondary)' }}>
            Alan adı, barındırma ve platform giderleri hizmet bedelinden ayrı listelenir.
          </p>
        </div>
      </section>

      {/* Solution comparison */}
      <section>
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <Reveal>
            <div className="section-label mb-7">Çözüm seçenekleri</div>
            <h2 className="section-title-dark max-w-3xl">İhtiyacınıza göre sizi için tasarlanan çözüm.</h2>
          </Reveal>

          <div className="mt-12 grid md:grid-cols-2 border-t border-b" style={{ borderColor: 'var(--color-border)' }}>
            {[
              {
                number: '01',
                title: 'Özel web tasarım',
                price: '25.000 TL',
                text: 'Markanıza özel arayüz, sayfa yapısı ve fonksiyonlar için sıfırdan tasarım.',
                link: '/iletisim',
                featured: true,
              },
              {
                number: '02',
                title: 'Özel yazılım',
                price: '50.000 TL',
                text: 'Panel, web uygulaması veya CRM gibi sıfırdan geliştirilmesi gereken işler için.',
                link: '/iletisim',
              },
            ].map((item, i) => (
              <Reveal key={item.title} delay={i * 0.06}>
                <Link
                  to={item.link}
                  className={`block h-full p-7 md:min-h-[330px] ${i > 0 ? 'border-t md:border-t-0 md:border-l' : ''}`}
                  style={{
                    borderColor: 'var(--color-border)',
                    background: item.featured ? 'var(--color-highlight)' : 'transparent',
                    color: item.featured ? 'var(--color-on-highlight)' : 'var(--color-primary)',
                  }}
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] mb-10 opacity-60">{item.number}</p>
                  <h3 className="font-display text-[20px] font-bold mb-3">{item.title}</h3>
                  <p
                    className="text-[13px] leading-[1.75] mb-8"
                    style={{ color: item.featured ? 'rgba(15,15,14,0.72)' : 'var(--color-secondary)' }}
                  >
                    {item.text}
                  </p>
                  <p className="font-condensed text-[34px] font-bold leading-none">{item.price}<span className="text-[13px] ml-1 opacity-60">den başlar</span></p>
                  <div className="mt-8 flex items-center gap-2 text-[12px] font-semibold">
                    İncele <ArrowUpRight size={13} />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Related projects */}
      <section style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <Reveal>
            <div className="flex items-end justify-between gap-6 mb-10">
              <div>
                <div className="section-label-light mb-6">İlgili projeler</div>
                <h2 className="section-title-light">Yayında ve çalışır halde.</h2>
              </div>
              <Link to="/projeler" className="hidden sm:inline-flex items-center gap-2 text-[12px] font-semibold" style={{ color: 'var(--color-light-text)' }}>
                Tüm projeler <ArrowUpRight size={13} />
              </Link>
            </div>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-5">
            {[
              { title: 'Kurumsal Site', category: 'Kurumsal', image: '/kurumsal1.jpg', link: '/hizmet/corporate' },
              { title: 'E-Ticaret', category: 'Mağaza', image: '/e-tic.jpg', link: '/hizmet/e-commerce' },
              { title: 'Kişisel Portfolyo', category: 'Portfolyo', image: '/kisisel.jpg', link: '/hizmet/personal' },
            ].map((project, i) => (
              <Reveal key={project.title} delay={i * 0.07}>
                <Link to={project.link} className="group block">
                  <div className="relative overflow-hidden aspect-[4/3]" style={{ borderRadius: '2px' }}>
                    <img src={project.image} alt={project.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-[17px] font-bold" style={{ color: 'var(--color-light-text)' }}>{project.title}</h3>
                      <p className="mt-1 text-[12px]" style={{ color: 'var(--color-light-secondary)' }}>{project.category}</p>
                    </div>
                    <ArrowUpRight size={16} style={{ color: 'var(--color-light-secondary)' }} />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Extra costs */}
      <section style={{ backgroundColor: 'var(--color-light-alt)' }}>
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-24">
          <Reveal>
            <div className="grid lg:grid-cols-[0.62fr_1.38fr] gap-10">
              <div>
                <div className="section-label-light mb-6">Hizmet bedeli dışında</div>
                <h2
                  className="font-bold"
                  style={{ color: 'var(--color-light-text)', fontSize: 'clamp(2rem,4vw,3.4rem)', lineHeight: 1.02, letterSpacing: '-0.04em' }}
                >
                  Toplam maliyeti
                  <br />görün.
                </h2>
              </div>
              <div className="border-t" style={{ borderColor: 'var(--color-light-border)' }}>
                {[
                  ['Alan adı ve barındırma', 'Alan adı, barındırma ve platform planı gibi işletme giderleri hizmet bedelinden ayrı listelenir.'],
                  ['İçerik', 'Metin ve görseller hazır değilse hazırlanması teklif kapsamına ayrıca eklenir.'],
                  ['Bakım ve destek', 'Yayın sonrası destek süresi paket satırında belirtilir; sonrasındaki bakım ayrıca planlanır.'],
                ].map(([title, text]) => (
                  <div key={title} className="grid sm:grid-cols-[0.55fr_1fr] gap-3 sm:gap-8 py-6 border-b" style={{ borderColor: 'var(--color-light-border)' }}>
                    <h3 className="font-display text-[16px] font-bold" style={{ color: 'var(--color-light-text)' }}>{title}</h3>
                    <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <div className="grid lg:grid-cols-[0.55fr_1fr] gap-12 lg:gap-20">
            <Reveal>
              <div className="section-label-light mb-6">Sık sorulan sorular</div>
              <h2 className="section-title-light">Aklınıza takılan<br />sorular.</h2>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="border-t" style={{ borderColor: 'var(--color-light-border)' }}>
                {faqs.map((faq, i) => (
                  <div key={faq.question} className="border-b" style={{ borderColor: 'var(--color-light-border)' }}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="w-full py-5 flex items-center justify-between gap-5 text-left"
                      aria-expanded={openFaq === i}
                    >
                      <span className="text-[15px] font-semibold" style={{ color: 'var(--color-light-text)' }}>{faq.question}</span>
                      <span
                        className="w-7 h-7 border flex items-center justify-center shrink-0"
                        style={{ borderColor: openFaq === i ? 'var(--color-highlight)' : 'var(--color-light-border)', borderRadius: '2px' }}
                      >
                        <Plus size={13} className={`transition-transform duration-300 ${openFaq === i ? 'rotate-45' : ''}`} />
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {openFaq === i && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: EASE }}
                          className="overflow-hidden"
                        >
                          <p className="pb-6 pr-10 text-[14px] leading-[1.8]" style={{ color: 'var(--color-light-secondary)' }}>{faq.answer}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ backgroundColor: 'var(--color-highlight)', color: 'var(--color-on-highlight)' }}>
        <div className="max-w-7xl mx-auto px-6 py-16 md:py-20">
          <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-10 items-end">
            <Reveal>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] mb-5 opacity-65">Ücretsiz analiz</p>
              <h2 className="font-bold leading-[0.98]" style={{ fontSize: 'clamp(2.4rem,5.4vw,5rem)', letterSpacing: '-0.055em' }}>
                Sitenizi birlikte
                <br />planlayalım.
              </h2>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="text-[15px] leading-relaxed mb-7 max-w-md opacity-75">
                Hedefinizi ve beğendiğiniz siteleri paylaşın. Yazılı, sabit kapsamlı bir teklif hazırlayalım.
              </p>
              <Link
                to="/iletisim"
                className="h-12 px-6 inline-flex items-center gap-2 text-[13px] font-semibold"
                style={{ background: 'var(--color-on-highlight)', color: 'var(--color-highlight)', borderRadius: '2px' }}
              >
                Ücretsiz analiz al <ArrowUpRight size={14} />
              </Link>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}
