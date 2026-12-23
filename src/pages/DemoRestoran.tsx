import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Info, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';

/* ──────────────────────────────────────────────────────────────
   Demo restoran rezervasyon sistemi — hayali bir fine dining restoranı.
   Tüm veriler ziyaretçinin tarayıcısında (localStorage) tutulur.
   ────────────────────────────────────────────────────────────── */

const C = {
  komur: '#1C1C1C',
  bakir: '#B87333',
  bakirSoft: '#F5E9DE',
  zemin: '#FAFAF8',
  kenar: '#E4E2DD',
  kenarSoft: '#F1F0EC',
  soluk: '#6B6862',
  yesil: '#3E6B52',
  yesilSoft: '#E6EFE9',
  hata: '#A33A2A',
};
const DISPLAY = "'Bodoni Moda', 'Didot', Georgia, serif";

type Status = 'bekleniyor' | 'oturdu' | 'kalkti' | 'gelmedi' | 'iptal';
type Shape = 'round' | 'square' | 'long' | 'booth' | 'counter';

interface Table {
  id: string; label: string; area: string; capacity: number; minParty: number; shape: Shape;
  x: number; y: number; w: number; h: number; note: string;
}
interface RBooking {
  id: string; code: string; tableId: string; date: string; time: number; party: number;
  guest: string; phone: string; occasion?: string; note?: string; status: Status; createdAt: number;
}
interface RState { bookings: RBooking[] }

const NAME = 'Atelye Sofra';
const STORAGE_KEY = 'butiq-demo-restoran-v1';
const CLOSED_DAY = 1; // Pazartesi
const FIRST_SEATING = 18 * 60;
const LAST_SEATING = 22 * 60;
const STEP = 30;
const TASTING_PRICE = 4500;
const OCCASIONS = ['Doğum günü', 'Yıl dönümü', 'İş yemeği', 'Evlilik teklifi'];

// Kroki koordinatları 800×500 viewBox içindedir.
const TABLES: Table[] = [
  { id: 'p1', label: 'P1', area: 'Pencere', capacity: 2, minParty: 1, shape: 'round', x: 130, y: 92, w: 56, h: 56, note: 'Pencere kenarı, Haliç manzaralı' },
  { id: 'p2', label: 'P2', area: 'Pencere', capacity: 2, minParty: 1, shape: 'round', x: 260, y: 92, w: 56, h: 56, note: 'Pencere kenarı, Haliç manzaralı' },
  { id: 'p3', label: 'P3', area: 'Pencere', capacity: 2, minParty: 1, shape: 'round', x: 390, y: 92, w: 56, h: 56, note: 'Pencere kenarı, Haliç manzaralı' },
  { id: 'l1', label: 'Loca', area: 'Loca', capacity: 4, minParty: 2, shape: 'booth', x: 640, y: 92, w: 150, h: 76, note: 'Yarı kapalı loca, daha sessiz' },
  { id: 's1', label: 'S1', area: 'Salon', capacity: 4, minParty: 2, shape: 'square', x: 140, y: 236, w: 64, h: 64, note: 'Salonun ortası' },
  { id: 's2', label: 'S2', area: 'Salon', capacity: 4, minParty: 2, shape: 'square', x: 290, y: 236, w: 64, h: 64, note: 'Salonun ortası' },
  { id: 's3', label: 'S3', area: 'Salon', capacity: 4, minParty: 2, shape: 'square', x: 140, y: 366, w: 64, h: 64, note: 'Girişe yakın' },
  { id: 's4', label: 'S4', area: 'Salon', capacity: 4, minParty: 2, shape: 'square', x: 290, y: 366, w: 64, h: 64, note: 'Girişe yakın' },
  { id: 'u1', label: 'U1', area: 'Salon', capacity: 6, minParty: 4, shape: 'long', x: 500, y: 236, w: 176, h: 60, note: 'Kalabalık gruplar için uzun masa' },
  { id: 'st', label: 'Şef tezgâhı', area: 'Şef tezgâhı', capacity: 8, minParty: 4, shape: 'counter', x: 590, y: 400, w: 280, h: 40, note: 'Açık mutfağa bakan tezgâh, yalnızca tadım menüsü' },
];

const STATUS_LABEL: Record<Status, string> = {
  bekleniyor: 'Bekleniyor', oturdu: 'Masada', kalkti: 'Kalktı', gelmedi: 'Gelmedi', iptal: 'İptal edildi',
};

/* ── yardımcılar ── */

const pad = (n: number) => String(n).padStart(2, '0');
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
const fmtTime = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const fmtDate = (k: string, o: Intl.DateTimeFormatOptions) => fromKey(k).toLocaleDateString('tr-TR', o);
const fmtPrice = (n: number) => `${new Intl.NumberFormat('tr-TR').format(n)} ₺`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const makeCode = () => 'AS-' + Math.random().toString(36).slice(2, 6).toUpperCase();
const tableOf = (id: string) => TABLES.find(t => t.id === id)!;
const isClosed = (k: string) => fromKey(k).getDay() === CLOSED_DAY;
const SLOTS = Array.from({ length: (LAST_SEATING - FIRST_SEATING) / STEP + 1 }, (_, i) => FIRST_SEATING + i * STEP);

/** Masada kalma süresi: 4 kişiye kadar 2 saat, üzeri 2,5 saat. */
const duration = (party: number) => (party <= 4 ? 120 : 150);
const blocking = (b: RBooking) => b.status === 'bekleniyor' || b.status === 'oturdu';
const fits = (t: Table, party: number) => party <= t.capacity && party >= t.minParty;

function tableFree(state: RState, tableId: string, date: string, time: number, party: number) {
  const end = time + duration(party);
  return !state.bookings.some(b => blocking(b) && b.tableId === tableId && b.date === date && b.time < end && time < b.time + duration(b.party));
}
const occupantAt = (state: RState, tableId: string, date: string, time: number) =>
  state.bookings.find(b => blocking(b) && b.tableId === tableId && b.date === date && b.time <= time && time < b.time + duration(b.party));

function minSlot(date: string, todayKey: string) {
  if (date !== todayKey) return -1;
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes() + 60; // en az 1 saat önceden
}

function seed(todayKey: string): RState {
  let d0 = todayKey;
  while (isClosed(d0)) d0 = addDays(d0, 1);
  const d1 = isClosed(addDays(d0, 1)) ? addDays(d0, 2) : addDays(d0, 1);
  const rows: [string, string, string, number, string, Status, string?][] = [
    [d0, 'p1', '19:00', 2, 'Deniz Akın', 'bekleniyor', 'Yıl dönümü'],
    [d0, 'p2', '20:30', 2, 'Kaan Uysal', 'bekleniyor'],
    [d0, 'p3', '18:30', 2, 'Melis Tunç', 'bekleniyor'],
    [d0, 's1', '19:30', 4, 'Aydın ailesi', 'bekleniyor'],
    [d0, 's2', '20:00', 3, 'Ece Bilgin', 'bekleniyor', 'Doğum günü'],
    [d0, 'l1', '20:30', 4, 'Selim Karaca', 'bekleniyor', 'İş yemeği'],
    [d0, 'u1', '19:00', 6, 'Yılmaz ve arkadaşları', 'bekleniyor'],
    [d0, 'st', '19:30', 6, 'Ozan Er', 'bekleniyor'],
    [d1, 'p1', '20:00', 2, 'Gizem Şahin', 'bekleniyor'],
    [d1, 's3', '19:00', 4, 'Tekin ailesi', 'bekleniyor'],
    [d1, 'st', '20:00', 8, 'Ajans ekibi', 'bekleniyor', 'İş yemeği'],
  ];
  return {
    bookings: rows.map(([date, tableId, t, party, guest, status, occasion], i) => {
      const [h, m] = t.split(':').map(Number);
      return { id: `seed${i}`, code: `AS-${(7310 + i * 41).toString(36).toUpperCase()}`, tableId, date, time: h * 60 + m, party, guest, phone: '0555 000 00 00', occasion, status, createdAt: 0 };
    }),
  };
}

function loadState(): RState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && Array.isArray(parsed.bookings)) return parsed;
  } catch { /* bozuk ya da erişilemeyen depolama */ }
  return null;
}

/* ── sayfa ── */

export default function DemoRestoran() {
  useSEO({
    title: 'Restoran Rezervasyon Sistemi Demo — Özel Yazılım Örneği',
    description: 'Restoranlar için örnek online rezervasyon sistemi: kişi sayısı ve saat seçimi, salon krokisinden masa seçme, akşam servisi paneli. Butiq Yazılım özel yazılım demosu.',
    path: '/demo/restoran',
  });

  const todayKey = useMemo(() => toKey(new Date()), []);
  const [state, setState] = useState<RState>(() => loadState() ?? seed(todayKey));
  const [tab, setTab] = useState<'misafir' | 'panel'>('misafir');

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* yok say */ }
  }, [state]);

  const reset = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* yok say */ }
    setState(seed(todayKey));
  };

  const focus = { outlineColor: C.bakir };

  return (
    <div className="min-h-screen bg-background">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400..700&display=swap" precedence="default" />

      <div className="bg-background border-b border-border pt-28 pb-12 px-6">
        <div className="max-w-7xl mx-auto">
          <Link to="/hizmet/ozel-yazilim" className="flex w-fit items-center gap-2 text-[12px] text-secondary hover:text-primary transition-colors mb-8">
            <ArrowLeft size={13} /> Özel Yazılım Geliştirme
          </Link>
          <div className="section-label mb-5">Canlı demo</div>
          <h1 className="font-bold text-primary leading-[1.02]" style={{ fontSize: 'clamp(2.2rem, 5.5vw, 4.5rem)', letterSpacing: '-0.04em' }}>
            Restoran rezervasyon sistemi
          </h1>
          <p className="text-secondary text-[15px] leading-relaxed mt-5 max-w-2xl">
            Hayali bir restoran için hazırladığımız örnek sistem. Misafir olarak saat seçip krokiden masanızı ayırtın,
            ardından restoran panelinde akşam servisini yönetin: gelenleri masaya alın, kalkan masaları boşaltın.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-[12px] text-secondary">
            <Info size={13} style={{ color: 'var(--color-highlight)' }} />
            Demo verileri yalnızca sizin tarayıcınızda saklanır; hiçbir yere gönderilmez.
          </p>
        </div>
      </div>

      <section style={{ background: '#EEEDE9' }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-8 md:py-14">
          <div className="overflow-hidden" style={{ background: C.zemin, border: `1px solid ${C.kenar}`, borderRadius: 6 }}>
            <header className="flex flex-wrap items-center justify-between gap-4 px-4 sm:px-8 py-5" style={{ borderBottom: `1px solid ${C.kenar}` }}>
              <div>
                <p className="text-[26px] leading-none" style={{ fontFamily: DISPLAY, fontWeight: 600, color: C.komur, letterSpacing: '-0.01em' }}>{NAME}</p>
                <p className="text-[12px] mt-1.5" style={{ color: C.soluk }}>Karaköy, İstanbul. Salı–pazar akşam servisi</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex" role="tablist" style={{ border: `1px solid ${C.komur}`, borderRadius: 3 }}>
                  {([['misafir', 'Masa ayırt'], ['panel', 'Restoran paneli']] as const).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={tab === id}
                      onClick={() => setTab(id)}
                      className="h-10 px-4 sm:px-5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{ ...focus, background: tab === id ? C.komur : 'transparent', color: tab === id ? '#fff' : C.komur }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={reset}
                  aria-label="Demoyu sıfırla"
                  title="Demoyu sıfırla"
                  className="w-10 h-10 flex items-center justify-center transition-colors hover:bg-[#F1F0EC] focus-visible:outline-2"
                  style={{ ...focus, border: `1px solid ${C.kenar}`, borderRadius: 3, color: C.soluk }}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </header>

            {tab === 'misafir'
              ? <GuestFlow state={state} setState={setState} todayKey={todayKey} onOpenPanel={() => setTab('panel')} />
              : <ServicePanel state={state} setState={setState} todayKey={todayKey} />}
          </div>

          <div className="mt-8 grid md:grid-cols-3 gap-x-10 gap-y-6 px-1">
            {[
              ['Krokiden masa seçimi', 'Misafir salonu görerek pencere kenarını ya da locayı kendisi seçer; uygun olmayan masalar nedenini söyler.'],
              ['Masa asla iki kez satılmaz', 'Oturma süresi kişi sayısına göre hesaplanır; aynı masa çakışan saatte ikinci kez ayırtılamaz.'],
              ['Gerçek projede', 'SMS hatırlatma, kapora ile no-show önleme, bekleme listesi ve Google ile rezervasyon bağlantısı eklenebilir.'],
            ].map(([t, d]) => (
              <div key={t} style={{ borderTop: `2px solid ${C.komur}` }} className="pt-4">
                <p className="text-[18px] mb-1.5" style={{ fontFamily: DISPLAY, fontWeight: 600, color: C.komur }}>{t}</p>
                <p className="text-[14px] leading-relaxed" style={{ color: C.soluk }}>{d}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 sm:p-8" style={{ background: 'var(--color-light-text)', borderRadius: 14 }}>
            <div>
              <p className="text-[18px] font-bold text-primary">Restoranınız ya da kafeniz için benzer bir sistem mi istiyorsunuz?</p>
              <p className="text-[14px] text-secondary mt-1">Salon düzeninizi ve servis akışınızı dinleyelim, kapsamı ve teklifi birlikte netleştirelim.</p>
            </div>
            <Link to="/iletisim" className="h-12 px-6 inline-flex items-center text-[14px] font-semibold shrink-0" style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: 2 }}>
              Teklif alın
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── salon krokisi (imza öğe) ── */

type TableState = 'secili' | 'uygun' | 'dolu' | 'uymaz';

function chairs(t: Table): { cx: number; cy: number }[] {
  const out: { cx: number; cy: number }[] = [];
  const hw = t.w / 2, hh = t.h / 2;
  if (t.shape === 'round') {
    out.push({ cx: t.x, cy: t.y - hh - 12 }, { cx: t.x, cy: t.y + hh + 12 });
  } else if (t.shape === 'square') {
    out.push({ cx: t.x, cy: t.y - hh - 12 }, { cx: t.x, cy: t.y + hh + 12 }, { cx: t.x - hw - 12, cy: t.y }, { cx: t.x + hw + 12, cy: t.y });
  } else if (t.shape === 'long') {
    [-1, 0, 1].forEach(i => { out.push({ cx: t.x + i * 52, cy: t.y - hh - 12 }, { cx: t.x + i * 52, cy: t.y + hh + 12 }); });
  } else if (t.shape === 'counter') {
    Array.from({ length: t.capacity }, (_, i) => out.push({ cx: t.x - hw + 20 + i * ((t.w - 40) / (t.capacity - 1)), cy: t.y - hh - 14 }));
  }
  return out;
}

function FloorPlan({ stateOf, labelOf, onSelect, caption }: {
  stateOf: (t: Table) => TableState; labelOf?: (t: Table) => string | null; onSelect: (t: Table) => void; caption: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const hovered = TABLES.find(t => t.id === hover);
  return (
    <figure className="relative">
      <p className="sm:hidden mb-2 text-[12px]" style={{ color: C.soluk }}>Krokinin tamamını görmek için yana kaydırın.</p>
      <div className="overflow-x-auto" style={{ border: `1px solid ${C.kenar}`, borderRadius: 4, background: '#fff' }}>
        <svg viewBox="0 0 800 500" className="block w-full min-w-[620px]" role="group" aria-label={caption}>
          {/* duvarlar ve pencereler */}
          <rect x="20" y="20" width="760" height="460" fill="none" stroke={C.komur} strokeWidth="3" />
          <line x1="70" y1="20" x2="470" y2="20" stroke="#A9C3CF" strokeWidth="7" />
          <text x="270" y="13" textAnchor="middle" fontSize="11" fill={C.soluk}>Pencereler, Haliç manzarası</text>
          <line x1="40" y1="480" x2="110" y2="480" stroke={C.zemin} strokeWidth="6" />
          <text x="75" y="470" textAnchor="middle" fontSize="11" fill={C.soluk}>Giriş</text>
          {/* açık mutfak */}
          <rect x="450" y="440" width="330" height="40" fill={C.kenarSoft} />
          <text x="615" y="465" textAnchor="middle" fontSize="11" fill={C.soluk}>Açık mutfak</text>
          <line x1="440" y1="335" x2="440" y2="480" stroke={C.kenar} strokeWidth="2" strokeDasharray="4 4" />

          {TABLES.map(t => {
            const st = stateOf(t);
            const sel = st === 'secili';
            const clickable = st === 'uygun' || sel || (labelOf && labelOf(t) !== null);
            const fill = sel ? C.bakir : st === 'dolu' ? C.kenarSoft : '#fff';
            const stroke = sel ? C.bakir : st === 'uymaz' ? C.kenar : C.komur;
            const text = sel ? '#fff' : st === 'uymaz' ? '#B5B2AB' : C.komur;
            const sub = labelOf ? labelOf(t) : st === 'dolu' ? 'dolu' : st === 'uymaz' ? `${t.minParty}–${t.capacity} kişi` : `${t.capacity} kişi`;
            const hw = t.w / 2, hh = t.h / 2;
            return (
              <g
                key={t.id}
                role="button"
                tabIndex={clickable ? 0 : -1}
                aria-pressed={sel}
                aria-disabled={!clickable}
                aria-label={labelOf
                  ? `${t.label}, ${labelOf(t) ? `masada ${labelOf(t)} kişi` : 'boş'}`
                  : `${t.label}, ${t.note}, en fazla ${t.capacity} kişi${st === 'dolu' ? ', bu saatte dolu' : st === 'uymaz' ? ', kişi sayınıza uygun değil' : ''}`}
                onClick={() => clickable && onSelect(t)}
                onKeyDown={e => { if (clickable && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelect(t); } }}
                onMouseEnter={() => setHover(t.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(t.id)}
                onBlur={() => setHover(null)}
                style={{ cursor: clickable ? 'pointer' : 'not-allowed', outline: 'none' }}
                className="group"
              >
                {chairs(t).map((c, i) => (
                  <circle key={i} cx={c.cx} cy={c.cy} r="8" fill={sel ? C.bakirSoft : '#fff'} stroke={stroke} strokeWidth="1.5" opacity={st === 'uymaz' ? 0.5 : 1} />
                ))}
                {t.shape === 'round' ? (
                  <circle cx={t.x} cy={t.y} r={hw} fill={fill} stroke={stroke} strokeWidth="2" />
                ) : t.shape === 'booth' ? (
                  <>
                    <path d={`M${t.x - hw} ${t.y + hh} V${t.y - hh + 14} q0 -14 14 -14 H${t.x + hw - 14} q14 0 14 14 V${t.y + hh}`} fill="none" stroke={stroke} strokeWidth="10" strokeOpacity=".25" />
                    <rect x={t.x - hw + 22} y={t.y - hh + 18} width={t.w - 44} height={t.h - 30} rx="4" fill={fill} stroke={stroke} strokeWidth="2" />
                  </>
                ) : (
                  <rect x={t.x - hw} y={t.y - hh} width={t.w} height={t.h} rx={t.shape === 'counter' ? 2 : 4} fill={fill} stroke={stroke} strokeWidth="2" />
                )}
                {st === 'dolu' && !labelOf && (
                  <line x1={t.x - hw + 8} y1={t.y + hh - 8} x2={t.x + hw - 8} y2={t.y - hh + 8} stroke={C.kenar} strokeWidth="2" />
                )}
                <text x={t.x} y={t.y - (sub ? 2 : -4)} textAnchor="middle" fontSize={t.shape === 'counter' ? 13 : 14} fontWeight="700" fill={text} style={{ fontFamily: DISPLAY }}>{t.label}</text>
                {sub && <text x={t.x} y={t.y + 14} textAnchor="middle" fontSize="10.5" fill={sel ? '#fff' : C.soluk}>{sub.length > 18 ? sub.slice(0, 17) + '…' : sub}</text>}
                {/* klavye odağı */}
                <rect x={t.x - hw - 22} y={t.y - hh - 24} width={t.w + 44} height={t.h + 48} fill="none" stroke={C.bakir} strokeWidth="2" rx="6" className="opacity-0 group-focus-visible:opacity-100" />
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-2 min-h-[20px] text-[12px]" style={{ color: C.soluk }} aria-live="polite">
        {hovered ? <><span className="font-semibold" style={{ color: C.komur }}>{hovered.label}</span>: {hovered.note}, {hovered.minParty > 1 ? `${hovered.minParty}–` : ''}{hovered.capacity} kişi.</> : caption}
      </figcaption>
    </figure>
  );
}

/* ── misafir akışı ── */

function GuestFlow({ state, setState, todayKey, onOpenPanel }: {
  state: RState; setState: (fn: (s: RState) => RState) => void; todayKey: string; onOpenPanel: () => void;
}) {
  const [party, setParty] = useState(2);
  const [date, setDate] = useState(() => { let k = todayKey; while (isClosed(k)) k = addDays(k, 1); return k; });
  const [time, setTime] = useState<number | null>(null);
  const [tableId, setTableId] = useState<string | 'auto' | null>(null);
  const [stage, setStage] = useState<'sec' | 'bilgi'>('sec');
  const [done, setDone] = useState<RBooking | null>(null);

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(todayKey, i)), [todayKey]);
  const minT = minSlot(date, todayKey);
  const fitting = TABLES.filter(t => fits(t, party));
  const freeAt = (t: number) => fitting.filter(tb => tableFree(state, tb.id, date, t, party));
  const slotOpen = (t: number) => t >= minT && freeAt(t).length > 0;

  // Seçim artık geçerli değilse temizle.
  useEffect(() => {
    if (time !== null && !slotOpen(time)) { setTime(null); setTableId(null); return; }
    if (tableId && tableId !== 'auto' && (time === null || !fits(tableOf(tableId), party) || !tableFree(state, tableId, date, time, party))) setTableId(null);
  }, [party, date, state]); // eslint-disable-line react-hooks/exhaustive-deps

  const assigned = tableId === 'auto' && time !== null
    ? [...freeAt(time)].filter(t => t.id !== 'st').sort((a, b) => a.capacity - b.capacity)[0] ?? freeAt(time)[0]
    : tableId && tableId !== 'auto' ? tableOf(tableId) : null;

  const restart = () => { setDone(null); setStage('sec'); setTime(null); setTableId(null); };
  if (done) return <Confirmation booking={done} onNew={restart} onOpenPanel={onOpenPanel} />;

  const stateOf = (t: Table): TableState => {
    if (time === null) return fits(t, party) ? 'uygun' : 'uymaz';
    if (!fits(t, party)) return 'uymaz';
    if (!tableFree(state, t.id, date, time, party)) return 'dolu';
    return tableId === t.id ? 'secili' : 'uygun';
  };

  return (
    <div className="grid lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 px-4 sm:px-8 py-7">
        {stage === 'sec' ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <h2 className="text-[30px] leading-tight" style={{ fontFamily: DISPLAY, fontWeight: 500, color: C.komur }}>Masanızı ayırtın</h2>
              <div className="flex items-center gap-3" aria-label="Kişi sayısı">
                <span className="text-[13px]" style={{ color: C.komur }}>Kişi</span>
                <button type="button" aria-label="Kişi sayısını azalt" disabled={party <= 1} onClick={() => setParty(p => p - 1)} className="w-10 h-10 flex items-center justify-center disabled:opacity-30 focus-visible:outline-2" style={{ border: `1px solid ${C.komur}`, borderRadius: 999, color: C.komur, outlineColor: C.bakir }}><Minus size={14} /></button>
                <span className="w-6 text-center text-[20px] tabular-nums" aria-live="polite" style={{ fontFamily: DISPLAY, fontWeight: 600, color: C.komur }}>{party}</span>
                <button type="button" aria-label="Kişi sayısını artır" disabled={party >= 8} onClick={() => setParty(p => p + 1)} className="w-10 h-10 flex items-center justify-center disabled:opacity-30 focus-visible:outline-2" style={{ border: `1px solid ${C.komur}`, borderRadius: 999, color: C.komur, outlineColor: C.bakir }}><Plus size={14} /></button>
              </div>
            </div>
            <p className="text-[13px] mt-1" style={{ color: C.soluk }}>8 kişiden kalabalık gruplar için bizi arayın; salonu sizin için düzenleyelim.</p>

            {/* gün */}
            <p className="mt-7 mb-2 text-[13px] font-semibold" style={{ color: C.komur }}>Gün</p>
            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
              {days.map(k => {
                const closed = isClosed(k);
                const active = k === date;
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={closed}
                    onClick={() => { setDate(k); setTime(null); setTableId(null); }}
                    aria-pressed={active}
                    className="shrink-0 w-[58px] py-2 text-center disabled:cursor-not-allowed focus-visible:outline-2"
                    style={{ outlineColor: C.bakir, borderRadius: 3, border: `1px solid ${active ? C.komur : C.kenar}`, background: active ? C.komur : '#fff', color: active ? '#fff' : closed ? '#BDBAB3' : C.komur }}
                  >
                    <span className="block text-[11px] opacity-70">{k === todayKey ? 'Bugün' : fmtDate(k, { weekday: 'short' })}</span>
                    <span className="block text-[19px] leading-tight" style={{ fontFamily: DISPLAY, fontWeight: 600 }}>{fromKey(k).getDate()}</span>
                    <span className="block text-[10px] opacity-70">{closed ? 'Kapalı' : fmtDate(k, { month: 'short' })}</span>
                  </button>
                );
              })}
            </div>

            {/* saat */}
            <p className="mt-6 mb-2 text-[13px] font-semibold" style={{ color: C.komur }}>Saat</p>
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-1.5">
              {SLOTS.map(t => {
                const open = slotOpen(t);
                const active = time === t;
                const few = open && freeAt(t).length <= 2;
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={!open}
                    onClick={() => { setTime(t); setTableId(null); }}
                    aria-pressed={active}
                    aria-label={`${fmtTime(t)}${open ? (few ? ', son masalar' : '') : ', dolu'}`}
                    className="h-12 flex flex-col items-center justify-center text-[14px] tabular-nums disabled:cursor-not-allowed focus-visible:outline-2"
                    style={{ outlineColor: C.bakir, borderRadius: 3, border: `1px solid ${active ? C.bakir : C.kenar}`, background: active ? C.bakir : '#fff', color: active ? '#fff' : open ? C.komur : '#C2BFB8', textDecoration: open ? 'none' : 'line-through', fontWeight: 600 }}
                  >
                    {fmtTime(t)}
                    {few && <span className="text-[9.5px] font-normal leading-none mt-0.5" style={{ color: active ? '#fff' : C.bakir }}>son masalar</span>}
                  </button>
                );
              })}
            </div>
            {SLOTS.every(t => !slotOpen(t)) && (
              <p className="mt-3 text-[13px] px-4 py-3" style={{ background: C.kenarSoft, color: C.komur, borderRadius: 3 }}>
                Bu gün {party} kişi için boş masa kalmadı. Başka bir gün seçin ya da kişi sayısını değiştirin.
              </p>
            )}

            {/* kroki */}
            <div className="mt-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <p className="text-[20px]" style={{ fontFamily: DISPLAY, fontWeight: 500, color: C.komur }}>
                  {time === null ? 'Salon düzeni' : 'Masanızı seçin'}
                </p>
                {time !== null && (
                  <button type="button" onClick={() => setTableId('auto')} aria-pressed={tableId === 'auto'} className="h-9 px-4 text-[12px] font-semibold focus-visible:outline-2" style={{ outlineColor: C.bakir, borderRadius: 999, border: `1px solid ${tableId === 'auto' ? C.bakir : C.kenar}`, background: tableId === 'auto' ? C.bakirSoft : '#fff', color: C.komur }}>
                    {tableId === 'auto' ? <span className="inline-flex items-center gap-1.5"><Check size={13} /> Masayı restoran seçecek</span> : 'Masa seçimini restorana bırak'}
                  </button>
                )}
              </div>
              <FloorPlan
                stateOf={stateOf}
                onSelect={t => time !== null && setTableId(t.id)}
                caption={time === null ? 'Önce bir saat seçin; o saatte boş olan masalar burada açılır.' : `${fmtTime(time)} için boş masalar beyaz, dolu masalar gri gösterilir.`}
              />
              <Legend />
            </div>
          </>
        ) : (
          <GuestForm
            table={assigned!} party={party} date={date} time={time!}
            onBack={() => setStage('sec')}
            onSubmit={info => {
              if (!assigned || !tableFree(state, assigned.id, date, time!, party)) { setStage('sec'); setTableId(null); return; }
              const booking: RBooking = { id: uid(), code: makeCode(), tableId: assigned.id, date, time: time!, party, ...info, status: 'bekleniyor', createdAt: Date.now() };
              setState(s => ({ bookings: [...s.bookings, booking] }));
              setDone(booking);
            }}
          />
        )}
      </div>

      <aside className="px-4 sm:px-7 py-7 lg:sticky lg:top-20 self-start border-t lg:border-t-0 lg:border-l" style={{ borderColor: C.kenar, background: '#F5F4F1' }} aria-label="Rezervasyon özeti">
        <p className="text-[21px] mb-5" style={{ fontFamily: DISPLAY, fontWeight: 500, color: C.komur }}>Rezervasyonunuz</p>
        <dl className="text-[14px]" style={{ borderTop: `1px solid ${C.kenar}` }}>
          {[
            ['Kişi', `${party} kişi`],
            ['Gün', fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })],
            ['Saat', time !== null ? `${fmtTime(time)}, masa ${fmtTime(time + duration(party))}’e kadar sizin` : 'Seçilmedi'],
            ['Masa', assigned ? `${assigned.label}${tableId === 'auto' ? ' (restoran seçti)' : ''}` : 'Seçilmedi'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3" style={{ borderBottom: `1px solid ${C.kenar}` }}>
              <dt style={{ color: C.soluk }}>{k}</dt>
              <dd className="text-right font-semibold" style={{ color: v === 'Seçilmedi' ? '#B5B2AB' : C.komur }}>{v}</dd>
            </div>
          ))}
        </dl>
        {assigned?.id === 'st' && (
          <p className="mt-4 text-[13px] leading-relaxed px-3 py-2.5" style={{ background: C.bakirSoft, color: '#6E4520', borderRadius: 3 }}>
            Şef tezgâhında yalnızca 7 tabaklık tadım menüsü servis edilir: kişi başı {fmtPrice(TASTING_PRICE)}, toplam {fmtPrice(TASTING_PRICE * party)}.
          </p>
        )}
        {assigned && assigned.id !== 'st' && (
          <p className="mt-4 text-[13px]" style={{ color: C.soluk }}>{assigned.note}.</p>
        )}
        {stage === 'sec' && time !== null && assigned && (
          <button type="button" onClick={() => setStage('bilgi')} className="mt-6 w-full h-12 text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: C.komur, color: '#fff', borderRadius: 3, outlineColor: C.bakir }}>
            Bilgilerinizi girin
          </button>
        )}
        {stage === 'sec' && time !== null && !assigned && (
          <p className="mt-6 text-[13px]" style={{ color: C.soluk }}>Krokiden bir masa seçin ya da seçimi restorana bırakın.</p>
        )}
      </aside>
    </div>
  );
}

function Legend() {
  const item = (fill: string, stroke: string, label: string, strike = false) => (
    <span className="inline-flex items-center gap-2">
      <svg width="16" height="16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="2" fill={fill} stroke={stroke} strokeWidth="1.5" />{strike && <line x1="3" y1="13" x2="13" y2="3" stroke={C.kenar} strokeWidth="1.5" />}</svg>
      {label}
    </span>
  );
  return (
    <div className="mt-1 flex flex-wrap gap-x-5 gap-y-2 text-[12px]" style={{ color: C.soluk }}>
      {item('#fff', C.komur, 'Boş')}
      {item(C.bakir, C.bakir, 'Seçtiğiniz masa')}
      {item(C.kenarSoft, C.komur, 'Bu saatte dolu', true)}
      {item('#fff', C.kenar, 'Kişi sayınıza uygun değil')}
    </div>
  );
}

function GuestForm({ table, party, date, time, onBack, onSubmit }: {
  table: Table; party: number; date: string; time: number; onBack: () => void;
  onSubmit: (info: { guest: string; phone: string; occasion?: string; note?: string }) => void;
}) {
  const [f, setF] = useState({ guest: '', phone: '', occasion: '', note: '' });
  const [err, setErr] = useState<{ guest?: string; phone?: string }>({});
  const input = (bad?: boolean) => ({ border: `1px solid ${bad ? C.hata : C.kenar}`, borderRadius: 3, color: C.komur, background: '#fff', outlineColor: C.bakir });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof err = {};
    if (f.guest.trim().split(/\s+/).length < 2) next.guest = 'Ad ve soyadınızı birlikte yazın.';
    if (!/^0?5\d{9}$/.test(f.phone.replace(/\D/g, ''))) next.phone = 'Cep telefonunuzu 05 ile başlayarak yazın, örneğin 0555 123 45 67.';
    setErr(next);
    if (Object.keys(next).length) return;
    onSubmit({ guest: f.guest.trim(), phone: f.phone.trim(), occasion: f.occasion || undefined, note: f.note.trim() || undefined });
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-xl">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[13px] mb-5 focus-visible:outline-2" style={{ color: C.komur, outlineColor: C.bakir }}>
        <ChevronLeft size={15} /> Saati ve masayı değiştir
      </button>
      <h2 className="text-[30px] leading-tight" style={{ fontFamily: DISPLAY, fontWeight: 500, color: C.komur }}>Son bir adım</h2>
      <p className="text-[13px] mt-1.5 mb-7" style={{ color: C.soluk }}>
        {fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}, saat {fmtTime(time)}, {party} kişi, masa {table.label}
      </p>
      <div className="space-y-5">
        <label className="block">
          <span className="block text-[13px] font-semibold mb-1.5" style={{ color: C.komur }}>Ad soyad</span>
          <input value={f.guest} onChange={e => setF({ ...f, guest: e.target.value })} autoComplete="name" aria-invalid={!!err.guest} className="w-full h-12 px-4 text-[15px] focus-visible:outline-2" style={input(!!err.guest)} />
          {err.guest && <span className="block text-[12px] mt-1.5" style={{ color: C.hata }}>{err.guest}</span>}
        </label>
        <label className="block">
          <span className="block text-[13px] font-semibold mb-1.5" style={{ color: C.komur }}>Cep telefonu</span>
          <input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="0555 123 45 67" aria-invalid={!!err.phone} className="w-full h-12 px-4 text-[15px] focus-visible:outline-2" style={input(!!err.phone)} />
          <span className="block text-[12px] mt-1.5" style={{ color: err.phone ? C.hata : C.soluk }}>{err.phone ?? 'Rezervasyon günü öğlen hatırlatma mesajı göndeririz.'}</span>
        </label>
        <fieldset>
          <legend className="text-[13px] font-semibold mb-2" style={{ color: C.komur }}>Özel bir gün mü? <span style={{ color: C.soluk, fontWeight: 400 }}>(isteğe bağlı)</span></legend>
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map(o => (
              <button key={o} type="button" aria-pressed={f.occasion === o} onClick={() => setF({ ...f, occasion: f.occasion === o ? '' : o })} className="h-10 px-4 text-[13px] focus-visible:outline-2" style={{ outlineColor: C.bakir, borderRadius: 999, border: `1px solid ${f.occasion === o ? C.bakir : C.kenar}`, background: f.occasion === o ? C.bakirSoft : '#fff', color: C.komur }}>
                {o}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="block text-[13px] font-semibold mb-1.5" style={{ color: C.komur }}>Alerji ya da notunuz <span style={{ color: C.soluk, fontWeight: 400 }}>(isteğe bağlı)</span></span>
          <textarea value={f.note} onChange={e => setF({ ...f, note: e.target.value })} rows={3} placeholder="Örneğin fıstık alerjim var, bebek sandalyesi rica ediyoruz." className="w-full px-4 py-3 text-[15px] resize-none focus-visible:outline-2" style={input()} />
        </label>
        <p className="text-[12px]" style={{ color: C.soluk }}>Demo: bilgileriniz yalnızca bu tarayıcıda saklanır. Gerçek ad ve numara yazmanız gerekmez.</p>
        <button type="submit" className="w-full sm:w-auto h-12 px-8 text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: C.komur, color: '#fff', borderRadius: 3, outlineColor: C.bakir }}>
          Rezervasyonu tamamla
        </button>
      </div>
    </form>
  );
}

function Confirmation({ booking, onNew, onOpenPanel }: { booking: RBooking; onNew: () => void; onOpenPanel: () => void }) {
  const table = tableOf(booking.tableId);
  return (
    <div className="px-5 sm:px-10 py-14 sm:py-20 text-center">
      <p className="text-[13px] inline-flex items-center gap-1.5 font-semibold" style={{ color: C.yesil }}>
        <Check size={15} strokeWidth={2.6} /> Rezervasyonunuz alındı
      </p>
      <h2 className="mt-4 text-[34px] sm:text-[44px] leading-[1.1] max-w-2xl mx-auto" style={{ fontFamily: DISPLAY, fontWeight: 500, color: C.komur }}>
        {fmtDate(booking.date, { day: 'numeric', month: 'long', weekday: 'long' })}, saat {fmtTime(booking.time)}
      </h2>
      <p className="mt-3 text-[15px]" style={{ color: C.soluk }}>
        {booking.party} kişi, masa {table.label}. {booking.occasion ? `${booking.occasion} notunuzu mutfağa ilettik (demo).` : 'Sizi ağırlamak için sabırsızlanıyoruz.'}
      </p>
      <div className="mt-8 inline-flex flex-col items-center px-8 py-5" style={{ border: `1px solid ${C.kenar}`, borderRadius: 3, background: '#fff' }}>
        <span className="text-[12px]" style={{ color: C.soluk }}>Rezervasyon kodu</span>
        <span className="text-[26px] tracking-wide mt-1" style={{ fontFamily: DISPLAY, fontWeight: 600, color: C.bakir }}>{booking.code}</span>
      </div>
      <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
        <button type="button" onClick={onOpenPanel} className="h-12 px-6 text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: C.komur, color: '#fff', borderRadius: 3, outlineColor: C.bakir }}>
          Restoran panelinde görün
        </button>
        <button type="button" onClick={onNew} className="h-12 px-6 text-[14px] font-semibold focus-visible:outline-2" style={{ border: `1px solid ${C.kenar}`, color: C.komur, borderRadius: 3, outlineColor: C.bakir }}>
          Yeni rezervasyon
        </button>
      </div>
    </div>
  );
}

/* ── restoran paneli: akşam servisi ── */

function ServicePanel({ state, setState, todayKey }: {
  state: RState; setState: (fn: (s: RState) => RState) => void; todayKey: string;
}) {
  const [date, setDate] = useState(() => { let k = todayKey; while (isClosed(k)) k = addDays(k, 1); return k; });
  const [at, setAt] = useState(() => {
    const n = new Date(); const m = n.getHours() * 60 + n.getMinutes();
    return m >= FIRST_SEATING && m <= LAST_SEATING ? Math.floor(m / STEP) * STEP : 20 * 60;
  });
  const [selected, setSelected] = useState<string | null>(null);

  const day = state.bookings.filter(b => b.date === date && b.status !== 'iptal').sort((a, b) => a.time - b.time);
  const covers = day.filter(b => b.status !== 'gelmedi').reduce((s, b) => s + b.party, 0);
  const seated = day.filter(b => b.status === 'oturdu');
  const noShow = day.filter(b => b.status === 'gelmedi').length;
  const busyNow = TABLES.filter(t => occupantAt(state, t.id, date, at)).length;

  const setStatus = (id: string, status: Status) => setState(s => ({ bookings: s.bookings.map(b => (b.id === id ? { ...b, status } : b)) }));
  const sel = state.bookings.find(b => b.id === selected) ?? null;

  return (
    <div className="px-4 sm:px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h2 className="text-[26px]" style={{ fontFamily: DISPLAY, fontWeight: 500, color: C.komur }}>
          {fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })} akşamı
        </h2>
        <div className="flex items-center gap-1.5">
          <button type="button" aria-label="Önceki gün" onClick={() => { setDate(addDays(date, -1)); setSelected(null); }} className="w-10 h-10 flex items-center justify-center focus-visible:outline-2" style={{ border: `1px solid ${C.kenar}`, borderRadius: 3, color: C.komur, outlineColor: C.bakir }}><ChevronLeft size={16} /></button>
          <button type="button" onClick={() => { setDate(todayKey); setSelected(null); }} className="h-10 px-4 text-[13px] font-semibold focus-visible:outline-2" style={{ border: `1px solid ${C.kenar}`, borderRadius: 3, color: C.komur, outlineColor: C.bakir }}>Bugün</button>
          <button type="button" aria-label="Sonraki gün" onClick={() => { setDate(addDays(date, 1)); setSelected(null); }} className="w-10 h-10 flex items-center justify-center focus-visible:outline-2" style={{ border: `1px solid ${C.kenar}`, borderRadius: 3, color: C.komur, outlineColor: C.bakir }}><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden mb-7" style={{ background: C.kenar, border: `1px solid ${C.kenar}`, borderRadius: 3 }}>
        {[
          ['Rezervasyon', String(day.length)],
          ['Beklenen misafir', String(covers)],
          ['Şu an masada', `${seated.length} masa`],
          ['Gelmeyen', String(noShow)],
        ].map(([k, v]) => (
          <div key={k} className="px-5 py-4" style={{ background: '#fff' }}>
            <p className="text-[12px]" style={{ color: C.soluk }}>{k}</p>
            <p className="text-[28px] tabular-nums leading-tight mt-1" style={{ fontFamily: DISPLAY, fontWeight: 600, color: C.komur }}>{v}</p>
          </div>
        ))}
      </div>

      {isClosed(date) ? (
        <p className="p-10 text-center text-[14px]" style={{ border: `1px solid ${C.kenar}`, borderRadius: 3, color: C.soluk }}>Restoran pazartesi günleri kapalı.</p>
      ) : (
        <div className="grid xl:grid-cols-[1.35fr_1fr] gap-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <label htmlFor="saat-kaydirici" className="text-[14px]" style={{ color: C.komur }}>
                Saat <span className="text-[20px] ml-1 tabular-nums" style={{ fontFamily: DISPLAY, fontWeight: 600 }}>{fmtTime(at)}</span>
                <span className="ml-2 text-[12px]" style={{ color: C.soluk }}>{busyNow} / {TABLES.length} masa dolu</span>
              </label>
            </div>
            <input
              id="saat-kaydirici"
              type="range"
              min={FIRST_SEATING}
              max={LAST_SEATING + 60}
              step={STEP}
              value={at}
              onChange={e => setAt(Number(e.target.value))}
              className="w-full mb-4"
              style={{ accentColor: C.bakir }}
            />
            <FloorPlan
              caption="Kaydırıcıyla saati değiştirin; masalar o saatteki durumu gösterir. Dolu masaya dokunarak rezervasyonu açın."
              stateOf={t => {
                const o = occupantAt(state, t.id, date, at);
                if (o && o.id === selected) return 'secili';
                return o ? 'dolu' : 'uygun';
              }}
              labelOf={t => {
                const o = occupantAt(state, t.id, date, at);
                return o ? `${o.guest.split(' ')[0]}, ${o.party}` : null;
              }}
              onSelect={t => { const o = occupantAt(state, t.id, date, at); if (o) setSelected(o.id); }}
            />
          </div>

          <div>
            {sel && (
              <div className="mb-6 p-5" style={{ border: `1px solid ${C.komur}`, borderRadius: 3, background: '#fff' }}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[20px]" style={{ fontFamily: DISPLAY, fontWeight: 600, color: C.komur }}>{sel.guest}</p>
                    <p className="text-[12px] mt-0.5" style={{ color: C.soluk }}>{sel.code}, {sel.phone}</p>
                  </div>
                  <button type="button" aria-label="Detayı kapat" onClick={() => setSelected(null)} className="w-9 h-9 flex items-center justify-center focus-visible:outline-2" style={{ color: C.soluk, outlineColor: C.bakir }}><X size={16} /></button>
                </div>
                <p className="mt-3 text-[14px]" style={{ color: C.komur }}>
                  {fmtTime(sel.time)}–{fmtTime(sel.time + duration(sel.party))}, {sel.party} kişi, masa {tableOf(sel.tableId).label}
                </p>
                {sel.occasion && <p className="mt-2 text-[13px] font-semibold" style={{ color: C.bakir }}>{sel.occasion}</p>}
                {sel.note && <p className="mt-2 text-[13px] px-3 py-2" style={{ background: C.kenarSoft, borderRadius: 3, color: C.komur }}>{sel.note}</p>}
                <StatusActions booking={sel} onStatus={(id, s) => { setStatus(id, s); if (s === 'iptal') setSelected(null); }} />
              </div>
            )}

            <p className="text-[20px] mb-3" style={{ fontFamily: DISPLAY, fontWeight: 500, color: C.komur }}>Rezervasyonlar</p>
            {day.length === 0 ? (
              <p className="text-[14px]" style={{ color: C.soluk }}>Bu akşam için rezervasyon yok. Misafir tarafından yeni bir rezervasyon yapın.</p>
            ) : (
              <ol style={{ borderTop: `1px solid ${C.kenar}` }}>
                {day.map(b => (
                  <li key={b.id} className="grid grid-cols-[52px_1fr_auto] items-center gap-3 py-3" style={{ borderBottom: `1px solid ${C.kenar}`, opacity: b.status === 'kalkti' || b.status === 'gelmedi' ? 0.55 : 1 }}>
                    <span className="text-[16px] tabular-nums" style={{ fontFamily: DISPLAY, fontWeight: 600, color: C.komur }}>{fmtTime(b.time)}</span>
                    <button type="button" onClick={() => { setSelected(b.id); setAt(b.time); }} className="text-left min-w-0 focus-visible:outline-2" style={{ outlineColor: C.bakir }}>
                      <span className="block text-[14px] font-semibold truncate" style={{ color: C.komur }}>{b.guest}{b.occasion ? <span className="font-normal" style={{ color: C.bakir }}>, {b.occasion.toLocaleLowerCase('tr-TR')}</span> : null}</span>
                      <span className="block text-[12px]" style={{ color: C.soluk }}>{b.party} kişi, masa {tableOf(b.tableId).label}</span>
                    </button>
                    <StatusChip booking={b} onStatus={setStatus} />
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusChip({ booking: b, onStatus }: { booking: RBooking; onStatus: (id: string, s: Status) => void }) {
  if (b.status === 'bekleniyor') {
    return (
      <button type="button" onClick={() => onStatus(b.id, 'oturdu')} className="h-9 px-3.5 text-[12px] font-semibold focus-visible:outline-2" style={{ background: C.komur, color: '#fff', borderRadius: 3, outlineColor: C.bakir }}>
        Masaya al
      </button>
    );
  }
  if (b.status === 'oturdu') {
    return (
      <button type="button" onClick={() => onStatus(b.id, 'kalkti')} className="h-9 px-3.5 text-[12px] font-semibold focus-visible:outline-2" style={{ background: C.yesilSoft, color: C.yesil, borderRadius: 3, outlineColor: C.bakir }}>
        Masayı boşalt
      </button>
    );
  }
  return <span className="text-[12px] font-semibold px-2" style={{ color: b.status === 'gelmedi' ? C.hata : C.soluk }}>{STATUS_LABEL[b.status]}</span>;
}

function StatusActions({ booking: b, onStatus }: { booking: RBooking; onStatus: (id: string, s: Status) => void }) {
  const base = 'h-10 px-4 text-[13px] font-semibold focus-visible:outline-2';
  return (
    <div className="mt-4">
      <p className="text-[12px] mb-2" style={{ color: C.soluk }}>Durum: <span className="font-semibold" style={{ color: C.komur }}>{STATUS_LABEL[b.status]}</span></p>
      <div className="flex flex-wrap gap-2">
        {b.status === 'bekleniyor' && <>
          <button type="button" onClick={() => onStatus(b.id, 'oturdu')} className={base} style={{ background: C.komur, color: '#fff', borderRadius: 3, outlineColor: C.bakir }}>Masaya al</button>
          <button type="button" onClick={() => onStatus(b.id, 'gelmedi')} className={base} style={{ border: `1px solid ${C.kenar}`, color: C.komur, borderRadius: 3, outlineColor: C.bakir }}>Gelmedi</button>
          <button type="button" onClick={() => onStatus(b.id, 'iptal')} className={base} style={{ border: `1px solid ${C.kenar}`, color: C.hata, borderRadius: 3, outlineColor: C.bakir }}>İptal et</button>
        </>}
        {b.status === 'oturdu' && <button type="button" onClick={() => onStatus(b.id, 'kalkti')} className={base} style={{ background: C.yesil, color: '#fff', borderRadius: 3, outlineColor: C.bakir }}>Masayı boşalt</button>}
        {(b.status === 'kalkti' || b.status === 'gelmedi') && <button type="button" onClick={() => onStatus(b.id, 'bekleniyor')} className={base} style={{ border: `1px solid ${C.kenar}`, color: C.komur, borderRadius: 3, outlineColor: C.bakir }}>Geri al</button>}
      </div>
    </div>
  );
}
