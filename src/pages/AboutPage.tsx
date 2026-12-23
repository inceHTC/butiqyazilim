import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight, Check, Code, Megaphone, PenTool } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { SERVICES } from '../constants';

const EASE = [0.16, 1, 0.3, 1] as const;

const VALUES = [
  {
    title: 'Ulaşılabilir fiyatlar',
    text: 'Profesyonel bir web sitesi büyük bütçeler gerektirmemeli. İhtiyacınızı dinliyor, bütçenize uygun ve net bir teklif sunuyoruz.',
  },
  {
    title: 'Şablon değil, size özel',
    text: 'Her projeye boş bir sayfayla başlıyoruz. Tasarımı markanıza, yapıyı işinizin gerçek ihtiyaçlarına göre kuruyoruz.',
  },
  {
    title: 'Doğrudan iletişim',
    text: 'Aracılar ya da uzun bekleme yok. Projenizde çalışan ekiple doğrudan konuşur, her aşamada ne olduğunu bilirsiniz.',
  },
  {
    title: 'Hız ve sadelik',
    text: 'Hızlı açılan, her ekranda düzgün görünen, gereksiz karmaşadan arındırılmış siteler üretiyoruz.',
  },
  {
    title: 'Yayından sonra da yanınızda',
    text: 'Site yayına girdikten sonra da ihtiyaç duyduğunuz bakım ve teknik destek hizmetlerini proje kapsamına göre planlıyoruz.',
  },
];

// Temsili ekip verisi — gerçek isim, unvan ve fotoğraflarla değiştirilecek.
const TEAM = [
  {
    name: 'Hatice İnce',
    role: 'Full Stack Developer',
    icon: Code,
    bio: 'Web sitelerinin ve özel yazılımların arka planını kurar; hızlı, güvenli ve ölçeklenebilir altyapılar geliştirir.',
    image: '',
  },
  {
    name: 'Oğuz Kaya',
    role: 'Görsel / Sanat Yönetmeni',
    icon: PenTool,
    bio: 'Fikirleri görsele dönüştürür. Yapay zekâ, hareketli grafik (motion) ve 3D ile markanızın görsel kimliğini kurar, sitenize ve kampanyalarınıza taşır.',
    image: '',
  },
  {
    name: 'Furkan İnce',
    role: 'Sosyal Medya Uzmanı',
    icon: Megaphone,
    bio: 'Markanızın sosyal medya hesaplarını yönetir; içerik planlar, kitlenizi büyütür ve sitenize ziyaretçi getirir.',
    image: '',
  },
];

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export default function AboutPage() {
  useSEO({
    title: 'Hakkımızda — Butik Web Tasarım ve Yazılım',
    description:
      'Butiq Yazılım; kurumsal web siteleri, e-ticaret mağazaları ve mobil uyumlu çözümleri uygun fiyatlarla, markanıza özel geliştirir. İşi yapan ekiple doğrudan çalışın.',
    path: '/hakkimizda',
  });

  const imgRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: imgRef, offset: ['start end', 'end start'] });
  const imgY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);

  return (
    <div className="min-h-screen bg-background">

      {/* ── Header (dark) ── */}
      <div className="bg-background border-b border-border pt-28 pb-16 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="section-label mb-6"
          >
            Hakkımızda
          </motion.div>
          <div className="overflow-hidden">
            <motion.h1
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: 0.85, ease: EASE }}
              className="font-bold text-primary leading-[1.0]"
              style={{ fontSize: 'clamp(2.5rem, 7vw, 6rem)', letterSpacing: '-0.04em' }}
            >
              Butik ölçekte,
            </motion.h1>
          </div>
          <div className="overflow-hidden">
            <motion.p
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: 0.85, delay: 0.1, ease: EASE }}
              className="font-bold leading-[1.0]"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.5rem, 7vw, 6rem)',
                letterSpacing: '-0.04em',
                color: 'var(--color-highlight)',
              }}
            >
              özenle yazılım.
            </motion.p>
          </div>
        </div>
      </div>

      {/* ── Story (light) ── */}
      <section style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <div className="grid lg:grid-cols-[1.1fr_1fr] gap-14 xl:gap-24 items-center">
            <div>
              <Reveal>
                <div className="section-label-light mb-8">Biz kimiz</div>
              </Reveal>
              <Reveal delay={0.05}>
                <h2
                  className="font-bold mb-8"
                  style={{
                    fontSize: 'clamp(1.9rem, 3.6vw, 3rem)',
                    letterSpacing: '-0.04em',
                    lineHeight: 1.05,
                    color: 'var(--color-light-text)',
                  }}
                >
                  Her işletmenin internette iyi görünmeyi hak ettiğine inanıyoruz.
                </h2>
              </Reveal>
              <Reveal delay={0.1}>
                <div className="space-y-5 text-[16px] leading-relaxed max-w-xl" style={{ color: 'var(--color-light-secondary)' }}>
                  <p>
                    Butiq Yazılım olarak kurumsal web siteleri, e-ticaret mağazaları, kişisel portfolyolar
                    ve mobil uyumlu dijital çözümler geliştiriyoruz. Amacımız, işletmelerin internette
                    güçlü ve güvenilir bir şekilde yer almasını sağlamak.
                  </p>
                  <p>
                    Adımızdaki "butik" bilinçli bir tercih: aynı anda sınırlı sayıda projeye odaklanıyor,
                    her birine gereken zamanı ve dikkati ayırıyoruz. Bu sayede ortaya çıkan iş, hazır bir
                    kalıbın kopyası değil; markanızın ve hedeflerinizin bir yansıması oluyor.
                  </p>
                  <p>
                    Projenizde, işi bizzat yapan kişilerle doğrudan çalışırsınız. Aracı katmanlar ve
                    gereksiz maliyetler olmadığı için yüksek kaliteyi ulaşılabilir fiyatlarla
                    sunabiliyoruz; çünkü iyi bir web sitesi lüks değil, ihtiyaç.
                  </p>
                  <p>
                    Planlamadan tasarıma, kodlamadan yayına kadar tüm süreci tek elden yürütüyoruz.
                    Siz işinize odaklanın, dijital tarafı biz üstlenelim.
                  </p>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.15}>
              <div ref={imgRef} className="relative overflow-hidden aspect-[4/3]" style={{ borderRadius: '2px' }}>
                <motion.div
                  className="absolute inset-0 w-full"
                  style={{ y: imgY, height: '116%', top: '-8%', willChange: 'transform' }}
                >
                  <img
                    src="/hakkimizda.webp"
                    alt="Butiq Yazılım web sitesinin dizüstü bilgisayar ve telefonda görünümü"
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </motion.div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Affordable pricing band (highlight) ── */}
      <section style={{ backgroundColor: 'var(--color-highlight)', color: 'var(--color-on-highlight)' }}>
        <div className="max-w-7xl mx-auto px-6 py-16 md:py-20">
          <div className="grid lg:grid-cols-[1.2fr_1fr] gap-10 lg:gap-16 items-center">
            <Reveal>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] mb-5 opacity-70">
                Uygun fiyat, yüksek kalite
              </p>
              <h2
                className="font-bold mb-5"
                style={{ fontSize: 'clamp(2rem, 4.4vw, 3.6rem)', letterSpacing: '-0.045em', lineHeight: 1.0 }}
              >
                Kaliteli bir web sitesi
                <br />
                bütçenizi zorlamamalı.
              </h2>
              <p className="text-[16px] leading-relaxed max-w-lg opacity-80">
                İşletmenizin büyüklüğü ne olursa olsun, ihtiyacınıza ve bütçenize uygun bir çözüm
                birlikte bulalım.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <ul className="border-t" style={{ borderColor: 'rgba(15,15,14,0.18)' }}>
                {[
                  'Bütçenize göre şekillenen esnek paketler',
                  'Şeffaf fiyat — sürpriz maliyet yok',
                  'Ücretsiz ön görüşme ve teklif',
                ].map(item => (
                  <li
                    key={item}
                    className="flex items-center gap-3 py-4 border-b text-[15px] font-medium"
                    style={{ borderColor: 'rgba(15,15,14,0.18)' }}
                  >
                    <Check size={16} strokeWidth={2.4} className="shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/iletisim"
                className="mt-7 h-12 px-7 inline-flex items-center gap-2 text-[14px] font-semibold hover:opacity-85 transition-opacity"
                style={{ background: 'var(--color-on-highlight)', color: 'var(--color-highlight)', borderRadius: '2px' }}
              >
                Ücretsiz Teklif Al <ArrowUpRight size={15} />
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Values (dark) ── */}
      <section className="bg-background border-y border-border">
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <div className="grid lg:grid-cols-[1fr_2fr] gap-12 lg:gap-20">
            <div>
              <Reveal>
                <div className="section-label mb-8">Nasıl çalışıyoruz</div>
              </Reveal>
              <Reveal delay={0.05}>
                <h2
                  className="font-bold text-primary"
                  style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3rem)', letterSpacing: '-0.04em', lineHeight: 1.05 }}
                >
                  Bizi farklı kılan <span style={{ color: 'var(--color-highlight)' }}>beş ilke.</span>
                </h2>
              </Reveal>
            </div>

            <ol className="border-t border-border">
              {VALUES.map((v, i) => (
                <li key={v.title} className="border-b border-border">
                  <Reveal delay={i * 0.05}>
                    <div className="grid grid-cols-[auto_1fr] gap-6 md:gap-10 py-8 md:py-10">
                      <span
                        className="font-mono text-[12px] pt-1.5"
                        style={{ color: 'var(--color-highlight)', letterSpacing: '0.1em' }}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <h3
                          className="text-primary font-bold mb-3"
                          style={{ fontSize: 'clamp(1.3rem, 2.2vw, 1.75rem)', letterSpacing: '-0.03em' }}
                        >
                          {v.title}
                        </h3>
                        <p className="text-[15px] leading-relaxed max-w-lg text-secondary">{v.text}</p>
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Services (light) ── */}
      <section style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <Reveal>
                <div className="section-label-light mb-8">Neler yapıyoruz</div>
              </Reveal>
              <Reveal delay={0.05}>
                <h2
                  className="font-bold"
                  style={{
                    fontSize: 'clamp(1.9rem, 3.6vw, 3rem)',
                    letterSpacing: '-0.04em',
                    lineHeight: 1.05,
                    color: 'var(--color-light-text)',
                  }}
                >
                  Uzmanlık alanlarımız
                </h2>
              </Reveal>
            </div>
            <Reveal delay={0.1}>
              <Link
                to="/projeler"
                className="inline-flex items-center gap-1.5 text-[14px] font-medium hover:opacity-60 transition-opacity"
                style={{ color: 'var(--color-light-text)' }}
              >
                Projelerimizi inceleyin <ArrowUpRight size={15} />
              </Link>
            </Reveal>
          </div>

          <div className="grid sm:grid-cols-2 border-t border-l" style={{ borderColor: 'var(--color-light-border)' }}>
            {SERVICES.map((s, i) => {
              const Icon = s.icon;
              return (
                <Reveal key={s.id} delay={i * 0.05}>
                  <Link
                    to={`/hizmet/${s.id}`}
                    className="group flex flex-col h-full p-8 md:p-10 border-r border-b transition-colors hover:bg-white"
                    style={{ borderColor: 'var(--color-light-border)' }}
                  >
                    <div className="flex items-start justify-between mb-10">
                      <div
                        className="w-11 h-11 border flex items-center justify-center"
                        style={{ borderColor: 'var(--color-light-border)', borderRadius: '2px', color: 'var(--color-light-text)' }}
                      >
                        <Icon size={18} strokeWidth={1.6} />
                      </div>
                      <ArrowUpRight
                        size={18}
                        className="opacity-30 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                        style={{ color: 'var(--color-light-text)' }}
                      />
                    </div>
                    <h3
                      className="font-bold mb-3"
                      style={{ fontSize: '1.35rem', letterSpacing: '-0.03em', color: 'var(--color-light-text)' }}
                    >
                      {s.title}
                    </h3>
                    <p className="text-[15px] leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>
                      {s.description}
                    </p>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Team (dark) ── */}
      <section className="bg-background border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <div className="grid lg:grid-cols-[1fr_2fr] gap-6 lg:gap-20 mb-12 md:mb-16 lg:items-end">
            <div>
              <Reveal>
                <div className="section-label mb-8">Ekibimiz</div>
              </Reveal>
              <Reveal delay={0.05}>
                <h2
                  className="font-bold text-primary"
                  style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3rem)', letterSpacing: '-0.04em', lineHeight: 1.05 }}
                >
                  Projenizin arkasındaki <span style={{ color: 'var(--color-highlight)' }}>ekip.</span>
                </h2>
              </Reveal>
            </div>
            <Reveal delay={0.1}>
              <p className="text-[15px] leading-relaxed max-w-lg text-secondary">
                Küçük ama deneyimli bir ekibiz. Projenizde kimin çalıştığını bilir, her aşamada
                doğrudan bu ekiple konuşursunuz.
              </p>
            </Reveal>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {TEAM.map((m, i) => (
              <Reveal key={m.name} delay={i * 0.08}>
                <article className="group">
                  <div
                    className="relative aspect-square overflow-hidden border border-border mb-5"
                    style={{ background: 'var(--color-surface)', borderRadius: '2px' }}
                  >
                    {m.image ? (
                      <img
                        src={m.image}
                        alt={`${m.name} — ${m.role}`}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                        <div
                          className="absolute inset-0 opacity-[0.05]"
                          style={{
                            backgroundImage:
                              'linear-gradient(rgba(242,239,233,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(242,239,233,.6) 1px, transparent 1px)',
                            backgroundSize: '36px 36px',
                          }}
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 h-1/2"
                          style={{ background: 'radial-gradient(ellipse at bottom, rgba(253,208,59,.12), transparent 70%)' }}
                        />
                        <m.icon
                          className="relative h-[34%] w-[34%] transition-transform duration-700 group-hover:-rotate-6 group-hover:scale-[1.06]"
                          strokeWidth={1}
                          style={{ color: 'var(--color-highlight)' }}
                        />
                      </div>
                    )}
                  </div>
                  <p
                    className="font-mono text-[11px] uppercase tracking-[0.18em] mb-2"
                    style={{ color: 'var(--color-highlight)' }}
                  >
                    {m.role}
                  </p>
                  <h3
                    className="text-primary font-bold mb-3"
                    style={{ fontSize: 'clamp(1.3rem, 2.2vw, 1.6rem)', letterSpacing: '-0.03em' }}
                  >
                    {m.name}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-secondary">{m.bio}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
