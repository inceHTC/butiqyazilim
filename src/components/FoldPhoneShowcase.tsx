import { useEffect, useRef, useState } from 'react';
import type React from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { ArrowUpRight, Phone, PhoneOff, Signal, Wifi, BatteryFull } from 'lucide-react';
import { useFeaturedProjects, type FeaturedProject } from '../hooks/useFeaturedProjects';

/* ─────────────────────────────────────────────────────────────
   Katlanabilir telefon vitrini
   Kapalı telefon → scroll ile kitap gibi açılır → iç ekranda
   projeler yatay kayar → sonunda kapanıp "gelen arama" gösterir.
   ───────────────────────────────────────────────────────────── */

const FRAME = 7;          // çerçeve kalınlığı (px)
const RADIUS = 30;        // dış köşe yarıçapı (px, ölçeklenir)
/* Panel yüksekliği / panel genişliği (telefon oranı).
   Görseller iç ekrana kırpılmadan sığdırılır (contain). */
const ASPECT = 1.85;

/* Scroll ilerleme aralıkları */
const OPEN_START = 0.06;
const OPEN_END = 0.22;
const SLIDE_START = 0.27;
const SLIDE_END = 0.8;
const CLOSE_START = 0.84;
const CLOSE_END = 0.96;

function useDeviceSize() {
  const calc = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Açıkken genişlik 2W olur → yatayda sığmalı; yükseklik ASPECT·W → dikeyde sığmalı
    return Math.round(Math.max(140, Math.min(310, (vw - 40) / 2, (vh * 0.56) / ASPECT)));
  };
  // İlk render ön render HTML'iyle aynı olmalı (hydrate); gerçek boyut efektte ölçülür.
  const [w, setW] = useState(280);
  useEffect(() => {
    const onResize = () => setW(calc());
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return w;
}

function useClock() {
  // Ön render'daki sabit saatle başla (hydrate uyuşsun), açılınca gerçek saate geç.
  const [now, setNow] = useState(() => new Date(2026, 0, 1, 9, 41));
  useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  return now;
}

function projectHref(p: FeaturedProject): { internal: boolean; href: string } {
  if (p.serviceId === 'mobile-dev') return { internal: true, href: '/hizmet/mobile-dev' };
  return { internal: false, href: p.url || '#' };
}

function ProjectLink({
  project,
  children,
  style,
  className,
}: {
  project: FeaturedProject;
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}) {
  const { internal, href } = projectHref(project);
  if (internal) {
    return (
      <Link to={href} style={style} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a
      href={href}
      target={project.url ? '_blank' : undefined}
      rel="noopener noreferrer"
      style={style}
      className={className}
    >
      {children}
    </a>
  );
}

/* ── Durum çubuğu ── */
function StatusBar({ u, time, dark = false }: { u: number; time: string; dark?: boolean }) {
  const color = dark ? '#0F0F0E' : '#fff';
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 26 * u,
        padding: `0 ${14 * u}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        color,
        fontSize: 11 * u,
        fontWeight: 600,
        zIndex: 20,
        pointerEvents: 'none',
        fontFeatureSettings: '"tnum"',
      }}
    >
      <span>{time}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4 * u }}>
        <Signal size={11 * u} strokeWidth={2.4} />
        <Wifi size={11 * u} strokeWidth={2.4} />
        <BatteryFull size={14 * u} strokeWidth={2} />
      </span>
    </div>
  );
}

/* ── İç (geniş) ekran içeriği: iki panelde ofsetle iki kez çizilir ── */
function InnerScreen({
  projects,
  screenW,
  screenH,
  offset,
  stripX,
  u,
  time,
}: {
  projects: FeaturedProject[];
  screenW: number;
  screenH: number;
  offset: number;
  stripX: MotionValue<number>;
  u: number;
  time: string;
}) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: -offset,
        width: screenW,
        height: screenH,
        background: '#0b0b0c',
      }}
    >
      <StatusBar u={u} time={time} />
      <motion.div
        style={{
          x: stripX,
          display: 'flex',
          width: screenW * projects.length,
          height: '100%',
        }}
      >
        {projects.map((p, i) => (
          <ProjectLink
            key={p.id || p.title}
            project={p}
            className="group"
            style={{
              position: 'relative',
              width: screenW,
              height: '100%',
              flexShrink: 0,
              overflow: 'hidden',
              display: 'block',
              color: '#fff',
            }}
          >
            {/* Bulanık arka plan (dikey görseller için) */}
            <img
              src={p.image}
              alt=""
              aria-hidden
              referrerPolicy="no-referrer"
              draggable={false}
              style={{
                position: 'absolute',
                inset: -20,
                width: 'calc(100% + 40px)',
                height: 'calc(100% + 40px)',
                objectFit: 'cover',
                filter: 'blur(18px) brightness(0.55)',
              }}
            />
            <img
              src={p.image}
              alt={p.title}
              referrerPolicy="no-referrer"
              draggable={false}
              loading="lazy"
              className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                objectPosition: 'center 35%',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(to top, rgba(6,6,7,0.9) 0%, rgba(6,6,7,0.35) 18%, rgba(6,6,7,0) 32%)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 18 * u,
                right: 18 * u,
                bottom: 16 * u,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6 * u,
                  marginBottom: 8 * u,
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10 * u,
                    color: 'var(--color-highlight)',
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                {(p.tags || []).slice(0, 3).map(t => (
                  <span
                    key={t}
                    style={{
                      fontSize: 9 * u,
                      padding: `${2 * u}px ${7 * u}px`,
                      borderRadius: 99,
                      border: '1px solid rgba(255,255,255,0.22)',
                      color: 'rgba(255,255,255,0.8)',
                      backdropFilter: 'blur(6px)',
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: 24 * u,
                  lineHeight: 1.05,
                  letterSpacing: '-0.03em',
                  marginBottom: 6 * u,
                }}
              >
                {p.title}
              </div>
              <div
                style={{
                  fontSize: 11.5 * u,
                  lineHeight: 1.45,
                  color: 'rgba(255,255,255,0.6)',
                  maxWidth: screenW * 0.6,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {p.description}
              </div>
              <div
                style={{
                  marginTop: 10 * u,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4 * u,
                  fontSize: 11 * u,
                  fontWeight: 600,
                  color: 'var(--color-highlight)',
                }}
              >
                İncele <ArrowUpRight size={12 * u} />
              </div>
            </div>
          </ProjectLink>
        ))}
      </motion.div>
    </div>
  );
}

/* ── Kapak ekranı: kilit ekranı veya gelen arama ── */
function CoverScreen({
  mode,
  projects,
  u,
  now,
}: {
  mode: 'lock' | 'call';
  projects: FeaturedProject[];
  u: number;
  now: Date;
}) {
  const time = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

  if (mode === 'call') {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(120% 70% at 50% 0%, rgba(253,208,59,0.35) 0%, rgba(13,13,14,0) 60%), #0d0d0e',
          color: '#fff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: `${70 * u}px ${18 * u}px ${30 * u}px`,
        }}
      >
        <StatusBar u={u} time={time} />
        <div style={{ fontSize: 11 * u, color: 'rgba(255,255,255,0.55)', marginBottom: 14 * u }}>
          Gelen arama
        </div>
        <div
          style={{
            width: 74 * u,
            height: 74 * u,
            borderRadius: '50%',
            background: 'var(--color-highlight)',
            color: 'var(--color-on-highlight)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: 28 * u,
            marginBottom: 16 * u,
            boxShadow: '0 0 0 8px rgba(253,208,59,0.12), 0 0 0 16px rgba(253,208,59,0.06)',
          }}
        >
          B
        </div>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: 22 * u,
            letterSpacing: '-0.03em',
            lineHeight: 1.1,
          }}
        >
          Butiq Yazılım
        </div>
        <div style={{ fontSize: 11.5 * u, color: 'rgba(255,255,255,0.6)', marginTop: 6 * u, lineHeight: 1.4 }}>
          Bir sonraki projeniz hakkında
        </div>

        <div style={{ marginTop: 'auto', display: 'flex', gap: 46 * u, alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 * u }}>
            <div
              style={{
                width: 50 * u,
                height: 50 * u,
                borderRadius: '50%',
                background: '#e5484d',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <PhoneOff size={20 * u} />
            </div>
            <span style={{ fontSize: 10 * u, color: 'rgba(255,255,255,0.55)' }}>Sonra</span>
          </div>
          <Link
            to="/iletisim"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 * u, color: '#fff' }}
          >
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                width: 50 * u,
                height: 50 * u,
                borderRadius: '50%',
                background: '#30a46c',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Phone size={20 * u} />
            </motion.div>
            <span style={{ fontSize: 10 * u, color: 'rgba(255,255,255,0.85)' }}>Görüşelim</span>
          </Link>
        </div>
      </div>
    );
  }

  const notes = projects.slice(0, 3);
  const ago = ['şimdi', '2 sa önce', 'dün'];

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        color: '#fff',
        background:
          'radial-gradient(90% 55% at 80% 10%, rgba(253,208,59,0.28) 0%, rgba(0,0,0,0) 60%), radial-gradient(80% 50% at 0% 100%, rgba(201,169,110,0.22) 0%, rgba(0,0,0,0) 60%), #0b0b0c',
      }}
    >
      <StatusBar u={u} time="" />
      <div style={{ textAlign: 'center', paddingTop: 46 * u }}>
        <div style={{ fontSize: 11 * u, color: 'rgba(255,255,255,0.7)', textTransform: 'capitalize' }}>
          {date}
        </div>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: 58 * u,
            lineHeight: 1,
            letterSpacing: '-0.04em',
            fontFeatureSettings: '"tnum"',
            marginTop: 2 * u,
          }}
        >
          {time}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 10 * u,
          right: 10 * u,
          bottom: 52 * u,
          display: 'flex',
          flexDirection: 'column',
          gap: 6 * u,
        }}
      >
        {notes.map((p, i) => (
          <div
            key={p.id || p.title}
            style={{
              display: 'flex',
              gap: 8 * u,
              alignItems: 'center',
              padding: `${8 * u}px ${9 * u}px`,
              borderRadius: 14 * u,
              background: 'rgba(255,255,255,0.1)',
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
              border: '1px solid rgba(255,255,255,0.08)',
              opacity: 1 - i * 0.18,
            }}
          >
            <img
              src={p.image}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              style={{
                width: 28 * u,
                height: 28 * u,
                borderRadius: 7 * u,
                objectFit: 'cover',
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 6 * u,
                  fontSize: 10.5 * u,
                  fontWeight: 600,
                }}
              >
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {p.title}
                </span>
                <span style={{ color: 'rgba(255,255,255,0.5)', fontWeight: 400, flexShrink: 0 }}>
                  {ago[i]}
                </span>
              </div>
              <div style={{ fontSize: 9.5 * u, color: 'rgba(255,255,255,0.6)' }}>Yayında 🚀</div>
            </div>
          </div>
        ))}
      </div>

      <motion.div
        animate={{ y: [0, 4, 0], opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          bottom: 18 * u,
          left: 0,
          right: 0,
          textAlign: 'center',
          fontSize: 10 * u,
          color: 'rgba(255,255,255,0.75)',
          letterSpacing: '0.04em',
        }}
      >
        Açmak için kaydırın ↓
      </motion.div>
    </div>
  );
}

export default function FoldPhoneShowcase() {
  const { projects } = useFeaturedProjects(8);
  if (projects.length === 0) return null;
  return <Showcase projects={projects} />;
}

function Showcase({ projects }: { projects: FeaturedProject[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const W = useDeviceSize();
  const H = Math.round(W * ASPECT);
  const u = W / 300;
  const radius = RADIUS * u;
  const now = useClock();
  const time = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  const count = Math.max(projects.length, 1);
  const screenW = 2 * W - 2 * FRAME;
  const screenH = H - 2 * FRAME;

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });

  /* Sağ panelin menteşe açısı: -180 (kapalı) → 0 (açık) → -180 */
  const hinge = useTransform(p, [OPEN_START, OPEN_END, CLOSE_START, CLOSE_END], [-180, 0, 0, -180]);
  /* Kapalıyken görünen yarıyı ortalamak için kaydırma */
  const deviceX = useTransform(hinge, h => ((-h / 180) * W) / 2);
  const tiltX = useTransform(p, [0, OPEN_END, CLOSE_START, 1], [16, 4, 4, 14]);
  const tiltY = useTransform(p, [0, OPEN_END, CLOSE_START, 1], [-14, 0, 0, 12]);
  const scale = useTransform(p, [0, OPEN_END, CLOSE_START, 1], [0.92, 1, 1, 0.94]);
  const stripX = useTransform(p, [SLIDE_START, SLIDE_END], [0, -(count - 1) * screenW], { clamp: true });
  const glow = useTransform(hinge, [-180, 0], [0.35, 0.9]);
  const introOpacity = useTransform(p, [0, OPEN_START + 0.04], [1, 0]);
  const captionOpacity = useTransform(p, [OPEN_END - 0.04, OPEN_END, CLOSE_START, CLOSE_START + 0.03], [0, 1, 1, 0]);
  const outroOpacity = useTransform(p, [CLOSE_END - 0.04, CLOSE_END], [0, 1]);

  const [coverMode, setCoverMode] = useState<'lock' | 'call'>('lock');
  const [isClosed, setIsClosed] = useState(true);
  const [active, setActive] = useState(0);

  useMotionValueEvent(p, 'change', v => {
    setCoverMode(v < 0.5 ? 'lock' : 'call');
    const sp = Math.min(1, Math.max(0, (v - SLIDE_START) / (SLIDE_END - SLIDE_START)));
    setActive(Math.round(sp * (count - 1)));
  });
  useMotionValueEvent(hinge, 'change', h => setIsClosed(h < -150));

  /* Dokunmatik cihazlarda momentum kaydırması tüm projeleri tek hamlede
     geçmesin diye, bölüm görünürken sayfaya zorunlu scroll-snap uygula.
     Duraklar aşağıdaki işaretçilerle tanımlanır (scroll-snap-stop: always). */
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const root = document.documentElement;
    let on = false;
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const want =
        mq.matches && !root.dataset.noSnap && r.top < window.innerHeight && r.bottom > 0;
      if (want !== on) {
        on = want;
        root.style.scrollSnapType = want ? 'y mandatory' : '';
      }
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      root.style.scrollSnapType = '';
    };
  }, []);

  /* Snap durakları (scroll ilerlemesi cinsinden) */
  const snapStops: number[] = [0, SLIDE_START];
  for (let i = 1; i < count; i++) {
    snapStops.push(SLIDE_START + (i / (count - 1)) * (SLIDE_END - SLIDE_START));
  }
  snapStops.push(1);

  const frameBg = 'linear-gradient(160deg, #3a3a3c 0%, #1c1c1e 50%, #2c2c2e 100%)';
  const edge = '0 0 0 1px rgba(255,255,255,0.12), inset 0 1px 0 rgba(255,255,255,0.08)';
  const current = projects[Math.min(active, projects.length - 1)];

  return (
    <section
      ref={sectionRef}
      aria-label="Projelerimiz – katlanabilir telefon vitrini"
      className="relative bg-background border-t border-border"
      style={{ height: `${160 + count * 55}vh` }}
    >
      {/* Snap işaretçileri — yalnızca dokunmatikte snap etkin olduğunda iş görür.
          Baştaki/sondaki işaretçiler bölüme giriş-çıkışın takılmamasını sağlar. */}
      {[-1, ...snapStops].map((s, i) => (
        <div
          key={i}
          aria-hidden
          className="pointer-events-none"
          style={{
            position: 'absolute',
            left: 0,
            width: 1,
            height: 1,
            top: s < 0 ? '-100vh' : `calc((100% - 100vh) * ${s})`,
            scrollSnapAlign: 'start',
            scrollSnapStop: 'always',
          }}
        />
      ))}
      <div
        aria-hidden
        className="pointer-events-none"
        style={{ position: 'absolute', left: 0, width: 1, height: 1, top: '100%', scrollSnapAlign: 'start' }}
      />
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col items-center justify-center">
        {/* Arka plan parıltısı */}
        <motion.div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: glow,
            background:
              'radial-gradient(45% 40% at 50% 55%, rgba(253,208,59,0.16) 0%, rgba(253,208,59,0) 70%)',
          }}
        />

        {/* Başlık — başta */}
        <motion.div
          style={{ opacity: introOpacity }}
          className="relative z-10 text-center px-6 pointer-events-none mb-[3vh]"
        >
          <div className="section-label mb-4 justify-center">Portfolyo</div>
          <h2 className="section-title-dark">Cebinizdeki vitrin</h2>
        </motion.div>

        {/* Telefon */}
        <div style={{ perspective: 2200 * u }}>
          <motion.div
            style={{
              width: 2 * W,
              height: H,
              position: 'relative',
              transformStyle: 'preserve-3d',
              x: deviceX,
              rotateX: tiltX,
              rotateY: tiltY,
              scale,
            }}
          >
            {/* Gölge */}
            <motion.div
              aria-hidden
              style={{
                position: 'absolute',
                left: '8%',
                right: '8%',
                bottom: -40 * u,
                height: 40 * u,
                borderRadius: '50%',
                background: 'radial-gradient(closest-side, rgba(0,0,0,0.7), transparent)',
                filter: 'blur(10px)',
                transform: 'translateZ(-40px)',
              }}
            />

            {/* Sol panel (sabit) */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: W,
                height: H,
                padding: `${FRAME}px 0 ${FRAME}px ${FRAME}px`,
                background: frameBg,
                borderRadius: `${radius}px 0 0 ${radius}px`,
                boxShadow: `${edge}, 0 ${30 * u}px ${70 * u}px rgba(0,0,0,0.45)`,
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  overflow: 'hidden',
                  borderRadius: `${radius - FRAME}px 0 0 ${radius - FRAME}px`,
                }}
              >
                <InnerScreen
                  projects={projects}
                  screenW={screenW}
                  screenH={screenH}
                  offset={0}
                  stripX={stripX}
                  u={u}
                  time={time}
                />
              </div>
            </div>

            {/* Sağ panel (menteşeli) */}
            <motion.div
              style={{
                position: 'absolute',
                left: W,
                top: 0,
                width: W,
                height: H,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                rotateY: hinge,
              }}
            >
              {/* Ön yüz: iç ekranın sağ yarısı */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  padding: `${FRAME}px ${FRAME}px ${FRAME}px 0`,
                  background: frameBg,
                  borderRadius: `0 ${radius}px ${radius}px 0`,
                  boxShadow: edge,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  pointerEvents: isClosed ? 'none' : 'auto',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    overflow: 'hidden',
                    borderRadius: `0 ${radius - FRAME}px ${radius - FRAME}px 0`,
                  }}
                >
                  <InnerScreen
                    projects={projects}
                    screenW={screenW}
                    screenH={screenH}
                    offset={W - FRAME}
                    stripX={stripX}
                    u={u}
                    time={time}
                  />
                  {/* Katlanma izi */}
                  <div
                    aria-hidden
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 0,
                      width: 10,
                      background: 'linear-gradient(to right, rgba(0,0,0,0.35), rgba(255,255,255,0.05) 30%, transparent)',
                      pointerEvents: 'none',
                      zIndex: 30,
                    }}
                  />
                </div>
              </div>

              {/* Arka yüz: kapak ekranı */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  padding: FRAME,
                  background: frameBg,
                  borderRadius: radius,
                  boxShadow: `${edge}, 0 ${30 * u}px ${70 * u}px rgba(0,0,0,0.45)`,
                  transform: 'rotateY(180deg) translateZ(1px)',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  pointerEvents: isClosed ? 'auto' : 'none',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    overflow: 'hidden',
                    borderRadius: radius - FRAME,
                  }}
                >
                  <CoverScreen mode={coverMode} projects={projects} u={u} now={now} />
                  {/* Kamera deliği */}
                  <div
                    aria-hidden
                    style={{
                      position: 'absolute',
                      top: 8 * u,
                      left: '50%',
                      width: 9 * u,
                      height: 9 * u,
                      marginLeft: -4.5 * u,
                      borderRadius: '50%',
                      background: '#000',
                      boxShadow: 'inset 0 0 0 1.5px #1f1f22',
                      zIndex: 40,
                    }}
                  />
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Aktif proje bilgisi — açıkken */}
        <motion.div
          style={{ opacity: captionOpacity }}
          className="mt-10 flex items-center gap-4 text-secondary"
        >
          <span className="font-mono text-[13px] text-highlight tabular-nums">
            {String(active + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
          </span>
          <span className="flex gap-1.5">
            {projects.map((pr, i) => (
              <span
                key={pr.id || pr.title}
                className="h-[3px] rounded-full transition-all duration-300"
                style={{
                  width: i === active ? 22 : 8,
                  background: i === active ? 'var(--color-highlight)' : 'var(--color-border)',
                }}
              />
            ))}
          </span>
          <span className="hidden sm:inline text-[14px] text-primary/80 max-w-[240px] truncate">
            {current?.title}
          </span>
        </motion.div>

        {/* Kapanış — sonda */}
        <motion.div
          style={{ opacity: outroOpacity }}
          className="absolute bottom-[7vh] left-0 right-0 flex justify-center px-6"
        >
          <Link
            to="/projeler"
            className="group flex items-center gap-2 border-b border-highlight pb-1 text-[15px] sm:text-[13px] font-medium text-secondary hover:text-primary transition-colors"
          >
            Tüm projeleri gör
            <ArrowUpRight
              size={14}
              className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200"
            />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
