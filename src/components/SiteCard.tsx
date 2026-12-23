import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SERVICES } from '../constants';
import PhoneFrame from './PhoneFrame';

export interface SiteCardProject {
  id?: string;
  title: string;
  description?: string;
  serviceId: string;
  image?: string;
  url?: string;
  /** Mobil projelerde telefon çerçevesinde oynayan ekran kaydı; image poster olarak kullanılır. */
  video?: string;
  statusBarBg?: string;
  statusBarFg?: string;
}

interface SiteCardProps {
  project: SiteCardProject;
  /** Koyu (varsayılan) veya krem zemin */
  tone?: 'dark' | 'light';
  /** Kart altına eklenecek ek içerik (ör. admin aksiyonları) */
  footer?: ReactNode;
}

function normalizeUrl(url?: string): string | null {
  const raw = (url || '').trim();
  if (!raw || raw === '#') return null;
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

function displayHost(url: string | null): string {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const TONES = {
  dark: {
    stage:
      'radial-gradient(120% 90% at 50% 0%, rgba(253,208,59,0.10) 0%, rgba(253,208,59,0) 55%), linear-gradient(180deg, #111112 0%, #0A0A0B 100%)',
    stageBorder: 'var(--color-border)',
    window: '#161617',
    windowBorder: 'rgba(255,255,255,0.08)',
    pill: 'rgba(255,255,255,0.06)',
    text: 'var(--color-primary)',
    muted: 'var(--color-secondary)',
  },
  light: {
    stage:
      'radial-gradient(120% 90% at 50% 0%, rgba(253,208,59,0.22) 0%, rgba(253,208,59,0) 55%), linear-gradient(180deg, #EFECE5 0%, #E6E2D9 100%)',
    stageBorder: 'var(--color-light-border)',
    window: '#FFFFFF',
    windowBorder: 'rgba(0,0,0,0.08)',
    pill: 'rgba(0,0,0,0.05)',
    text: 'var(--color-light-text)',
    muted: 'var(--color-light-secondary)',
  },
} as const;

export default function SiteCard({ project, tone = 'dark', footer }: SiteCardProps) {
  const t = TONES[tone];
  const isMobile = project.serviceId === 'mobile-dev';
  const liveUrl = normalizeUrl(project.url);
  const host = displayHost(liveUrl);
  const category = SERVICES.find(s => s.id === project.serviceId)?.title || 'Proje';
  const [loaded, setLoaded] = useState(false);

  // Telefon çerçevesini zemin yüksekliğine göre ölçekle (üst/alt %8 boşluk).
  // Çerçeve yüksekliği ≈ genişlik × 2.12 (390×844 ekran + kenarlık).
  const stageRef = useRef<HTMLDivElement>(null);
  const [phoneW, setPhoneW] = useState(0);
  useEffect(() => {
    if (!isMobile || !stageRef.current) return;
    const el = stageRef.current;
    const update = () => setPhoneW(Math.floor((el.clientHeight * 0.84) / 2.12));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile]);

  const stage = (
    <div
      ref={stageRef}
      className="relative aspect-[5/4] overflow-hidden rounded-2xl border transition-[border-color,box-shadow] duration-500 group-hover:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)]"
      style={{ background: t.stage, borderColor: t.stageBorder }}
    >
      {isMobile ? (
        <div className="absolute inset-0 flex items-center justify-center">
          {phoneW > 0 && (
            <div className="transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5">
              {project.video ? (
                <PhoneFrame
                  video
                  src={project.video}
                  poster={project.image}
                  alt={`${project.title} ekran kaydı`}
                  width={phoneW}
                  statusBarBg={project.statusBarBg}
                  statusBarFg={project.statusBarFg}
                />
              ) : (
                <PhoneFrame src={project.image || ''} alt={project.title} width={phoneW} />
              )}
            </div>
          )}
        </div>
      ) : (
        /* Tarayıcı penceresi */
        <div
          className="absolute left-[7%] right-[7%] top-[9%] bottom-[9%] flex flex-col overflow-hidden rounded-[10px] border shadow-[0_30px_60px_-24px_rgba(0,0,0,0.55)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-2"
          style={{ background: t.window, borderColor: t.windowBorder }}
        >
          <div className="flex items-center gap-3 px-3 h-7 shrink-0 border-b" style={{ borderColor: t.windowBorder }}>
            <div className="flex gap-1.5 shrink-0" aria-hidden>
              <span className="w-2 h-2 rounded-full bg-[#FF5F57]" />
              <span className="w-2 h-2 rounded-full bg-[#FEBC2E]" />
              <span className="w-2 h-2 rounded-full bg-[#28C840]" />
            </div>
            <div className="flex-1 min-w-0 flex justify-center">
              <span
                className="max-w-full truncate rounded px-2.5 py-0.5 font-mono text-[9.5px]"
                style={{ background: t.pill, color: t.muted }}
              >
                {host || project.title}
              </span>
            </div>
            <div className="w-[38px] shrink-0" aria-hidden />
          </div>

          <div className="relative flex-1 overflow-hidden">
            {!loaded && <div className="absolute inset-0 animate-pulse" style={{ background: t.pill }} />}
            {project.image && (
              <img
                src={project.image}
                alt={project.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                onLoad={() => setLoaded(true)}
                onError={() => setLoaded(true)}
                className={`absolute inset-0 w-full h-full object-contain transition-[transform,opacity] duration-700 ease-out ${loaded ? 'opacity-100' : 'opacity-0'}`}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );

  const linkClass = 'group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-highlight rounded-2xl';

  const linked = isMobile ? (
    <Link to="/hizmet/mobile-dev" className={linkClass} aria-label={`${project.title} — incele`}>
      {stage}
    </Link>
  ) : liveUrl ? (
    <a
      href={liveUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={linkClass}
      aria-label={`${project.title} sitesini yeni sekmede aç`}
    >
      {stage}
    </a>
  ) : (
    <div className="group">{stage}</div>
  );

  return (
    <article className="flex flex-col h-full">
      {linked}
      <div className="pt-4 px-1 flex-1 flex flex-col">
        <div className="flex items-baseline justify-between gap-3">
          <h3
            className="text-[17px] font-semibold leading-snug truncate"
            style={{ color: t.text, letterSpacing: '-0.02em' }}
          >
            {project.title}
          </h3>
          <span className="shrink-0 text-[10.5px] font-mono uppercase tracking-[0.12em]" style={{ color: t.muted }}>
            {category}
          </span>
        </div>
        {project.description && (
          <p className="mt-1 text-[13px] leading-relaxed line-clamp-1" style={{ color: t.muted }}>
            {project.description}
          </p>
        )}
        {footer && <div className="mt-auto pt-4">{footer}</div>}
      </div>
    </article>
  );
}
