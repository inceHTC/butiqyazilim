/* ──────────────────────────────────────────────────────────────
   Atelye Sofra demo — restoran rezervasyon sistemi veri modeli ve kuralları.
   Tüm veriler ziyaretçinin tarayıcısında (localStorage) tutulur.
   ────────────────────────────────────────────────────────────── */

export const RESTAURANT = {
  name: 'Atelye Sofra',
  place: 'Karaköy, İstanbul',
  email: 'rezervasyon@atelyesofra.example',
  phone: '0212 000 00 00',
};

export type Area = 'Salon' | 'Pencere' | 'Loca' | 'Şef tezgâhı';
export type Shape = 'round' | 'square' | 'long' | 'booth' | 'counter';
export type RStatus = 'onayli' | 'geldi' | 'oturdu' | 'hesap' | 'kalkti' | 'gelmedi' | 'iptal';
export type Channel = 'Web sitesi' | 'Telefon' | 'Instagram' | 'Kapıdan';

export interface Table { id: string; label: string; area: Area; capacity: number; minParty: number; shape: Shape; x: number; y: number; w: number; h: number; note: string }
export interface Guest { id: string; first: string; last: string; phone: string; email: string; tags: string[]; note?: string }
export interface Reservation {
  id: string; code: string; guestId: string; date: string; time: number; party: number; area?: Area; tableId?: string;
  occasion?: string; note?: string; status: RStatus; channel: Channel; deposit: number; createdAt: number;
  seatedAt?: number; bill?: number;
}
export interface Payment { id: string; ref: string; resCode: string; kind: 'kapora' | 'iade' | 'hesap'; method: 'Online kart' | 'Kart' | 'Nakit'; amount: number; last4?: string; at: number; note?: string }
export interface Message { id: string; channel: 'E-posta' | 'SMS'; to: string; kind: 'onay' | 'hatirlatma' | 'iptal' | 'masa-hazir' | 'bekleme'; subject: string; resCode?: string; waitId?: string; at: number }
export interface WaitEntry { id: string; name: string; phone: string; party: number; date: string; time: number; quoted: number; status: 'bekliyor' | 'bildirildi' | 'oturdu' | 'vazgecti'; addedAt: number }
export interface RState { reservations: Reservation[]; guests: Guest[]; payments: Payment[]; messages: Message[]; waitlist: WaitEntry[] }

// Kroki koordinatları 800×500 viewBox içindedir.
export const TABLES: Table[] = [
  { id: 'p1', label: 'P1', area: 'Pencere', capacity: 2, minParty: 1, shape: 'round', x: 130, y: 92, w: 56, h: 56, note: 'Pencere kenarı, Haliç manzaralı' },
  { id: 'p2', label: 'P2', area: 'Pencere', capacity: 2, minParty: 1, shape: 'round', x: 260, y: 92, w: 56, h: 56, note: 'Pencere kenarı, Haliç manzaralı' },
  { id: 'p3', label: 'P3', area: 'Pencere', capacity: 2, minParty: 1, shape: 'round', x: 390, y: 92, w: 56, h: 56, note: 'Pencere kenarı, Haliç manzaralı' },
  { id: 'l1', label: 'Loca', area: 'Loca', capacity: 4, minParty: 2, shape: 'booth', x: 640, y: 92, w: 150, h: 76, note: 'Yarı kapalı loca, daha sessiz' },
  { id: 's1', label: 'S1', area: 'Salon', capacity: 4, minParty: 2, shape: 'square', x: 140, y: 236, w: 64, h: 64, note: 'Salonun ortası' },
  { id: 's2', label: 'S2', area: 'Salon', capacity: 4, minParty: 2, shape: 'square', x: 290, y: 236, w: 64, h: 64, note: 'Salonun ortası' },
  { id: 's3', label: 'S3', area: 'Salon', capacity: 4, minParty: 1, shape: 'square', x: 140, y: 366, w: 64, h: 64, note: 'Girişe yakın' },
  { id: 's4', label: 'S4', area: 'Salon', capacity: 4, minParty: 1, shape: 'square', x: 290, y: 366, w: 64, h: 64, note: 'Girişe yakın' },
  { id: 'u1', label: 'U1', area: 'Salon', capacity: 6, minParty: 4, shape: 'long', x: 500, y: 236, w: 176, h: 60, note: 'Kalabalık gruplar için uzun masa' },
  { id: 'st', label: 'Şef tezgâhı', area: 'Şef tezgâhı', capacity: 8, minParty: 2, shape: 'counter', x: 590, y: 400, w: 280, h: 40, note: 'Açık mutfağa bakan tezgâh, yalnızca tadım menüsü' },
];
export const AREAS: Area[] = ['Salon', 'Pencere', 'Loca', 'Şef tezgâhı'];

export const CLOSED_DAY = 1; // Pazartesi
export const FIRST_SEATING = 18 * 60;
export const LAST_SEATING = 22 * 60;
export const CLOSE = 24 * 60;
export const STEP = 30;
export const SLOTS = Array.from({ length: (LAST_SEATING - FIRST_SEATING) / STEP + 1 }, (_, i) => FIRST_SEATING + i * STEP);
export const MAX_PARTY = 8;
export const TASTING_PRICE = 4500;
/** Kapora: 6+ kişilik gruplar kişi başı 500 ₺, şef tezgâhı kişi başı 1.000 ₺. */
export const depositFor = (party: number, tableId?: string) => (tableId === 'st' ? party * 1000 : party >= 6 ? party * 500 : 0);
export const FREE_CANCEL_HOURS = 24;
export const OCCASIONS = ['Doğum günü', 'Yıl dönümü', 'İş yemeği', 'Evlilik teklifi'];

export const STATUS_LABEL: Record<RStatus, string> = {
  onayli: 'Onaylı', geldi: 'Geldi', oturdu: 'Masada', hesap: 'Hesap istedi', kalkti: 'Kalktı', gelmedi: 'Gelmedi', iptal: 'İptal',
};

/* ── tarih ve saat ── */

const pad = (n: number) => String(n).padStart(2, '0');
export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
export const fmtTime = (m: number) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
export const fmtDate = (k: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => fromKey(k).toLocaleDateString('tr-TR', o);
export const fmtDateTime = (t: number) => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const money = (n: number) => `${new Intl.NumberFormat('tr-TR').format(Math.round(n))} ₺`;
export const isClosed = (k: string) => fromKey(k).getDay() === CLOSED_DAY;
export const firstOpenDay = (k: string) => { let d = k; while (isClosed(d)) d = addDays(d, 1); return d; };
export const todayKey = () => toKey(new Date());
const rand4 = () => Math.random().toString(36).slice(2, 6).toUpperCase();
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const newCode = () => `AS-${rand4()}`;
export const newRef = () => `ODM-${rand4()}${Math.floor(Math.random() * 10)}`;
/** Rezervasyonun başlangıç anı (ms). */
export const startsAt = (r: { date: string; time: number }) => fromKey(r.date).getTime() + r.time * 60_000;

/* ── masa ve müsaitlik ── */

export const tableOf = (id?: string) => TABLES.find(t => t.id === id);
/** Masada kalma süresi: 4 kişiye kadar 2 saat, üzeri 2,5 saat. */
export const duration = (party: number) => (party <= 4 ? 120 : 150);
export const blocking = (r: Reservation) => r.status === 'onayli' || r.status === 'geldi' || r.status === 'oturdu' || r.status === 'hesap';
export const fits = (t: Table, party: number) => party <= t.capacity && party >= t.minParty;

export function tableFree(s: RState, tableId: string, date: string, time: number, party: number, ignoreId?: string) {
  const end = time + duration(party);
  return !s.reservations.some(r => r.id !== ignoreId && blocking(r) && r.tableId === tableId && r.date === date && r.time < end && time < r.time + duration(r.party));
}
export const occupantAt = (s: RState, tableId: string, date: string, time: number) =>
  s.reservations.find(r => blocking(r) && r.tableId === tableId && r.date === date && r.time <= time && time < r.time + duration(r.party));

/** Seçilen saat için uygun masalar (bölge tercihine göre). */
export function freeTables(s: RState, date: string, time: number, party: number, area?: Area, ignoreId?: string) {
  return TABLES.filter(t => fits(t, party) && (!area || t.area === area) && tableFree(s, t.id, date, time, party, ignoreId));
}
/** Otomatik masa: kişi sayısına uyan en küçük masa; şef tezgâhı yalnızca istenirse. */
export function bestTable(s: RState, date: string, time: number, party: number, area?: Area) {
  const list = freeTables(s, date, time, party, area).filter(t => area === 'Şef tezgâhı' || t.id !== 'st');
  return list.sort((a, b) => a.capacity - b.capacity)[0];
}

/* ── ödeme ve iptal ── */

export const paidFor = (s: RState, code: string) => s.payments.filter(p => p.resCode === code).reduce((sum, p) => sum + (p.kind === 'iade' ? -p.amount : p.amount), 0);
export const depositHeld = (s: RState, code: string) =>
  s.payments.filter(p => p.resCode === code && p.kind === 'kapora').reduce((a, p) => a + p.amount, 0) - s.payments.filter(p => p.resCode === code && p.kind === 'iade').reduce((a, p) => a + p.amount, 0);

/** Şimdi iptal edilirse kapora iadesi. */
export function cancelTerms(s: RState, r: Reservation, now: number) {
  const held = depositHeld(s, r.code);
  const hoursLeft = (startsAt(r) - now) / 3_600_000;
  const free = hoursLeft >= FREE_CANCEL_HOURS;
  return { held, free, refund: free ? held : 0, hoursLeft };
}

export function luhn(num: string) {
  const d = num.replace(/\D/g, '');
  if (d.length < 13) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) { let n = Number(d[d.length - 1 - i]); if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; } sum += n; }
  return sum % 10 === 0;
}
export const TEST_CARD = { holder: 'Test Kullanıcı', number: '4242 4242 4242 4242', exp: '12/29', cvc: '123' };
export const DECLINE_CARD = '4000 0000 0000 0002';

/* ── işlemler ── */

export const guestOf = (s: RState, id: string) => s.guests.find(g => g.id === id)!;
export const guestName = (s: RState, r: Reservation) => { const g = guestOf(s, r.guestId); return `${g.first} ${g.last}`; };
export function guestStats(s: RState, guestId: string) {
  const list = s.reservations.filter(r => r.guestId === guestId);
  return {
    visits: list.filter(r => r.status === 'kalkti').length,
    noShows: list.filter(r => r.status === 'gelmedi').length,
    upcoming: list.filter(r => r.status === 'onayli').length,
    last: list.filter(r => r.status === 'kalkti').map(r => r.date).sort().pop(),
    spend: list.reduce((a, r) => a + (r.bill ?? 0), 0),
  };
}

/** Telefon numarasına göre misafiri bul ya da oluştur (CRM). */
export function upsertGuest(s: RState, g: Omit<Guest, 'id' | 'tags'>): [RState, string] {
  const norm = (p: string) => p.replace(/\D/g, '').slice(-10);
  const hit = s.guests.find(x => norm(x.phone) === norm(g.phone));
  if (hit) return [{ ...s, guests: s.guests.map(x => (x.id === hit.id ? { ...x, first: g.first, last: g.last, email: g.email || x.email } : x)) }, hit.id];
  const id = uid();
  return [{ ...s, guests: [...s.guests, { ...g, id, tags: [] }] }, id];
}

export function addReservation(s: RState, r: Reservation, card?: { last4: string }): RState {
  const at = Date.now();
  const g = guestOf(s, r.guestId);
  const msgs: Message[] = [];
  if (g.email) msgs.push({ id: uid(), channel: 'E-posta', to: g.email, kind: 'onay', subject: `Rezervasyonunuz onaylandı, ${r.code}`, resCode: r.code, at });
  msgs.push({ id: uid(), channel: 'SMS', to: g.phone, kind: 'onay', subject: `${RESTAURANT.name}: ${fmtDate(r.date, { day: 'numeric', month: 'long' })} ${fmtTime(r.time)}, ${r.party} kişi. Kod ${r.code}`, resCode: r.code, at: at + 1 });
  return {
    ...s,
    reservations: [...s.reservations, r],
    payments: r.deposit && card ? [...s.payments, { id: uid(), ref: newRef(), resCode: r.code, kind: 'kapora', method: 'Online kart', amount: r.deposit, last4: card.last4, at }] : s.payments,
    messages: r.channel === 'Kapıdan' ? s.messages : [...s.messages, ...msgs],
  };
}

export function cancelReservation(s: RState, r: Reservation, now: number, by: 'misafir' | 'restoran'): RState {
  const t = cancelTerms(s, r, now);
  // Restoran iptal ederse kapora her durumda iade edilir; misafir iptalinde 24 saat kuralı geçerlidir.
  const refund = by === 'restoran' ? t.held : t.refund;
  const g = guestOf(s, r.guestId);
  return {
    ...s,
    reservations: s.reservations.map(x => (x.id === r.id ? { ...x, status: 'iptal' } : x)),
    payments: refund > 0 ? [...s.payments, { id: uid(), ref: newRef(), resCode: r.code, kind: 'iade', method: 'Online kart', amount: refund, last4: '4242', at: now, note: by === 'misafir' ? 'Misafir iptali, kapora iadesi' : 'Restoran iptali, kapora iadesi' }] : s.payments,
    messages: [...s.messages, { id: uid(), channel: g.email ? 'E-posta' : 'SMS', to: g.email || g.phone, kind: 'iptal', subject: `Rezervasyonunuz iptal edildi, ${r.code}`, resCode: r.code, at: now }],
  };
}

/* ── örnek veri ── */

const STORAGE_KEY = 'butiq-demo-restoran-v2';

export function seed(today: string): RState {
  const d0 = firstOpenDay(today);
  const d1 = firstOpenDay(addDays(d0, 1));
  const d2 = firstOpenDay(addDays(d1, 1));
  const past = (() => { let k = addDays(today, -7); while (isClosed(k)) k = addDays(k, -1); return k; })();
  const now = Date.now();
  const guestsRaw: [string, string, string, string[], string?][] = [
    ['Deniz', 'Akın', '0532 410 11 01', ['VIP'], 'Pencere kenarını tercih eder.'],
    ['Kaan', 'Uysal', '0533 410 11 02', []],
    ['Melis', 'Tunç', '0534 410 11 03', ['Alerji'], 'Fıstık alerjisi.'],
    ['Murat', 'Aydın', '0535 410 11 04', []],
    ['Ece', 'Bilgin', '0536 410 11 05', []],
    ['Selim', 'Karaca', '0537 410 11 06', ['VIP'], 'Hesap şirkete faturalanır.'],
    ['Burak', 'Yılmaz', '0538 410 11 07', []],
    ['Ozan', 'Er', '0539 410 11 08', []],
    ['Gizem', 'Şahin', '0541 410 11 09', []],
    ['Tolga', 'Tekin', '0542 410 11 10', ['Bebek sandalyesi']],
    ['Ajans', 'Ekibi', '0543 410 11 11', []],
    ['Can', 'Polat', '0544 410 11 12', []],
    ['Ayla', 'Demir', '0545 410 11 13', []],
  ];
  const guests: Guest[] = guestsRaw.map(([first, last, phone, tags, note], i) => ({
    id: `g${i}`, first, last, phone, email: `${first.toLocaleLowerCase('tr-TR').replace(/[^a-z]/g, '')}@ornek.com`, tags, note,
  }));
  type Row = [string, number, string, string, number, RStatus, Channel, string?, number?];
  const rows: Row[] = [
    // bugün (servis saati simülasyonu 20:00 kabul edilir)
    [d0, 0, 'p1', '19:00', 2, 'oturdu', 'Web sitesi', 'Yıl dönümü'],
    [d0, 2, 'p3', '18:00', 2, 'kalkti', 'Web sitesi', undefined, 3150],
    [d0, 3, 's1', '19:30', 4, 'oturdu', 'Telefon'],
    [d0, 4, 's2', '18:30', 3, 'hesap', 'Instagram', 'Doğum günü'],
    [d0, 6, 'u1', '19:00', 6, 'oturdu', 'Web sitesi'],
    [d0, 7, 'st', '19:30', 6, 'oturdu', 'Web sitesi'],
    [d0, 1, 'p2', '20:30', 2, 'onayli', 'Web sitesi'],
    [d0, 5, 'l1', '20:30', 4, 'onayli', 'Telefon', 'İş yemeği'],
    [d0, 11, 's3', '21:00', 2, 'onayli', 'Web sitesi'],
    [d0, 12, 's4', '18:30', 2, 'gelmedi', 'Instagram'],
    // sonraki günler
    [d1, 8, 'p1', '20:00', 2, 'onayli', 'Web sitesi'],
    [d1, 9, 's3', '19:00', 4, 'onayli', 'Telefon'],
    [d2, 10, 'st', '20:00', 8, 'onayli', 'Web sitesi', 'İş yemeği'],
    // geçmiş ziyaretler (CRM için)
    [past, 0, 'p2', '20:00', 2, 'kalkti', 'Web sitesi', undefined, 4200],
    [past, 5, 'l1', '20:30', 4, 'kalkti', 'Telefon', undefined, 9800],
    [past, 12, 's1', '19:00', 2, 'gelmedi', 'Web sitesi'],
  ];
  const reservations: Reservation[] = rows.map(([date, gi, tableId, t, party, status, channel, occasion, bill], i) => {
    const [h, m] = t.split(':').map(Number);
    return {
      id: `r${i}`, code: `AS-${(73101 + i * 911).toString(36).toUpperCase().slice(-4)}`, guestId: `g${gi}`, date, time: h * 60 + m, party,
      tableId, occasion, status, channel, deposit: depositFor(party, tableId), createdAt: now - (20 - i) * 86_400_000, bill,
      seatedAt: status === 'oturdu' || status === 'hesap' || status === 'kalkti' ? startsAt({ date, time: h * 60 + m }) + 5 * 60_000 : undefined,
      note: gi === 2 ? 'Fıstık alerjisi var.' : undefined,
    };
  });
  const payments: Payment[] = [];
  const messages: Message[] = [];
  reservations.forEach((r, i) => {
    const g = guests.find(x => x.id === r.guestId)!;
    if (r.deposit) payments.push({ id: `pk${i}`, ref: `ODM-${(55001 + i * 377).toString(36).toUpperCase().slice(-5)}`, resCode: r.code, kind: 'kapora', method: 'Online kart', amount: r.deposit, last4: '4242', at: r.createdAt + 60_000 });
    if (r.bill) payments.push({ id: `ph${i}`, ref: `ODM-${(66001 + i * 377).toString(36).toUpperCase().slice(-5)}`, resCode: r.code, kind: 'hesap', method: 'Kart', amount: r.bill - r.deposit, at: startsAt(r) + 110 * 60_000, note: r.deposit ? `Adisyon ${money(r.bill)}, kapora düşüldü` : `Adisyon ${money(r.bill)}` });
    if (r.channel !== 'Kapıdan') messages.push({ id: `m${i}`, channel: 'E-posta', to: g.email, kind: 'onay', subject: `Rezervasyonunuz onaylandı, ${r.code}`, resCode: r.code, at: r.createdAt + 90_000 });
    if (r.date === d0 && r.status === 'onayli') messages.push({ id: `ms${i}`, channel: 'SMS', to: g.phone, kind: 'hatirlatma', subject: `${RESTAURANT.name}: Bu akşam ${fmtTime(r.time)} rezervasyonunuzu hatırlatırız. İptal için kodunuz ${r.code}.`, resCode: r.code, at: fromKey(d0).getTime() + 12 * 3_600_000 });
  });
  const waitlist: WaitEntry[] = [
    { id: 'w1', name: 'Nil Karaca', phone: '0546 410 11 20', party: 2, date: d0, time: 20 * 60, quoted: 20, status: 'bekliyor', addedAt: now - 10 * 60_000 },
    { id: 'w2', name: 'Emre Koç', phone: '0547 410 11 21', party: 4, date: d0, time: 20 * 60 + 30, quoted: 35, status: 'bekliyor', addedAt: now - 4 * 60_000 },
  ];
  return { reservations, guests, payments, messages, waitlist };
}

export function loadState(): RState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const s = raw ? JSON.parse(raw) : null;
    if (s && ['reservations', 'guests', 'payments', 'messages', 'waitlist'].every(k => Array.isArray(s[k]))) return s;
  } catch { /* bozuk ya da erişilemeyen depolama */ }
  return null;
}
export function saveState(s: RState) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* yok say */ } }
export function clearState() { try { localStorage.removeItem(STORAGE_KEY); } catch { /* yok say */ } }
