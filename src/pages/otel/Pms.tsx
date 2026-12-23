import { useMemo, useState } from 'react';
import { ArrowLeft, BedDouble, Brush, CalendarRange, ChevronLeft, ChevronRight, LayoutDashboard, List, Mail, Search, Wallet } from 'lucide-react';
import {
  ROOM_TYPES, HK_LABEL, STATUS_LABEL, PLANS, STAY_TAX, EXTRAS,
  addDays, diffDays, fmtDate, fmtDateTime, fromKey, money, typeOf, uid, newRef,
  availableCount, roomFree, bookingQuote, paidFor, balanceOf, folioTotal, paymentState, cancelBooking, cancellationTerms, freeCancelUntil,
  confirmTransfer, expireOptions, optionDeadline, timeLeftLabel, payMethodOf, OPTION_HOURS,
  type Booking, type HotelState, type Housekeeping, type Payment,
} from './data';
import { T, Btn, Badge, Field, inputCls, inputStyle, EmailPreview, focusRing, statusTone, type Tone } from './ui';

type SetState = (fn: (s: HotelState) => HotelState) => void;
type View = 'genel' | 'rez' | 'plan' | 'kat' | 'odeme' | 'eposta';

const PAY_LABEL: Record<ReturnType<typeof paymentState>, [string, Tone]> = {
  odendi: ['Ödendi', 'success'], kismi: ['Kısmi ödeme', 'warning'], odenmedi: ['Ödenmedi', 'danger'], iade: ['Kapandı', 'neutral'],
};
const HK_TONE: Record<Housekeeping, Tone> = { temiz: 'success', kirli: 'danger', kontrol: 'warning', ariza: 'neutral' };
const guestName = (b: Booking) => `${b.guest.first} ${b.guest.last}`;

export default function Pms({ state, setState, today }: { state: HotelState; setState: SetState; today: string }) {
  const [view, setView] = useState<View>('genel');
  const [openId, setOpenId] = useState<string | null>(null);
  const open = (id: string) => { setOpenId(id); setView('rez'); };

  const arrivals = state.bookings.filter(b => b.status === 'onayli' && b.checkIn === today);
  const dirty = state.rooms.filter(r => r.hk === 'kirli' || r.hk === 'kontrol').length;
  const nav: [View, string, typeof List, number?][] = [
    ['genel', 'Genel bakış', LayoutDashboard],
    ['rez', 'Rezervasyonlar', List, arrivals.length || undefined],
    ['plan', 'Oda planı', CalendarRange],
    ['kat', 'Kat hizmetleri', Brush, dirty || undefined],
    ['odeme', 'Ödemeler', Wallet],
    ['eposta', 'E-postalar', Mail],
  ];

  return (
    <div className="grid md:grid-cols-[210px_1fr] min-h-[640px]">
      <nav aria-label="Otel paneli" className="md:border-r p-2 md:p-3 flex md:flex-col gap-1 overflow-x-auto" style={{ borderColor: T.kum, background: T.panel }}>
        {nav.map(([id, label, Icon, count]) => {
          const active = view === id;
          return (
            <button key={id} type="button" onClick={() => { setView(id); if (id !== 'rez') setOpenId(null); }} aria-current={active ? 'page' : undefined}
              className={`shrink-0 h-10 px-3 rounded-lg flex items-center gap-2.5 text-[14px] font-semibold text-left ${focusRing}`}
              style={{ background: active ? '#fff' : 'transparent', color: active ? T.mavi : T.ikincil, boxShadow: active ? `0 1px 2px rgba(20,33,43,.08), inset 0 0 0 1px ${T.kum}` : 'none', outlineColor: T.mavi }}>
              <Icon size={16} />
              <span className="flex-1 whitespace-nowrap">{label}</span>
              {count && <span className="min-w-5 h-5 px-1.5 rounded-full text-[11px] flex items-center justify-center" style={{ background: T.gunes, color: T.metin }}>{count}</span>}
            </button>
          );
        })}
      </nav>
      <div className="min-w-0 p-4 sm:p-6">
        {view === 'genel' && <Overview state={state} today={today} onOpen={open} />}
        {view === 'rez' && (openId
          ? <Detail state={state} setState={setState} today={today} id={openId} onBack={() => setOpenId(null)} />
          : <Reservations state={state} today={today} onOpen={setOpenId} />)}
        {view === 'plan' && <RoomPlan state={state} today={today} onOpen={open} />}
        {view === 'kat' && <HousekeepingView state={state} setState={setState} today={today} onOpen={open} />}
        {view === 'odeme' && <Ledger state={state} setState={setState} onOpen={open} />}
        {view === 'eposta' && <Outbox state={state} />}
      </div>
    </div>
  );
}

function H1({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <h2 className="text-[20px] font-bold" style={{ color: T.metin }}>{children}</h2>
      {aside}
    </div>
  );
}

/* ── genel bakış ── */

function Overview({ state, today, onOpen }: { state: HotelState; today: string; onOpen: (id: string) => void }) {
  const arrivals = state.bookings.filter(b => b.status === 'onayli' && b.checkIn === today);
  const departures = state.bookings.filter(b => b.status === 'konakliyor' && b.checkOut === today);
  const inHouse = state.bookings.filter(b => b.status === 'konakliyor');
  const roomsTotal = state.rooms.length;
  const occ = (k: string) => ROOM_TYPES.reduce((s, t) => s + (state.rooms.filter(r => r.typeId === t.id && r.hk !== 'ariza').length - availableCount(state, t.id, k, addDays(k, 1))), 0);
  const tonight = occ(today);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const monthRevenue = state.payments.filter(p => new Date(p.at).getMonth() === fromKey(today).getMonth()).reduce((s, p) => s + (p.kind === 'tahsilat' ? p.amount : -p.amount), 0);

  return (
    <div>
      <H1 aside={<p className="text-[13px]" style={{ color: T.ikincil }}>{fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>}>Genel bakış</H1>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-px rounded-xl overflow-hidden" style={{ background: T.kum, border: `1px solid ${T.kum}` }}>
        {[
          ['Bugün giriş', String(arrivals.length), `${arrivals.filter(b => !b.roomNo).length} rezervasyona oda atanmadı`],
          ['Bugün çıkış', String(departures.length), `${departures.filter(b => balanceOf(state, b) > 0).length} misafirin bakiyesi var`],
          ['Bu gece doluluk', `%${Math.round((tonight / roomsTotal) * 100)}`, `${tonight} / ${roomsTotal} oda, ${inHouse.length} konaklayan`],
          ['Bu ay net tahsilat', money(monthRevenue), 'Online, resepsiyon ve iadeler dahil'],
        ].map(([k, v, h]) => (
          <div key={k} className="bg-white px-4 py-3.5">
            <p className="text-[12px]" style={{ color: T.ikincil }}>{k}</p>
            <p className="text-[24px] font-bold tabular-nums mt-0.5" style={{ color: T.metin }}>{v}</p>
            <p className="text-[12px] mt-0.5" style={{ color: T.soluk }}>{h}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid xl:grid-cols-2 gap-5">
        <MovementList title="Bugün gelecekler" empty="Bugün giriş yok." items={arrivals} onOpen={onOpen}
          right={b => b.roomNo ? <Badge tone="info">Oda {b.roomNo}</Badge> : <Badge tone="warning">Oda atanmadı</Badge>} />
        <MovementList title="Bugün ayrılacaklar" empty="Bugün çıkış yok." items={departures} onOpen={onOpen}
          right={b => { const bal = balanceOf(state, b); return bal > 0 ? <Badge tone="danger">Bakiye {money(bal)}</Badge> : <Badge tone="success">Hesap kapalı</Badge>; }} />
      </div>

      <section className="mt-6 rounded-xl p-4 sm:p-5" style={{ border: `1px solid ${T.kum}` }} aria-labelledby="h-doluluk">
        <h3 id="h-doluluk" className="text-[15px] font-bold" style={{ color: T.metin }}>Önümüzdeki 14 gece doluluk</h3>
        <div className="mt-4 flex items-end gap-1.5 h-36" role="list">
          {days.map(k => {
            const n = occ(k); const pct = n / roomsTotal;
            return (
              <div key={k} role="listitem" className="flex-1 flex flex-col items-center gap-1 h-full justify-end" aria-label={`${fmtDate(k, { day: 'numeric', month: 'long' })}: ${n} oda dolu`}>
                <span className="text-[10px] tabular-nums" style={{ color: T.ikincil }}>{n}</span>
                <div className="w-full rounded-t" style={{ height: `${Math.max(pct * 100, 3)}%`, background: k === today ? T.mavi : pct >= 0.8 ? '#5A9BC8' : '#A9CBE3' }} />
                <span className="text-[10px] tabular-nums" style={{ color: k === today ? T.mavi : T.soluk, fontWeight: k === today ? 700 : 400 }}>{fromKey(k).getDate()}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[12px]" style={{ color: T.soluk }}>Çubuk üstündeki rakam dolu oda sayısı ({roomsTotal} odadan).</p>
      </section>
    </div>
  );
}

function MovementList({ title, empty, items, onOpen, right }: { title: string; empty: string; items: Booking[]; onOpen: (id: string) => void; right: (b: Booking) => React.ReactNode }) {
  return (
    <section className="rounded-xl" style={{ border: `1px solid ${T.kum}` }}>
      <h3 className="px-4 py-3 text-[15px] font-bold" style={{ color: T.metin, borderBottom: `1px solid ${T.kum}` }}>{title} <span className="font-normal" style={{ color: T.soluk }}>({items.length})</span></h3>
      {items.length === 0 ? <p className="px-4 py-4 text-[14px]" style={{ color: T.ikincil }}>{empty}</p> : (
        <ul>
          {items.map((b, i) => (
            <li key={b.id} style={{ borderTop: i ? `1px solid ${T.kumSoft}` : 'none' }}>
              <button type="button" onClick={() => onOpen(b.id)} className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#F7F6F2] ${focusRing}`} style={{ outlineColor: T.mavi }}>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold truncate" style={{ color: T.metin }}>{guestName(b)}</span>
                  <span className="block text-[12px]" style={{ color: T.ikincil }}>{typeOf(b.typeId).short}, {diffDays(b.checkIn, b.checkOut)} gece, {b.code}</span>
                </span>
                {right(b)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ── rezervasyon listesi ── */

const FILTERS = [
  ['tumu', 'Tümü'], ['gelecek', 'Gelecek'], ['konakliyor', 'Konaklayan'], ['ayrildi', 'Ayrılan'], ['iptal', 'İptal'],
] as const;

function Reservations({ state, today, onOpen }: { state: HotelState; today: string; onOpen: (id: string) => void }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('tumu');
  const [q, setQ] = useState('');
  const rows = useMemo(() => state.bookings
    .filter(b => filter === 'tumu' || (filter === 'gelecek' ? (b.status === 'onayli' || b.status === 'opsiyon') : filter === 'iptal' ? (b.status === 'iptal' || b.status === 'gelmedi') : b.status === filter))
    .filter(b => !q || `${guestName(b)} ${b.code} ${b.roomNo ?? ''}`.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR')))
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn)), [state, filter, q]);

  return (
    <div>
      <H1>Rezervasyonlar</H1>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex flex-wrap gap-1 p-1 rounded-lg" style={{ background: T.panel }} role="group" aria-label="Duruma göre filtrele">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id} className={`h-8 px-3 rounded-md text-[13px] font-semibold ${focusRing}`}
              style={{ background: filter === id ? '#fff' : 'transparent', color: filter === id ? T.mavi : T.ikincil, boxShadow: filter === id ? `inset 0 0 0 1px ${T.kum}` : 'none', outlineColor: T.mavi }}>
              {label}
            </button>
          ))}
        </div>
        <label className="relative flex-1 min-w-[200px] max-w-xs">
          <span className="sr-only">Misafir, kod ya da oda ara</span>
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.soluk }} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Misafir, kod ya da oda no" className={`${inputCls} h-10 pl-9 text-[14px]`} style={inputStyle()} />
        </label>
      </div>
      <div className="overflow-x-auto rounded-xl" style={{ border: `1px solid ${T.kum}` }}>
        <table className="w-full min-w-[860px] text-[13.5px]">
          <thead>
            <tr style={{ background: T.panel, color: T.ikincil }}>
              {['Misafir', 'Oda', 'Giriş', 'Çıkış', 'Kanal', 'Tutar', 'Bakiye', 'Durum'].map((h, i) => (
                <th key={h} scope="col" className={`px-3.5 py-2.5 font-semibold text-[12px] ${i >= 5 && i <= 6 ? 'text-right' : 'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(b => {
              const total = folioTotal(b); const bal = balanceOf(state, b); const ps = PAY_LABEL[paymentState(state, b)];
              return (
                <tr key={b.id} onClick={() => onOpen(b.id)} className="cursor-pointer hover:bg-[#F7F6F2]" style={{ borderTop: `1px solid ${T.kumSoft}` }}>
                  <td className="px-3.5 py-2.5">
                    <button type="button" onClick={e => { e.stopPropagation(); onOpen(b.id); }} className={`text-left ${focusRing}`} style={{ outlineColor: T.mavi }}>
                      <span className="block font-semibold" style={{ color: T.metin }}>{guestName(b)}</span>
                      <span className="block text-[12px] tabular-nums" style={{ color: T.soluk }}>{b.code}</span>
                    </button>
                  </td>
                  <td className="px-3.5 py-2.5" style={{ color: T.metin }}>{typeOf(b.typeId).short}<span style={{ color: b.roomNo ? T.metin : T.uyari }}>{b.roomNo ? `, ${b.roomNo}` : ', atanmadı'}</span></td>
                  <td className="px-3.5 py-2.5 tabular-nums" style={{ color: b.checkIn === today ? T.mavi : T.metin, fontWeight: b.checkIn === today ? 700 : 400 }}>{b.checkIn === today ? 'Bugün' : fmtDate(b.checkIn)}</td>
                  <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{fmtDate(b.checkOut)} <span style={{ color: T.soluk }}>({diffDays(b.checkIn, b.checkOut)} g)</span></td>
                  <td className="px-3.5 py-2.5" style={{ color: T.ikincil }}>{b.channel}</td>
                  <td className="px-3.5 py-2.5 text-right tabular-nums" style={{ color: T.metin }}>{total === null ? '—' : money(total)}</td>
                  <td className="px-3.5 py-2.5 text-right tabular-nums">{total === null ? <span style={{ color: T.soluk }}>—</span> : bal > 0 ? <span className="font-semibold" style={{ color: T.hata }}>{money(bal)}</span> : <Badge tone={ps[1]}>{ps[0]}</Badge>}</td>
                  <td className="px-3.5 py-2.5"><Badge tone={statusTone(b.status)}>{STATUS_LABEL[b.status]}</Badge></td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={8} className="px-4 py-8 text-center text-[14px]" style={{ color: T.ikincil }}>Bu filtreye uyan rezervasyon yok. Filtreyi “Tümü” yapın ya da aramayı temizleyin.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[12px]" style={{ color: T.soluk }}>{rows.length} rezervasyon. Ayrıntı, folyo ve işlemler için satıra tıklayın.</p>
    </div>
  );
}

/* ── rezervasyon detayı: oda atama, check-in, folyo, tahsilat, check-out ── */

function Detail({ state, setState, today, id, onBack }: { state: HotelState; setState: SetState; today: string; id: string; onBack: () => void }) {
  const b = state.bookings.find(x => x.id === id);
  const [charge, setCharge] = useState({ label: 'Minibar', amount: '' });
  const [pay, setPay] = useState<{ method: Payment['method']; amount: string }>({ method: 'Resepsiyon kart', amount: '' });
  const [msg, setMsg] = useState<{ tone: Tone; text: string } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  if (!b) return null;

  const t = typeOf(b.typeId);
  const q = bookingQuote(b);
  const paid = paidFor(state, b.code);
  const total = folioTotal(b);
  const bal = balanceOf(state, b);
  const payments = state.payments.filter(p => p.bookingCode === b.code);
  const roomOptions = state.rooms.filter(r => r.typeId === b.typeId);
  const room = b.roomNo ? state.rooms.find(r => r.no === b.roomNo) : null;
  const update = (patch: Partial<Booking>) => setState(s => ({ ...s, bookings: s.bookings.map(x => (x.id === b.id ? { ...x, ...patch } : x)) }));
  const flash = (tone: Tone, text: string) => setMsg({ tone, text });

  const checkInBlock = b.status !== 'onayli' ? null
    : b.checkIn > today ? `Giriş tarihi ${fmtDate(b.checkIn, { day: 'numeric', month: 'long' })}; check-in o gün yapılabilir.`
    : !b.roomNo ? 'Check-in için önce oda atayın.'
    : room && room.hk !== 'temiz' ? `Oda ${room.no} henüz hazır değil (${HK_LABEL[room.hk].toLocaleLowerCase('tr-TR')}). Kat hizmetlerinden temiz olarak işaretleyin.`
    : null;

  const doCheckIn = () => { update({ status: 'konakliyor' }); flash('success', `${b.guest.first} ${b.guest.last} oda ${b.roomNo}’e yerleşti.`); };
  const doCheckOut = () => {
    setState(s => ({
      ...s,
      bookings: s.bookings.map(x => (x.id === b.id ? { ...x, status: 'ayrildi', departedAt: x.checkOut > today ? today : undefined } : x)),
      rooms: s.rooms.map(r => (r.no === b.roomNo ? { ...r, hk: 'kirli' } : r)),
      emails: [...s.emails, { id: uid(), to: b.guest.email, subject: `Konaklamanız için teşekkürler, ${b.code}`, kind: 'cikis', bookingCode: b.code, at: Date.now() }],
    }));
    flash('success', `Check-out tamamlandı. Oda ${b.roomNo} temizliğe gönderildi, misafire teşekkür e-postası gitti.`);
  };
  const addCharge = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(charge.amount);
    if (!amount || amount <= 0) { flash('danger', 'Masraf için sıfırdan büyük bir tutar yazın.'); return; }
    update({ charges: [...b.charges, { id: uid(), label: charge.label, amount, date: today }] });
    setCharge({ ...charge, amount: '' }); flash('info', `${charge.label} ${money(amount)} folyoya eklendi.`);
  };
  const takePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = pay.amount ? Number(pay.amount) : bal;
    if (!amount || amount <= 0) { flash('danger', 'Tahsil edilecek bir tutar yok.'); return; }
    if (amount > bal) { flash('danger', `Tutar kalan bakiyeden (${money(bal)}) büyük olamaz.`); return; }
    setState(s => ({ ...s, payments: [...s.payments, { id: uid(), ref: newRef(), bookingCode: b.code, kind: 'tahsilat', method: pay.method, amount, at: Date.now(), last4: undefined }] }));
    setPay({ ...pay, amount: '' }); flash('success', `${money(amount)} tahsil edildi (${pay.method.toLocaleLowerCase('tr-TR')}).`);
  };
  const terms = cancellationTerms(state, b, today);

  return (
    <div>
      <button type="button" onClick={onBack} className={`inline-flex items-center gap-1.5 text-[14px] font-semibold mb-4 ${focusRing}`} style={{ color: T.mavi, outlineColor: T.mavi }}><ArrowLeft size={15} /> Rezervasyonlar</button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-bold" style={{ color: T.metin }}>{guestName(b)}</h2>
          <p className="text-[13px] tabular-nums" style={{ color: T.ikincil }}>{b.code}, {b.channel}, {b.guest.email}, {b.guest.phone}</p>
        </div>
        <div className="flex gap-2"><Badge tone={statusTone(b.status)}>{STATUS_LABEL[b.status]}</Badge><Badge tone={PAY_LABEL[paymentState(state, b)][1]}>{PAY_LABEL[paymentState(state, b)][0]}</Badge></div>
      </div>

      {msg && <p role="status" className="mt-4 text-[13px] px-4 py-2.5 rounded-lg" style={{ background: msg.tone === 'danger' ? T.hataSoft : msg.tone === 'success' ? T.basariSoft : T.maviSoft, color: msg.tone === 'danger' ? T.hata : msg.tone === 'success' ? T.basari : T.maviKoyu }}>{msg.text}</p>}

      <div className="mt-5 grid xl:grid-cols-[1fr_1.15fr] gap-5">
        <div className="space-y-5">
          <section className="rounded-xl p-4" style={{ border: `1px solid ${T.kum}` }}>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[14px]">
              {[
                ['Oda tipi', t.name], ['Fiyat planı', PLANS[b.plan].name],
                ['Giriş', fmtDate(b.checkIn, { day: 'numeric', month: 'long', weekday: 'short' })], ['Çıkış', fmtDate(b.checkOut, { day: 'numeric', month: 'long', weekday: 'short' })],
                ['Misafir', `${b.adults} yetişkin${b.children ? `, ${b.children} çocuk` : ''}`], ['Ücretsiz iptal', b.plan === 'esnek' ? `${fmtDate(freeCancelUntil(b))} gününe kadar` : 'Yok'],
              ].map(([k, v]) => <div key={k}><dt className="text-[12px]" style={{ color: T.ikincil }}>{k}</dt><dd className="font-semibold" style={{ color: T.metin }}>{v}</dd></div>)}
            </dl>
            {b.note && <p className="mt-3 text-[13px] px-3 py-2 rounded-lg" style={{ background: T.gunesSoft, color: T.metin }}>Misafir notu: {b.note}</p>}
          </section>

          {b.status === 'opsiyon' && (
            <section className="rounded-xl p-4" style={{ border: `1px solid ${T.gunes}`, background: T.gunesSoft }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[15px] font-bold" style={{ color: T.metin }}>Havale bekleniyor</h3>
                <Badge tone="warning">{timeLeftLabel(optionDeadline(b) - Date.now())}</Badge>
              </div>
              <p className="text-[13px] mt-1" style={{ color: T.metin }}>
                Misafir {money(q.dueNow)} ön ödemeyi IBAN’a gönderecek; açıklamaya {b.code} yazması istendi. Oda {fmtDateTime(optionDeadline(b))} saatine kadar ayrıldı, ödeme gelmezse talep kendiliğinden iptal edilir.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn variant="success" onClick={() => { setState(s => confirmTransfer(s, b)); flash('success', `${money(q.dueNow)} havale kaydedildi, rezervasyon onaylandı ve misafire onay e-postası gitti.`); }}>Ödeme hesaba geçti, onayla</Btn>
                <Btn onClick={() => { setState(s => expireOptions({ ...s, bookings: s.bookings.map(x => (x.id === b.id ? { ...x, createdAt: Date.now() - OPTION_HOURS * 3_600_000 - 1000 } : x)) }, Date.now())); flash('info', `${OPTION_HOURS} saatlik süre doldu; talep iptal edildi ve oda yeniden satışa açıldı.`); }}>Süreyi şimdi doldur (demo)</Btn>
              </div>
            </section>
          )}
          {b.status === 'iptal' && b.cancelReason && <p className="text-[13px] px-4 py-3 rounded-xl" style={{ background: T.panel, color: T.ikincil }}>{b.cancelReason}</p>}

          {(b.status === 'onayli' || b.status === 'konakliyor') && (
            <section className="rounded-xl p-4 space-y-4" style={{ border: `1px solid ${T.kum}` }}>
              <h3 className="text-[15px] font-bold" style={{ color: T.metin }}>Oda ve giriş</h3>
              {b.status === 'onayli' ? (
                <div className="flex flex-wrap items-end gap-3">
                  <Field label="Oda">
                    <select value={b.roomNo ?? ''} onChange={e => update({ roomNo: e.target.value || undefined })} className={`${inputCls} w-auto min-w-[220px]`} style={inputStyle()}>
                      <option value="">Oda seçin</option>
                      {roomOptions.map(r => {
                        const free = roomFree(state, r.no, b.checkIn, b.checkOut, b.id);
                        return <option key={r.no} value={r.no} disabled={!free || r.hk === 'ariza'}>{r.no}, {HK_LABEL[r.hk].toLocaleLowerCase('tr-TR')}{!free ? ', dolu' : ''}</option>;
                      })}
                    </select>
                  </Field>
                  <Btn variant="primary" disabled={!!checkInBlock} onClick={doCheckIn}>Check-in yap</Btn>
                </div>
              ) : (
                <p className="text-[14px]" style={{ color: T.metin }}>Oda <span className="font-bold">{b.roomNo}</span>, {room?.floor}. Misafir {fmtDate(b.checkIn)} tarihinden beri konaklıyor.</p>
              )}
              {checkInBlock && <p className="text-[13px]" style={{ color: T.uyari }}>{checkInBlock}</p>}
              {b.status === 'konakliyor' && (
                <div className="flex flex-wrap items-center gap-3">
                  <Btn variant="success" disabled={bal > 0} onClick={doCheckOut}>Check-out yap</Btn>
                  {bal > 0 && <p className="text-[13px]" style={{ color: T.hata }}>Check-out için önce {money(bal)} bakiyeyi tahsil edin.</p>}
                  {b.checkOut > today && <p className="text-[13px]" style={{ color: T.ikincil }}>Planlanan çıkış {fmtDate(b.checkOut)}. Erken çıkışta kalan geceler iade edilmez, oda bugünden itibaren yeniden satışa açılır.</p>}
                </div>
              )}
            </section>
          )}

          {(b.status === 'onayli' || b.status === 'opsiyon') && (
            <section className="rounded-xl p-4" style={{ border: `1px solid ${T.kum}` }}>
              <h3 className="text-[15px] font-bold" style={{ color: T.metin }}>İptal ve gelmeyen</h3>
              <p className="text-[13px] mt-1" style={{ color: T.ikincil }}>{terms.reason}.{b.status === 'opsiyon' ? ' Oda hemen yeniden satışa açılır.' : ` Şimdi iptal edilirse iade ${money(terms.refund)}${terms.penalty ? `, tutulan ${money(terms.penalty)}` : ''}.`}</p>
              {!confirmCancel ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn variant="danger" onClick={() => setConfirmCancel(true)}>Rezervasyonu iptal et</Btn>
                  {b.status === 'onayli' && b.checkIn <= today && <Btn onClick={() => { update({ status: 'gelmedi', roomNo: undefined }); flash('info', 'Misafir gelmedi olarak işaretlendi; ödeme iade edilmedi.'); }}>Gelmedi olarak işaretle</Btn>}
                </div>
              ) : (
                <div className="mt-3 p-3 rounded-lg flex flex-wrap items-center gap-2" style={{ background: T.hataSoft }}>
                  <p className="text-[13px] flex-1 min-w-[180px]" style={{ color: T.hata }}>Misafire iptal e-postası gönderilecek{terms.refund ? ` ve ${money(terms.refund)} iade edilecek` : ''}.</p>
                  <Btn variant="ghost" onClick={() => setConfirmCancel(false)}>Vazgeç</Btn>
                  <Btn onClick={() => { setState(s => cancelBooking(s, b, today, 'otel')); setConfirmCancel(false); flash('info', 'Rezervasyon iptal edildi.'); }} style={{ background: T.hata, color: '#fff', borderColor: T.hata }}>İptal et</Btn>
                </div>
              )}
            </section>
          )}
        </div>

        {/* folyo */}
        <section className="rounded-xl overflow-hidden" style={{ border: `1px solid ${T.kum}` }} aria-labelledby="h-folyo">
          <div className="flex items-center justify-between px-4 py-3" style={{ background: T.panel, borderBottom: `1px solid ${T.kum}` }}>
            <h3 id="h-folyo" className="text-[15px] font-bold" style={{ color: T.metin }}>Folyo</h3>
            <span className="text-[12px]" style={{ color: T.ikincil }}>Tutarlar KDV dahil</span>
          </div>
          <table className="w-full text-[13px]">
            <tbody>
              {q.nights.map(n => <FolioRow key={n.date} date={fmtDate(n.date)} label={`Konaklama, ${t.short}`} amount={n.amount} />)}
              {q.extras.map(e => <FolioRow key={e.id} date="" label={EXTRAS.find(x => x.id === e.id)?.name ?? e.name} amount={e.amount} />)}
              <FolioRow date="" label={`Konaklama vergisi (%${STAY_TAX * 100})`} amount={q.tax} />
              {b.charges.map(c => <FolioRow key={c.id} date={fmtDate(c.date)} label={c.label} amount={c.amount} />)}
              <tr style={{ borderTop: `1px solid ${T.kum}` }}><td colSpan={2} className="px-4 py-2 font-bold" style={{ color: T.metin }}>Toplam</td><td className="px-4 py-2 text-right font-bold tabular-nums" style={{ color: T.metin }}>{total === null ? '—' : money(total)}</td></tr>
              {payments.map(p => (
                <tr key={p.id} style={{ borderTop: `1px solid ${T.kumSoft}` }}>
                  <td className="px-4 py-2 tabular-nums w-[84px]" style={{ color: T.ikincil }}>{fmtDateTime(p.at).split(' ').slice(0, 2).join(' ')}</td>
                  <td className="px-4 py-2" style={{ color: T.metin }}>{p.kind === 'iade' ? 'İade' : 'Ödeme'}, {p.method.toLocaleLowerCase('tr-TR')}{p.last4 ? ` (sonu ${p.last4})` : ''} <span className="tabular-nums" style={{ color: T.soluk }}>{p.ref}</span></td>
                  <td className="px-4 py-2 text-right tabular-nums" style={{ color: p.kind === 'iade' ? T.hata : T.basari }}>{p.kind === 'iade' ? '+' : '−'}{money(p.amount)}</td>
                </tr>
              ))}
              <tr style={{ borderTop: `1px solid ${T.kum}`, background: bal > 0 ? T.hataSoft : T.basariSoft }}>
                <td colSpan={2} className="px-4 py-2.5 font-bold" style={{ color: bal > 0 ? T.hata : T.basari }}>{total === null ? 'Kapandı (tutulan tutar)' : 'Kalan bakiye'}</td>
                <td className="px-4 py-2.5 text-right font-bold tabular-nums" style={{ color: bal > 0 ? T.hata : T.basari }}>{total === null ? money(paid) : money(Math.max(bal, 0))}</td>
              </tr>
            </tbody>
          </table>

          {(b.status === 'onayli' || b.status === 'konakliyor') && (
            <div className="grid sm:grid-cols-2 gap-px" style={{ background: T.kum, borderTop: `1px solid ${T.kum}` }}>
              <form onSubmit={addCharge} className="bg-white p-4 space-y-2.5">
                <p className="text-[13px] font-bold" style={{ color: T.metin }}>Masraf ekle</p>
                <select value={charge.label} onChange={e => setCharge({ ...charge, label: e.target.value })} aria-label="Masraf türü" className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>
                  {['Minibar', 'Restoran', 'Bar', 'Spa', 'Çamaşırhane'].map(o => <option key={o}>{o}</option>)}
                </select>
                <div className="flex gap-2">
                  <input value={charge.amount} onChange={e => setCharge({ ...charge, amount: e.target.value.replace(/[^\d]/g, '') })} inputMode="numeric" placeholder="Tutar (₺)" aria-label="Masraf tutarı" className={`${inputCls} h-10 text-[14px] tabular-nums`} style={inputStyle()} />
                  <Btn type="submit" size="md">Ekle</Btn>
                </div>
              </form>
              <form onSubmit={takePayment} className="bg-white p-4 space-y-2.5">
                <p className="text-[13px] font-bold" style={{ color: T.metin }}>Tahsilat al</p>
                <select value={pay.method} onChange={e => setPay({ ...pay, method: e.target.value as Payment['method'] })} aria-label="Ödeme yöntemi" className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>
                  {(['Resepsiyon kart', 'Nakit', 'Havale'] as const).map(o => <option key={o}>{o}</option>)}
                </select>
                <div className="flex gap-2">
                  <input value={pay.amount} onChange={e => setPay({ ...pay, amount: e.target.value.replace(/[^\d]/g, '') })} inputMode="numeric" placeholder={bal > 0 ? `${Math.round(bal)} (bakiye)` : '0'} aria-label="Tahsilat tutarı" className={`${inputCls} h-10 text-[14px] tabular-nums`} style={inputStyle()} />
                  <Btn type="submit" variant="primary" disabled={bal <= 0}>Tahsil et</Btn>
                </div>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function FolioRow({ date, label, amount }: { date: string; label: string; amount: number }) {
  return (
    <tr style={{ borderTop: `1px solid ${T.kumSoft}` }}>
      <td className="px-4 py-2 tabular-nums w-[84px]" style={{ color: T.ikincil }}>{date}</td>
      <td className="px-4 py-2" style={{ color: T.metin }}>{label}</td>
      <td className="px-4 py-2 text-right tabular-nums" style={{ color: T.metin }}>{money(amount)}</td>
    </tr>
  );
}

/* ── oda planı ── */

const DAYS = 14;
const ROOM_COL = 128;
function RoomPlan({ state, today, onOpen }: { state: HotelState; today: string; onOpen: (id: string) => void }) {
  const [start, setStart] = useState(() => addDays(today, -2));
  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i));
  const end = addDays(start, DAYS);
  const live = state.bookings.filter(b => b.status === 'opsiyon' || b.status === 'onayli' || b.status === 'konakliyor' || b.status === 'ayrildi');
  const unassigned = live.filter(b => !b.roomNo && b.checkIn < end && b.checkOut > start);
  const bar = (b: Booking) => {
    const from = Math.max(diffDays(start, b.checkIn) + 0.5, 0);
    const to = Math.min(diffDays(start, b.checkOut) + 0.5, DAYS);
    const st: React.CSSProperties = b.status === 'konakliyor' ? { background: T.basari, color: '#fff' } : b.status === 'ayrildi' ? { background: T.kumSoft, color: T.ikincil } : b.status === 'opsiyon' ? { background: T.gunesSoft, color: T.uyari, border: `1.5px dashed ${T.gunes}` } : { background: T.mavi, color: '#fff' };
    return (
      <button key={b.id} type="button" onClick={() => onOpen(b.id)} aria-label={`${guestName(b)}, ${STATUS_LABEL[b.status]}`}
        className={`absolute top-2 h-8 px-2.5 rounded-md text-[12px] font-semibold text-left truncate ${focusRing}`}
        style={{ ...st, left: `calc(${ROOM_COL}px + (100% - ${ROOM_COL}px) * ${from / DAYS} + 2px)`, width: `max(calc((100% - ${ROOM_COL}px) * ${(to - from) / DAYS} - 4px), 20px)`, outlineColor: T.mavi }}>
        {guestName(b)}
      </button>
    );
  };

  return (
    <div>
      <H1 aside={
        <div className="flex gap-1.5">
          <Btn size="sm" aria-label="Bir hafta geri" onClick={() => setStart(addDays(start, -7))}><ChevronLeft size={15} /></Btn>
          <Btn size="sm" onClick={() => setStart(addDays(today, -2))}>Bugün</Btn>
          <Btn size="sm" aria-label="Bir hafta ileri" onClick={() => setStart(addDays(start, 7))}><ChevronRight size={15} /></Btn>
        </div>
      }>Oda planı</H1>
      <div className="overflow-x-auto rounded-xl" style={{ border: `1px solid ${T.kum}` }}>
        <div style={{ minWidth: ROOM_COL + 56 * DAYS }}>
          <div className="flex" style={{ background: T.panel, borderBottom: `1px solid ${T.kum}` }}>
            <div className="sticky left-0 z-10 shrink-0" style={{ width: ROOM_COL, background: T.panel }} />
            {days.map(k => (
              <div key={k} className="flex-1 min-w-[56px] text-center py-1.5" style={{ background: k === today ? T.maviSoft : undefined }}>
                <p className="text-[10px]" style={{ color: k === today ? T.mavi : T.soluk }}>{k === today ? 'Bugün' : fmtDate(k, { weekday: 'short' })}</p>
                <p className="text-[13px] font-bold tabular-nums" style={{ color: k === today ? T.mavi : T.metin }}>{fromKey(k).getDate()}</p>
              </div>
            ))}
          </div>
          {state.rooms.map(r => (
            <div key={r.no} className="relative flex h-12" style={{ borderTop: `1px solid ${T.kumSoft}` }}>
              <div className="sticky left-0 z-10 shrink-0 flex items-center gap-2 px-3 bg-white" style={{ width: ROOM_COL, borderRight: `1px solid ${T.kum}` }}>
                <span className="text-[14px] font-bold tabular-nums" style={{ color: T.metin }}>{r.no}</span>
                <span className="text-[11px] truncate" style={{ color: T.soluk }}>{typeOf(r.typeId).short}</span>
                <span className="ml-auto w-2 h-2 rounded-full" title={HK_LABEL[r.hk]} style={{ background: r.hk === 'temiz' ? T.basari : r.hk === 'kirli' ? T.hata : r.hk === 'kontrol' ? T.gunes : T.soluk }} />
              </div>
              {days.map(k => <div key={k} className="flex-1 min-w-[56px]" style={{ borderLeft: `1px solid ${T.kumSoft}`, background: k === today ? '#F3F8FC' : undefined }} />)}
              {live.filter(b => b.roomNo === r.no && b.checkIn < end && b.checkOut > start).map(bar)}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[12px]" style={{ color: T.ikincil }}>
        <span className="inline-flex items-center gap-1.5"><span className="w-5 h-2.5 rounded-sm" style={{ background: T.mavi }} /> Gelecek</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-5 h-2.5 rounded-sm" style={{ background: T.basari }} /> Konaklıyor</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-5 h-2.5 rounded-sm" style={{ background: T.kumSoft }} /> Ayrıldı</span>
        <span>Oda numarasının yanındaki nokta kat hizmetleri durumudur.</span>
      </div>
      {unassigned.length > 0 && (
        <section className="mt-6">
          <h3 className="text-[15px] font-bold mb-2" style={{ color: T.metin }}>Oda atanmamış rezervasyonlar ({unassigned.length})</h3>
          <ul className="rounded-xl" style={{ border: `1px solid ${T.kum}` }}>
            {unassigned.map((b, i) => (
              <li key={b.id} style={{ borderTop: i ? `1px solid ${T.kumSoft}` : 'none' }}>
                <button type="button" onClick={() => onOpen(b.id)} className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#F7F6F2] ${focusRing}`} style={{ outlineColor: T.mavi }}>
                  <span className="text-[14px]" style={{ color: T.metin }}><span className="font-semibold">{guestName(b)}</span>, {typeOf(b.typeId).short}, {fmtDate(b.checkIn)} – {fmtDate(b.checkOut)}</span>
                  <span className="text-[13px] font-semibold" style={{ color: T.mavi }}>Oda ata</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ── kat hizmetleri ── */

function HousekeepingView({ state, setState, today, onOpen }: { state: HotelState; setState: SetState; today: string; onOpen: (id: string) => void }) {
  const setHk = (no: string, hk: Housekeeping) => setState(s => ({ ...s, rooms: s.rooms.map(r => (r.no === no ? { ...r, hk } : r)) }));
  return (
    <div>
      <H1>Kat hizmetleri</H1>
      <div className="overflow-x-auto rounded-xl" style={{ border: `1px solid ${T.kum}` }}>
        <table className="w-full min-w-[720px] text-[13.5px]">
          <thead><tr style={{ background: T.panel, color: T.ikincil }}>{['Oda', 'Tip', 'Şu an', 'Bugün', 'Durum', ''].map(h => <th key={h} scope="col" className="px-3.5 py-2.5 text-left text-[12px] font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {state.rooms.map(r => {
              const occ = state.bookings.find(b => b.roomNo === r.no && b.status === 'konakliyor');
              const arriving = state.bookings.find(b => b.roomNo === r.no && b.status === 'onayli' && b.checkIn === today);
              return (
                <tr key={r.no} style={{ borderTop: `1px solid ${T.kumSoft}` }}>
                  <td className="px-3.5 py-2.5 font-bold tabular-nums" style={{ color: T.metin }}>{r.no}</td>
                  <td className="px-3.5 py-2.5" style={{ color: T.ikincil }}>{typeOf(r.typeId).short}, {r.floor}</td>
                  <td className="px-3.5 py-2.5">{occ ? <button type="button" onClick={() => onOpen(occ.id)} className={`font-semibold underline-offset-2 hover:underline ${focusRing}`} style={{ color: T.metin, outlineColor: T.mavi }}>{guestName(occ)}</button> : <span style={{ color: T.soluk }}>Boş</span>}</td>
                  <td className="px-3.5 py-2.5" style={{ color: T.ikincil }}>{occ?.checkOut === today ? 'Çıkış yapacak' : arriving ? `Giriş: ${arriving.guest.first} ${arriving.guest.last}` : '—'}</td>
                  <td className="px-3.5 py-2.5"><Badge tone={HK_TONE[r.hk]}>{HK_LABEL[r.hk]}</Badge></td>
                  <td className="px-3.5 py-2.5">
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {r.hk !== 'temiz' && <Btn size="sm" onClick={() => setHk(r.no, r.hk === 'kirli' ? 'kontrol' : 'temiz')}>{r.hk === 'kirli' ? 'Temizlendi' : r.hk === 'kontrol' ? 'Kontrol edildi' : 'Arıza giderildi'}</Btn>}
                      {r.hk === 'temiz' && !occ && <Btn size="sm" variant="ghost" onClick={() => setHk(r.no, 'ariza')}>Arıza bildir</Btn>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[12px]" style={{ color: T.soluk }}>Akış: check-out sonrası oda kirli olur; temizlenince kontrol bekler, kontrol edilince satışa ve check-in’e hazır olur. Arızalı oda satıştan düşer.</p>
    </div>
  );
}

/* ── ödemeler ── */

function Ledger({ state, setState, onOpen }: { state: HotelState; setState: SetState; onOpen: (id: string) => void }) {
  const method = payMethodOf(state);
  const rows = [...state.payments].sort((a, b) => b.at - a.at);
  const tahsilat = rows.filter(p => p.kind === 'tahsilat').reduce((s, p) => s + p.amount, 0);
  const iade = rows.filter(p => p.kind === 'iade').reduce((s, p) => s + p.amount, 0);
  return (
    <div>
      <H1>Ödemeler</H1>
      <fieldset className="mb-5 rounded-xl p-4" style={{ border: `1px solid ${T.kum}` }}>
        <legend className="px-1 text-[14px] font-bold" style={{ color: T.metin }}>Web sitesinde ön ödeme yöntemi</legend>
        <div className="mt-1 grid sm:grid-cols-2 gap-2">
          {([
            ['online', 'Online kart', 'Misafir sanal POS ile kartla öder, rezervasyon anında onaylanır.'],
            ['iban', 'IBAN ile havale', `Rezervasyon opsiyonlu oluşur; ödeme ${OPTION_HOURS} saat içinde gelince siz onaylarsınız, gelmezse kendiliğinden iptal edilir.`],
          ] as const).map(([id, label, hint]) => (
            <label key={id} className="flex gap-3 p-3 rounded-lg cursor-pointer" style={{ border: `1.5px solid ${method === id ? T.mavi : T.kum}`, background: method === id ? T.maviSoft : '#fff' }}>
              <input type="radio" name="payMethod" value={id} checked={method === id} onChange={() => setState(s => ({ ...s, payMethod: id }))} className="mt-1 accent-[#0E6BA8]" />
              <span><span className="block text-[14px] font-semibold" style={{ color: T.metin }}>{label}</span><span className="block text-[12px] mt-0.5" style={{ color: T.ikincil }}>{hint}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-3 gap-px rounded-xl overflow-hidden mb-4" style={{ background: T.kum, border: `1px solid ${T.kum}` }}>
        {[['Tahsilat', tahsilat, T.metin], ['İade', iade, T.hata], ['Net', tahsilat - iade, T.mavi]].map(([k, v, c]) => (
          <div key={k as string} className="bg-white px-4 py-3"><p className="text-[12px]" style={{ color: T.ikincil }}>{k}</p><p className="text-[20px] font-bold tabular-nums" style={{ color: c as string }}>{money(v as number)}</p></div>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl" style={{ border: `1px solid ${T.kum}` }}>
        <table className="w-full min-w-[760px] text-[13.5px]">
          <thead><tr style={{ background: T.panel, color: T.ikincil }}>{['Tarih', 'Kayıt no', 'Rezervasyon', 'İşlem', 'Yöntem', 'Tutar'].map((h, i) => <th key={h} scope="col" className={`px-3.5 py-2.5 text-[12px] font-semibold ${i === 5 ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(p => {
              const b = state.bookings.find(x => x.code === p.bookingCode);
              return (
                <tr key={p.id} style={{ borderTop: `1px solid ${T.kumSoft}` }}>
                  <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.ikincil }}>{fmtDateTime(p.at)}</td>
                  <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{p.ref}</td>
                  <td className="px-3.5 py-2.5">{b ? <button type="button" onClick={() => onOpen(b.id)} className={`text-left hover:underline underline-offset-2 ${focusRing}`} style={{ color: T.metin, outlineColor: T.mavi }}><span className="font-semibold">{guestName(b)}</span> <span className="tabular-nums" style={{ color: T.soluk }}>{b.code}</span></button> : p.bookingCode}</td>
                  <td className="px-3.5 py-2.5"><Badge tone={p.kind === 'iade' ? 'danger' : 'success'}>{p.kind === 'iade' ? 'İade' : 'Tahsilat'}</Badge>{p.note && <span className="ml-2 text-[12px]" style={{ color: T.soluk }}>{p.note}</span>}</td>
                  <td className="px-3.5 py-2.5" style={{ color: T.ikincil }}>{p.method}{p.last4 ? `, sonu ${p.last4}` : ''}</td>
                  <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums" style={{ color: p.kind === 'iade' ? T.hata : T.metin }}>{p.kind === 'iade' ? '−' : ''}{money(p.amount)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── e-postalar ── */

const KIND_LABEL = { onay: 'Onay', iptal: 'İptal', cikis: 'Teşekkür', hatirlatma: 'Hatırlatma' } as const;
function Outbox({ state }: { state: HotelState }) {
  const list = [...state.emails].sort((a, b) => b.at - a.at);
  const [sel, setSel] = useState(list[0]?.id ?? null);
  const email = list.find(e => e.id === sel) ?? list[0];
  return (
    <div>
      <H1>Gönderilen e-postalar</H1>
      <div className="grid lg:grid-cols-[340px_1fr] gap-4">
        <ul className="rounded-xl overflow-hidden self-start max-h-[560px] overflow-y-auto" style={{ border: `1px solid ${T.kum}` }}>
          {list.map((e, i) => (
            <li key={e.id} style={{ borderTop: i ? `1px solid ${T.kumSoft}` : 'none' }}>
              <button type="button" onClick={() => setSel(e.id)} aria-current={email?.id === e.id ? 'true' : undefined} className={`w-full text-left px-4 py-3 ${focusRing}`} style={{ background: email?.id === e.id ? T.maviSoft : '#fff', outlineColor: T.mavi }}>
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold truncate" style={{ color: T.metin }}>{e.to}</span>
                  <span className="text-[11px] shrink-0 tabular-nums" style={{ color: T.soluk }}>{fmtDateTime(e.at)}</span>
                </span>
                <span className="block text-[13px] truncate mt-0.5" style={{ color: T.ikincil }}>{e.subject}</span>
                <span className="mt-1.5 inline-block"><Badge tone={e.kind === 'iptal' ? 'danger' : e.kind === 'onay' ? 'info' : 'neutral'}>{KIND_LABEL[e.kind]}</Badge></span>
              </button>
            </li>
          ))}
        </ul>
        <div>{email ? <EmailPreview email={email} state={state} /> : <p style={{ color: T.ikincil }}>Henüz e-posta gönderilmedi.</p>}</div>
      </div>
    </div>
  );
}
