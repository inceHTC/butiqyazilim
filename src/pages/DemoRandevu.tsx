import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Check, ChevronLeft, ChevronRight, Clock, Info, Lock, RotateCcw, Scissors, User, X,
} from 'lucide-react';
import { useSEO } from '../hooks/useSEO';

/* ──────────────────────────────────────────────────────────────
   Demo randevu sistemi — hayali bir kuaför salonu.
   Tüm veriler ziyaretçinin tarayıcısında (localStorage) tutulur.
   ────────────────────────────────────────────────────────────── */

type Status = 'bekliyor' | 'onaylandi' | 'iptal';

interface Service { id: string; name: string; duration: number; price: number }
interface Staff { id: string; name: string; title: string; serviceIds: string[]; color: string }
interface Booking {
  id: string; serviceId: string; staffId: string; date: string; start: number;
  customer: string; phone: string; note?: string; status: Status; createdAt: number;
}
interface Block { id: string; staffId: string; date: string; start: number; end: number; reason: string }
interface DemoState { bookings: Booking[]; blocks: Block[]; autoConfirm: boolean }

const SALON = 'Mira Kuaför & Güzellik';
const STORAGE_KEY = 'butiq-demo-randevu-v1';

const SERVICES: Service[] = [
  { id: 'kadin-kesim', name: 'Saç Kesimi (Kadın)', duration: 45, price: 600 },
  { id: 'erkek-kesim', name: 'Saç Kesimi (Erkek)', duration: 30, price: 350 },
  { id: 'fon', name: 'Fön', duration: 30, price: 300 },
  { id: 'boya', name: 'Saç Boyama', duration: 120, price: 1800 },
  { id: 'manikur', name: 'Manikür', duration: 45, price: 450 },
  { id: 'cilt', name: 'Cilt Bakımı', duration: 60, price: 900 },
];

const STAFF: Staff[] = [
  { id: 'selin', name: 'Selin', title: 'Saç Tasarım Uzmanı', serviceIds: ['kadin-kesim', 'fon', 'boya'], color: '#E8A33D' },
  { id: 'burak', name: 'Burak', title: 'Kuaför', serviceIds: ['erkek-kesim', 'kadin-kesim', 'fon'], color: '#5B8DEF' },
  { id: 'ece', name: 'Ece', title: 'Güzellik Uzmanı', serviceIds: ['manikur', 'cilt'], color: '#D96C9A' },
];

const OPEN = 10 * 60;
const CLOSE = 20 * 60;
const BREAK: [number, number] = [13 * 60, 14 * 60];
const STEP = 15;
const CLOSED_DAY = 0; // Pazar

/* ── yardımcılar ── */

const pad = (n: number) => String(n).padStart(2, '0');
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fmtTime = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const fmtPrice = (n: number) => `${new Intl.NumberFormat('tr-TR').format(n)} ₺`;
const fmtDay = (k: string, opts: Intl.DateTimeFormatOptions) => fromKey(k).toLocaleDateString('tr-TR', opts);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const svc = (id: string) => SERVICES.find(s => s.id === id)!;
const staffOf = (id: string) => STAFF.find(s => s.id === id)!;
const isClosed = (k: string) => fromKey(k).getDay() === CLOSED_DAY;
const overlaps = (a: number, b: number, c: number, d: number) => a < d && c < b;

/** Bugünden itibaren açık olan n. günü verir (Pazar atlanır). */
function nthOpenDay(today: Date, n: number) {
  let d = new Date(today); let count = -1;
  for (;;) { if (d.getDay() !== CLOSED_DAY) count++; if (count === n) return toKey(d); d = addDays(d, 1); }
}

/** Demo açıldığında panel boş görünmesin diye örnek randevular. */
function seed(today: Date): DemoState {
  const rows: [number, string, string, string, string, Status][] = [
    [0, 'selin', 'kadin-kesim', '10:30', 'Ayşe K.', 'onaylandi'],
    [0, 'selin', 'boya', '14:00', 'Zeynep A.', 'onaylandi'],
    [0, 'burak', 'erkek-kesim', '11:00', 'Mehmet Y.', 'onaylandi'],
    [0, 'burak', 'fon', '16:30', 'Elif S.', 'bekliyor'],
    [0, 'ece', 'manikur', '12:00', 'Deniz T.', 'onaylandi'],
    [0, 'ece', 'cilt', '17:00', 'Merve B.', 'bekliyor'],
    [1, 'selin', 'fon', '10:00', 'Gizem O.', 'onaylandi'],
    [1, 'burak', 'kadin-kesim', '15:15', 'Ceren D.', 'onaylandi'],
    [1, 'ece', 'cilt', '11:00', 'Seda Ç.', 'onaylandi'],
    [2, 'selin', 'boya', '10:30', 'Büşra E.', 'onaylandi'],
    [2, 'burak', 'erkek-kesim', '18:00', 'Can P.', 'bekliyor'],
    [3, 'ece', 'manikur', '14:30', 'İrem G.', 'onaylandi'],
  ];
  const bookings: Booking[] = rows.map(([n, staffId, serviceId, t, customer, status], i) => {
    const [h, m] = t.split(':').map(Number);
    return { id: `seed${i}`, serviceId, staffId, date: nthOpenDay(today, n), start: h * 60 + m, customer, phone: '0555 000 00 00', status, createdAt: 0 };
  });
  return { bookings, blocks: [{ id: 'seedb', staffId: 'burak', date: nthOpenDay(today, 0), start: 18 * 60, end: 19 * 60, reason: 'Eğitim' }], autoConfirm: false };
}

function loadState(): DemoState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && Array.isArray(parsed.bookings) && Array.isArray(parsed.blocks)) return parsed;
  } catch { /* bozuk ya da erişilemeyen depolama */ }
  return null;
}

function busy(state: DemoState, staffId: string, date: string): [number, number][] {
  const list: [number, number][] = [BREAK];
  state.bookings.forEach(b => {
    if (b.staffId === staffId && b.date === date && b.status !== 'iptal') list.push([b.start, b.start + svc(b.serviceId).duration]);
  });
  state.blocks.forEach(b => { if (b.staffId === staffId && b.date === date) list.push([b.start, b.end]); });
  return list;
}

/** Bir uzman için verilen gündeki boş başlangıç saatleri. */
function freeSlots(state: DemoState, serviceId: string, staffId: string, date: string, now: Date): number[] {
  if (isClosed(date)) return [];
  const dur = svc(serviceId).duration;
  const taken = busy(state, staffId, date);
  const minStart = date === toKey(now) ? now.getHours() * 60 + now.getMinutes() + 30 : -1;
  const out: number[] = [];
  for (let t = OPEN; t + dur <= CLOSE; t += STEP) {
    if (t < minStart) continue;
    if (!taken.some(([a, b]) => overlaps(t, t + dur, a, b))) out.push(t);
  }
  return out;
}

/* ── sayfa ── */

export default function DemoRandevu() {
  useSEO({
    title: 'Randevu Sistemi Demo — Özel Yazılım Örneği',
    description: 'Kuaför ve güzellik salonları için örnek online randevu sistemi: hizmet ve uzman seçimi, uygun saat hesaplama, işletme paneli, onay ve saat kapatma. Butiq Yazılım özel yazılım demosu.',
    path: '/demo/randevu',
  });

  const [now, setNow] = useState(() => new Date());
  const today = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()), [now]);
  // Kayıtlı demo verisi ilk render'da okunur (sunucuda ön render sırasında örnek veri kullanılır).
  const [state, setState] = useState<DemoState>(() => loadState() ?? seed(today));
  const [tab, setTab] = useState<'musteri' | 'panel'>('musteri');

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* depolama kapalıysa yok say */ }
  }, [state]);

  const reset = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* yok say */ }
    setState(seed(today));
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Başlık */}
      <div className="bg-background border-b border-border pt-28 pb-12 px-6">
        <div className="max-w-7xl mx-auto">
          <Link to="/hizmet/ozel-yazilim" className="inline-flex items-center gap-2 text-[12px] font-mono text-secondary hover:text-primary transition-colors mb-8">
            <ArrowLeft size={13} /> Özel Yazılım Geliştirme
          </Link>
          <div className="section-label mb-5">Canlı demo</div>
          <h1 className="font-bold text-primary leading-[1.02]" style={{ fontSize: 'clamp(2.2rem, 5.5vw, 4.5rem)', letterSpacing: '-0.04em' }}>
            Online randevu sistemi
          </h1>
          <p className="text-secondary text-[15px] leading-relaxed mt-5 max-w-2xl">
            Hayali bir kuaför salonu için hazırladığımız örnek sistem. Müşteri olarak randevu alın, ardından
            işletme panelinde randevuyu onaylayın, saat kapatın, günün doluluğunu görün.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-[12px] text-secondary">
            <Info size={13} style={{ color: 'var(--color-highlight)' }} />
            Demo verileri yalnızca sizin tarayıcınızda saklanır; hiçbir yere gönderilmez.
          </p>
        </div>
      </div>

      {/* Uygulama */}
      <section style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-14">
          <div className="border bg-white overflow-hidden" style={{ borderColor: 'var(--color-light-border)', borderRadius: '14px' }}>
            {/* Uygulama üst çubuğu */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b" style={{ borderColor: 'var(--color-light-border)' }}>
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 flex items-center justify-center" style={{ background: 'var(--color-light-text)', color: 'var(--color-highlight)', borderRadius: '8px' }}>
                  <Scissors size={16} />
                </span>
                <div>
                  <p className="text-[15px] font-bold" style={{ color: 'var(--color-light-text)' }}>{SALON}</p>
                  <p className="text-[11px]" style={{ color: 'var(--color-light-secondary)' }}>Pzt–Cmt 10:00–20:00 · Pazar kapalı</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex p-1" style={{ background: 'var(--color-light-alt)', borderRadius: '8px' }}>
                  {([['musteri', 'Randevu al'], ['panel', 'İşletme paneli']] as const).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      className="h-9 px-3 sm:px-4 text-[13px] font-semibold transition-colors"
                      style={{
                        borderRadius: '6px',
                        background: tab === id ? '#fff' : 'transparent',
                        color: tab === id ? 'var(--color-light-text)' : 'var(--color-light-secondary)',
                        boxShadow: tab === id ? '0 1px 2px rgba(0,0,0,.08)' : 'none',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={reset}
                  title="Demoyu sıfırla"
                  aria-label="Demoyu sıfırla"
                  className="h-11 w-11 flex items-center justify-center border transition-colors hover:bg-[var(--color-light-alt)]"
                  style={{ borderColor: 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-secondary)' }}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </div>

            {tab === 'musteri'
              ? <BookingFlow state={state} setState={setState} now={now} today={today} onOpenPanel={() => setTab('panel')} />
              : <AdminPanel state={state} setState={setState} today={today} />}
          </div>

          <div className="mt-10 grid md:grid-cols-3 gap-4">
            {[
              ['Gerçek saat hesabı', 'Uygun saatler; çalışma saatleri, öğle arası, hizmet süresi ve mevcut randevulara göre anlık hesaplanır.'],
              ['İşletmeye göre uyarlanır', 'Hizmetler, uzmanlar, çalışma saatleri, onay kuralları ve bildirimler işletmenizin işleyişine göre kurgulanır.'],
              ['Gerçek projede', 'Veriler güvenli bir veritabanında tutulur; SMS/e-posta hatırlatma ve online ödeme eklenebilir.'],
            ].map(([t, d]) => (
              <div key={t} className="p-6 border bg-white" style={{ borderColor: 'var(--color-light-border)', borderRadius: '14px' }}>
                <p className="text-[15px] font-bold mb-2" style={{ color: 'var(--color-light-text)' }}>{t}</p>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>{d}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 sm:p-8" style={{ background: 'var(--color-light-text)', borderRadius: '14px' }}>
            <div>
              <p className="text-[18px] font-bold text-primary">İşletmeniz için benzer bir sistem mi istiyorsunuz?</p>
              <p className="text-[14px] text-secondary mt-1">İhtiyaçlarınızı dinleyelim, kapsamı ve teklifi birlikte netleştirelim.</p>
            </div>
            <Link
              to="/iletisim"
              className="h-12 px-6 inline-flex items-center gap-2 text-[14px] font-semibold shrink-0"
              style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: '2px' }}
            >
              Teklif alın
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ── Müşteri: randevu alma akışı ── */

const STEPS = ['Hizmet', 'Uzman', 'Tarih & saat', 'Bilgiler'];

function BookingFlow({ state, setState, now, today, onOpenPanel }: {
  state: DemoState; setState: (fn: (s: DemoState) => DemoState) => void; now: Date; today: Date; onOpenPanel: () => void;
}) {
  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [staffId, setStaffId] = useState<string | 'any' | null>(null);
  const [date, setDate] = useState(() => nthOpenDay(today, 0));
  const [time, setTime] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', note: '' });
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [done, setDone] = useState<Booking | null>(null);

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => toKey(addDays(today, i))), [today]);
  const eligible = useMemo(() => (serviceId ? STAFF.filter(s => s.serviceIds.includes(serviceId)) : []), [serviceId]);

  const slots = useMemo(() => {
    if (!serviceId || !staffId) return [];
    const pool = staffId === 'any' ? eligible.map(s => s.id) : [staffId];
    const set = new Set<number>();
    pool.forEach(id => freeSlots(state, serviceId, id, date, now).forEach(t => set.add(t)));
    return [...set].sort((a, b) => a - b);
  }, [state, serviceId, staffId, date, now, eligible]);

  const restart = () => {
    setStep(0); setServiceId(null); setStaffId(null); setTime(null);
    setForm({ name: '', phone: '', note: '' }); setErrors({}); setDone(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (form.name.trim().length < 2) errs.name = 'Lütfen adınızı ve soyadınızı yazın.';
    const digits = form.phone.replace(/\D/g, '');
    if (!/^0?5\d{9}$/.test(digits)) errs.phone = 'Geçerli bir cep telefonu yazın (örn. 0555 123 45 67).';
    setErrors(errs);
    if (Object.keys(errs).length || !serviceId || !staffId || time === null) return;

    const assigned = staffId === 'any'
      ? eligible.find(s => freeSlots(state, serviceId, s.id, date, now).includes(time))?.id
      : staffId;
    if (!assigned || !freeSlots(state, serviceId, assigned, date, now).includes(time)) {
      setTime(null); setStep(2); return; // bu arada dolmuş
    }
    const booking: Booking = {
      id: uid(), serviceId, staffId: assigned, date, start: time,
      customer: form.name.trim(), phone: form.phone.trim(), note: form.note.trim() || undefined,
      status: state.autoConfirm ? 'onaylandi' : 'bekliyor', createdAt: Date.now(),
    };
    setState(s => ({ ...s, bookings: [...s.bookings, booking] }));
    setDone(booking);
  };

  if (done) {
    const s = svc(done.serviceId);
    return (
      <div className="px-5 sm:px-10 py-14 text-center max-w-lg mx-auto">
        <span className="mx-auto mb-6 w-14 h-14 flex items-center justify-center rounded-full" style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)' }}>
          <Check size={26} strokeWidth={2.6} />
        </span>
        <h2 className="text-[24px] font-bold mb-2" style={{ color: 'var(--color-light-text)' }}>
          {done.status === 'onaylandi' ? 'Randevunuz onaylandı' : 'Randevu talebiniz alındı'}
        </h2>
        <p className="text-[14px] leading-relaxed mb-8" style={{ color: 'var(--color-light-secondary)' }}>
          {done.status === 'onaylandi'
            ? 'Randevu saatinizden önce size hatırlatma mesajı gönderilir (demo).'
            : 'Salon randevunuzu onayladığında size SMS ile bilgi verilir (demo).'}
        </p>
        <div className="text-left border divide-y mb-8" style={{ borderColor: 'var(--color-light-border)', borderRadius: '10px' }}>
          {[
            ['Hizmet', `${s.name} · ${s.duration} dk`],
            ['Uzman', staffOf(done.staffId).name],
            ['Tarih', fmtDay(done.date, { weekday: 'long', day: 'numeric', month: 'long' })],
            ['Saat', `${fmtTime(done.start)} – ${fmtTime(done.start + s.duration)}`],
            ['Ücret', fmtPrice(s.price)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-3 text-[14px]" style={{ borderColor: 'var(--color-light-border)' }}>
              <span style={{ color: 'var(--color-light-secondary)' }}>{k}</span>
              <span className="font-semibold text-right" style={{ color: 'var(--color-light-text)' }}>{v}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button type="button" onClick={onOpenPanel} className="h-11 px-5 text-[13px] font-semibold" style={{ background: 'var(--color-light-text)', color: 'var(--color-highlight)', borderRadius: '8px' }}>
            İşletme panelinde görün
          </button>
          <button type="button" onClick={restart} className="h-11 px-5 text-[13px] font-semibold border" style={{ borderColor: 'var(--color-light-border)', color: 'var(--color-light-text)', borderRadius: '8px' }}>
            Yeni randevu
          </button>
        </div>
      </div>
    );
  }

  const chosen = serviceId ? svc(serviceId) : null;
  const groups: [string, number[]][] = [
    ['Sabah', slots.filter(t => t < 12 * 60)],
    ['Öğleden sonra', slots.filter(t => t >= 12 * 60 && t < 17 * 60)],
    ['Akşam', slots.filter(t => t >= 17 * 60)],
  ];

  return (
    <div className="grid lg:grid-cols-[1fr_300px]">
      <div className="px-4 sm:px-8 py-7 min-w-0">
        {/* Adımlar */}
        <ol className="flex items-center gap-2 mb-8 overflow-x-auto">
          {STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={i > step}
                onClick={() => setStep(i)}
                className="flex items-center gap-2 text-[12px] font-semibold disabled:cursor-default"
                style={{ color: i <= step ? 'var(--color-light-text)' : 'var(--color-light-secondary)' }}
              >
                <span
                  className="w-6 h-6 flex items-center justify-center rounded-full text-[11px]"
                  style={{
                    background: i < step ? 'var(--color-light-text)' : i === step ? 'var(--color-highlight)' : 'var(--color-light-alt)',
                    color: i < step ? 'var(--color-highlight)' : 'var(--color-light-text)',
                  }}
                >
                  {i < step ? <Check size={12} strokeWidth={3} /> : i + 1}
                </span>
                {label}
              </button>
              {i < STEPS.length - 1 && <span className="w-6 h-px" style={{ background: 'var(--color-light-border)' }} />}
            </li>
          ))}
        </ol>

        {step === 0 && (
          <div>
            <h2 className="text-[20px] font-bold mb-5" style={{ color: 'var(--color-light-text)' }}>Hangi hizmeti almak istersiniz?</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {SERVICES.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => { setServiceId(s.id); setStaffId(null); setTime(null); setStep(1); }}
                  className="text-left p-4 border transition-colors hover:border-[var(--color-light-text)]"
                  style={{ borderColor: serviceId === s.id ? 'var(--color-light-text)' : 'var(--color-light-border)', borderRadius: '10px' }}
                >
                  <p className="text-[15px] font-semibold" style={{ color: 'var(--color-light-text)' }}>{s.name}</p>
                  <p className="mt-1.5 flex items-center gap-3 text-[13px]" style={{ color: 'var(--color-light-secondary)' }}>
                    <span className="inline-flex items-center gap-1"><Clock size={12} /> {s.duration} dk</span>
                    <span className="font-semibold" style={{ color: 'var(--color-light-text)' }}>{fmtPrice(s.price)}</span>
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && chosen && (
          <div>
            <h2 className="text-[20px] font-bold mb-5" style={{ color: 'var(--color-light-text)' }}>Uzmanınızı seçin</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {[{ id: 'any' as const, name: 'Fark etmez', title: 'İlk uygun uzman atanır', color: 'var(--color-light-text)' }, ...eligible].map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { setStaffId(p.id); setTime(null); setStep(2); }}
                  className="flex items-center gap-3 text-left p-4 border transition-colors hover:border-[var(--color-light-text)]"
                  style={{ borderColor: staffId === p.id ? 'var(--color-light-text)' : 'var(--color-light-border)', borderRadius: '10px' }}
                >
                  <span className="w-10 h-10 shrink-0 flex items-center justify-center rounded-full text-white text-[14px] font-bold" style={{ background: p.color }}>
                    {p.id === 'any' ? <User size={16} /> : p.name[0]}
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold" style={{ color: 'var(--color-light-text)' }}>{p.name}</span>
                    <span className="block text-[12px]" style={{ color: 'var(--color-light-secondary)' }}>{p.title}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && chosen && staffId && (
          <div>
            <h2 className="text-[20px] font-bold mb-5" style={{ color: 'var(--color-light-text)' }}>Tarih ve saat seçin</h2>
            <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
              {days.map(k => {
                const closed = isClosed(k);
                const active = k === date;
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={closed}
                    onClick={() => { setDate(k); setTime(null); }}
                    className="shrink-0 w-[62px] py-2.5 border text-center disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{
                      borderRadius: '10px',
                      borderColor: active ? 'var(--color-light-text)' : 'var(--color-light-border)',
                      background: active ? 'var(--color-light-text)' : '#fff',
                      color: active ? '#fff' : 'var(--color-light-text)',
                    }}
                  >
                    <span className="block text-[11px] opacity-70">{k === toKey(today) ? 'Bugün' : fmtDay(k, { weekday: 'short' })}</span>
                    <span className="block text-[18px] font-bold leading-tight">{fromKey(k).getDate()}</span>
                    <span className="block text-[10px] opacity-70">{closed ? 'Kapalı' : fmtDay(k, { month: 'short' })}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 space-y-5">
              {slots.length === 0 ? (
                <p className="text-[14px] p-5 border text-center" style={{ borderColor: 'var(--color-light-border)', borderRadius: '10px', color: 'var(--color-light-secondary)' }}>
                  Bu gün için uygun saat kalmadı. Lütfen başka bir gün seçin.
                </p>
              ) : groups.filter(([, list]) => list.length).map(([label, list]) => (
                <div key={label}>
                  <p className="text-[12px] font-semibold mb-2" style={{ color: 'var(--color-light-secondary)' }}>{label}</p>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {list.map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => { setTime(t); setStep(3); }}
                        className="h-11 border text-[14px] font-semibold transition-colors hover:border-[var(--color-light-text)]"
                        style={{
                          borderRadius: '8px',
                          borderColor: time === t ? 'var(--color-light-text)' : 'var(--color-light-border)',
                          background: time === t ? 'var(--color-highlight)' : '#fff',
                          color: 'var(--color-light-text)',
                        }}
                      >
                        {fmtTime(t)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && chosen && time !== null && (
          <form onSubmit={submit} noValidate>
            <h2 className="text-[20px] font-bold mb-5" style={{ color: 'var(--color-light-text)' }}>İletişim bilgileriniz</h2>
            <div className="space-y-4 max-w-md">
              <Field label="Ad soyad" error={errors.name}>
                <input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  autoComplete="name"
                  className="w-full h-12 px-4 border text-[15px] outline-none focus:border-[var(--color-light-text)]"
                  style={{ borderColor: errors.name ? '#d14343' : 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-text)' }}
                />
              </Field>
              <Field label="Cep telefonu" error={errors.phone}>
                <input
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="0555 123 45 67"
                  className="w-full h-12 px-4 border text-[15px] outline-none focus:border-[var(--color-light-text)]"
                  style={{ borderColor: errors.phone ? '#d14343' : 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-text)' }}
                />
              </Field>
              <Field label="Not (isteğe bağlı)">
                <textarea
                  value={form.note}
                  onChange={e => setForm({ ...form, note: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border text-[15px] outline-none focus:border-[var(--color-light-text)] resize-none"
                  style={{ borderColor: 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-text)' }}
                />
              </Field>
              <p className="text-[12px] flex gap-2" style={{ color: 'var(--color-light-secondary)' }}>
                <Lock size={13} className="shrink-0 mt-0.5" /> Demo: bilgileriniz yalnızca bu tarayıcıda saklanır. Gerçek bir ad ve numara yazmanız gerekmez.
              </p>
              <button type="submit" className="w-full sm:w-auto h-12 px-7 text-[14px] font-semibold" style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: '8px' }}>
                Randevuyu oluştur
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Özet */}
      <aside className="border-t lg:border-t-0 lg:border-l px-4 sm:px-6 py-7" style={{ borderColor: 'var(--color-light-border)', background: 'var(--color-light)' }}>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] mb-4" style={{ color: 'var(--color-light-secondary)' }}>Randevu özeti</p>
        <dl className="space-y-3 text-[14px]">
          {[
            ['Hizmet', chosen ? chosen.name : '—'],
            ['Süre', chosen ? `${chosen.duration} dk` : '—'],
            ['Uzman', staffId === 'any' ? 'Fark etmez' : staffId ? staffOf(staffId).name : '—'],
            ['Tarih', step >= 2 ? fmtDay(date, { weekday: 'short', day: 'numeric', month: 'long' }) : '—'],
            ['Saat', time !== null && chosen ? `${fmtTime(time)} – ${fmtTime(time + chosen.duration)}` : '—'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt style={{ color: 'var(--color-light-secondary)' }}>{k}</dt>
              <dd className="font-semibold text-right" style={{ color: 'var(--color-light-text)' }}>{v}</dd>
            </div>
          ))}
        </dl>
        {chosen && (
          <div className="mt-5 pt-4 border-t flex justify-between text-[15px]" style={{ borderColor: 'var(--color-light-border)' }}>
            <span style={{ color: 'var(--color-light-secondary)' }}>Toplam</span>
            <span className="font-bold" style={{ color: 'var(--color-light-text)' }}>{fmtPrice(chosen.price)}</span>
          </div>
        )}
      </aside>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-semibold mb-1.5" style={{ color: 'var(--color-light-text)' }}>{label}</span>
      {children}
      {error && <span className="block text-[12px] mt-1.5" style={{ color: '#d14343' }}>{error}</span>}
    </label>
  );
}

/* ── İşletme paneli ── */

const PX_PER_MIN = 1.1;
const STATUS_LABEL: Record<Status, string> = { bekliyor: 'Onay bekliyor', onaylandi: 'Onaylandı', iptal: 'İptal edildi' };

function AdminPanel({ state, setState, today }: {
  state: DemoState; setState: (fn: (s: DemoState) => DemoState) => void; today: Date;
}) {
  const [date, setDate] = useState(() => nthOpenDay(today, 0));
  const [selected, setSelected] = useState<string | null>(null);
  const [blockForm, setBlockForm] = useState({ staffId: STAFF[0].id, start: 15 * 60, end: 16 * 60, reason: 'Kişisel izin' });
  const [blockError, setBlockError] = useState('');

  const todayKey = toKey(today);
  const active = state.bookings.filter(b => b.status !== 'iptal');
  const pending = state.bookings.filter(b => b.status === 'bekliyor' && b.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  const weekEnd = toKey(addDays(today, 6));
  const weekRevenue = active.filter(b => b.date >= todayKey && b.date <= weekEnd).reduce((sum, b) => sum + svc(b.serviceId).price, 0);
  const dayBookings = active.filter(b => b.date === date);
  const openMinutes = (CLOSE - OPEN - (BREAK[1] - BREAK[0])) * STAFF.length;
  const bookedMinutes = dayBookings.reduce((sum, b) => sum + svc(b.serviceId).duration, 0);
  const occupancy = isClosed(date) ? 0 : Math.round((bookedMinutes / openMinutes) * 100);

  const setStatus = (id: string, status: Status) =>
    setState(s => ({ ...s, bookings: s.bookings.map(b => (b.id === id ? { ...b, status } : b)) }));
  const removeBlock = (id: string) => setState(s => ({ ...s, blocks: s.blocks.filter(b => b.id !== id) }));

  const addBlock = (e: React.FormEvent) => {
    e.preventDefault();
    const { staffId, start, end, reason } = blockForm;
    if (end <= start) { setBlockError('Bitiş saati başlangıçtan sonra olmalı.'); return; }
    const clash = active.some(b => b.staffId === staffId && b.date === date && overlaps(start, end, b.start, b.start + svc(b.serviceId).duration));
    if (clash) { setBlockError('Bu aralıkta randevu var. Önce randevuyu iptal edin ya da başka bir saat seçin.'); return; }
    setBlockError('');
    setState(s => ({ ...s, blocks: [...s.blocks, { id: uid(), staffId, date, start, end, reason: reason.trim() || 'Kapalı' }] }));
  };

  const sel = state.bookings.find(b => b.id === selected) || null;
  const hours = Array.from({ length: (CLOSE - OPEN) / 60 + 1 }, (_, i) => OPEN + i * 60);
  const timeOptions = Array.from({ length: (CLOSE - OPEN) / STEP + 1 }, (_, i) => OPEN + i * STEP);

  return (
    <div className="px-4 sm:px-6 py-6">
      {/* Özet kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          ['Bugünkü randevular', String(active.filter(b => b.date === todayKey).length)],
          ['Onay bekleyen', String(pending.length)],
          ['Bu hafta (tahmini ciro)', fmtPrice(weekRevenue)],
          ['Seçili gün doluluk', `%${occupancy}`],
        ].map(([k, v]) => (
          <div key={k} className="p-4 border" style={{ borderColor: 'var(--color-light-border)', borderRadius: '10px' }}>
            <p className="text-[12px]" style={{ color: 'var(--color-light-secondary)' }}>{k}</p>
            <p className="text-[22px] font-bold mt-1" style={{ color: 'var(--color-light-text)' }}>{v}</p>
          </div>
        ))}
      </div>

      {/* Ayar */}
      <label className="flex items-center gap-3 mb-6 text-[13px] cursor-pointer select-none" style={{ color: 'var(--color-light-text)' }}>
        <input
          type="checkbox"
          checked={state.autoConfirm}
          onChange={e => setState(s => ({ ...s, autoConfirm: e.target.checked }))}
          className="w-4 h-4 accent-[var(--color-light-text)]"
        />
        Yeni randevuları otomatik onayla
      </label>

      <div className="grid xl:grid-cols-[1fr_320px] gap-6">
        {/* Takvim */}
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Önceki gün" onClick={() => setDate(toKey(addDays(fromKey(date), -1)))} className="w-11 h-11 flex items-center justify-center border" style={{ borderColor: 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-text)' }}>
                <ChevronLeft size={16} />
              </button>
              <button type="button" aria-label="Sonraki gün" onClick={() => setDate(toKey(addDays(fromKey(date), 1)))} className="w-11 h-11 flex items-center justify-center border" style={{ borderColor: 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-text)' }}>
                <ChevronRight size={16} />
              </button>
              <button type="button" onClick={() => setDate(todayKey)} className="h-11 px-3 text-[13px] font-semibold" style={{ color: 'var(--color-light-text)' }}>
                Bugün
              </button>
            </div>
            <p className="text-[15px] font-bold text-right" style={{ color: 'var(--color-light-text)' }}>
              {fmtDay(date, { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>

          {isClosed(date) ? (
            <p className="p-10 text-center border text-[14px]" style={{ borderColor: 'var(--color-light-border)', borderRadius: '10px', color: 'var(--color-light-secondary)' }}>
              Salon pazar günleri kapalı.
            </p>
          ) : (
            <div className="border overflow-x-auto" style={{ borderColor: 'var(--color-light-border)', borderRadius: '10px' }}>
              <div className="min-w-[560px]">
                <div className="grid border-b" style={{ gridTemplateColumns: `52px repeat(${STAFF.length}, 1fr)`, borderColor: 'var(--color-light-border)' }}>
                  <span />
                  {STAFF.map(s => (
                    <div key={s.id} className="flex items-center gap-2 px-3 py-2.5 border-l text-[13px] font-semibold" style={{ borderColor: 'var(--color-light-border)', color: 'var(--color-light-text)' }}>
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} /> {s.name}
                    </div>
                  ))}
                </div>
                <div className="grid relative" style={{ gridTemplateColumns: `52px repeat(${STAFF.length}, 1fr)`, height: (CLOSE - OPEN) * PX_PER_MIN }}>
                  <div className="relative">
                    {hours.slice(0, -1).map(h => (
                      <span key={h} className="absolute right-2 text-[10px] font-mono -translate-y-1/2" style={{ top: (h - OPEN) * PX_PER_MIN + (h === OPEN ? 8 : 0), color: 'var(--color-light-secondary)' }}>
                        {fmtTime(h)}
                      </span>
                    ))}
                  </div>
                  {STAFF.map(s => (
                    <div key={s.id} className="relative border-l" style={{ borderColor: 'var(--color-light-border)' }}>
                      {hours.slice(1, -1).map(h => (
                        <div key={h} className="absolute inset-x-0 border-t" style={{ top: (h - OPEN) * PX_PER_MIN, borderColor: 'var(--color-light-alt)' }} />
                      ))}
                      <div className="absolute inset-x-0 flex items-center justify-center text-[10px]" style={{ top: (BREAK[0] - OPEN) * PX_PER_MIN, height: (BREAK[1] - BREAK[0]) * PX_PER_MIN, background: 'var(--color-light-alt)', color: 'var(--color-light-secondary)' }}>
                        Öğle arası
                      </div>
                      {state.blocks.filter(b => b.staffId === s.id && b.date === date).map(b => (
                        <button
                          key={b.id}
                          type="button"
                          title="Kapatmayı kaldır"
                          onClick={() => removeBlock(b.id)}
                          className="absolute inset-x-1 px-2 text-left text-[11px] overflow-hidden"
                          style={{
                            top: (b.start - OPEN) * PX_PER_MIN, height: (b.end - b.start) * PX_PER_MIN, borderRadius: '6px',
                            color: 'var(--color-light-secondary)',
                            background: 'repeating-linear-gradient(135deg, #f1efe9 0 6px, #e6e3db 6px 12px)',
                          }}
                        >
                          <span className="font-semibold">{b.reason}</span> · kaldır
                        </button>
                      ))}
                      {dayBookings.filter(b => b.staffId === s.id).map(b => {
                        const sv = svc(b.serviceId);
                        const isSel = b.id === selected;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelected(b.id)}
                            className="absolute inset-x-1 px-2 py-1 text-left overflow-hidden transition-shadow"
                            style={{
                              top: (b.start - OPEN) * PX_PER_MIN, height: sv.duration * PX_PER_MIN - 2, borderRadius: '6px',
                              background: b.status === 'bekliyor' ? '#fff' : `${s.color}22`,
                              border: `1.5px ${b.status === 'bekliyor' ? 'dashed' : 'solid'} ${s.color}`,
                              boxShadow: isSel ? `0 0 0 2px ${s.color}` : 'none',
                              color: 'var(--color-light-text)',
                            }}
                          >
                            <span className="block text-[11px] font-bold leading-tight truncate">{fmtTime(b.start)} {b.customer}</span>
                            {sv.duration >= 30 && <span className="block text-[10px] leading-tight truncate opacity-75">{sv.name}</span>}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <p className="mt-2 text-[11px]" style={{ color: 'var(--color-light-secondary)' }}>
            Kesik çizgili kutular onay bekleyen randevulardır. Detay için randevuya dokunun.
          </p>
        </div>

        {/* Yan panel */}
        <div className="space-y-5">
          {sel && (
            <div className="p-5 border" style={{ borderColor: 'var(--color-light-text)', borderRadius: '10px' }}>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <p className="text-[16px] font-bold" style={{ color: 'var(--color-light-text)' }}>{sel.customer}</p>
                  <p className="text-[12px]" style={{ color: 'var(--color-light-secondary)' }}>{sel.phone}</p>
                </div>
                <button type="button" aria-label="Kapat" onClick={() => setSelected(null)} className="w-8 h-8 flex items-center justify-center" style={{ color: 'var(--color-light-secondary)' }}>
                  <X size={16} />
                </button>
              </div>
              <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-light-text)' }}>
                {svc(sel.serviceId).name} · {staffOf(sel.staffId).name}<br />
                {fmtDay(sel.date, { day: 'numeric', month: 'long' })}, {fmtTime(sel.start)} – {fmtTime(sel.start + svc(sel.serviceId).duration)}<br />
                {fmtPrice(svc(sel.serviceId).price)}
              </p>
              {sel.note && <p className="mt-2 text-[12px] italic" style={{ color: 'var(--color-light-secondary)' }}>“{sel.note}”</p>}
              <p className="mt-3 text-[12px] font-semibold" style={{ color: sel.status === 'iptal' ? '#d14343' : 'var(--color-light-text)' }}>{STATUS_LABEL[sel.status]}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {sel.status === 'bekliyor' && (
                  <button type="button" onClick={() => setStatus(sel.id, 'onaylandi')} className="h-10 px-4 text-[13px] font-semibold" style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: '8px' }}>
                    Onayla
                  </button>
                )}
                {sel.status !== 'iptal' && (
                  <button type="button" onClick={() => { setStatus(sel.id, 'iptal'); setSelected(null); }} className="h-10 px-4 text-[13px] font-semibold border" style={{ borderColor: 'var(--color-light-border)', color: '#d14343', borderRadius: '8px' }}>
                    İptal et
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="p-5 border" style={{ borderColor: 'var(--color-light-border)', borderRadius: '10px' }}>
            <p className="text-[14px] font-bold mb-3" style={{ color: 'var(--color-light-text)' }}>Onay bekleyenler</p>
            {pending.length === 0 ? (
              <p className="text-[13px]" style={{ color: 'var(--color-light-secondary)' }}>Bekleyen randevu yok.</p>
            ) : (
              <ul className="space-y-2">
                {pending.slice(0, 6).map(b => (
                  <li key={b.id} className="flex items-center justify-between gap-2">
                    <button type="button" onClick={() => { setDate(b.date); setSelected(b.id); }} className="text-left min-w-0">
                      <span className="block text-[13px] font-semibold truncate" style={{ color: 'var(--color-light-text)' }}>{b.customer}</span>
                      <span className="block text-[11px]" style={{ color: 'var(--color-light-secondary)' }}>
                        {fmtDay(b.date, { day: 'numeric', month: 'short' })} {fmtTime(b.start)} · {svc(b.serviceId).name}
                      </span>
                    </button>
                    <span className="flex gap-1 shrink-0">
                      <button type="button" aria-label="Onayla" onClick={() => setStatus(b.id, 'onaylandi')} className="w-9 h-9 flex items-center justify-center" style={{ background: 'var(--color-highlight)', borderRadius: '6px', color: 'var(--color-on-highlight)' }}>
                        <Check size={14} strokeWidth={2.6} />
                      </button>
                      <button type="button" aria-label="Reddet" onClick={() => setStatus(b.id, 'iptal')} className="w-9 h-9 flex items-center justify-center border" style={{ borderColor: 'var(--color-light-border)', borderRadius: '6px', color: '#d14343' }}>
                        <X size={14} />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!isClosed(date) && (
            <form onSubmit={addBlock} className="p-5 border" style={{ borderColor: 'var(--color-light-border)', borderRadius: '10px' }}>
              <p className="text-[14px] font-bold mb-1" style={{ color: 'var(--color-light-text)' }}>Saat kapat</p>
              <p className="text-[12px] mb-3" style={{ color: 'var(--color-light-secondary)' }}>
                {fmtDay(date, { day: 'numeric', month: 'long' })} için seçilen aralık randevuya kapanır.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <select value={blockForm.staffId} onChange={e => setBlockForm({ ...blockForm, staffId: e.target.value })} className="col-span-2 h-10 px-3 border text-[13px] bg-white" style={{ borderColor: 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-text)' }}>
                  {STAFF.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select value={blockForm.start} onChange={e => setBlockForm({ ...blockForm, start: Number(e.target.value) })} aria-label="Başlangıç" className="h-10 px-3 border text-[13px] bg-white" style={{ borderColor: 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-text)' }}>
                  {timeOptions.slice(0, -1).map(t => <option key={t} value={t}>{fmtTime(t)}</option>)}
                </select>
                <select value={blockForm.end} onChange={e => setBlockForm({ ...blockForm, end: Number(e.target.value) })} aria-label="Bitiş" className="h-10 px-3 border text-[13px] bg-white" style={{ borderColor: 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-text)' }}>
                  {timeOptions.slice(1).map(t => <option key={t} value={t}>{fmtTime(t)}</option>)}
                </select>
                <input value={blockForm.reason} onChange={e => setBlockForm({ ...blockForm, reason: e.target.value })} aria-label="Açıklama" className="col-span-2 h-10 px-3 border text-[13px]" style={{ borderColor: 'var(--color-light-border)', borderRadius: '8px', color: 'var(--color-light-text)' }} />
              </div>
              {blockError && <p className="mt-2 text-[12px]" style={{ color: '#d14343' }}>{blockError}</p>}
              <button type="submit" className="mt-3 w-full h-10 text-[13px] font-semibold" style={{ background: 'var(--color-light-text)', color: 'var(--color-highlight)', borderRadius: '8px' }}>
                Kapat
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
