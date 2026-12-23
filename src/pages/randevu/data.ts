/* ──────────────────────────────────────────────────────────────
   Mira Kuaför & Güzellik demo — salon randevu sistemi veri modeli ve kuralları.
   Tüm veriler ziyaretçinin tarayıcısında (localStorage) tutulur.
   ────────────────────────────────────────────────────────────── */

/** Demo banka bilgisi; gerçek bir hesap değildir. */
export const SALON_BANK = { name: 'Mira Kuaför ve Güzellik Ltd. Şti.', bank: 'Örnek Bankası (demo)', iban: 'TR00 0000 0000 0000 0000 0000 00' };
export const IBAN_DEADLINE_HOURS = 24;

export const SALON = {
  name: 'Mira Kuaför & Güzellik',
  place: 'Nişantaşı, İstanbul',
  email: 'randevu@mirakuafor.example',
  phone: '0212 000 00 00',
};

export type Status = 'bekliyor' | 'onayli' | 'geldi' | 'islemde' | 'tamamlandi' | 'gelmedi' | 'iptal';
export type Channel = 'Online' | 'Telefon' | 'Salonda' | 'Instagram';
export type Category = 'Saç' | 'Renk' | 'Tırnak' | 'Cilt ve bakım';
export type PrepayMethod = 'online' | 'iban';
/** Haftanın günü (0 pazar … 6 cumartesi) → [başlangıç, bitiş] dakika ya da izinli. */
export type Week = Record<number, [number, number] | null>;

export interface Service { id: string; cat: Category; name: string; duration: number; price: number; staffIds: string[]; prepay: boolean; note?: string }
export interface Staff { id: string; name: string; title: string; color: string; week: Week; breakAt: number }
export interface Client { id: string; first: string; last: string; phone: string; email: string; tags: string[]; note?: string }
export interface Sale { serviceTotal: number; products: { name: string; price: number }[]; discountPct: number; total: number }
export interface Appointment {
  id: string; code: string; clientId: string; staffId: string; date: string; start: number; serviceIds: string[];
  status: Status; channel: Channel; deposit: number; createdAt: number; note?: string; sale?: Sale;
  /** Ön ödemenin nasıl alınacağı: online kartla anında ya da IBAN'a havaleyle (salon onaylar). */
  depositMethod?: PrepayMethod;
  /** İptalin nedeni (ör. kapora süresinde ulaşmadı); müşteri ve salon ekranlarında gösterilir. */
  cancelReason?: string;
}
export interface Block { id: string; staffId: string; date: string; start: number; end: number; reason: string }
export interface Payment { id: string; ref: string; code: string; kind: 'onodeme' | 'iade' | 'tahsilat'; method: 'Online kart' | 'Kart' | 'Nakit' | 'Havale'; amount: number; last4?: string; at: number; note?: string }
export interface Message { id: string; channel: 'SMS' | 'E-posta'; to: string; kind: 'onay' | 'hatirlatma' | 'iptal' | 'saat-degisti' | 'tesekkur'; subject: string; code: string; at: number }
export interface State {
  appointments: Appointment[]; clients: Client[]; services: Service[]; staff: Staff[];
  blocks: Block[]; payments: Payment[]; messages: Message[]; autoConfirm: boolean;
  /** Salonun ön ödeme yöntemi; eski kayıtlarda yoksa online kart kabul edilir. */
  prepayMethod?: PrepayMethod;
}

const H = (h: number, m = 0) => h * 60 + m;

export const INITIAL_SERVICES: Service[] = [
  { id: 'kesim', cat: 'Saç', name: 'Kadın saç kesimi', duration: 45, price: 900, staffIds: ['selin', 'burcu'], prepay: false },
  { id: 'fon', cat: 'Saç', name: 'Fön', duration: 30, price: 450, staffIds: ['selin', 'burcu', 'deniz'], prepay: false },
  { id: 'topuz', cat: 'Saç', name: 'Topuz ve özel gün saçı', duration: 60, price: 1500, staffIds: ['burcu'], prepay: false },
  { id: 'dipboya', cat: 'Renk', name: 'Dip boya', duration: 90, price: 1800, staffIds: ['selin', 'burcu'], prepay: false },
  { id: 'balyaj', cat: 'Renk', name: 'Balyaj', duration: 180, price: 4500, staffIds: ['selin'], prepay: true, note: 'Uzun işlem; %20 ön ödeme alınır.' },
  { id: 'keratin', cat: 'Cilt ve bakım', name: 'Keratin bakım', duration: 120, price: 3200, staffIds: ['burcu'], prepay: true, note: 'Uzun işlem; %20 ön ödeme alınır.' },
  { id: 'manikur', cat: 'Tırnak', name: 'Manikür', duration: 45, price: 550, staffIds: ['ece'], prepay: false },
  { id: 'kalici', cat: 'Tırnak', name: 'Kalıcı oje', duration: 60, price: 750, staffIds: ['ece'], prepay: false },
  { id: 'protez', cat: 'Tırnak', name: 'Protez tırnak', duration: 90, price: 1400, staffIds: ['ece'], prepay: false },
  { id: 'cilt', cat: 'Cilt ve bakım', name: 'Cilt bakımı', duration: 60, price: 1200, staffIds: ['ece'], prepay: false },
  { id: 'kas', cat: 'Cilt ve bakım', name: 'Kaş alımı', duration: 15, price: 250, staffIds: ['ece', 'deniz'], prepay: false },
];
export const CATEGORIES: Category[] = ['Saç', 'Renk', 'Tırnak', 'Cilt ve bakım'];

export const INITIAL_STAFF: Staff[] = [
  { id: 'selin', name: 'Selin', title: 'Saç tasarım ve renk uzmanı', color: '#6E2442', week: { 0: null, 1: null, 2: [H(10), H(19)], 3: [H(10), H(19)], 4: [H(10), H(19)], 5: [H(10), H(19)], 6: [H(10), H(19)] }, breakAt: H(13, 30) },
  { id: 'burcu', name: 'Burcu', title: 'Kuaför, keratin uzmanı', color: '#B5577A', week: { 0: [H(11), H(18)], 1: null, 2: null, 3: [H(11), H(20)], 4: [H(11), H(20)], 5: [H(11), H(20)], 6: [H(11), H(20)] }, breakAt: H(14, 30) },
  { id: 'ece', name: 'Ece', title: 'Tırnak ve cilt bakım uzmanı', color: '#C9897A', week: { 0: [H(11), H(18)], 1: null, 2: [H(10), H(18)], 3: [H(10), H(18)], 4: null, 5: [H(10), H(18)], 6: [H(10), H(18)] }, breakAt: H(13) },
  { id: 'deniz', name: 'Deniz', title: 'Kuaför', color: '#7D6B8F', week: { 0: [H(12), H(19)], 1: null, 2: null, 3: null, 4: null, 5: [H(12), H(20)], 6: [H(12), H(20)] }, breakAt: H(15) },
];

export const BREAK_LEN = 30;
export const BUFFER = 10; // randevular arası hazırlık
export const STEP = 15;
export const DAY_START = H(9);
export const DAY_END = H(21);
export const PREPAY_RATE = 0.2;
export const FREE_CANCEL_HOURS = 12;
export const PRODUCTS = [{ name: 'Onarıcı şampuan', price: 650 }, { name: 'Saç serumu', price: 890 }, { name: 'Isı koruyucu sprey', price: 540 }];
export const CLIENT_TAGS = ['Düzenli', 'VIP', 'Hassas cilt', 'Alerji'];

export const STATUS_LABEL: Record<Status, string> = {
  bekliyor: 'Onay bekliyor', onayli: 'Onaylı', geldi: 'Geldi', islemde: 'İşlemde', tamamlandi: 'Tamamlandı', gelmedi: 'Gelmedi', iptal: 'İptal',
};

/* ── tarih ── */

const pad = (n: number) => String(n).padStart(2, '0');
export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
export const fmtTime = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const fmtDate = (k: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => fromKey(k).toLocaleDateString('tr-TR', o);
export const fmtDateTime = (t: number) => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const money = (n: number) => `${new Intl.NumberFormat('tr-TR').format(Math.round(n))} ₺`;
export const todayKey = () => toKey(new Date());
export const weekday = (k: string) => fromKey(k).getDay();
const rand4 = () => Math.random().toString(36).slice(2, 6).toUpperCase();
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const newCode = () => `MR-${rand4()}`;
export const newRef = () => `ODM-${rand4()}${Math.floor(Math.random() * 10)}`;
export const startsAt = (a: { date: string; start: number }) => fromKey(a.date).getTime() + a.start * 60_000;

/* ── hizmet, süre, fiyat ── */

export const svcOf = (s: State, id: string) => s.services.find(x => x.id === id)!;
export const staffOf = (s: State, id: string) => s.staff.find(x => x.id === id)!;
export const clientOf = (s: State, id: string) => s.clients.find(x => x.id === id)!;
export const clientName = (s: State, a: Appointment) => { const c = clientOf(s, a.clientId); return `${c.first} ${c.last}`; };
export const durationOf = (s: State, ids: string[]) => ids.reduce((sum, id) => sum + svcOf(s, id).duration, 0);
export const priceOf = (s: State, ids: string[]) => ids.reduce((sum, id) => sum + svcOf(s, id).price, 0);
/** Ön ödeme yalnızca ön ödemeli hizmetlerin (ör. balyaj) tutarı üzerinden alınır; sepetteki fön, kesim gibi hizmetler dahil edilmez. */
export const prepayOf = (s: State, ids: string[]) => Math.round(ids.filter(id => svcOf(s, id).prepay).reduce((t, id) => t + svcOf(s, id).price, 0) * PREPAY_RATE / 10) * 10;
/** Seçilen hizmetlerin hepsini yapabilen uzmanlar. */
export const eligibleStaff = (s: State, ids: string[]) => s.staff.filter(st => ids.every(id => svcOf(s, id).staffIds.includes(st.id)));

/* ── müsaitlik ── */

export const blocking = (a: Appointment) => a.status === 'bekliyor' || a.status === 'onayli' || a.status === 'geldi' || a.status === 'islemde';
const overlaps = (a: number, b: number, c: number, d: number) => a < d && c < b;

/** Uzmanın o gün dolu olduğu aralıklar (mola, kapatılan saat, randevu + hazırlık payı). */
export function busy(s: State, staffId: string, date: string, ignoreId?: string): [number, number][] {
  const st = staffOf(s, staffId);
  const list: [number, number][] = [[st.breakAt, st.breakAt + BREAK_LEN]];
  s.blocks.forEach(b => { if (b.staffId === staffId && b.date === date) list.push([b.start, b.end]); });
  s.appointments.forEach(a => {
    if (a.id !== ignoreId && blocking(a) && a.staffId === staffId && a.date === date) list.push([a.start, a.start + durationOf(s, a.serviceIds) + BUFFER]);
  });
  return list;
}
export const shiftOf = (s: State, staffId: string, date: string) => staffOf(s, staffId).week[weekday(date)] ?? null;

export function freeSlots(s: State, staffId: string, date: string, dur: number, minStart = -1, ignoreId?: string) {
  const shift = shiftOf(s, staffId, date);
  if (!shift || dur === 0) return [];
  const taken = busy(s, staffId, date, ignoreId);
  const out: number[] = [];
  for (let t = shift[0]; t + dur <= shift[1]; t += STEP) {
    if (t < minStart) continue;
    if (!taken.some(([a, b]) => overlaps(t, t + dur, a, b))) out.push(t);
  }
  return out;
}
export const minStartFor = (date: string, today: string) => {
  if (date !== today) return -1;
  const n = new Date();
  return Math.ceil((n.getHours() * 60 + n.getMinutes() + 30) / STEP) * STEP;
};
/** Seçili uzman ya da "fark etmez" için birleşik uygun saatler. */
export function slotsFor(s: State, ids: string[], staffId: string | 'any', date: string, today: string, ignoreId?: string) {
  const dur = durationOf(s, ids);
  const pool = staffId === 'any' ? eligibleStaff(s, ids).map(x => x.id) : [staffId];
  const set = new Set<number>();
  pool.forEach(id => freeSlots(s, id, date, dur, minStartFor(date, today), ignoreId).forEach(t => set.add(t)));
  return [...set].sort((a, b) => a - b);
}
/** "Fark etmez" seçildiğinde o saate en az yoğun uzmanı ata. */
export function assignStaff(s: State, ids: string[], date: string, start: number, today: string) {
  const dur = durationOf(s, ids);
  const free = eligibleStaff(s, ids).filter(st => freeSlots(s, st.id, date, dur, minStartFor(date, today)).includes(start));
  const load = (id: string) => s.appointments.filter(a => a.staffId === id && a.date === date && blocking(a)).length;
  return free.sort((a, b) => load(a.id) - load(b.id))[0]?.id;
}
export function firstAvailable(s: State, ids: string[], staffId: string | 'any', today: string, days = 21) {
  for (let i = 0; i < days; i++) {
    const d = addDays(today, i);
    const sl = slotsFor(s, ids, staffId, d, today);
    if (sl.length) return { date: d, start: sl[0] };
  }
  return null;
}

/* ── ödeme ve iptal ── */

export const depositHeld = (s: State, code: string) => s.payments.filter(p => p.code === code).reduce((a, p) => a + (p.kind === 'onodeme' ? p.amount : p.kind === 'iade' ? -p.amount : 0), 0);
export function cancelTerms(s: State, a: Appointment, now: number) {
  const held = depositHeld(s, a.code);
  const hoursLeft = (startsAt(a) - now) / 3_600_000;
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

/* ── müşteri ── */

export function clientStats(s: State, clientId: string) {
  const list = s.appointments.filter(a => a.clientId === clientId);
  const done = list.filter(a => a.status === 'tamamlandi');
  return {
    visits: done.length, noShows: list.filter(a => a.status === 'gelmedi').length,
    last: done.map(a => a.date).sort().pop(), spend: done.reduce((t, a) => t + (a.sale?.total ?? 0), 0),
    upcoming: list.filter(a => a.status === 'onayli' || a.status === 'bekliyor').length,
  };
}
export function upsertClient(s: State, c: Omit<Client, 'id' | 'tags'>): [State, string] {
  const norm = (p: string) => p.replace(/\D/g, '').slice(-10);
  const hit = s.clients.find(x => norm(x.phone) === norm(c.phone));
  if (hit) return [{ ...s, clients: s.clients.map(x => (x.id === hit.id ? { ...x, first: c.first || x.first, last: c.last || x.last, email: c.email || x.email } : x)) }, hit.id];
  const id = uid();
  return [{ ...s, clients: [...s.clients, { ...c, id, tags: [] }] }, id];
}

/* ── işlemler ── */

export const prepayMethodOf = (s: State): PrepayMethod => s.prepayMethod ?? 'online';
/** IBAN kaporası henüz salona ulaşmamış randevu. */
export const awaitingTransfer = (s: State, a: Appointment) => a.depositMethod === 'iban' && a.deposit > 0 && a.status === 'bekliyor' && depositHeld(s, a.code) === 0;

const smsConfirm = (s: State, a: Appointment) => a.depositMethod === 'iban' && a.deposit > 0
  ? `${SALON.name}: ${fmtDate(a.date, { day: 'numeric', month: 'long' })} ${fmtTime(a.start)} randevunuz için ${money(a.deposit)} kaporayı ${IBAN_DEADLINE_HOURS} saat içinde ${SALON_BANK.iban} IBAN'a (alıcı: ${SALON_BANK.name}) açıklamaya ${a.code} yazarak gönderin. Kapora ulaşınca randevunuz onaylanır.`
  :
  `${SALON.name}: ${fmtDate(a.date, { day: 'numeric', month: 'long' })} ${fmtTime(a.start)}, ${staffOf(s, a.staffId).name} ile randevunuz ${a.status === 'bekliyor' ? 'alındı, onaylandığında haber vereceğiz' : 'onaylandı'}. Kod ${a.code}`;

export function addAppointment(s: State, a: Appointment, card?: { last4: string }): State {
  const at = Date.now();
  const c = clientOf(s, a.clientId);
  const msgs: Message[] = [{ id: uid(), channel: 'SMS', to: c.phone, kind: 'onay', subject: smsConfirm(s, a), code: a.code, at }];
  if (c.email) msgs.push({ id: uid(), channel: 'E-posta', to: c.email, kind: 'onay', subject: `Randevunuz ${a.status === 'bekliyor' ? 'alındı' : 'onaylandı'}, ${a.code}`, code: a.code, at: at + 1 });
  return {
    ...s,
    appointments: [...s.appointments, a],
    payments: a.deposit && card ? [...s.payments, { id: uid(), ref: newRef(), code: a.code, kind: 'onodeme', method: 'Online kart', amount: a.deposit, last4: card.last4, at }] : s.payments,
    messages: a.channel === 'Salonda' ? s.messages : [...s.messages, ...msgs],
  };
}
/** IBAN kaporasının son gönderim anı (talep anı + 24 saat). */
export const transferDeadline = (a: Appointment) => a.createdAt + IBAN_DEADLINE_HOURS * 3_600_000;
export function timeLeftLabel(ms: number) {
  if (ms <= 0) return 'süre doldu';
  const h = Math.floor(ms / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000);
  return h ? `${h} sa ${m} dk kaldı` : `${m} dk kaldı`;
}
export const EXPIRED_REASON = 'Kapora 24 saat içinde ulaşmadığı için otomatik iptal edildi.';

/**
 * Süresi dolan IBAN kaporalı talepleri otomatik iptal eder: saat yeniden boşalır, müşteriye SMS gider.
 * Değişiklik yoksa aynı nesneyi döndürür (gereksiz kayıt ve yeniden çizimi önler).
 */
export function expireTransfers(s: State, now: number): State {
  const expired = s.appointments.filter(a => awaitingTransfer(s, a) && transferDeadline(a) <= now);
  if (!expired.length) return s;
  const ids = new Set(expired.map(a => a.id));
  return {
    ...s,
    appointments: s.appointments.map(a => (ids.has(a.id) ? { ...a, status: 'iptal', cancelReason: EXPIRED_REASON } : a)),
    messages: [...s.messages, ...expired.map(a => ({
      id: uid(), channel: 'SMS' as const, to: clientOf(s, a.clientId).phone, kind: 'iptal' as const, code: a.code, at: now,
      subject: `${SALON.name}: ${fmtDate(a.date, { day: 'numeric', month: 'long' })} ${fmtTime(a.start)} randevu talebiniz, kapora ${IBAN_DEADLINE_HOURS} saat içinde ulaşmadığı için iptal edildi. Yeniden randevu almak için sitemizi ziyaret edebilirsiniz.`,
    }))],
  };
}

/** Salon IBAN'a gelen kaporayı görünce: havale kaydı açılır, randevu onaylanır, müşteriye SMS gider. */
export function confirmTransfer(s: State, a: Appointment): State {
  const c = clientOf(s, a.clientId);
  const at = Date.now();
  return {
    ...s,
    appointments: s.appointments.map(x => (x.id === a.id ? { ...x, status: 'onayli' } : x)),
    payments: [...s.payments, { id: uid(), ref: newRef(), code: a.code, kind: 'onodeme', method: 'Havale', amount: a.deposit, at, note: 'IBAN kaporası' }],
    messages: [...s.messages, { id: uid(), channel: 'SMS', to: c.phone, kind: 'onay', subject: `${SALON.name}: ${money(a.deposit)} kaporanız ulaştı, ${fmtDate(a.date, { day: 'numeric', month: 'long' })} ${fmtTime(a.start)} randevunuz onaylandı. Kod ${a.code}`, code: a.code, at }],
  };
}

export function rescheduleAppointment(s: State, a: Appointment, date: string, start: number, staffId: string): State {
  const next = { ...a, date, start, staffId };
  const c = clientOf(s, a.clientId);
  return {
    ...s,
    appointments: s.appointments.map(x => (x.id === a.id ? next : x)),
    messages: [...s.messages, { id: uid(), channel: 'SMS', to: c.phone, kind: 'saat-degisti', subject: `${SALON.name}: Randevunuz ${fmtDate(date, { day: 'numeric', month: 'long' })} ${fmtTime(start)} olarak güncellendi (${staffOf(s, staffId).name}). Kod ${a.code}`, code: a.code, at: Date.now() }],
  };
}
export function cancelAppointment(s: State, a: Appointment, by: 'musteri' | 'salon'): State {
  const now = Date.now();
  const t = cancelTerms(s, a, now);
  const refund = by === 'salon' ? t.held : t.refund;
  const c = clientOf(s, a.clientId);
  return {
    ...s,
    appointments: s.appointments.map(x => (x.id === a.id ? { ...x, status: 'iptal' } : x)),
    payments: refund > 0 ? [...s.payments, { id: uid(), ref: newRef(), code: a.code, kind: 'iade', method: 'Online kart', amount: refund, last4: '4242', at: now, note: by === 'musteri' ? 'Müşteri iptali, ön ödeme iadesi' : 'Salon iptali, ön ödeme iadesi' }] : s.payments,
    messages: [...s.messages, { id: uid(), channel: c.email ? 'E-posta' : 'SMS', to: c.email || c.phone, kind: 'iptal', subject: `Randevunuz iptal edildi, ${a.code}`, code: a.code, at: now }],
  };
}

/** .ics takvim dosyası (randevuyu telefon takvimine eklemek için). */
export function icsFor(s: State, a: Appointment) {
  const d = fromKey(a.date);
  const st = new Date(d.getTime() + a.start * 60_000);
  const en = new Date(st.getTime() + durationOf(s, a.serviceIds) * 60_000);
  const f = (x: Date) => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mira Demo//TR', 'BEGIN:VEVENT', `UID:${a.code}@mira.example`, `DTSTART:${f(st)}`, `DTEND:${f(en)}`,
    `SUMMARY:${SALON.name}: ${a.serviceIds.map(id => svcOf(s, id).name).join(', ')}`, `LOCATION:${SALON.place}`, `DESCRIPTION:Randevu kodu ${a.code}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

/* ── örnek veri ── */

const STORAGE_KEY = 'butiq-demo-randevu-v2';

export function seed(today: string): State {
  const services = INITIAL_SERVICES.map(x => ({ ...x }));
  const staff = INITIAL_STAFF.map(x => ({ ...x, week: { ...x.week } }));
  const clientsRaw: [string, string, string[], string?][] = [
    ['Ayşe', 'Kara', ['Düzenli'], 'Boya formülü: 7.1 + 6% oksidan, 35 dk.'],
    ['Zeynep', 'Aksoy', ['VIP'], 'Sadece Selin ile çalışır.'],
    ['Melis', 'Yurt', []],
    ['Elif', 'Sönmez', ['Hassas cilt'], 'Cilt bakımında parfümsüz ürün.'],
    ['Deniz', 'Taş', []],
    ['Merve', 'Bal', ['Düzenli']],
    ['Gizem', 'Uçar', []],
    ['Seda', 'Çınar', ['Alerji'], 'Lateks alerjisi; eldiven nitril olmalı.'],
    ['Büşra', 'Eren', []],
    ['İrem', 'Göl', []],
    ['Ceren', 'Doğan', []],
  ];
  const clients: Client[] = clientsRaw.map(([first, last, tags, note], i) => ({
    id: `c${i}`, first, last, phone: `0532 600 10 ${pad(i + 10)}`, email: `${first.toLocaleLowerCase('tr-TR').replace(/[^a-z]/g, '')}@ornek.com`, tags, note,
  }));
  const s0: State = { appointments: [], clients, services, staff, blocks: [], payments: [], messages: [], autoConfirm: false };

  // Uzmanın çalıştığı ilk günleri bul
  const workDay = (staffId: string, from: number) => { for (let i = from; i < from + 14; i++) { const d = addDays(today, i); if (shiftOf(s0, staffId, d)) return d; } return addDays(today, from); };
  const now = Date.now();
  type Row = [string, number, number, string, string[], Status, Channel, string?];
  const rows: Row[] = [
    ['selin', 0, 0, '10:00', ['kesim', 'fon'], 'tamamlandi', 'Online'],
    ['selin', 0, 1, '11:30', ['dipboya'], 'onayli', 'Telefon'],
    ['selin', 0, 2, '15:00', ['balyaj'], 'onayli', 'Online'],
    ['burcu', 0, 3, '11:30', ['keratin'], 'islemde', 'Online'],
    ['burcu', 0, 4, '16:00', ['fon'], 'bekliyor', 'Online'],
    ['ece', 0, 5, '10:30', ['manikur', 'kalici'], 'geldi', 'Instagram'],
    ['ece', 0, 7, '14:00', ['cilt'], 'onayli', 'Telefon'],
    ['ece', 0, 9, '16:30', ['kas'], 'bekliyor', 'Online'],
    ['selin', 1, 6, '11:00', ['kesim'], 'onayli', 'Online'],
    ['burcu', 1, 8, '17:00', ['topuz'], 'onayli', 'Telefon', 'Nişan için.'],
    ['ece', 2, 10, '12:00', ['protez'], 'bekliyor', 'Online'],
    ['selin', -7, 0, '11:00', ['dipboya'], 'tamamlandi', 'Telefon'],
    ['selin', -14, 1, '10:30', ['balyaj'], 'tamamlandi', 'Online'],
    ['ece', -6, 2, '15:00', ['manikur'], 'gelmedi', 'Online'],
  ];
  rows.forEach(([staffId, offset, ci, t, ids, status, channel, note], i) => {
    const date = offset < 0 ? addDays(today, offset) : workDay(staffId, offset);
    const [h, m] = t.split(':').map(Number);
    const price = ids.reduce((a, id) => a + services.find(x => x.id === id)!.price, 0);
    const deposit = Math.round(ids.filter(id => services.find(x => x.id === id)!.prepay).reduce((t, id) => t + services.find(x => x.id === id)!.price, 0) * PREPAY_RATE / 10) * 10;
    const a: Appointment = {
      id: `a${i}`, code: `MR-${(52700 + i * 977).toString(36).toUpperCase().slice(-4)}`, clientId: `c${ci}`, staffId, date, start: H(h, m), serviceIds: ids,
      status, channel, deposit, createdAt: now - (30 - i) * 86_400_000, note,
      sale: status === 'tamamlandi' ? { serviceTotal: price, products: i === 0 ? [{ name: 'Saç serumu', price: 890 }] : [], discountPct: 0, total: price + (i === 0 ? 890 : 0) } : undefined,
    };
    s0.appointments.push(a);
    const c = clients[ci];
    if (deposit) s0.payments.push({ id: `p${i}`, ref: `ODM-${(81001 + i * 313).toString(36).toUpperCase().slice(-5)}`, code: a.code, kind: 'onodeme', method: 'Online kart', amount: deposit, last4: '4242', at: a.createdAt + 60_000 });
    if (a.sale) s0.payments.push({ id: `pt${i}`, ref: `ODM-${(91001 + i * 313).toString(36).toUpperCase().slice(-5)}`, code: a.code, kind: 'tahsilat', method: 'Kart', amount: a.sale.total - deposit, at: startsAt(a) + durationOf(s0, ids) * 60_000 });
    s0.messages.push({ id: `m${i}`, channel: 'SMS', to: c.phone, kind: 'onay', subject: `${SALON.name}: ${fmtDate(date, { day: 'numeric', month: 'long' })} ${fmtTime(a.start)} randevunuz ${status === 'bekliyor' ? 'alındı' : 'onaylandı'}. Kod ${a.code}`, code: a.code, at: a.createdAt + 90_000 });
    if (offset === 0 && status === 'onayli') s0.messages.push({ id: `mh${i}`, channel: 'SMS', to: c.phone, kind: 'hatirlatma', subject: `${SALON.name}: Bugün ${fmtTime(a.start)} randevunuzu hatırlatırız. Değişiklik için kodunuz ${a.code}.`, code: a.code, at: fromKey(date).getTime() + H(8) * 60_000 });
  });
  s0.blocks.push({ id: 'b1', staffId: 'burcu', date: workDay('burcu', 0), start: H(18), end: H(19), reason: 'Eğitim' });
  return s0;
}

export function loadState(): State | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const s = raw ? JSON.parse(raw) : null;
    if (s && ['appointments', 'clients', 'services', 'staff', 'blocks', 'payments', 'messages'].every(k => Array.isArray(s[k]))) return s;
  } catch { /* bozuk ya da erişilemeyen depolama */ }
  return null;
}
export function saveState(s: State) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* yok say */ } }
export function clearState() { try { localStorage.removeItem(STORAGE_KEY); } catch { /* yok say */ } }
