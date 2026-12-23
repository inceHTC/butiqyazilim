/* ──────────────────────────────────────────────────────────────
   Mavi Koy Otel demo — veri modeli ve iş kuralları.
   Oda tipleri (satılan ürün) ile fiziksel odalar (envanter) ayrıdır.
   Tüm veriler ziyaretçinin tarayıcısında (localStorage) tutulur.
   ────────────────────────────────────────────────────────────── */

export const HOTEL = {
  name: 'Mavi Koy Otel',
  place: 'Bitez, Bodrum',
  email: 'rezervasyon@mavikoy.example',
  checkInTime: '14:00',
  checkOutTime: '12:00',
};

export type PlanId = 'esnek' | 'iadesiz';
/** opsiyon: IBAN ile ön ödemesi beklenen rezervasyon; oda 24 saat tutulur. */
export type BookingStatus = 'opsiyon' | 'onayli' | 'konakliyor' | 'ayrildi' | 'iptal' | 'gelmedi';
export type PayMethod = 'online' | 'iban';
export type Housekeeping = 'temiz' | 'kirli' | 'kontrol' | 'ariza';
export type Channel = 'Web sitesi' | 'Telefon' | 'Booking.com';

export interface RoomType {
  id: string; name: string; short: string; capacity: number; size: number; bed: string; view: string;
  base: number; amenities: string[]; scene: 'bahce' | 'deniz' | 'aile' | 'iskele';
}
export interface Room { no: string; typeId: string; floor: string; hk: Housekeeping }
export interface Extra { id: string; name: string; price: number; unit: 'konaklama' | 'kisi-gece'; note: string }
export interface Charge { id: string; label: string; amount: number; date: string }
export interface Guest { first: string; last: string; email: string; phone: string }
export interface Booking {
  id: string; code: string; typeId: string; plan: PlanId; checkIn: string; checkOut: string;
  adults: number; children: number; guest: Guest; note?: string; extras: string[];
  roomNo?: string; status: BookingStatus; channel: Channel; createdAt: number; cancelledAt?: number;
  /** Erken çıkışta odanın boşaldığı gün; folyo değişmez, envanter bu günden itibaren serbest kalır. */
  departedAt?: string;
  /** Ön ödemenin alınma yolu. */
  payMethod?: PayMethod;
  /** İptal nedeni (ör. opsiyon süresi doldu); misafir ve panel ekranlarında gösterilir. */
  cancelReason?: string;
  charges: Charge[];
}
export interface Payment {
  id: string; ref: string; bookingCode: string; kind: 'tahsilat' | 'iade';
  method: 'Online kart' | 'Resepsiyon kart' | 'Nakit' | 'Havale'; amount: number; last4?: string; at: number; note?: string;
}
export interface Email { id: string; to: string; subject: string; kind: 'onay' | 'iptal' | 'cikis' | 'hatirlatma' | 'odeme-talimati'; bookingCode: string; at: number }
export interface HotelState { bookings: Booking[]; payments: Payment[]; emails: Email[]; rooms: Room[]; /** Online ön ödeme yöntemi; yoksa kart. */ payMethod?: PayMethod }

export const ROOM_TYPES: RoomType[] = [
  { id: 'standart', name: 'Standart Bahçe Odası', short: 'Standart', capacity: 2, size: 22, bed: 'Çift kişilik yatak', view: 'Bahçe manzarası', base: 3200, amenities: ['Klima', 'Duş', 'Kahvaltı dahil'], scene: 'bahce' },
  { id: 'deniz', name: 'Deniz Manzaralı Oda', short: 'Deniz', capacity: 3, size: 26, bed: 'King yatak ve kanepe yatak', view: 'Koy manzarası, balkon', base: 4400, amenities: ['Balkon', 'Klima', 'Kahvaltı dahil'], scene: 'deniz' },
  { id: 'aile', name: 'Aile Suiti', short: 'Aile', capacity: 4, size: 45, bed: 'Çift kişilik ve iki tek kişilik yatak', view: 'Havuz manzarası, iki yatak odası', base: 6200, amenities: ['İki yatak odası', 'Oturma alanı', 'Kahvaltı dahil'], scene: 'aile' },
  { id: 'iskele', name: 'İskele Suit', short: 'İskele', capacity: 2, size: 38, bed: 'King yatak', view: 'Denize sıfır, özel iskele', base: 7800, amenities: ['Özel teras', 'Jakuzi', 'Kahvaltı dahil'], scene: 'iskele' },
];

export const INITIAL_ROOMS: Room[] = [
  { no: '101', typeId: 'standart', floor: 'Zemin', hk: 'temiz' },
  { no: '102', typeId: 'standart', floor: 'Zemin', hk: 'temiz' },
  { no: '103', typeId: 'standart', floor: 'Zemin', hk: 'temiz' },
  { no: '104', typeId: 'standart', floor: 'Zemin', hk: 'kirli' },
  { no: '201', typeId: 'deniz', floor: '1. kat', hk: 'temiz' },
  { no: '202', typeId: 'deniz', floor: '1. kat', hk: 'temiz' },
  { no: '203', typeId: 'deniz', floor: '1. kat', hk: 'kontrol' },
  { no: '301', typeId: 'aile', floor: '2. kat', hk: 'temiz' },
  { no: '302', typeId: 'aile', floor: '2. kat', hk: 'temiz' },
  { no: '401', typeId: 'iskele', floor: 'Bahçe', hk: 'temiz' },
];

export const EXTRAS: Extra[] = [
  { id: 'transfer', name: 'Havalimanı transferi', price: 1800, unit: 'konaklama', note: 'Milas-Bodrum Havalimanı, tek yön' },
  { id: 'aksam', name: 'Akşam yemeği', price: 950, unit: 'kisi-gece', note: 'Restoranımızda set menü, kişi başı gecelik' },
  { id: 'erken', name: 'Erken giriş', price: 750, unit: 'konaklama', note: 'Odaya 10:00’dan itibaren giriş' },
  { id: 'gec', name: 'Geç çıkış', price: 750, unit: 'konaklama', note: 'Odadan 16:00’ya kadar çıkış' },
];

export const PLANS: Record<PlanId, { name: string; discount: number; prepay: number; summary: string }> = {
  esnek: { name: 'Esnek', discount: 0, prepay: 0.3, summary: 'Girişten 3 gün öncesine kadar ücretsiz iptal. Şimdi %30 ön ödeme, kalanı otelde.' },
  iadesiz: { name: 'İade edilemez', discount: 0.12, prepay: 1, summary: '%12 daha uygun. Tutarın tamamı şimdi alınır, iptalde iade yapılmaz.' },
};
export const FREE_CANCEL_DAYS = 3;
export const STAY_TAX = 0.02; // Konaklama vergisi

export const STATUS_LABEL: Record<BookingStatus, string> = {
  opsiyon: 'Ödeme bekleniyor',
  onayli: 'Onaylı', konakliyor: 'Konaklıyor', ayrildi: 'Ayrıldı', iptal: 'İptal', gelmedi: 'Gelmedi',
};
export const HK_LABEL: Record<Housekeeping, string> = { temiz: 'Temiz', kirli: 'Kirli', kontrol: 'Kontrol bekliyor', ariza: 'Arızalı' };

/* ── tarih yardımcıları ── */

const pad = (n: number) => String(n).padStart(2, '0');
export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
export const diffDays = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000);
export const nightsOf = (a: string, b: string) => Array.from({ length: Math.max(diffDays(a, b), 0) }, (_, i) => addDays(a, i));
export const fmtDate = (k: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => fromKey(k).toLocaleDateString('tr-TR', o);
export const fmtDateTime = (t: number) => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const money = (n: number) => `${new Intl.NumberFormat('tr-TR').format(Math.round(n))} ₺`;
export const todayKey = () => toKey(new Date());

const rand4 = () => Math.random().toString(36).slice(2, 6).toUpperCase();
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const newCode = () => `MK-${rand4()}`;
export const newRef = () => `ODM-${rand4()}${Math.floor(Math.random() * 10)}`;

/* ── fiyat ── */

export const typeOf = (id: string) => ROOM_TYPES.find(t => t.id === id)!;
export const isWeekendNight = (k: string) => { const d = fromKey(k).getDay(); return d === 5 || d === 6; };
const round10 = (n: number) => Math.round(n / 10) * 10;

/** Gecelik oda fiyatı: cuma–cumartesi geceleri %15 hafta sonu farkı, plan indirimi uygulanır. KDV dahildir. */
export const nightRate = (typeId: string, k: string, plan: PlanId) =>
  round10(typeOf(typeId).base * (isWeekendNight(k) ? 1.15 : 1) * (1 - PLANS[plan].discount));

export interface Quote {
  nights: { date: string; amount: number }[];
  room: number; extras: { id: string; name: string; amount: number }[]; extrasTotal: number;
  tax: number; total: number; dueNow: number; dueAtHotel: number;
}

export function quote(typeId: string, plan: PlanId, checkIn: string, checkOut: string, guests: number, extraIds: string[]): Quote {
  const nights = nightsOf(checkIn, checkOut).map(date => ({ date, amount: nightRate(typeId, date, plan) }));
  const room = nights.reduce((s, n) => s + n.amount, 0);
  const extras = EXTRAS.filter(e => extraIds.includes(e.id)).map(e => ({
    id: e.id, name: e.name, amount: e.unit === 'kisi-gece' ? e.price * guests * nights.length : e.price,
  }));
  const extrasTotal = extras.reduce((s, e) => s + e.amount, 0);
  const tax = Math.round(room * STAY_TAX);
  const total = room + extrasTotal + tax;
  const dueNow = plan === 'iadesiz' ? total : Math.round(total * PLANS.esnek.prepay);
  return { nights, room, extras, extrasTotal, tax, total, dueNow, dueAtHotel: total - dueNow };
}

/* ── müsaitlik ── */

const blocksInventory = (b: Booking) => b.status === 'opsiyon' || b.status === 'onayli' || b.status === 'konakliyor' || b.status === 'ayrildi';
/** Odanın fiilen dolu olduğu son günün ertesi (erken çıkışı hesaba katar). */
export const occupiedUntil = (b: Booking) => (b.departedAt && b.departedAt < b.checkOut ? b.departedAt : b.checkOut);

/** Bir oda tipinin verilen tarih aralığında kaç odası boş (en kalabalık geceye göre). */
export function availableCount(state: HotelState, typeId: string, checkIn: string, checkOut: string, ignoreId?: string) {
  const total = state.rooms.filter(r => r.typeId === typeId && r.hk !== 'ariza').length;
  let min = total;
  for (const night of nightsOf(checkIn, checkOut)) {
    const used = state.bookings.filter(b => b.id !== ignoreId && blocksInventory(b) && b.typeId === typeId && b.checkIn <= night && night < occupiedUntil(b)).length;
    min = Math.min(min, total - used);
  }
  return Math.max(min, 0);
}

/** Fiziksel oda bu tarihlerde başka bir rezervasyona atanmış mı. */
export function roomFree(state: HotelState, roomNo: string, checkIn: string, checkOut: string, ignoreId?: string) {
  return !state.bookings.some(b => b.id !== ignoreId && blocksInventory(b) && b.roomNo === roomNo && b.checkIn < checkOut && checkIn < occupiedUntil(b));
}

/** O gece için tüm tipler içinde en düşük boş oda fiyatı (takvim için). */
export function lowestNight(state: HotelState, night: string, guests: number) {
  const prices = ROOM_TYPES.filter(t => t.capacity >= guests && availableCount(state, t.id, night, addDays(night, 1)) > 0).map(t => nightRate(t.id, night, 'esnek'));
  return prices.length ? Math.min(...prices) : null;
}

/* ── folyo ve ödeme ── */

export function bookingQuote(b: Booking) {
  return quote(b.typeId, b.plan, b.checkIn, b.checkOut, b.adults + b.children, b.extras);
}
export function paidFor(state: HotelState, code: string) {
  return state.payments.filter(p => p.bookingCode === code).reduce((s, p) => s + (p.kind === 'tahsilat' ? p.amount : -p.amount), 0);
}
export function folioTotal(b: Booking) {
  if (b.status === 'iptal' || b.status === 'gelmedi') return null;
  return bookingQuote(b).total + b.charges.reduce((s, c) => s + c.amount, 0);
}
export function balanceOf(state: HotelState, b: Booking) {
  const total = folioTotal(b);
  return total === null ? 0 : total - paidFor(state, b.code);
}
export function paymentState(state: HotelState, b: Booking): 'odendi' | 'kismi' | 'odenmedi' | 'iade' {
  if (b.status === 'iptal' || b.status === 'gelmedi') return 'iade';
  const paid = paidFor(state, b.code);
  const bal = balanceOf(state, b);
  if (bal <= 0) return 'odendi';
  return paid > 0 ? 'kismi' : 'odenmedi';
}

/* ── iptal politikası ── */

export const freeCancelUntil = (b: Booking) => addDays(b.checkIn, -FREE_CANCEL_DAYS);

/** Bugün iptal edilirse: iade tutarı ve tutulacak ceza. */
export function cancellationTerms(state: HotelState, b: Booking, today: string) {
  const paid = paidFor(state, b.code);
  if (b.status === 'opsiyon') return { free: true, refund: 0, penalty: 0, reason: 'Ön ödeme henüz yapılmadığı için iptal ücretsizdir' };
  if (b.plan === 'iadesiz') return { free: false, refund: 0, penalty: paid, reason: 'İade edilemez fiyat planı' };
  const free = today <= freeCancelUntil(b);
  if (free) return { free: true, refund: paid, penalty: 0, reason: 'Ücretsiz iptal süresi içinde' };
  const firstNight = nightRate(b.typeId, b.checkIn, b.plan);
  const penalty = Math.min(paid, firstNight);
  return { free: false, refund: paid - penalty, penalty, reason: 'Ücretsiz iptal süresi geçti, ilk gece ücreti tutulur' };
}

/* ── kart doğrulama (test modu) ── */

export function luhn(num: string) {
  const d = num.replace(/\D/g, '');
  if (d.length < 13) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}
export const TEST_CARD = { holder: 'Test Kullanıcı', number: '4242 4242 4242 4242', exp: '12/29', cvc: '123' };
export const DECLINE_CARD = '4000 0000 0000 0002';

/* ── örnek veri ── */

const STORAGE_KEY = 'butiq-demo-otel-v3';

export function seed(today: string): HotelState {
  const T = (n: number) => addDays(today, n);
  const day = 86_400_000;
  const now = Date.now();
  const mk = (i: number, typeId: string, plan: PlanId, from: number, to: number, first: string, last: string, adults: number, children: number, status: BookingStatus, channel: Channel, roomNo?: string, extras: string[] = []): Booking => ({
    id: `seed${i}`, code: `MK-${(46811 + i * 1297).toString(36).toUpperCase().slice(-4)}`, typeId, plan, checkIn: T(from), checkOut: T(to), adults, children,
    guest: { first, last, email: `${first.toLocaleLowerCase('tr-TR').replace(/[^a-z]/g, '')}@ornek.com`, phone: '0555 000 00 00' },
    extras, roomNo, status, channel, createdAt: now - (20 - i) * day, charges: [],
  });

  const bookings: Booking[] = [
    mk(1, 'deniz', 'esnek', -2, 2, 'Ayşe', 'Yalçın', 2, 0, 'konakliyor', 'Web sitesi', '201', ['aksam']),
    mk(2, 'standart', 'iadesiz', -1, 1, 'Mert', 'Kaplan', 2, 0, 'konakliyor', 'Booking.com', '102'),
    mk(3, 'aile', 'esnek', -3, 0, 'Hakan', 'Öztürk', 2, 2, 'konakliyor', 'Web sitesi', '301', ['transfer']),
    mk(4, 'deniz', 'esnek', 0, 3, 'Selin', 'Arıkan', 2, 0, 'onayli', 'Web sitesi', undefined, ['erken']),
    mk(5, 'iskele', 'iadesiz', 0, 2, 'Can', 'Erdem', 2, 0, 'onayli', 'Web sitesi'),
    mk(6, 'standart', 'esnek', 0, 1, 'Bora', 'Tan', 1, 0, 'onayli', 'Telefon'),
    mk(7, 'standart', 'esnek', 2, 5, 'Nil', 'Aydın', 2, 0, 'onayli', 'Web sitesi'),
    mk(8, 'aile', 'esnek', 4, 8, 'Emre', 'Demir', 2, 1, 'onayli', 'Booking.com'),
    mk(9, 'deniz', 'iadesiz', 6, 9, 'Zeynep', 'Koç', 2, 0, 'onayli', 'Web sitesi'),
    mk(10, 'standart', 'esnek', 8, 10, 'Gül', 'Şen', 2, 0, 'onayli', 'Web sitesi'),
    mk(11, 'standart', 'esnek', -5, -1, 'Elif', 'Sarı', 2, 0, 'ayrildi', 'Web sitesi', '104'),
    mk(12, 'deniz', 'esnek', 5, 7, 'Kerem', 'Ak', 2, 0, 'iptal', 'Web sitesi'),
  ];
  bookings[0].charges.push({ id: 'c1', label: 'Minibar', amount: 420, date: T(-1) });
  bookings[11].cancelledAt = now - 2 * day;

  const payments: Payment[] = [];
  const emails: Email[] = [];
  let pi = 0;
  const pay = (b: Booking, kind: Payment['kind'], method: Payment['method'], amount: number, at: number, note?: string) => {
    payments.push({ id: `p${pi}`, ref: `ODM-${(88123 + pi * 731).toString(36).toUpperCase().slice(-5)}`, bookingCode: b.code, kind, method, amount, last4: method === 'Online kart' ? '4242' : undefined, at, note });
    pi++;
  };
  for (const b of bookings) {
    const q = bookingQuote(b);
    if (b.channel === 'Telefon') { /* ödeme otelde */ }
    else if (b.channel === 'Booking.com') pay(b, 'tahsilat', 'Havale', q.dueNow, b.createdAt + 3600_000, 'Booking.com tahsilatı');
    else pay(b, 'tahsilat', 'Online kart', q.dueNow, b.createdAt + 60_000);
    emails.push({ id: `e${b.id}`, to: b.guest.email, subject: `Rezervasyonunuz onaylandı, ${b.code}`, kind: 'onay', bookingCode: b.code, at: b.createdAt + 90_000 });
  }
  // Ayrılan misafir kalanını resepsiyonda ödedi
  const elif = bookings[10];
  pay(elif, 'tahsilat', 'Resepsiyon kart', bookingQuote(elif).dueAtHotel, now - day);
  emails.push({ id: 'e-cikis', to: elif.guest.email, subject: `Konaklamanız için teşekkürler, ${elif.code}`, kind: 'cikis', bookingCode: elif.code, at: now - day + 600_000 });
  // İptal edilen rezervasyon ücretsiz süre içindeydi, tam iade
  const kerem = bookings[11];
  pay(kerem, 'iade', 'Online kart', bookingQuote(kerem).dueNow, kerem.cancelledAt!, 'Ücretsiz iptal iadesi');
  emails.push({ id: 'e-iptal', to: kerem.guest.email, subject: `Rezervasyonunuz iptal edildi, ${kerem.code}`, kind: 'iptal', bookingCode: kerem.code, at: kerem.cancelledAt! + 60_000 });
  // Bugün gelecek misafire hatırlatma
  emails.push({ id: 'e-hat', to: bookings[3].guest.email, subject: `Yarın görüşmek üzere, ${bookings[3].code}`, kind: 'hatirlatma', bookingCode: bookings[3].code, at: now - day / 2 });

  return { bookings, payments, emails, rooms: INITIAL_ROOMS.map(r => ({ ...r })) };
}

export function loadState(): HotelState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const s = raw ? JSON.parse(raw) : null;
    if (s && Array.isArray(s.bookings) && Array.isArray(s.payments) && Array.isArray(s.emails) && Array.isArray(s.rooms)) return s;
  } catch { /* bozuk ya da erişilemeyen depolama */ }
  return null;
}
export function saveState(s: HotelState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* yok say */ }
}
export function clearState() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* yok say */ }
}

/* ── işlemler (saf fonksiyonlar) ── */

/* ── IBAN ile ön ödeme (opsiyonlu rezervasyon) ── */

/** Demo banka bilgisi; gerçek bir hesap değildir. */
export const HOTEL_BANK = { name: 'Mavi Koy Turizm Ltd. Şti.', bank: 'Örnek Bankası (demo)', iban: 'TR00 0000 0000 0000 0000 0000 00' };
export const OPTION_HOURS = 24;
export const payMethodOf = (s: HotelState): PayMethod => s.payMethod ?? 'online';
export const optionDeadline = (b: Booking) => b.createdAt + OPTION_HOURS * 3_600_000;
export function timeLeftLabel(ms: number) {
  if (ms <= 0) return 'süre doldu';
  const h = Math.floor(ms / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000);
  return h ? `${h} sa ${m} dk kaldı` : `${m} dk kaldı`;
}
export const OPTION_EXPIRED = 'Ön ödeme 24 saat içinde ulaşmadığı için opsiyon otomatik iptal edildi.';

/** Otel IBAN'a gelen ödemeyi görünce: havale kaydı açılır, rezervasyon onaylanır, onay e-postası gider. */
export function confirmTransfer(s: HotelState, b: Booking): HotelState {
  const at = Date.now();
  return {
    ...s,
    bookings: s.bookings.map(x => (x.id === b.id ? { ...x, status: 'onayli' } : x)),
    payments: [...s.payments, { id: uid(), ref: newRef(), bookingCode: b.code, kind: 'tahsilat', method: 'Havale', amount: bookingQuote(b).dueNow, at, note: 'IBAN ön ödemesi' }],
    emails: [...s.emails, { id: uid(), to: b.guest.email, subject: `Rezervasyonunuz onaylandı, ${b.code}`, kind: 'onay', bookingCode: b.code, at }],
  };
}

/** Süresi dolan opsiyonları iptal eder; oda satışa açılır, misafire e-posta gider. Değişiklik yoksa aynı nesne döner. */
export function expireOptions(s: HotelState, now: number): HotelState {
  const expired = s.bookings.filter(b => b.status === 'opsiyon' && optionDeadline(b) <= now);
  if (!expired.length) return s;
  const ids = new Set(expired.map(b => b.id));
  return {
    ...s,
    bookings: s.bookings.map(b => (ids.has(b.id) ? { ...b, status: 'iptal', cancelledAt: now, roomNo: undefined, cancelReason: OPTION_EXPIRED } : b)),
    emails: [...s.emails, ...expired.map(b => ({ id: uid(), to: b.guest.email, subject: `Opsiyonlu rezervasyonunuz iptal edildi, ${b.code}`, kind: 'iptal' as const, bookingCode: b.code, at: now }))],
  };
}

export function createBooking(s: HotelState, b: Booking, payment: Omit<Payment, 'id' | 'ref' | 'bookingCode' | 'at'> | null): HotelState {
  const at = Date.now();
  return {
    ...s,
    bookings: [...s.bookings, b],
    payments: payment ? [...s.payments, { ...payment, id: uid(), ref: newRef(), bookingCode: b.code, at }] : s.payments,
    emails: [...s.emails, b.status === 'opsiyon'
      ? { id: uid(), to: b.guest.email, subject: `Ödeme bilgileri: rezervasyonunuz ${OPTION_HOURS} saat tutuluyor, ${b.code}`, kind: 'odeme-talimati', bookingCode: b.code, at: at + 1 }
      : { id: uid(), to: b.guest.email, subject: `Rezervasyonunuz onaylandı, ${b.code}`, kind: 'onay', bookingCode: b.code, at: at + 1 }],
  };
}

export function cancelBooking(s: HotelState, b: Booking, today: string, by: 'misafir' | 'otel'): HotelState {
  const terms = cancellationTerms(s, b, today);
  const at = Date.now();
  const lastMethod = [...s.payments].reverse().find(p => p.bookingCode === b.code && p.kind === 'tahsilat')?.method ?? 'Online kart';
  return {
    ...s,
    bookings: s.bookings.map(x => (x.id === b.id ? { ...x, status: 'iptal', cancelledAt: at, roomNo: undefined } : x)),
    payments: terms.refund > 0
      ? [...s.payments, { id: uid(), ref: newRef(), bookingCode: b.code, kind: 'iade', method: lastMethod, amount: terms.refund, last4: lastMethod === 'Online kart' ? '4242' : undefined, at, note: by === 'misafir' ? 'Misafir iptali' : 'Otel tarafından iptal' }]
      : s.payments,
    emails: [...s.emails, { id: uid(), to: b.guest.email, subject: `Rezervasyonunuz iptal edildi, ${b.code}`, kind: 'iptal', bookingCode: b.code, at: at + 1 }],
  };
}
