import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, BedDouble, Check, ChevronLeft, ChevronRight, Coffee, Info, Minus, Plus, RotateCcw, Users, X,
} from 'lucide-react';
import { useSEO } from '../hooks/useSEO';

/* ──────────────────────────────────────────────────────────────
   Demo otel rezervasyon sistemi — hayali bir sahil oteli.
   Tüm veriler ziyaretçinin tarayıcısında (localStorage) tutulur.
   ────────────────────────────────────────────────────────────── */

const C = {
  mavi: '#0E6BA8',      // deniz mavisi (ana)
  maviSoft: '#E3F0F8',
  maviMid: '#9CC3DD',
  yesil: '#1F8A6E',     // konaklayan misafir, olumlu durum
  yesilSoft: '#E2F2EC',
  beyaz: '#FFFFFF',
  kum: '#E6E1D6',       // kenarlar
  kumSoft: '#F6F4EF',
  murekkep: '#16232E',
  soluk: '#5B6770',
  gunes: '#F2B134',     // güneş sarısı (vurgu)
  hata: '#B3402E',
};
const SERIF = "'Spectral', Georgia, serif";

type Status = 'bekliyor' | 'onayli' | 'konakliyor' | 'ayrildi' | 'iptal';
type Scene = 'bahce' | 'sokak' | 'avlu' | 'deniz' | 'cati' | 'tas';

interface Room {
  id: string; name: string; summary: string; capacity: number; size: number;
  bed: string; price: number; scene: Scene; tint: string;
}
interface HBooking {
  id: string; code: string; roomId: string; checkIn: string; checkOut: string;
  adults: number; children: number; guest: string; phone: string; arrival: string;
  note?: string; status: Status; createdAt: number;
}
interface HotelState { bookings: HBooking[] }

const HOTEL = 'Mavi Koy Otel';
const STORAGE_KEY = 'butiq-demo-otel-v2';

const ROOMS: Room[] = [
  { id: 'bahce', name: 'Bahçe Odası', summary: 'Begonvilli bahçeye açılan, sabah kahvesi için sakin bir oda.', capacity: 2, size: 22, bed: 'Çift kişilik yatak', price: 3200, scene: 'bahce', tint: '#4F8A5B' },
  { id: 'beyazev', name: 'Beyaz Ev Odası', summary: 'Bodrum\'un beyaz badanalı evlerine bakan sade ve aydınlık oda.', capacity: 2, size: 18, bed: 'Çift kişilik yatak', price: 2900, scene: 'sokak', tint: '#5E8FB3' },
  { id: 'deniz', name: 'Deniz Odası', summary: 'Pencereden koy görünür; gün batımı yataktan izlenir.', capacity: 2, size: 24, bed: 'King yatak', price: 4200, scene: 'deniz', tint: '#0E6BA8' },
  { id: 'teras', name: 'Teras Suit', summary: 'Kendine ait terası olan suit; kahvaltıyı dışarıda almak isteyenlere.', capacity: 3, size: 32, bed: 'King yatak ve tek kişilik yatak', price: 4800, scene: 'avlu', tint: '#C8893B' },
  { id: 'aile', name: 'Aile Katı', summary: 'İki yatak odalı, geniş üst kat; çocuklu aileler için.', capacity: 4, size: 45, bed: 'Çift kişilik ve iki tek kişilik yatak', price: 5600, scene: 'cati', tint: '#B8664A' },
  { id: 'iskele', name: 'İskele Suit', summary: 'Denize birkaç adım uzaklıkta, özel iskeleye bakan müstakil suit.', capacity: 2, size: 38, bed: 'King yatak', price: 6400, scene: 'tas', tint: '#2E5E7E' },
];

const STATUS_LABEL: Record<Status, string> = {
  bekliyor: 'Onay bekliyor', onayli: 'Onaylandı', konakliyor: 'Konaklıyor', ayrildi: 'Ayrıldı', iptal: 'İptal edildi',
};
const ARRIVALS = ['14:00–16:00', '16:00–18:00', '18:00–20:00', '20:00–22:00', '22:00 sonrası'];

/* ── tarih ve fiyat yardımcıları ── */

const pad = (n: number) => String(n).padStart(2, '0');
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
const diffDays = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000);
const fmtPrice = (n: number) => `${new Intl.NumberFormat('tr-TR').format(Math.round(n))} ₺`;
const fmtDate = (k: string, o: Intl.DateTimeFormatOptions) => fromKey(k).toLocaleDateString('tr-TR', o);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const makeCode = () => 'MK-' + Math.random().toString(36).slice(2, 6).toUpperCase();
const roomOf = (id: string) => ROOMS.find(r => r.id === id)!;

/** Cuma ve cumartesi geceleri hafta sonu fiyatı uygulanır. */
const isWeekendNight = (k: string) => { const d = fromKey(k).getDay(); return d === 5 || d === 6; };
const nightPrice = (room: Room, k: string) => Math.round(room.price * (isWeekendNight(k) ? 1.2 : 1) / 10) * 10;
const nightsOf = (checkIn: string, checkOut: string) => Array.from({ length: diffDays(checkIn, checkOut) }, (_, i) => addDays(checkIn, i));
const stayTotal = (room: Room, checkIn: string, checkOut: string) => nightsOf(checkIn, checkOut).reduce((s, k) => s + nightPrice(room, k), 0);
/** Cumartesi gecesini içeren konaklamalarda en az 2 gece. */
const minStayViolated = (checkIn: string, checkOut: string) =>
  diffDays(checkIn, checkOut) < 2 && nightsOf(checkIn, checkOut).some(k => fromKey(k).getDay() === 6);

const active = (b: HBooking) => b.status !== 'iptal';
function roomFree(state: HotelState, roomId: string, checkIn: string, checkOut: string, ignoreId?: string) {
  return !state.bookings.some(b => active(b) && b.id !== ignoreId && b.roomId === roomId && b.checkIn < checkOut && checkIn < b.checkOut);
}
const nightTaken = (state: HotelState, roomId: string, k: string) =>
  state.bookings.some(b => active(b) && b.roomId === roomId && b.checkIn <= k && k < b.checkOut);

function seed(todayKey: string): HotelState {
  const rows: [string, number, number, string, number, Status][] = [
    ['deniz', -2, 3, 'Ayşe ve Kerem Yalçın', 2, 'konakliyor'],
    ['bahce', -1, 1, 'Selin Arıkan', 2, 'konakliyor'],
    ['bahce', 1, 4, 'Mert Kaplan', 2, 'onayli'],
    ['teras', 0, 3, 'Demir ailesi', 3, 'onayli'],
    ['aile', 2, 7, 'Öztürk ailesi', 4, 'onayli'],
    ['iskele', 0, 2, 'Elif Sarı', 2, 'bekliyor'],
    ['iskele', 4, 8, 'Can Erdem', 2, 'onayli'],
    ['beyazev', 3, 5, 'Bora Tan', 1, 'bekliyor'],
    ['deniz', 5, 9, 'Nil Aydın', 2, 'onayli'],
    ['beyazev', 8, 11, 'Zeynep Koç', 2, 'onayli'],
    ['teras', 9, 12, 'Gül ve Arda Şen', 2, 'bekliyor'],
  ];
  return {
    bookings: rows.map(([roomId, from, to, guest, adults, status], i) => ({
      id: `seed${i}`, code: `MK-${(4821 + i * 37).toString(36).toUpperCase()}`, roomId,
      checkIn: addDays(todayKey, from), checkOut: addDays(todayKey, to), adults, children: 0, guest,
      phone: '0555 000 00 00', arrival: ARRIVALS[1], status, createdAt: 0,
    })),
  };
}

function loadState(): HotelState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && Array.isArray(parsed.bookings)) return parsed;
  } catch { /* bozuk ya da erişilemeyen depolama */ }
  return null;
}

/* ── sayfa ── */

export default function DemoOtel() {
  useSEO({
    title: 'Otel Rezervasyon Sistemi Demo — Özel Yazılım Örneği',
    description: 'Butik oteller için örnek online rezervasyon sistemi: fiyat takvimi, oda seçimi, anlık müsaitlik, rezervasyon şeridi ile doluluk yönetimi. Butiq Yazılım özel yazılım demosu.',
    path: '/demo/otel',
  });

  const todayKey = useMemo(() => toKey(new Date()), []);
  const [state, setState] = useState<HotelState>(() => loadState() ?? seed(todayKey));
  const [tab, setTab] = useState<'misafir' | 'panel'>('misafir');

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* yok say */ }
  }, [state]);

  const reset = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* yok say */ }
    setState(seed(todayKey));
  };

  return (
    <div className="min-h-screen bg-background">
      {/* React 19: stylesheet <head>'e taşınır. Yalnızca bu demo sayfası yükler. */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Spectral:wght@400;500;600&display=swap" precedence="default" />

      <div className="bg-background border-b border-border pt-28 pb-12 px-6">
        <div className="max-w-7xl mx-auto">
          <Link to="/hizmet/ozel-yazilim" className="flex w-fit items-center gap-2 text-[12px] text-secondary hover:text-primary transition-colors mb-8">
            <ArrowLeft size={13} /> Özel Yazılım Geliştirme
          </Link>
          <div className="section-label mb-5">Canlı demo</div>
          <h1 className="font-bold text-primary leading-[1.02]" style={{ fontSize: 'clamp(2.2rem, 5.5vw, 4.5rem)', letterSpacing: '-0.04em' }}>
            Otel rezervasyon sistemi
          </h1>
          <p className="text-secondary text-[15px] leading-relaxed mt-5 max-w-2xl">
            Hayali bir butik otel için hazırladığımız örnek sistem. Misafir olarak tarih seçip oda ayırtın, ardından
            otel panelinde rezervasyonu onaylayın, misafiri içeri alın ve haftanın doluluğunu tek tabloda görün.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-[12px] text-secondary">
            <Info size={13} style={{ color: 'var(--color-highlight)' }} />
            Demo verileri yalnızca sizin tarayıcınızda saklanır; hiçbir yere gönderilmez.
          </p>
        </div>
      </div>

      <section style={{ background: C.kumSoft }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-8 md:py-14">
          <div className="overflow-hidden" style={{ background: C.beyaz, border: `1px solid ${C.kum}`, borderRadius: 18 }}>
            {/* Otelin kendi üst çubuğu */}
            <header className="flex flex-wrap items-center justify-between gap-4 px-4 sm:px-8 py-5" style={{ borderBottom: `1px solid ${C.kum}` }}>
              <div className="flex items-center gap-3.5">
                <ArchMark />
                <div>
                  <p className="text-[22px] leading-none" style={{ fontFamily: SERIF, fontWeight: 600, color: C.mavi }}>{HOTEL}</p>
                  <p className="text-[12px] mt-1" style={{ color: C.soluk }}>Bitez, Bodrum</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex p-1" role="tablist" style={{ background: C.kumSoft, borderRadius: 999 }}>
                  {([['misafir', 'Oda ayırt'], ['panel', 'Otel paneli']] as const).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={tab === id}
                      onClick={() => setTab(id)}
                      className="h-10 px-4 sm:px-5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        borderRadius: 999,
                        background: tab === id ? C.mavi : 'transparent',
                        color: tab === id ? '#fff' : C.soluk,
                        outlineColor: C.mavi,
                      }}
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
                  className="w-11 h-11 flex items-center justify-center transition-colors hover:bg-[#F6F4EF] focus-visible:outline-2"
                  style={{ border: `1px solid ${C.kum}`, borderRadius: 999, color: C.soluk, outlineColor: C.mavi }}
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </header>

            {tab === 'misafir'
              ? <GuestFlow state={state} setState={setState} todayKey={todayKey} onOpenPanel={() => setTab('panel')} />
              : <HotelPanel state={state} setState={setState} todayKey={todayKey} />}
          </div>

          <div className="mt-8 grid md:grid-cols-3 gap-x-10 gap-y-6 px-1">
            {[
              ['Fiyat takvimi', 'Gecelik fiyat, hafta sonu farkı ve dolu geceler takvimde görünür; misafir en uygun tarihi kendisi seçer.'],
              ['Çift rezervasyon olmaz', 'Bir oda aynı gece için ikinci kez satılamaz; müsaitlik her seçimde yeniden hesaplanır.'],
              ['Gerçek projede', 'Online ön ödeme, kanal yöneticisi (Booking, Airbnb) bağlantısı ve otomatik e-posta eklenebilir.'],
            ].map(([t, d]) => (
              <div key={t} style={{ borderTop: `2px solid ${C.mavi}` }} className="pt-4">
                <p className="text-[17px] mb-1.5" style={{ fontFamily: SERIF, fontWeight: 600, color: C.murekkep }}>{t}</p>
                <p className="text-[14px] leading-relaxed" style={{ color: C.soluk }}>{d}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 sm:p-8" style={{ background: 'var(--color-light-text)', borderRadius: 14 }}>
            <div>
              <p className="text-[18px] font-bold text-primary">Oteliniz ya da pansiyonunuz için benzer bir sistem mi istiyorsunuz?</p>
              <p className="text-[14px] text-secondary mt-1">Oda yapınızı ve çalışma şeklinizi dinleyelim, kapsamı ve teklifi birlikte netleştirelim.</p>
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

/* ── küçük görseller ── */

function ArchMark() {
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
      <circle cx="19" cy="15" r="8" fill={C.gunes} />
      <path d="M2 25q4.25-4 8.5 0t8.5 0 8.5 0 8.5 0" stroke={C.mavi} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M2 32q4.25-4 8.5 0t8.5 0 8.5 0 8.5 0" stroke={C.mavi} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}

/** Odanın manzarasını anlatan kemerli pencere çizimi. */
function ArchWindow({ room, size = 88 }: { room: Room; size?: number }) {
  const h = size * 1.3;
  const id = `sky-${room.id}-${size}`;
  return (
    <svg width={size} height={h} viewBox="0 0 88 114" aria-hidden="true" className="shrink-0">
      <defs>
        <clipPath id={id}><path d="M8 114V44a36 36 0 0 1 72 0v70z" /></clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width="88" height="114" fill={room.scene === 'deniz' ? '#D3E9F6' : '#E8F2F8'} />
        <circle cx="62" cy="34" r="9" fill={C.gunes} opacity=".75" />
        {room.scene === 'deniz' && <>
          <rect y="70" width="88" height="44" fill="#1C7DBA" />
          <path d="M0 80q11-5 22 0t22 0 22 0 22 0M0 92q11-5 22 0t22 0 22 0 22 0" stroke="#D3E9F6" strokeWidth="1.5" fill="none" />
        </>}
        {room.scene === 'bahce' && <>
          <rect y="84" width="88" height="30" fill="#9CA66B" />
          <circle cx="26" cy="74" r="14" fill="#6B7A3A" /><circle cx="56" cy="78" r="11" fill="#7E8C4A" />
          <rect x="25" y="82" width="2.5" height="10" fill="#5A4A36" /><rect x="55" y="84" width="2.5" height="8" fill="#5A4A36" />
        </>}
        {room.scene === 'sokak' && <>
          <rect x="0" y="52" width="34" height="62" fill="#FFFFFF" /><rect x="40" y="60" width="48" height="54" fill="#F1EEE8" />
          <rect x="8" y="64" width="10" height="16" fill="#0E6BA8" /><rect x="52" y="72" width="10" height="14" fill="#0E6BA8" />
          <rect y="100" width="88" height="14" fill="#BDB3A1" />
        </>}
        {room.scene === 'avlu' && <>
          <rect y="88" width="88" height="26" fill="#D9C7A8" />
          <path d="M14 88V64h20v24" fill="#C99B6C" /><circle cx="64" cy="72" r="12" fill="#7E8C4A" />
          <rect x="44" y="80" width="12" height="8" rx="2" fill="#A0784E" />
        </>}
        {room.scene === 'cati' && <>
          <path d="M0 74l44-26 44 26v40H0z" fill="#C98C6A" /><path d="M0 74l44-26 44 26" stroke="#8A5A44" strokeWidth="3" fill="none" />
          <rect x="36" y="84" width="16" height="30" fill="#8A5A44" />
        </>}
        {room.scene === 'tas' && <>
          <rect y="72" width="88" height="42" fill="#1C7DBA" />
          <path d="M0 82q11-5 22 0t22 0 22 0 22 0" stroke="#D3E9F6" strokeWidth="1.5" fill="none" />
          <rect x="30" y="76" width="44" height="6" fill="#B08A5E" />
          {[34, 46, 58, 70].map(x => <rect key={x} x={x} y="82" width="3" height="20" fill="#8C6A44" />)}
        </>}
      </g>
      <path d="M8 114V44a36 36 0 0 1 72 0v70" fill="none" stroke={room.tint} strokeWidth="5" />
      <line x1="44" y1="8" x2="44" y2="114" stroke={room.tint} strokeWidth="2" opacity=".6" />
    </svg>
  );
}

/* ── misafir akışı ── */

function GuestFlow({ state, setState, todayKey, onOpenPanel }: {
  state: HotelState; setState: (fn: (s: HotelState) => HotelState) => void; todayKey: string; onOpenPanel: () => void;
}) {
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [stage, setStage] = useState<'ara' | 'bilgi'>('ara');
  const [done, setDone] = useState<HBooking | null>(null);

  const guests = adults + children;
  const rangeReady = !!(checkIn && checkOut);
  const minStay = rangeReady && minStayViolated(checkIn!, checkOut!);
  const fitting = ROOMS.filter(r => r.capacity >= guests);
  const room = roomId ? roomOf(roomId) : null;

  // Seçili oda artık uygun değilse seçimi kaldır.
  useEffect(() => {
    if (room && (room.capacity < guests || (rangeReady && !roomFree(state, room.id, checkIn!, checkOut!)))) setRoomId(null);
  }, [guests, checkIn, checkOut, state]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickDay = (k: string) => {
    if (!checkIn || checkOut || k <= checkIn) { setCheckIn(k); setCheckOut(null); return; }
    setCheckOut(k);
  };

  if (done) return <Confirmation booking={done} onNew={() => { setDone(null); setStage('ara'); setCheckIn(null); setCheckOut(null); setRoomId(null); }} onOpenPanel={onOpenPanel} />;

  return (
    <div className="grid lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 px-4 sm:px-8 py-7">
        {stage === 'ara' ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-5 mb-6">
              <div>
                <h2 className="text-[26px] leading-tight" style={{ fontFamily: SERIF, fontWeight: 500, color: C.murekkep }}>
                  {!checkIn ? 'Ne zaman geliyorsunuz?' : !checkOut ? 'Hangi gün ayrılacaksınız?' : 'Size uygun odalar'}
                </h2>
                <p className="text-[13px] mt-1.5" style={{ color: C.soluk }}>
                  {!checkIn ? 'Takvimden giriş gününüzü seçin. Fiyatlar gecelik ve kahvaltı dahildir.' : !checkOut ? 'Şimdi çıkış gününüzü seçin.' : `${diffDays(checkIn, checkOut)} gece, ${guests} kişi için`}
                </p>
              </div>
              <GuestPicker adults={adults} children={children} setAdults={setAdults} setChildren={setChildren} />
            </div>

            <PriceCalendar
              state={state} todayKey={todayKey} checkIn={checkIn} checkOut={checkOut}
              rooms={room ? [room] : fitting} onPick={pickDay}
            />

            {minStay && (
              <p role="alert" className="mt-4 text-[13px] px-4 py-3" style={{ background: '#FDF3DF', color: '#7A5410', borderRadius: 10 }}>
                Cumartesi gecesini içeren konaklamalarda en az 2 gece kalmanız gerekiyor. Çıkış gününü bir gün sonrasına alın.
              </p>
            )}

            {rangeReady && !minStay && (
              <RoomList state={state} checkIn={checkIn!} checkOut={checkOut!} guests={guests} selected={roomId} onSelect={setRoomId} />
            )}
          </>
        ) : (
          <GuestForm
            room={room!} checkIn={checkIn!} checkOut={checkOut!} adults={adults} children={children}
            onBack={() => setStage('ara')}
            onSubmit={(info) => {
              if (!roomFree(state, room!.id, checkIn!, checkOut!)) { setStage('ara'); setRoomId(null); return; }
              const booking: HBooking = {
                id: uid(), code: makeCode(), roomId: room!.id, checkIn: checkIn!, checkOut: checkOut!,
                adults, children, ...info, status: 'bekliyor', createdAt: Date.now(),
              };
              setState(s => ({ bookings: [...s.bookings, booking] }));
              setDone(booking);
            }}
          />
        )}
      </div>

      <StaySummary
        checkIn={checkIn} checkOut={checkOut} adults={adults} children={children} room={room}
        canContinue={stage === 'ara' && rangeReady && !minStay && !!room}
        onContinue={() => setStage('bilgi')}
      />
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const btn = 'w-9 h-9 flex items-center justify-center disabled:opacity-30 focus-visible:outline-2';
  return (
    <div className="flex items-center gap-2">
      <span className="text-[13px] w-16" style={{ color: C.murekkep }}>{label}</span>
      <button type="button" aria-label={`${label} azalt`} disabled={value <= min} onClick={() => onChange(value - 1)} className={btn} style={{ border: `1px solid ${C.kum}`, borderRadius: 999, color: C.mavi, outlineColor: C.mavi }}>
        <Minus size={14} />
      </button>
      <span className="w-6 text-center text-[15px] font-semibold tabular-nums" aria-live="polite" style={{ color: C.murekkep }}>{value}</span>
      <button type="button" aria-label={`${label} artır`} disabled={value >= max} onClick={() => onChange(value + 1)} className={btn} style={{ border: `1px solid ${C.kum}`, borderRadius: 999, color: C.mavi, outlineColor: C.mavi }}>
        <Plus size={14} />
      </button>
    </div>
  );
}

function GuestPicker({ adults, children, setAdults, setChildren }: { adults: number; children: number; setAdults: (n: number) => void; setChildren: (n: number) => void }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-2 px-4 py-2.5" style={{ border: `1px solid ${C.kum}`, borderRadius: 12 }} title="Odalarımız en fazla 4 kişiliktir">
      <Stepper label="Yetişkin" value={adults} min={1} max={4 - children} onChange={setAdults} />
      <Stepper label="Çocuk" value={children} min={0} max={Math.min(3, 4 - adults)} onChange={setChildren} />
    </div>
  );
}

/* ── fiyat takvimi (imza öğe) ── */

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

function PriceCalendar({ state, todayKey, checkIn, checkOut, rooms, onPick }: {
  state: HotelState; todayKey: string; checkIn: string | null; checkOut: string | null; rooms: Room[]; onPick: (k: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const base = fromKey(todayKey);
  const months = [0, 1].map(i => new Date(base.getFullYear(), base.getMonth() + offset + i, 1));
  const lastBookable = addDays(todayKey, 180);

  /** Gecelik en düşük müsait fiyat (o gece için); hiçbir oda boş değilse null. */
  const lowest = (k: string) => {
    const free = rooms.filter(r => !nightTaken(state, r.id, k));
    return free.length ? Math.min(...free.map(r => nightPrice(r, k))) : null;
  };
  /** Çıkış olarak seçilebilir mi: giriş gününden bu güne kadar en az bir oda kesintisiz boş. */
  const validCheckout = (k: string) => !!checkIn && k > checkIn && rooms.some(r => roomFree(state, r.id, checkIn, k));

  const choosingOut = !!checkIn && !checkOut;
  const rangeEnd = checkOut ?? (choosingOut && hover && validCheckout(hover) ? hover : null);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button type="button" aria-label="Önceki ay" disabled={offset === 0} onClick={() => setOffset(o => o - 1)} className="w-10 h-10 flex items-center justify-center disabled:opacity-30 focus-visible:outline-2" style={{ border: `1px solid ${C.kum}`, borderRadius: 999, color: C.mavi, outlineColor: C.mavi }}>
          <ChevronLeft size={16} />
        </button>
        <p className="text-[12px]" style={{ color: C.soluk }}>
          <span className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle" style={{ background: C.gunes }} />
          Cuma ve cumartesi geceleri hafta sonu fiyatı
        </p>
        <button type="button" aria-label="Sonraki ay" disabled={offset >= 4} onClick={() => setOffset(o => o + 1)} className="w-10 h-10 flex items-center justify-center disabled:opacity-30 focus-visible:outline-2" style={{ border: `1px solid ${C.kum}`, borderRadius: 999, color: C.mavi, outlineColor: C.mavi }}>
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-x-8 gap-y-6" onMouseLeave={() => setHover(null)}>
        {months.map((m, mi) => {
          const first = (m.getDay() + 6) % 7; // pazartesi başlangıç
          const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
          return (
            <div key={mi} className={mi === 1 ? 'hidden md:block' : ''}>
              <p className="text-[18px] mb-3 capitalize" style={{ fontFamily: SERIF, fontWeight: 500, color: C.murekkep }}>
                {m.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}
              </p>
              <div className="grid grid-cols-7 text-center text-[11px] mb-1" style={{ color: C.soluk }}>
                {WEEKDAYS.map(w => <span key={w} className="py-1">{w}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-y-1">
                {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
                {Array.from({ length: days }, (_, i) => {
                  const k = toKey(new Date(m.getFullYear(), m.getMonth(), i + 1));
                  const past = k < todayKey || k > lastBookable;
                  const price = past ? null : lowest(k);
                  const disabled = past || (choosingOut && k > checkIn! ? !validCheckout(k) : price === null);
                  const isStart = k === checkIn;
                  const isEnd = k === rangeEnd;
                  const inRange = !!(checkIn && rangeEnd && k > checkIn && k < rangeEnd);
                  const weekend = isWeekendNight(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={disabled}
                      onClick={() => onPick(k)}
                      onMouseEnter={() => setHover(k)}
                      aria-pressed={isStart || isEnd}
                      aria-label={`${fmtDate(k, { day: 'numeric', month: 'long', weekday: 'long' })}${price ? `, ${fmtPrice(price)}'den başlayan fiyat` : ', müsait değil'}`}
                      className="relative h-[54px] flex flex-col items-center justify-center transition-colors focus-visible:z-10 focus-visible:outline-2 disabled:cursor-not-allowed"
                      style={{
                        outlineColor: C.mavi,
                        background: isStart || isEnd ? C.mavi : inRange ? C.maviSoft : 'transparent',
                        color: isStart || isEnd ? '#fff' : disabled ? '#B9B6AE' : C.murekkep,
                        borderRadius: isStart && isEnd ? 12 : isStart ? '12px 0 0 12px' : isEnd ? '0 12px 12px 0' : 0,
                      }}
                    >
                      <span className={`text-[14px] tabular-nums ${disabled && !past ? 'line-through' : ''}`} style={{ fontWeight: isStart || isEnd ? 600 : 500 }}>{i + 1}</span>
                      <span className="text-[10px] tabular-nums leading-tight" style={{ color: isStart || isEnd ? '#D7E5E7' : weekend && !disabled ? '#9A6A12' : C.soluk, visibility: price && !(choosingOut && k > checkIn!) ? 'visible' : 'hidden' }}>
                        {price ? new Intl.NumberFormat('tr-TR').format(price) : '–'}
                      </span>
                      {k === todayKey && !isStart && <span className="absolute bottom-1 w-1 h-1 rounded-full" style={{ background: C.mavi }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[11px]" style={{ color: C.soluk }}>
        Gün altındaki rakam, o gece için en uygun oda fiyatıdır (₺). Üzeri çizili günlerde uygun oda kalmamıştır.
      </p>
    </div>
  );
}

/* ── oda listesi ── */

function RoomList({ state, checkIn, checkOut, guests, selected, onSelect }: {
  state: HotelState; checkIn: string; checkOut: string; guests: number; selected: string | null; onSelect: (id: string) => void;
}) {
  const nights = diffDays(checkIn, checkOut);
  const list = ROOMS.map(r => ({ r, fits: r.capacity >= guests, free: roomFree(state, r.id, checkIn, checkOut) }))
    .sort((a, b) => Number(b.fits && b.free) - Number(a.fits && a.free));
  const anyAvailable = list.some(x => x.fits && x.free);

  return (
    <div className="mt-8">
      {!anyAvailable && (
        <p className="mb-4 text-[14px] px-4 py-3" style={{ background: C.kumSoft, color: C.murekkep, borderRadius: 10 }}>
          Bu tarihlerde {guests} kişiye uygun boş oda kalmadı. Tarihleri değiştirmeyi ya da kişi sayısını azaltmayı deneyin.
        </p>
      )}
      <ul className="space-y-3" aria-label="Odalar">
        {list.map(({ r, fits, free }) => {
          const ok = fits && free;
          const total = stayTotal(r, checkIn, checkOut);
          const isSel = selected === r.id;
          return (
            <li key={r.id}>
              <button
                type="button"
                disabled={!ok}
                onClick={() => onSelect(r.id)}
                aria-pressed={isSel}
                className="w-full text-left flex flex-wrap sm:flex-nowrap gap-4 sm:gap-6 items-end p-4 sm:p-5 transition-colors disabled:cursor-not-allowed focus-visible:outline-2"
                style={{
                  outlineColor: C.mavi,
                  border: `1.5px solid ${isSel ? C.mavi : C.kum}`,
                  background: isSel ? C.maviSoft : '#fff',
                  borderRadius: 14,
                  opacity: ok ? 1 : 0.55,
                }}
              >
                <ArchWindow room={r} size={72} />
                <div className="flex-1 min-w-[180px] self-center">
                  <p className="text-[20px] leading-tight" style={{ fontFamily: SERIF, fontWeight: 600, color: C.murekkep }}>{r.name}</p>
                  <p className="text-[13px] mt-1 leading-relaxed max-w-md" style={{ color: C.soluk }}>{r.summary}</p>
                  <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px]" style={{ color: C.murekkep }}>
                    <span className="inline-flex items-center gap-1.5"><Users size={13} style={{ color: C.mavi }} /> En fazla {r.capacity} kişi</span>
                    <span className="inline-flex items-center gap-1.5"><BedDouble size={13} style={{ color: C.mavi }} /> {r.bed}</span>
                    <span>{r.size} m²</span>
                  </p>
                </div>
                <div className="w-full sm:w-auto shrink-0 self-center flex sm:block items-center justify-between gap-3 sm:text-right pt-3 sm:pt-0 border-t sm:border-t-0" style={{ borderColor: C.kumSoft }}>
                  {ok ? (
                    <>
                      <div>
                        <p className="text-[22px] tabular-nums leading-none" style={{ fontFamily: SERIF, fontWeight: 600, color: C.mavi }}>{fmtPrice(total)}</p>
                        <p className="text-[12px] mt-1.5" style={{ color: C.soluk }}>{nights} gece toplam</p>
                      </div>
                      <span className="sm:mt-3 inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold" style={{ borderRadius: 999, background: isSel ? C.mavi : C.kumSoft, color: isSel ? '#fff' : C.mavi }}>
                        {isSel ? <><Check size={13} strokeWidth={2.6} /> Seçildi</> : 'Bu odayı seç'}
                      </span>
                    </>
                  ) : (
                    <p className="text-[13px] font-semibold max-w-[110px]" style={{ color: C.soluk }}>
                      {!fits ? `${guests} kişi için küçük` : 'Bu tarihlerde dolu'}
                    </p>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── konaklama özeti ── */

function StaySummary({ checkIn, checkOut, adults, children, room, canContinue, onContinue }: {
  checkIn: string | null; checkOut: string | null; adults: number; children: number; room: Room | null; canContinue: boolean; onContinue: () => void;
}) {
  const nights = checkIn && checkOut ? diffDays(checkIn, checkOut) : 0;
  const nightList = checkIn && checkOut ? nightsOf(checkIn, checkOut) : [];
  const weekdayN = nightList.filter(k => !isWeekendNight(k)).length;
  const weekendN = nights - weekdayN;
  const total = room && nights ? stayTotal(room, checkIn!, checkOut!) : 0;

  return (
    <aside className="px-4 sm:px-7 py-7 lg:sticky lg:top-20 self-start border-t lg:border-t-0 lg:border-l" style={{ borderColor: C.kum, background: C.kumSoft }} aria-label="Konaklama özeti">
      <p className="text-[20px] mb-5" style={{ fontFamily: SERIF, fontWeight: 500, color: C.murekkep }}>Konaklamanız</p>
      <div className="grid grid-cols-2" style={{ border: `1px solid ${C.kum}`, borderRadius: 12, background: '#fff' }}>
        {[['Giriş', checkIn, '14:00’ten itibaren'], ['Çıkış', checkOut, '12:00’ye kadar']].map(([label, k, hint], i) => (
          <div key={label as string} className="px-4 py-3" style={{ borderLeft: i ? `1px solid ${C.kum}` : 'none' }}>
            <p className="text-[11px]" style={{ color: C.soluk }}>{label}</p>
            <p className="text-[15px] font-semibold mt-0.5" style={{ color: k ? C.murekkep : '#B9B6AE' }}>
              {k ? fmtDate(k as string, { day: 'numeric', month: 'short', weekday: 'short' }) : 'Seçilmedi'}
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: C.soluk }}>{hint}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[13px]" style={{ color: C.murekkep }}>
        {adults} yetişkin{children ? `, ${children} çocuk` : ''}{nights ? `, ${nights} gece` : ''}
      </p>

      {room && nights > 0 && (
        <div className="mt-6 pt-5" style={{ borderTop: `1px solid ${C.kum}` }}>
          <div className="flex items-center gap-3 mb-4">
            <ArchWindow room={room} size={34} />
            <p className="text-[16px]" style={{ fontFamily: SERIF, fontWeight: 600, color: C.murekkep }}>{room.name}</p>
          </div>
          <dl className="space-y-2 text-[13px]">
            {weekdayN > 0 && (
              <div className="flex justify-between"><dt style={{ color: C.soluk }}>{weekdayN} hafta içi gece × {fmtPrice(room.price)}</dt><dd className="tabular-nums" style={{ color: C.murekkep }}>{fmtPrice(weekdayN * room.price)}</dd></div>
            )}
            {weekendN > 0 && (
              <div className="flex justify-between"><dt style={{ color: C.soluk }}>{weekendN} hafta sonu gece × {fmtPrice(nightPrice(room, nightList.find(isWeekendNight)!))}</dt><dd className="tabular-nums" style={{ color: C.murekkep }}>{fmtPrice(total - weekdayN * room.price)}</dd></div>
            )}
            <div className="flex justify-between"><dt className="inline-flex items-center gap-1.5" style={{ color: C.soluk }}><Coffee size={13} /> Serpme kahvaltı</dt><dd style={{ color: C.yesil }}>Dahil</dd></div>
          </dl>
          <div className="mt-4 pt-4 flex items-baseline justify-between" style={{ borderTop: `1px dashed ${C.kum}` }}>
            <span className="text-[14px]" style={{ color: C.murekkep }}>Toplam</span>
            <span className="text-[26px] tabular-nums" style={{ fontFamily: SERIF, fontWeight: 600, color: C.mavi }}>{fmtPrice(total)}</span>
          </div>
          <p className="text-[11px] mt-1" style={{ color: C.soluk }}>Vergiler dahil. Ödeme girişte otelde alınır.</p>
        </div>
      )}

      {canContinue && (
        <button type="button" onClick={onContinue} className="mt-6 w-full h-12 text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: C.mavi, color: '#fff', borderRadius: 999, outlineColor: C.mavi }}>
          Bilgilerinizi girin
        </button>
      )}
      {!room && checkIn && checkOut && (
        <p className="mt-6 text-[13px]" style={{ color: C.soluk }}>Devam etmek için soldaki listeden bir oda seçin.</p>
      )}
    </aside>
  );
}

/* ── misafir bilgileri ── */

function GuestForm({ room, checkIn, checkOut, adults, children, onBack, onSubmit }: {
  room: Room; checkIn: string; checkOut: string; adults: number; children: number;
  onBack: () => void; onSubmit: (info: { guest: string; phone: string; arrival: string; note?: string }) => void;
}) {
  const [f, setF] = useState({ guest: '', phone: '', arrival: ARRIVALS[1], note: '' });
  const [err, setErr] = useState<{ guest?: string; phone?: string }>({});
  const input = (bad?: boolean) => ({ border: `1.5px solid ${bad ? C.hata : C.kum}`, borderRadius: 10, color: C.murekkep, background: '#fff', outlineColor: C.mavi });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof err = {};
    if (f.guest.trim().split(/\s+/).length < 2) next.guest = 'Ad ve soyadınızı birlikte yazın.';
    if (!/^0?5\d{9}$/.test(f.phone.replace(/\D/g, ''))) next.phone = 'Cep telefonunuzu 05 ile başlayarak yazın, örneğin 0555 123 45 67.';
    setErr(next);
    if (Object.keys(next).length) return;
    onSubmit({ guest: f.guest.trim(), phone: f.phone.trim(), arrival: f.arrival, note: f.note.trim() || undefined });
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-xl">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[13px] mb-5 focus-visible:outline-2" style={{ color: C.mavi, outlineColor: C.mavi }}>
        <ChevronLeft size={15} /> Tarih ve odayı değiştir
      </button>
      <h2 className="text-[26px] leading-tight" style={{ fontFamily: SERIF, fontWeight: 500, color: C.murekkep }}>Rezervasyonu kimin adına yapalım?</h2>
      <p className="text-[13px] mt-1.5 mb-7" style={{ color: C.soluk }}>
        {room.name}, {fmtDate(checkIn, { day: 'numeric', month: 'long' })} – {fmtDate(checkOut, { day: 'numeric', month: 'long' })}, {adults + children} kişi
      </p>

      <div className="space-y-5">
        <label className="block">
          <span className="block text-[13px] font-semibold mb-1.5" style={{ color: C.murekkep }}>Ad soyad</span>
          <input value={f.guest} onChange={e => setF({ ...f, guest: e.target.value })} autoComplete="name" aria-invalid={!!err.guest} className="w-full h-12 px-4 text-[15px] focus-visible:outline-2" style={input(!!err.guest)} />
          {err.guest && <span className="block text-[12px] mt-1.5" style={{ color: C.hata }}>{err.guest}</span>}
        </label>
        <label className="block">
          <span className="block text-[13px] font-semibold mb-1.5" style={{ color: C.murekkep }}>Cep telefonu</span>
          <input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="0555 123 45 67" aria-invalid={!!err.phone} className="w-full h-12 px-4 text-[15px] focus-visible:outline-2" style={input(!!err.phone)} />
          <span className="block text-[12px] mt-1.5" style={{ color: err.phone ? C.hata : C.soluk }}>{err.phone ?? 'Rezervasyon onayını bu numaraya göndeririz.'}</span>
        </label>
        <fieldset>
          <legend className="text-[13px] font-semibold mb-2" style={{ color: C.murekkep }}>Tahmini varış saatiniz</legend>
          <div className="flex flex-wrap gap-2">
            {ARRIVALS.map(a => (
              <button key={a} type="button" onClick={() => setF({ ...f, arrival: a })} aria-pressed={f.arrival === a} className="h-10 px-4 text-[13px] font-medium focus-visible:outline-2" style={{ borderRadius: 999, outlineColor: C.mavi, border: `1.5px solid ${f.arrival === a ? C.mavi : C.kum}`, background: f.arrival === a ? C.maviSoft : '#fff', color: C.murekkep }}>
                {a}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="block text-[13px] font-semibold mb-1.5" style={{ color: C.murekkep }}>Otele notunuz <span style={{ color: C.soluk, fontWeight: 400 }}>(isteğe bağlı)</span></span>
          <textarea value={f.note} onChange={e => setF({ ...f, note: e.target.value })} rows={3} placeholder="Örneğin yıl dönümümüz, erken giriş rica ediyoruz." className="w-full px-4 py-3 text-[15px] resize-none focus-visible:outline-2" style={input()} />
        </label>
        <p className="text-[12px]" style={{ color: C.soluk }}>Demo: bilgileriniz yalnızca bu tarayıcıda saklanır. Gerçek ad ve numara yazmanız gerekmez.</p>
        <button type="submit" className="w-full sm:w-auto h-12 px-8 text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: C.mavi, color: '#fff', borderRadius: 999, outlineColor: C.mavi }}>
          Rezervasyonu tamamla
        </button>
      </div>
    </form>
  );
}

function Confirmation({ booking, onNew, onOpenPanel }: { booking: HBooking; onNew: () => void; onOpenPanel: () => void }) {
  const room = roomOf(booking.roomId);
  const nights = diffDays(booking.checkIn, booking.checkOut);
  return (
    <div className="px-5 sm:px-10 py-12 sm:py-16">
      <div className="max-w-2xl mx-auto grid sm:grid-cols-[auto_1fr] gap-8 items-start">
        <ArchWindow room={room} size={120} />
        <div>
          <p className="text-[13px] inline-flex items-center gap-1.5 font-semibold" style={{ color: C.yesil }}>
            <Check size={15} strokeWidth={2.6} /> Rezervasyon talebiniz alındı
          </p>
          <h2 className="text-[32px] leading-tight mt-2" style={{ fontFamily: SERIF, fontWeight: 500, color: C.murekkep }}>
            {booking.guest.split(' ')[0]}, sizi {fmtDate(booking.checkIn, { day: 'numeric', month: 'long' })} günü bekliyoruz.
          </h2>
          <p className="text-[14px] mt-3 leading-relaxed" style={{ color: C.soluk }}>
            Otel rezervasyonunuzu onayladığında {booking.phone} numarasına mesaj gönderilir (demo).
          </p>
          <dl className="mt-7 grid grid-cols-2 gap-px overflow-hidden" style={{ background: C.kum, border: `1px solid ${C.kum}`, borderRadius: 12 }}>
            {[
              ['Rezervasyon kodu', booking.code],
              ['Oda', room.name],
              ['Tarihler', `${fmtDate(booking.checkIn, { day: 'numeric', month: 'short' })} – ${fmtDate(booking.checkOut, { day: 'numeric', month: 'short' })}, ${nights} gece`],
              ['Toplam', fmtPrice(stayTotal(room, booking.checkIn, booking.checkOut))],
            ].map(([k, v]) => (
              <div key={k} className="px-4 py-3.5" style={{ background: '#fff' }}>
                <dt className="text-[11px]" style={{ color: C.soluk }}>{k}</dt>
                <dd className="text-[15px] font-semibold mt-0.5" style={{ color: C.murekkep }}>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button type="button" onClick={onOpenPanel} className="h-12 px-6 text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: C.mavi, color: '#fff', borderRadius: 999, outlineColor: C.mavi }}>
              Otel panelinde görün
            </button>
            <button type="button" onClick={onNew} className="h-12 px-6 text-[14px] font-semibold focus-visible:outline-2" style={{ border: `1.5px solid ${C.kum}`, color: C.murekkep, borderRadius: 999, outlineColor: C.mavi }}>
              Yeni rezervasyon
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── otel paneli: rezervasyon şeridi ── */

const DAYS_VISIBLE = 14;
const CELL = 64;
const ROOM_COL = 150;

function barStyle(status: Status, tint: string): React.CSSProperties {
  switch (status) {
    case 'bekliyor': return { background: '#fff', border: `1.5px dashed ${tint}`, color: C.murekkep };
    case 'konakliyor': return { background: C.yesil, border: `1.5px solid ${C.yesil}`, color: '#fff' };
    case 'ayrildi': return { background: C.kumSoft, border: `1.5px solid ${C.kum}`, color: C.soluk };
    default: return { background: C.mavi, border: `1.5px solid ${C.mavi}`, color: '#fff' };
  }
}

function HotelPanel({ state, setState, todayKey }: {
  state: HotelState; setState: (fn: (s: HotelState) => HotelState) => void; todayKey: string;
}) {
  const [start, setStart] = useState(() => addDays(todayKey, -2));
  const [selected, setSelected] = useState<string | null>(null);
  const days = Array.from({ length: DAYS_VISIBLE }, (_, i) => addDays(start, i));
  const end = addDays(start, DAYS_VISIBLE);
  const live = state.bookings.filter(active);

  const arrivals = live.filter(b => b.checkIn === todayKey && b.status !== 'ayrildi');
  const departures = live.filter(b => b.checkOut === todayKey);
  const tonight = ROOMS.filter(r => nightTaken(state, r.id, todayKey)).length;
  const pending = live.filter(b => b.status === 'bekliyor').sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const horizon = addDays(todayKey, 30);
  const revenue30 = live.reduce((sum, b) => {
    const r = roomOf(b.roomId);
    return sum + nightsOf(b.checkIn, b.checkOut).filter(k => k >= todayKey && k < horizon).reduce((s, k) => s + nightPrice(r, k), 0);
  }, 0);

  const setStatus = (id: string, status: Status) => setState(s => ({ bookings: s.bookings.map(b => (b.id === id ? { ...b, status } : b)) }));
  const sel = state.bookings.find(b => b.id === selected) ?? null;

  return (
    <div className="px-4 sm:px-8 py-7">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden mb-7" style={{ background: C.kum, border: `1px solid ${C.kum}`, borderRadius: 14 }}>
        {[
          ['Bugün gelecekler', String(arrivals.length), arrivals.length ? arrivals.map(b => b.guest.split(' ')[0]).join(', ') : 'Giriş yok'],
          ['Bugün ayrılacaklar', String(departures.length), departures.length ? departures.map(b => b.guest.split(' ')[0]).join(', ') : 'Çıkış yok'],
          ['Bu gece dolu oda', `${tonight} / ${ROOMS.length}`, `%${Math.round((tonight / ROOMS.length) * 100)} doluluk`],
          ['Önümüzdeki 30 gün', fmtPrice(revenue30), 'Kesinleşen ve bekleyen gelir'],
        ].map(([k, v, hint]) => (
          <div key={k} className="px-5 py-4" style={{ background: '#fff' }}>
            <p className="text-[12px]" style={{ color: C.soluk }}>{k}</p>
            <p className="text-[26px] tabular-nums leading-tight mt-1" style={{ fontFamily: SERIF, fontWeight: 600, color: C.murekkep }}>{v}</p>
            <p className="text-[11px] mt-0.5 truncate" style={{ color: C.soluk }}>{hint}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="text-[22px]" style={{ fontFamily: SERIF, fontWeight: 500, color: C.murekkep }}>Rezervasyon şeridi</h2>
        <div className="flex items-center gap-1.5">
          <button type="button" aria-label="Bir hafta geri" onClick={() => setStart(addDays(start, -7))} className="w-10 h-10 flex items-center justify-center focus-visible:outline-2" style={{ border: `1px solid ${C.kum}`, borderRadius: 999, color: C.mavi, outlineColor: C.mavi }}><ChevronLeft size={16} /></button>
          <button type="button" onClick={() => setStart(addDays(todayKey, -2))} className="h-10 px-4 text-[13px] font-semibold focus-visible:outline-2" style={{ border: `1px solid ${C.kum}`, borderRadius: 999, color: C.mavi, outlineColor: C.mavi }}>Bugün</button>
          <button type="button" aria-label="Bir hafta ileri" onClick={() => setStart(addDays(start, 7))} className="w-10 h-10 flex items-center justify-center focus-visible:outline-2" style={{ border: `1px solid ${C.kum}`, borderRadius: 999, color: C.mavi, outlineColor: C.mavi }}><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className="overflow-x-auto" style={{ border: `1px solid ${C.kum}`, borderRadius: 14, background: '#fff' }}>
        <div style={{ minWidth: ROOM_COL + CELL * DAYS_VISIBLE }}>
          <div className="flex" style={{ borderBottom: `1px solid ${C.kum}` }}>
            <div className="sticky left-0 z-20 shrink-0" style={{ width: ROOM_COL, background: '#fff', borderRight: `1px solid ${C.kum}` }} />
            {days.map(k => {
              const isToday = k === todayKey;
              const d = fromKey(k).getDay();
              return (
                <div key={k} className="flex-1 text-center py-2" style={{ minWidth: CELL, background: isToday ? C.maviSoft : d === 0 || d === 6 ? '#F9FBFC' : 'transparent', borderLeft: `1px solid ${C.kumSoft}` }}>
                  <p className="text-[10px]" style={{ color: isToday ? C.mavi : C.soluk, fontWeight: isToday ? 700 : 400 }}>{isToday ? 'Bugün' : fmtDate(k, { weekday: 'short' })}</p>
                  <p className="text-[15px] tabular-nums" style={{ fontFamily: SERIF, fontWeight: 600, color: isToday ? C.mavi : C.murekkep }}>{fromKey(k).getDate()}</p>
                </div>
              );
            })}
          </div>

          {ROOMS.map(r => {
            const rowBookings = live.filter(b => b.roomId === r.id && b.checkIn < end && b.checkOut > start);
            return (
              <div key={r.id} className="flex relative" style={{ borderBottom: `1px solid ${C.kumSoft}`, height: 58 }}>
                <div className="sticky left-0 z-20 shrink-0 flex items-center gap-2.5 px-3" style={{ width: ROOM_COL, background: '#fff', borderRight: `1px solid ${C.kum}` }}>
                  <span className="w-1.5 h-7 rounded-full shrink-0" style={{ background: r.tint }} />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold truncate" style={{ color: C.murekkep }}>{r.name}</span>
                    <span className="block text-[11px]" style={{ color: C.soluk }}>{r.capacity} kişilik</span>
                  </span>
                </div>
                {days.map(k => (
                  <div key={k} className="flex-1 h-full" style={{ minWidth: CELL, borderLeft: `1px solid ${C.kumSoft}`, background: k === todayKey ? '#F2F8FC' : 'transparent' }} />
                ))}
                {rowBookings.map(b => {
                  // Otelcilik geleneği: şerit giriş günü öğleden başlar, çıkış günü öğlen biter.
                  const from = Math.max(diffDays(start, b.checkIn) + 0.5, 0);
                  const to = Math.min(diffDays(start, b.checkOut) + 0.5, DAYS_VISIBLE);
                  const isSel = b.id === selected;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelected(b.id)}
                      aria-label={`${b.guest}, ${r.name}, ${STATUS_LABEL[b.status]}`}
                      className="absolute top-[11px] h-9 px-3 text-left text-[12px] font-semibold truncate focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        ...barStyle(b.status, r.tint),
                        // Sütunlar ekran genişliğine yayıldığı için konum yüzdeyle hesaplanır.
                        left: `calc(${ROOM_COL}px + (100% - ${ROOM_COL}px) * ${from / DAYS_VISIBLE} + 2px)`,
                        width: `max(calc((100% - ${ROOM_COL}px) * ${(to - from) / DAYS_VISIBLE} - 4px), 24px)`,
                        borderRadius: 999,
                        outlineColor: C.mavi,
                        boxShadow: isSel ? `0 0 0 3px ${C.gunes}` : 'none',
                      }}
                    >
                      {b.guest}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[12px]" style={{ color: C.soluk }}>
        {(['onayli', 'bekliyor', 'konakliyor'] as Status[]).map(s => (
          <span key={s} className="inline-flex items-center gap-2">
            <span className="inline-block w-6 h-3 rounded-full" style={barStyle(s, C.mavi)} /> {STATUS_LABEL[s]}
          </span>
        ))}
        <span>Detay için şeride dokunun.</span>
      </div>

      <div className="mt-8 grid lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-[18px] mb-3" style={{ fontFamily: SERIF, fontWeight: 500, color: C.murekkep }}>
            {sel ? 'Rezervasyon detayı' : 'Onay bekleyenler'}
          </h3>
          {sel ? (
            <BookingDetail booking={sel} onClose={() => setSelected(null)} onStatus={setStatus} todayKey={todayKey} />
          ) : pending.length === 0 ? (
            <p className="text-[14px]" style={{ color: C.soluk }}>Onay bekleyen rezervasyon yok. Misafir tarafından yeni bir rezervasyon yapın.</p>
          ) : (
            <ul style={{ border: `1px solid ${C.kum}`, borderRadius: 12, background: '#fff' }}>
              {pending.map((b, i) => (
                <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-3" style={{ borderTop: i ? `1px solid ${C.kumSoft}` : 'none' }}>
                  <button type="button" onClick={() => setSelected(b.id)} className="text-left min-w-0 focus-visible:outline-2" style={{ outlineColor: C.mavi }}>
                    <span className="block text-[14px] font-semibold truncate" style={{ color: C.murekkep }}>{b.guest}</span>
                    <span className="block text-[12px]" style={{ color: C.soluk }}>
                      {roomOf(b.roomId).name}, {fmtDate(b.checkIn, { day: 'numeric', month: 'short' })} – {fmtDate(b.checkOut, { day: 'numeric', month: 'short' })}
                    </span>
                  </button>
                  <span className="flex gap-1.5 shrink-0">
                    <button type="button" onClick={() => setStatus(b.id, 'onayli')} className="h-9 px-4 text-[12px] font-semibold focus-visible:outline-2" style={{ background: C.mavi, color: '#fff', borderRadius: 999, outlineColor: C.mavi }}>Onayla</button>
                    <button type="button" aria-label={`${b.guest} rezervasyonunu reddet`} onClick={() => setStatus(b.id, 'iptal')} className="w-9 h-9 flex items-center justify-center focus-visible:outline-2" style={{ border: `1px solid ${C.kum}`, color: C.hata, borderRadius: 999, outlineColor: C.mavi }}><X size={14} /></button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="text-[18px] mb-3" style={{ fontFamily: SERIF, fontWeight: 500, color: C.murekkep }}>Bugünün hareketi</h3>
          <ul style={{ border: `1px solid ${C.kum}`, borderRadius: 12, background: '#fff' }}>
            {[...arrivals.map(b => ({ b, kind: 'Giriş' as const })), ...departures.map(b => ({ b, kind: 'Çıkış' as const }))].map(({ b, kind }, i) => (
              <li key={b.id + kind} className="flex items-center justify-between gap-3 px-4 py-3" style={{ borderTop: i ? `1px solid ${C.kumSoft}` : 'none' }}>
                <button type="button" onClick={() => setSelected(b.id)} className="text-left min-w-0 focus-visible:outline-2" style={{ outlineColor: C.mavi }}>
                  <span className="block text-[14px] font-semibold truncate" style={{ color: C.murekkep }}>{b.guest}</span>
                  <span className="block text-[12px]" style={{ color: C.soluk }}>{roomOf(b.roomId).name}{kind === 'Giriş' ? `, varış ${b.arrival}` : ''}</span>
                </button>
                <span className="text-[12px] font-semibold px-3 h-7 inline-flex items-center shrink-0" style={{ borderRadius: 999, background: kind === 'Giriş' ? C.yesilSoft : C.kumSoft, color: kind === 'Giriş' ? C.yesil : C.soluk }}>{kind}</span>
              </li>
            ))}
            {arrivals.length + departures.length === 0 && <li className="px-4 py-3 text-[14px]" style={{ color: C.soluk }}>Bugün giriş ya da çıkış yok.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

function BookingDetail({ booking: b, onClose, onStatus, todayKey }: {
  booking: HBooking; onClose: () => void; onStatus: (id: string, s: Status) => void; todayKey: string;
}) {
  const room = roomOf(b.roomId);
  const nights = diffDays(b.checkIn, b.checkOut);
  const primary = 'h-10 px-5 text-[13px] font-semibold focus-visible:outline-2';
  return (
    <div className="p-5" style={{ border: `1.5px solid ${C.mavi}`, borderRadius: 12, background: '#fff' }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[18px]" style={{ fontFamily: SERIF, fontWeight: 600, color: C.murekkep }}>{b.guest}</p>
          <p className="text-[12px] mt-0.5" style={{ color: C.soluk }}>{b.code}, {b.phone}</p>
        </div>
        <button type="button" aria-label="Detayı kapat" onClick={onClose} className="w-9 h-9 flex items-center justify-center focus-visible:outline-2" style={{ color: C.soluk, outlineColor: C.mavi }}><X size={16} /></button>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-y-3 text-[13px]">
        <div><dt style={{ color: C.soluk }}>Oda</dt><dd className="font-semibold" style={{ color: C.murekkep }}>{room.name}</dd></div>
        <div><dt style={{ color: C.soluk }}>Kişi</dt><dd className="font-semibold" style={{ color: C.murekkep }}>{b.adults} yetişkin{b.children ? `, ${b.children} çocuk` : ''}</dd></div>
        <div><dt style={{ color: C.soluk }}>Tarihler</dt><dd className="font-semibold" style={{ color: C.murekkep }}>{fmtDate(b.checkIn, { day: 'numeric', month: 'short' })} – {fmtDate(b.checkOut, { day: 'numeric', month: 'short' })}, {nights} gece</dd></div>
        <div><dt style={{ color: C.soluk }}>Tutar</dt><dd className="font-semibold tabular-nums" style={{ color: C.murekkep }}>{fmtPrice(stayTotal(room, b.checkIn, b.checkOut))}</dd></div>
        <div><dt style={{ color: C.soluk }}>Varış</dt><dd className="font-semibold" style={{ color: C.murekkep }}>{b.arrival}</dd></div>
        <div><dt style={{ color: C.soluk }}>Durum</dt><dd className="font-semibold" style={{ color: b.status === 'iptal' ? C.hata : C.mavi }}>{STATUS_LABEL[b.status]}</dd></div>
      </dl>
      {b.note && <p className="mt-3 text-[13px] px-3 py-2" style={{ background: C.kumSoft, borderRadius: 8, color: C.murekkep }}>{b.note}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        {b.status === 'bekliyor' && <button type="button" onClick={() => onStatus(b.id, 'onayli')} className={primary} style={{ background: C.mavi, color: '#fff', borderRadius: 999, outlineColor: C.mavi }}>Onayla</button>}
        {b.status === 'onayli' && b.checkIn <= todayKey && <button type="button" onClick={() => onStatus(b.id, 'konakliyor')} className={primary} style={{ background: C.yesil, color: '#fff', borderRadius: 999, outlineColor: C.mavi }}>Misafiri içeri al</button>}
        {b.status === 'konakliyor' && <button type="button" onClick={() => onStatus(b.id, 'ayrildi')} className={primary} style={{ background: C.mavi, color: '#fff', borderRadius: 999, outlineColor: C.mavi }}>Çıkışı yap</button>}
        {(b.status === 'bekliyor' || b.status === 'onayli') && (
          <button type="button" onClick={() => { onStatus(b.id, 'iptal'); onClose(); }} className={primary} style={{ border: `1.5px solid ${C.kum}`, color: C.hata, borderRadius: 999, outlineColor: C.mavi }}>Rezervasyonu iptal et</button>
        )}
      </div>
      {b.status === 'onayli' && b.checkIn > todayKey && (
        <p className="mt-3 text-[12px]" style={{ color: C.soluk }}>Misafiri içeri alma, giriş günü geldiğinde açılır.</p>
      )}
    </div>
  );
}
