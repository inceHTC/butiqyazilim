import { useMemo, useState } from 'react';
import { BedDouble, Check, ChevronLeft, ChevronRight, CreditCard, Lock, Maximize2, Minus, Plus, ShieldCheck, Users } from 'lucide-react';
import {
  ROOM_TYPES, EXTRAS, PLANS, HOTEL, FREE_CANCEL_DAYS, STAY_TAX, TEST_CARD, DECLINE_CARD,
  addDays, diffDays, fmtDate, fromKey, toKey, money, quote, availableCount, lowestNight, typeOf, uid, newCode,
  luhn, createBooking, OPTION_HOURS, payMethodOf, optionDeadline, cancelBooking, cancellationTerms, freeCancelUntil, paidFor, bookingQuote, STATUS_LABEL,
  type Booking, type HotelState, type PlanId,
} from './data';
import { T, Btn, Badge, Field, inputCls, inputStyle, RoomArt, EmailPreview, focusRing, statusTone, IbanCard } from './ui';

type SetState = (fn: (s: HotelState) => HotelState) => void;

interface Search { checkIn: string; checkOut: string; adults: number; children: number }
interface Selection { typeId: string; plan: PlanId }

export default function Engine({ state, setState, today, onOpenPms }: { state: HotelState; setState: SetState; today: string; onOpenPms: () => void }) {
  const [view, setView] = useState<'ara' | 'odeme' | 'tamam' | 'yonet'>('ara');
  const [search, setSearch] = useState<Search>(() => ({ checkIn: addDays(today, 7), checkOut: addDays(today, 9), adults: 2, children: 0 }));
  const [selection, setSelection] = useState<Selection | null>(null);
  const [doneCode, setDoneCode] = useState<string | null>(null);

  const done = doneCode ? state.bookings.find(b => b.code === doneCode) ?? null : null;

  return (
    <div>
      <nav className="flex gap-1 px-4 sm:px-8 pt-4" aria-label="Rezervasyon motoru">
        {([['ara', 'Oda ara'], ['yonet', 'Rezervasyonumu yönet']] as const).map(([id, label]) => {
          const active = id === 'yonet' ? view === 'yonet' : view !== 'yonet';
          return (
            <button key={id} type="button" onClick={() => setView(id)} aria-current={active ? 'page' : undefined}
              className={`h-10 px-3 text-[14px] font-semibold border-b-2 ${focusRing}`}
              style={{ borderColor: active ? T.mavi : 'transparent', color: active ? T.mavi : T.ikincil, outlineColor: T.mavi }}>
              {label}
            </button>
          );
        })}
      </nav>
      <div style={{ borderTop: `1px solid ${T.kum}` }} />

      {view === 'ara' && (
        <SearchView state={state} today={today} search={search} setSearch={setSearch}
          onSelect={sel => { setSelection(sel); setView('odeme'); window.scrollTo({ top: 0 }); }} />
      )}
      {view === 'odeme' && selection && (
        <Checkout state={state} setState={setState} search={search} selection={selection}
          onBack={() => setView('ara')}
          onDone={code => { setDoneCode(code); setView('tamam'); }} />
      )}
      {view === 'tamam' && done && (
        <Confirmation state={state} booking={done} onManage={() => setView('yonet')} onOpenPms={onOpenPms} onNew={() => { setSelection(null); setView('ara'); }} />
      )}
      {view === 'yonet' && <Manage state={state} setState={setState} today={today} initialCode={done?.code} initialLast={done?.guest.last} />}
    </div>
  );
}

/* ── arama ── */

function SearchView({ state, today, search, setSearch, onSelect }: {
  state: HotelState; today: string; search: Search; setSearch: (s: Search) => void; onSelect: (s: Selection) => void;
}) {
  const [calOpen, setCalOpen] = useState(false);
  const [draftIn, setDraftIn] = useState<string | null>(null);
  const guests = search.adults + search.children;
  const nights = diffDays(search.checkIn, search.checkOut);

  const pick = (k: string) => {
    if (!draftIn || k <= draftIn) { setDraftIn(k); return; }
    setSearch({ ...search, checkIn: draftIn, checkOut: k });
    setDraftIn(null); setCalOpen(false);
  };

  return (
    <div className="px-4 sm:px-8 py-6">
      {/* arama çubuğu */}
      <div className="grid sm:grid-cols-[1.4fr_1fr] lg:grid-cols-[1.4fr_1fr_auto] gap-3 items-end">
        <div>
          <span className="block text-[13px] font-semibold mb-1.5" style={{ color: T.metin }}>Giriş ve çıkış</span>
          <button type="button" onClick={() => { setCalOpen(o => !o); setDraftIn(null); }} aria-expanded={calOpen}
            className={`w-full h-12 px-4 rounded-lg flex items-center justify-between gap-3 text-left bg-white ${focusRing}`}
            style={{ border: `1px solid ${calOpen ? T.mavi : T.kum}`, outlineColor: T.mavi }}>
            <span className="text-[15px] font-semibold tabular-nums" style={{ color: T.metin }}>
              {fmtDate(search.checkIn, { day: 'numeric', month: 'short', weekday: 'short' })}
              <span className="mx-2" style={{ color: T.soluk }}>–</span>
              {fmtDate(search.checkOut, { day: 'numeric', month: 'short', weekday: 'short' })}
            </span>
            <span className="text-[13px]" style={{ color: T.ikincil }}>{nights} gece</span>
          </button>
        </div>
        <div>
          <span className="block text-[13px] font-semibold mb-1.5" style={{ color: T.metin }}>Misafirler</span>
          <div className="h-12 px-3 rounded-lg flex items-center justify-between gap-2 bg-white" style={{ border: `1px solid ${T.kum}` }}>
            <Counter label="Yetişkin" value={search.adults} min={1} max={4 - search.children} onChange={n => setSearch({ ...search, adults: n })} />
            <Counter label="Çocuk" value={search.children} min={0} max={Math.min(3, 4 - search.adults)} onChange={n => setSearch({ ...search, children: n })} />
          </div>
        </div>
        <p className="hidden lg:block text-[12px] pb-3.5 max-w-[180px]" style={{ color: T.ikincil }}>Fiyatlara kahvaltı ve KDV dahildir.</p>
      </div>

      {calOpen && (
        <div className="mt-3 p-4 sm:p-5 rounded-xl" style={{ border: `1px solid ${T.kum}`, background: '#fff' }}>
          <p className="text-[13px] mb-3" style={{ color: T.ikincil }}>{draftIn ? `Giriş: ${fmtDate(draftIn, { day: 'numeric', month: 'long' })}. Şimdi çıkış gününü seçin.` : 'Giriş gününüzü seçin. Gün altındaki rakam o gecenin en uygun fiyatıdır.'}</p>
          <RangeCalendar state={state} today={today} guests={guests} draftIn={draftIn} checkIn={search.checkIn} checkOut={search.checkOut} onPick={pick} />
        </div>
      )}

      {/* sonuçlar */}
      <div className="mt-7 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[20px] font-bold" style={{ color: T.metin }}>Müsait odalar</h2>
        <p className="text-[13px]" style={{ color: T.ikincil }}>
          {fmtDate(search.checkIn, { day: 'numeric', month: 'long' })} – {fmtDate(search.checkOut, { day: 'numeric', month: 'long' })}, {nights} gece, {guests} kişi
        </p>
      </div>
      <ul className="mt-4 space-y-4">
        {ROOM_TYPES.map(t => {
          const left = availableCount(state, t.id, search.checkIn, search.checkOut);
          const tooSmall = t.capacity < guests;
          const unavailable = tooSmall || left === 0;
          return (
            <li key={t.id} className="rounded-xl overflow-hidden" style={{ border: `1px solid ${T.kum}`, background: '#fff', opacity: unavailable ? 0.65 : 1 }}>
              <div className="grid md:grid-cols-[240px_1fr]">
                <RoomArt scene={t.scene} className="w-full h-40 md:h-full" />
                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[18px] font-bold" style={{ color: T.metin }}>{t.name}</h3>
                      <p className="text-[13px] mt-0.5" style={{ color: T.ikincil }}>{t.view}</p>
                    </div>
                    {!unavailable && left <= 2 && <Badge tone="warning">Son {left} oda</Badge>}
                    {tooSmall && <Badge>En fazla {t.capacity} kişi</Badge>}
                    {!tooSmall && left === 0 && <Badge tone="danger">Bu tarihlerde dolu</Badge>}
                  </div>
                  <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]" style={{ color: T.ikincil }}>
                    <span className="inline-flex items-center gap-1.5"><Users size={14} /> {t.capacity} kişiye kadar</span>
                    <span className="inline-flex items-center gap-1.5"><BedDouble size={14} /> {t.bed}</span>
                    <span className="inline-flex items-center gap-1.5"><Maximize2 size={13} /> {t.size} m²</span>
                  </p>
                  {!unavailable && (
                    <div className="mt-4 divide-y rounded-lg" style={{ border: `1px solid ${T.kum}`, borderColor: T.kum }}>
                      {(Object.keys(PLANS) as PlanId[]).map(plan => {
                        const q = quote(t.id, plan, search.checkIn, search.checkOut, guests, []);
                        return (
                          <div key={plan} className="grid sm:grid-cols-[1fr_auto] gap-3 items-center p-3.5" style={{ borderColor: T.kum }}>
                            <div>
                              <p className="text-[14px] font-semibold flex items-center gap-2" style={{ color: T.metin }}>
                                {PLANS[plan].name}
                                {plan === 'esnek' && <span className="inline-flex items-center gap-1 text-[12px] font-semibold" style={{ color: T.basari }}><Check size={13} strokeWidth={2.6} /> Ücretsiz iptal</span>}
                              </p>
                              <p className="text-[12.5px] mt-0.5" style={{ color: T.ikincil }}>{PLANS[plan].summary}</p>
                            </div>
                            <div className="flex items-center justify-between sm:justify-end gap-4">
                              <div className="text-right">
                                <p className="text-[18px] font-bold tabular-nums" style={{ color: T.metin }}>{money(q.room)}</p>
                                <p className="text-[12px]" style={{ color: T.ikincil }}>{nights} gece, gecelik ort. {money(q.room / nights)}</p>
                              </div>
                              <Btn variant="primary" onClick={() => onSelect({ typeId: t.id, plan })} aria-label={`${t.name}, ${PLANS[plan].name} planını seç`}>Seç</Btn>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const b = `w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-30 ${focusRing}`;
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[13px] mr-1" style={{ color: T.ikincil }}>{label}</span>
      <button type="button" className={b} aria-label={`${label} azalt`} disabled={value <= min} onClick={() => onChange(value - 1)} style={{ border: `1px solid ${T.kum}`, color: T.mavi, outlineColor: T.mavi }}><Minus size={13} /></button>
      <span className="w-5 text-center text-[15px] font-semibold tabular-nums" aria-live="polite" style={{ color: T.metin }}>{value}</span>
      <button type="button" className={b} aria-label={`${label} artır`} disabled={value >= max} onClick={() => onChange(value + 1)} style={{ border: `1px solid ${T.kum}`, color: T.mavi, outlineColor: T.mavi }}><Plus size={13} /></button>
    </div>
  );
}

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

function RangeCalendar({ state, today, guests, draftIn, checkIn, checkOut, onPick }: {
  state: HotelState; today: string; guests: number; draftIn: string | null; checkIn: string; checkOut: string; onPick: (k: string) => void;
}) {
  const [offset, setOffset] = useState(0);
  const base = fromKey(today);
  const months = [0, 1].map(i => new Date(base.getFullYear(), base.getMonth() + offset + i, 1));
  const start = draftIn ?? checkIn;
  const end = draftIn ? null : checkOut;
  const prices = useMemo(() => {
    const m = new Map<string, number | null>();
    for (let i = 0; i < 120; i++) { const k = addDays(today, i); m.set(k, lowestNight(state, k, guests)); }
    return m;
  }, [state, today, guests]);
  const validOut = (k: string) => !!draftIn && k > draftIn && ROOM_TYPES.some(t => t.capacity >= guests && availableCount(state, t.id, draftIn, k) > 0);

  return (
    <div>
      <div className="flex justify-between mb-2">
        <button type="button" aria-label="Önceki ay" disabled={offset === 0} onClick={() => setOffset(o => o - 1)} className={`w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 ${focusRing}`} style={{ border: `1px solid ${T.kum}`, color: T.mavi, outlineColor: T.mavi }}><ChevronLeft size={16} /></button>
        <button type="button" aria-label="Sonraki ay" disabled={offset >= 2} onClick={() => setOffset(o => o + 1)} className={`w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 ${focusRing}`} style={{ border: `1px solid ${T.kum}`, color: T.mavi, outlineColor: T.mavi }}><ChevronRight size={16} /></button>
      </div>
      <div className="grid md:grid-cols-2 gap-x-8 gap-y-5">
        {months.map((m, mi) => {
          const first = (m.getDay() + 6) % 7;
          const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
          return (
            <div key={mi} className={mi === 1 ? 'hidden md:block' : ''}>
              <p className="text-[15px] font-bold mb-2 capitalize" style={{ color: T.metin }}>{m.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</p>
              <div className="grid grid-cols-7 text-center text-[11px] mb-1" style={{ color: T.soluk }}>{WEEKDAYS.map(w => <span key={w}>{w}</span>)}</div>
              <div className="grid grid-cols-7 gap-y-0.5">
                {Array.from({ length: first }, (_, i) => <span key={`b${i}`} />)}
                {Array.from({ length: days }, (_, i) => {
                  const k = toKey(new Date(m.getFullYear(), m.getMonth(), i + 1));
                  const past = k < today || !prices.has(k);
                  const price = prices.get(k) ?? null;
                  const disabled = past || (draftIn && k > draftIn ? !validOut(k) : price === null);
                  const isStart = k === start, isEnd = k === end;
                  const inRange = !!end && k > start && k < end;
                  return (
                    <button key={k} type="button" disabled={!!disabled} onClick={() => onPick(k)}
                      aria-label={`${fmtDate(k, { day: 'numeric', month: 'long', weekday: 'long' })}${price ? `, en uygun ${money(price)}` : ', müsait oda yok'}`}
                      className={`h-12 flex flex-col items-center justify-center disabled:cursor-not-allowed ${focusRing}`}
                      style={{
                        outlineColor: T.mavi,
                        background: isStart || isEnd ? T.mavi : inRange ? T.maviSoft : 'transparent',
                        color: isStart || isEnd ? '#fff' : disabled ? '#BFC5C9' : T.metin,
                        borderRadius: isStart && !end ? 8 : isStart ? '8px 0 0 8px' : isEnd ? '0 8px 8px 0' : 0,
                      }}>
                      <span className={`text-[14px] font-semibold tabular-nums ${disabled && !past ? 'line-through' : ''}`}>{i + 1}</span>
                      <span className="text-[10px] tabular-nums" style={{ color: isStart || isEnd ? '#D6E8F4' : T.soluk, visibility: price && !(draftIn && k > draftIn) ? 'visible' : 'hidden' }}>
                        {price ? new Intl.NumberFormat('tr-TR').format(price) : '–'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── ödeme ── */

function Checkout({ state, setState, search, selection, onBack, onDone }: {
  state: HotelState; setState: SetState; search: Search; selection: Selection; onBack: () => void; onDone: (code: string) => void;
}) {
  const t = typeOf(selection.typeId);
  const guests = search.adults + search.children;
  const [extras, setExtras] = useState<string[]>([]);
  const [g, setG] = useState({ first: '', last: '', email: '', phone: '', note: '' });
  // Test kartı seçili gelir; misafir isterse başka kart girer.
  const [card, setCard] = useState(TEST_CARD);
  const [otherCard, setOtherCard] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<'form' | 'isleniyor' | 'red'>('form');
  const q = quote(t.id, selection.plan, search.checkIn, search.checkOut, guests, extras);
  const nights = diffDays(search.checkIn, search.checkOut);
  // Otel panelinde "IBAN ile havale" seçiliyse ön ödeme kartla değil havaleyle alınır; rezervasyon opsiyonlu oluşur.
  const viaIban = payMethodOf(state) === 'iban';

  const fmtCard = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  const fmtExp = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (g.first.trim().length < 2) x.first = 'Adınızı yazın.';
    if (g.last.trim().length < 2) x.last = 'Soyadınızı yazın.';
    if (!/^\S+@\S+\.\S+$/.test(g.email)) x.email = 'Geçerli bir e-posta adresi yazın; onay e-postası buraya gelir.';
    if (!/^0?5\d{9}$/.test(g.phone.replace(/\D/g, ''))) x.phone = 'Cep telefonunuzu 05 ile başlayarak yazın.';
    if (!viaIban) {
      if (card.holder.trim().length < 3) x.holder = 'Kart üzerindeki adı yazın.';
      if (!luhn(card.number)) x.number = 'Kart numarası geçersiz. Kontrol edip tekrar yazın.';
      const [mm, yy] = card.exp.split('/').map(Number);
      if (!mm || mm > 12 || !yy || 2000 + yy < new Date().getFullYear()) x.exp = 'Son kullanma tarihini AA/YY olarak yazın.';
      if (!/^\d{3,4}$/.test(card.cvc)) x.cvc = '3 haneli güvenlik kodu.';
    }
    setErr(x);
    if (Object.keys(x).length) return;
    if (availableCount(state, t.id, search.checkIn, search.checkOut) === 0) { setErr({ form: 'Bu oda tipinin son odası az önce satıldı. Lütfen başka bir oda seçin.' }); return; }

    const base = {
      id: uid(), code: newCode(), typeId: t.id, plan: selection.plan, checkIn: search.checkIn, checkOut: search.checkOut,
      adults: search.adults, children: search.children,
      guest: { first: g.first.trim(), last: g.last.trim(), email: g.email.trim(), phone: g.phone.trim() },
      note: g.note.trim() || undefined, extras, channel: 'Web sitesi' as const, createdAt: Date.now(), charges: [],
    };
    if (viaIban) {
      const booking: Booking = { ...base, status: 'opsiyon', payMethod: 'iban' };
      setState(s => createBooking(s, booking, null));
      onDone(booking.code);
      return;
    }

    setPhase('isleniyor');
    setTimeout(() => {
      if (card.number.replace(/\D/g, '') === DECLINE_CARD.replace(/\D/g, '')) { setPhase('red'); return; }
      const booking: Booking = { ...base, status: 'onayli', payMethod: 'online' };
      setState(s => createBooking(s, booking, { kind: 'tahsilat', method: 'Online kart', amount: q.dueNow, last4: card.number.replace(/\D/g, '').slice(-4) }));
      onDone(booking.code);
    }, 1400);
  };

  const busy = phase === 'isleniyor';

  return (
    <form onSubmit={submit} noValidate className="grid lg:grid-cols-[1fr_360px]">
      <div className="px-4 sm:px-8 py-6 min-w-0 space-y-8">
        <button type="button" onClick={onBack} className={`inline-flex items-center gap-1 text-[14px] font-semibold ${focusRing}`} style={{ color: T.mavi, outlineColor: T.mavi }}>
          <ChevronLeft size={16} /> Oda seçimine dön
        </button>

        <section aria-labelledby="h-misafir">
          <h2 id="h-misafir" className="text-[18px] font-bold mb-4" style={{ color: T.metin }}>Misafir bilgileri</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 -mt-1 -mb-1">
              <button type="button" onClick={() => setG({ ...g, first: 'Deniz', last: 'Yılmaz', email: 'deniz.yilmaz@ornek.com', phone: '0532 123 45 67' })} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.mavi, outlineColor: T.mavi }}>Örnek bilgilerle doldur</button>
            </div>
            <Field label="Ad" error={err.first}><input className={inputCls} style={inputStyle(!!err.first)} autoComplete="given-name" value={g.first} onChange={e => setG({ ...g, first: e.target.value })} /></Field>
            <Field label="Soyad" error={err.last}><input className={inputCls} style={inputStyle(!!err.last)} autoComplete="family-name" value={g.last} onChange={e => setG({ ...g, last: e.target.value })} /></Field>
            <Field label="E-posta" error={err.email} hint="Onay e-postası bu adrese gönderilir (demo)."><input className={inputCls} style={inputStyle(!!err.email)} type="email" autoComplete="email" value={g.email} onChange={e => setG({ ...g, email: e.target.value })} /></Field>
            <Field label="Cep telefonu" error={err.phone}><input className={inputCls} style={inputStyle(!!err.phone)} inputMode="tel" autoComplete="tel" placeholder="0555 123 45 67" value={g.phone} onChange={e => setG({ ...g, phone: e.target.value })} /></Field>
          </div>
        </section>

        <section aria-labelledby="h-ekstra">
          <h2 id="h-ekstra" className="text-[18px] font-bold mb-4" style={{ color: T.metin }}>Konaklamanıza ekleyin</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {EXTRAS.map(x => {
              const on = extras.includes(x.id);
              const price = x.unit === 'kisi-gece' ? x.price * guests * nights : x.price;
              return (
                <label key={x.id} className={`flex items-start gap-3 p-3.5 rounded-lg cursor-pointer has-[:focus-visible]:outline-2`} style={{ border: `1px solid ${on ? T.mavi : T.kum}`, background: on ? T.maviSoft : '#fff', outlineColor: T.mavi }}>
                  <input type="checkbox" className="mt-1 w-4 h-4" style={{ accentColor: T.mavi }} checked={on} onChange={() => setExtras(on ? extras.filter(i => i !== x.id) : [...extras, x.id])} />
                  <span className="flex-1">
                    <span className="flex justify-between gap-2 text-[14px] font-semibold" style={{ color: T.metin }}>{x.name}<span className="tabular-nums">{money(price)}</span></span>
                    <span className="block text-[12px] mt-0.5" style={{ color: T.ikincil }}>{x.note}{x.unit === 'kisi-gece' ? `, ${guests} kişi × ${nights} gece` : ''}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <div className="mt-4">
            <Field label="Otele notunuz" optional><textarea rows={2} className={`${inputCls} h-auto py-2.5 resize-none`} style={inputStyle()} placeholder="Örneğin balayımız, yan yana odalar rica ediyoruz." value={g.note} onChange={e => setG({ ...g, note: e.target.value })} /></Field>
          </div>
        </section>

        <section aria-labelledby="h-odeme">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 id="h-odeme" className="text-[18px] font-bold" style={{ color: T.metin }}>Ödeme</h2>
            <Badge tone="warning">{viaIban ? 'Demo IBAN, gerçek hesap değildir' : 'Test modu, gerçek ödeme alınmaz'}</Badge>
          </div>
          {viaIban ? (
            <div className="space-y-3">
              <p className="text-[14px] leading-relaxed" style={{ color: T.metin }}>
                Ön ödemeyi banka havalesi veya EFT ile yaparsınız. Talebinizi gönderdiğinizde oda sizin için <strong>{OPTION_HOURS} saat</strong> ayrılır; ödeme hesaba geçince otel rezervasyonu onaylar ve onay e-postası gelir.
              </p>
              <IbanCard amount={q.dueNow} />
              <p className="text-[12px]" style={{ color: T.ikincil }}>Süre içinde ödeme gelmezse talep kendiliğinden iptal edilir ve oda yeniden satışa açılır.</p>
            </div>
          ) : !otherCard ? (
            <div className="space-y-3">
              <div role="radio" aria-checked="true" aria-label="Test kartı seçili: Visa, sonu 4242" className="flex items-center gap-4 p-4 rounded-xl" style={{ border: `2px solid ${T.mavi}`, background: T.maviSoft }}>
                <span className="w-12 h-8 rounded-md flex items-center justify-center text-[11px] font-extrabold italic shrink-0" style={{ background: '#1A1F71', color: '#fff' }}>VISA</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-semibold tabular-nums" style={{ color: T.metin }}>•••• •••• •••• 4242</span>
                  <span className="block text-[12px]" style={{ color: T.ikincil }}>{TEST_CARD.holder}, son kullanma {TEST_CARD.exp}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold shrink-0" style={{ color: T.mavi }}>
                  <span className="w-5 h-5 rounded-full flex items-center justify-center" style={{ background: T.mavi }}><Check size={12} color="#fff" strokeWidth={3} /></span>
                  Test kartı seçili
                </span>
              </div>
              <button type="button" onClick={() => { setOtherCard(true); setCard({ holder: '', number: '', exp: '', cvc: '' }); }} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.mavi, outlineColor: T.mavi }}>Başka kart kullan</button>
            </div>
          ) : (
            <div className="p-4 sm:p-5 rounded-xl space-y-4" style={{ border: `1px solid ${T.kum}`, background: T.panel }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-2 text-[14px] font-semibold" style={{ color: T.metin }}><CreditCard size={16} /> Kredi veya banka kartı</p>
                <button type="button" onClick={() => { setOtherCard(false); setCard(TEST_CARD); }} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.mavi, outlineColor: T.mavi }}>Test kartına dön</button>
              </div>
              <Field label="Kart üzerindeki ad" error={err.holder}><input className={inputCls} style={inputStyle(!!err.holder)} autoComplete="off" value={card.holder} onChange={e => setCard({ ...card, holder: e.target.value })} /></Field>
              <Field label="Kart numarası" error={err.number}><input className={`${inputCls} tabular-nums`} style={inputStyle(!!err.number)} inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000" value={card.number} onChange={e => setCard({ ...card, number: fmtCard(e.target.value) })} /></Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Son kullanma" error={err.exp}><input className={`${inputCls} tabular-nums`} style={inputStyle(!!err.exp)} inputMode="numeric" autoComplete="off" placeholder="AA/YY" value={card.exp} onChange={e => setCard({ ...card, exp: fmtExp(e.target.value) })} /></Field>
                <Field label="Güvenlik kodu" error={err.cvc}><input className={`${inputCls} tabular-nums`} style={inputStyle(!!err.cvc)} inputMode="numeric" autoComplete="off" placeholder="123" value={card.cvc} onChange={e => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></Field>
              </div>
              <p className="text-[12px]" style={{ color: T.ikincil }}>Reddedilen ödemeyi görmek için {DECLINE_CARD} numarasını deneyin.</p>
            </div>
          )}
          {!viaIban && (
            <p className="mt-3 text-[12px] flex gap-2" style={{ color: T.ikincil }}>
              <Lock size={13} className="shrink-0 mt-0.5" />
              Demo: kart bilgisi hiçbir yere gönderilmez ve saklanmaz; ödeme kaydında yalnızca son 4 hane görünür.
            </p>
          )}
          <p className="mt-4 text-[13px] leading-relaxed px-3.5 py-2.5 rounded-lg" style={{ background: T.panel, color: T.metin }}>
            {viaIban ? 'Talebi göndererek' : 'Ödeme yaparak'} iptal koşullarını kabul edersiniz: {selection.plan === 'esnek' ? `${fmtDate(freeCancelUntil({ checkIn: search.checkIn } as Booking), { day: 'numeric', month: 'long' })} gününe kadar ücretsiz iptal, sonrasında ilk gece ücreti tutulur.` : 'bu rezervasyon iade edilemez.'}
          </p>
          {err.form && <p role="alert" className="mt-4 text-[13px] px-4 py-3 rounded-lg" style={{ background: T.hataSoft, color: T.hata }}>{err.form}</p>}
          {phase === 'red' && (
            <p role="alert" className="mt-4 text-[13px] px-4 py-3 rounded-lg" style={{ background: T.hataSoft, color: T.hata }}>
              Ödeme bankanız tarafından reddedildi ve rezervasyon oluşturulmadı. Başka bir kartla tekrar deneyin.
            </p>
          )}
          <Btn type="submit" variant="primary" size="lg" className="mt-5 w-full sm:w-auto" disabled={busy}>
            {busy ? <><span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" /> Bankanızla doğrulanıyor</> : viaIban ? <><Check size={17} /> Rezervasyon talebini gönder</> : <><ShieldCheck size={17} /> {money(q.dueNow)} öde ve rezervasyonu tamamla</>}
          </Btn>
        </section>
      </div>

      <Summary typeName={t.name} scene={t.scene} search={search} plan={selection.plan} q={q} />
    </form>
  );
}

function Summary({ typeName, scene, search, plan, q }: { typeName: string; scene: Parameters<typeof RoomArt>[0]['scene']; search: Search; plan: PlanId; q: ReturnType<typeof quote> }) {
  const nights = q.nights.length;
  return (
    <aside className="lg:border-l border-t lg:border-t-0 px-4 sm:px-6 py-6 lg:sticky lg:top-20 self-start" style={{ borderColor: T.kum, background: T.panel }} aria-label="Rezervasyon özeti">
      <RoomArt scene={scene} className="w-full h-28 rounded-lg" />
      <p className="mt-4 text-[16px] font-bold" style={{ color: T.metin }}>{typeName}</p>
      <p className="text-[13px] mt-0.5" style={{ color: T.ikincil }}>
        {fmtDate(search.checkIn, { day: 'numeric', month: 'short', weekday: 'short' })} – {fmtDate(search.checkOut, { day: 'numeric', month: 'short', weekday: 'short' })}, {nights} gece, {search.adults + search.children} kişi
      </p>
      <p className="text-[13px] mt-0.5" style={{ color: T.ikincil }}>{PLANS[plan].name} fiyat planı</p>
      <dl className="mt-5 space-y-2 text-[13px]">
        <details className="group">
          <summary className="flex justify-between cursor-pointer list-none [&::-webkit-details-marker]:hidden" style={{ color: T.metin }}>
            <span className="underline decoration-dotted underline-offset-2">Oda, {nights} gece</span><span className="tabular-nums">{money(q.room)}</span>
          </summary>
          <ul className="mt-2 mb-1 pl-3 space-y-1" style={{ color: T.ikincil }}>
            {q.nights.map(n => <li key={n.date} className="flex justify-between tabular-nums"><span>{fmtDate(n.date, { day: 'numeric', month: 'short', weekday: 'short' })}</span><span>{money(n.amount)}</span></li>)}
          </ul>
        </details>
        {q.extras.map(e => <div key={e.id} className="flex justify-between" style={{ color: T.metin }}><dt>{e.name}</dt><dd className="tabular-nums">{money(e.amount)}</dd></div>)}
        <div className="flex justify-between" style={{ color: T.metin }}><dt>Konaklama vergisi (%{STAY_TAX * 100})</dt><dd className="tabular-nums">{money(q.tax)}</dd></div>
        <div className="flex justify-between pt-3 text-[15px] font-bold" style={{ borderTop: `1px solid ${T.kum}`, color: T.metin }}><dt>Toplam</dt><dd className="tabular-nums">{money(q.total)}</dd></div>
        <div className="flex justify-between font-semibold" style={{ color: T.mavi }}><dt>Şimdi ödenecek</dt><dd className="tabular-nums">{money(q.dueNow)}</dd></div>
        {q.dueAtHotel > 0 && <div className="flex justify-between" style={{ color: T.ikincil }}><dt>Girişte otelde</dt><dd className="tabular-nums">{money(q.dueAtHotel)}</dd></div>}
      </dl>
      <p className="mt-5 text-[12px] leading-relaxed px-3 py-2.5 rounded-lg" style={{ background: plan === 'esnek' ? T.basariSoft : T.kumSoft, color: plan === 'esnek' ? T.basari : T.ikincil }}>
        {plan === 'esnek' ? `Girişten ${FREE_CANCEL_DAYS} gün öncesine kadar ücretsiz iptal.` : 'İade edilemez: iptalde ödeme iade edilmez.'} Fiyatlara kahvaltı ve KDV dahildir.
      </p>
    </aside>
  );
}

/* ── onay ── */

function Confirmation({ state, booking, onManage, onOpenPms, onNew }: { state: HotelState; booking: Booking; onManage: () => void; onOpenPms: () => void; onNew: () => void }) {
  // Panelde onaylanır ya da süresi dolarsa ekran güncel durumu gösterir.
  const b = state.bookings.find(x => x.id === booking.id) ?? booking;
  const pending = b.status === 'opsiyon';
  const email = [...state.emails].reverse().find(e => e.bookingCode === b.code && (e.kind === 'onay' || e.kind === 'odeme-talimati' || e.kind === 'iptal'));
  const payment = [...state.payments].reverse().find(p => p.bookingCode === b.code && p.kind === 'tahsilat');
  return (
    <div className="px-4 sm:px-8 py-8 grid lg:grid-cols-[1fr_1.1fr] gap-8">
      <div>
        {pending ? (
          <p className="inline-flex items-center gap-2 text-[14px] font-semibold" style={{ color: T.uyari }}><span className="w-6 h-6 rounded-full flex items-center justify-center text-[13px] font-bold" style={{ background: T.gunes, color: T.metin }}>!</span> Rezervasyonunuz ödeme bekliyor</p>
        ) : b.status === 'iptal' ? (
          <p className="inline-flex items-center gap-2 text-[14px] font-semibold" style={{ color: T.hata }}>Rezervasyon talebi iptal edildi</p>
        ) : (
          <p className="inline-flex items-center gap-2 text-[14px] font-semibold" style={{ color: T.basari }}><span className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: T.basari }}><Check size={14} color="#fff" strokeWidth={3} /></span> Rezervasyonunuz onaylandı</p>
        )}
        <h2 className="mt-3 text-[26px] font-bold leading-tight" style={{ color: T.metin }}>
          {pending ? `Odanız ${OPTION_HOURS} saat boyunca sizin için ayrıldı, ${b.guest.first}.`
            : b.status === 'iptal' ? (b.cancelReason ?? 'Bu rezervasyon iptal edildi.')
            : `Teşekkürler ${b.guest.first}, ${fmtDate(b.checkIn, { day: 'numeric', month: 'long' })} günü görüşmek üzere.`}
        </h2>
        {pending && <div className="mt-5"><IbanCard amount={bookingQuote(b).dueNow} code={b.code} deadline={optionDeadline(b)} /></div>}
        <dl className="mt-6 grid grid-cols-2 gap-px rounded-xl overflow-hidden text-[14px]" style={{ background: T.kum, border: `1px solid ${T.kum}` }}>
          {[
            ['Rezervasyon kodu', booking.code],
            ['Oda', typeOf(booking.typeId).name],
            ['Giriş', `${fmtDate(booking.checkIn, { day: 'numeric', month: 'long', weekday: 'short' })}, ${HOTEL.checkInTime}`],
            ['Çıkış', `${fmtDate(booking.checkOut, { day: 'numeric', month: 'long', weekday: 'short' })}, ${HOTEL.checkOutTime}`],
            ['Ödenen', payment ? `${money(payment.amount)}, ${payment.last4 ? `kart sonu ${payment.last4}` : payment.method.toLocaleLowerCase('tr-TR')}` : pending ? 'Havale bekleniyor' : '—'],
            ['Ödeme kaydı', payment?.ref ?? '—'],
          ].map(([k, v]) => (
            <div key={k} className="px-4 py-3 bg-white"><dt className="text-[12px]" style={{ color: T.ikincil }}>{k}</dt><dd className="font-semibold mt-0.5 tabular-nums" style={{ color: T.metin }}>{v}</dd></div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <Btn variant="primary" onClick={onOpenPms}>Otel panelinde görün</Btn>
          <Btn onClick={onManage}>Rezervasyonumu yönet</Btn>
          <Btn variant="ghost" onClick={onNew}>Yeni arama</Btn>
        </div>
      </div>
      <div>
        <p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>{booking.guest.email} adresine gönderilen e-posta</p>
        {email && <EmailPreview email={email} state={state} />}
      </div>
    </div>
  );
}

/* ── rezervasyonumu yönet ── */

function Manage({ state, setState, today, initialCode, initialLast }: { state: HotelState; setState: SetState; today: string; initialCode?: string; initialLast?: string }) {
  const [code, setCode] = useState(initialCode ?? '');
  const [last, setLast] = useState(initialLast ?? '');
  const [foundCode, setFoundCode] = useState<string | null>(initialCode ?? null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const b = foundCode ? state.bookings.find(x => x.code === foundCode) ?? null : null;
  const demoExample = state.bookings.find(x => x.status === 'onayli' && x.plan === 'esnek' && x.channel === 'Web sitesi');

  const lookup = (e: React.FormEvent) => {
    e.preventDefault();
    const hit = state.bookings.find(x => x.code.toUpperCase() === code.trim().toUpperCase() && x.guest.last.toLocaleLowerCase('tr-TR') === last.trim().toLocaleLowerCase('tr-TR'));
    setConfirming(false);
    if (!hit) { setFoundCode(null); setError('Bu kod ve soyadla eşleşen rezervasyon bulunamadı. Onay e-postanızdaki kodu kontrol edin.'); return; }
    setError(''); setFoundCode(hit.code);
  };

  const terms = b ? cancellationTerms(state, b, today) : null;
  const canCancel = b && (b.status === 'onayli' || b.status === 'opsiyon');
  const lastEmail = b ? [...state.emails].reverse().find(e => e.bookingCode === b.code) : null;

  return (
    <div className="px-4 sm:px-8 py-6 grid lg:grid-cols-[minmax(0,420px)_1fr] gap-8">
      <form onSubmit={lookup} className="space-y-4" noValidate>
        <h2 className="text-[20px] font-bold" style={{ color: T.metin }}>Rezervasyonunuzu bulun</h2>
        <p className="text-[13px]" style={{ color: T.ikincil }}>Onay e-postanızdaki rezervasyon kodunu ve soyadınızı yazın.</p>
        <Field label="Rezervasyon kodu"><input className={`${inputCls} uppercase tabular-nums`} style={inputStyle()} placeholder="MK-XXXX" value={code} onChange={e => setCode(e.target.value)} /></Field>
        <Field label="Soyad"><input className={inputCls} style={inputStyle()} autoComplete="family-name" value={last} onChange={e => setLast(e.target.value)} /></Field>
        {error && <p role="alert" className="text-[13px] px-3.5 py-2.5 rounded-lg" style={{ background: T.hataSoft, color: T.hata }}>{error}</p>}
        <Btn type="submit" variant="primary">Rezervasyonu göster</Btn>
        {demoExample && (
          <p className="text-[12px]" style={{ color: T.ikincil }}>
            Denemek için: <button type="button" className={`font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.mavi, outlineColor: T.mavi }} onClick={() => { setCode(demoExample.code); setLast(demoExample.guest.last); }}>{demoExample.code}, {demoExample.guest.last}</button>
          </p>
        )}
      </form>

      {b && terms && (
        <div className="space-y-5">
          <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${T.kum}` }}>
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4" style={{ background: T.panel, borderBottom: `1px solid ${T.kum}` }}>
              <div>
                <p className="text-[16px] font-bold" style={{ color: T.metin }}>{b.guest.first} {b.guest.last}</p>
                <p className="text-[12px] tabular-nums" style={{ color: T.ikincil }}>{b.code}</p>
              </div>
              <Badge tone={statusTone(b.status)}>{STATUS_LABEL[b.status]}</Badge>
            </div>
            <dl className="grid sm:grid-cols-3 gap-4 px-5 py-4 text-[14px]">
              <div><dt className="text-[12px]" style={{ color: T.ikincil }}>Oda</dt><dd className="font-semibold" style={{ color: T.metin }}>{typeOf(b.typeId).name}</dd></div>
              <div><dt className="text-[12px]" style={{ color: T.ikincil }}>Tarihler</dt><dd className="font-semibold" style={{ color: T.metin }}>{fmtDate(b.checkIn)} – {fmtDate(b.checkOut)}</dd></div>
              {b.status === 'iptal' ? (
                <div><dt className="text-[12px]" style={{ color: T.ikincil }}>İade edilen</dt><dd className="font-semibold tabular-nums" style={{ color: T.basari }}>{money(state.payments.filter(p => p.bookingCode === b.code && p.kind === 'iade').reduce((s, p) => s + p.amount, 0))}</dd></div>
              ) : (
                <div><dt className="text-[12px]" style={{ color: T.ikincil }}>Ödenen / toplam</dt><dd className="font-semibold tabular-nums" style={{ color: T.metin }}>{money(paidFor(state, b.code))} / {money(bookingQuote(b).total)}</dd></div>
              )}
            </dl>
            {b.status === 'opsiyon' && (
              <div className="px-5 py-4" style={{ borderTop: `1px solid ${T.kum}` }}>
                <p className="text-[14px] font-semibold mb-3" style={{ color: T.metin }}>Ön ödemeyi bu hesaba gönderin</p>
                <IbanCard amount={bookingQuote(b).dueNow} code={b.code} deadline={optionDeadline(b)} />
              </div>
            )}
            {b.status === 'iptal' && b.cancelReason && <p className="px-5 py-4 text-[13px]" style={{ borderTop: `1px solid ${T.kum}`, color: T.ikincil }}>{b.cancelReason}</p>}
            {canCancel && (
              <div className="px-5 py-4" style={{ borderTop: `1px solid ${T.kum}` }}>
                <p className="text-[14px] font-semibold" style={{ color: T.metin }}>Şimdi iptal ederseniz</p>
                <p className="text-[13px] mt-1" style={{ color: T.ikincil }}>{terms.reason}.</p>
                <div className="mt-3 flex flex-wrap gap-6 text-[14px] tabular-nums">
                  <p>İade: <span className="font-bold" style={{ color: terms.refund ? T.basari : T.metin }}>{money(terms.refund)}</span></p>
                  {terms.penalty > 0 && <p>Tutulan: <span className="font-bold" style={{ color: T.hata }}>{money(terms.penalty)}</span></p>}
                </div>
                {!confirming ? (
                  <Btn variant="danger" className="mt-4" onClick={() => setConfirming(true)}>Rezervasyonu iptal et</Btn>
                ) : (
                  <div className="mt-4 p-3.5 rounded-lg flex flex-wrap items-center gap-3" style={{ background: T.hataSoft }}>
                    <p className="text-[13px] flex-1 min-w-[200px]" style={{ color: T.hata }}>Bu işlem geri alınamaz. {terms.refund > 0 ? `${money(terms.refund)} kartınıza iade edilir.` : 'İade yapılmaz.'}</p>
                    <Btn variant="ghost" onClick={() => setConfirming(false)}>Vazgeç</Btn>
                    <Btn onClick={() => { setState(s => cancelBooking(s, b, today, 'misafir')); setConfirming(false); }} style={{ background: T.hata, color: '#fff', borderColor: T.hata }}>Evet, iptal et</Btn>
                  </div>
                )}
              </div>
            )}
            {!canCancel && b.status !== 'iptal' && <p className="px-5 py-4 text-[13px]" style={{ borderTop: `1px solid ${T.kum}`, color: T.ikincil }}>Konaklaması başlamış ya da tamamlanmış rezervasyonlar online iptal edilemez. Resepsiyonla görüşün.</p>}
          </div>
          {lastEmail && (
            <div>
              <p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>Bu rezervasyonla ilgili son e-posta</p>
              <EmailPreview email={lastEmail} state={state} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
