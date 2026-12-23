import { useMemo, useState } from 'react';
import { ArrowLeft, Briefcase, CalendarDays, ChevronLeft, ChevronRight, List, Mail, Scissors, Search, Users, Wallet, X } from 'lucide-react';
import {
  STATUS_LABEL, DAY_START, DAY_END, BREAK_LEN, BUFFER, PRODUCTS, CLIENT_TAGS, CATEGORIES, STEP,
  addDays, fmtDate, fmtTime, fmtDateTime, fromKey, money, uid, newCode, newRef, svcOf, staffOf, clientOf, clientName, durationOf, priceOf,
  eligibleStaff, freeSlots, shiftOf, blocking, clientStats, upsertClient, addAppointment, rescheduleAppointment, cancelAppointment, depositHeld, startsAt,
  awaitingTransfer, confirmTransfer, prepayMethodOf, transferDeadline, timeLeftLabel, expireTransfers, IBAN_DEADLINE_HOURS,
  type Appointment, type State, type Staff,
} from './data';
import { SlotPicker } from './Booking';
import { T, Btn, Badge, Field, inputCls, inputStyle, MessagePreview, Avatar, focusRing, statusTone, type Tone } from './ui';

type SetState = (fn: (s: State) => State) => void;
type View = 'takvim' | 'liste' | 'musteri' | 'hizmet' | 'personel' | 'kasa' | 'mesaj';
const PX = 1; // dakika başına piksel
const WEEKDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const timeOpts = Array.from({ length: (DAY_END - DAY_START) / 30 + 1 }, (_, i) => DAY_START + i * 30);

export default function Salon({ state, setState, today }: { state: State; setState: SetState; today: string }) {
  const [view, setView] = useState<View>('takvim');
  const [date, setDate] = useState(today);
  const [sel, setSel] = useState<string | null>(null);
  const open = (a: Appointment) => { setDate(a.date); setSel(a.id); setView('takvim'); };
  const pending = state.appointments.filter(a => a.status === 'bekliyor').length;
  const nav: [View, string, typeof List, number?][] = [
    ['takvim', 'Takvim', CalendarDays, pending || undefined], ['liste', 'Randevular', List], ['musteri', 'Müşteriler', Users],
    ['hizmet', 'Hizmetler', Scissors], ['personel', 'Personel', Briefcase], ['kasa', 'Kasa', Wallet], ['mesaj', 'Mesajlar', Mail],
  ];
  return (
    <div className="grid md:grid-cols-[196px_1fr] min-h-[680px]">
      <nav aria-label="Salon paneli" className="md:border-r p-2 md:p-3 flex md:flex-col gap-1 overflow-x-auto" style={{ borderColor: T.kenar, background: T.panel }}>
        {nav.map(([id, label, Icon, count]) => {
          const active = view === id;
          return (
            <button key={id} type="button" onClick={() => setView(id)} aria-current={active ? 'page' : undefined}
              className={`shrink-0 h-10 px-3 rounded-xl flex items-center gap-2.5 text-[14px] font-semibold text-left ${focusRing}`}
              style={{ background: active ? '#fff' : 'transparent', color: active ? T.bordo : T.ikincil, boxShadow: active ? `inset 0 0 0 1px ${T.kenar}` : 'none', outlineColor: T.bordo }}>
              <Icon size={16} /><span className="flex-1 whitespace-nowrap">{label}</span>
              {count && <span className="min-w-5 h-5 px-1.5 rounded-full text-[11px] flex items-center justify-center" style={{ background: T.bordo, color: '#fff' }}>{count}</span>}
            </button>
          );
        })}
      </nav>
      <div className="min-w-0 p-4 sm:p-6">
        {view === 'takvim' && <Calendar state={state} setState={setState} today={today} date={date} setDate={d => { setDate(d); setSel(null); }} sel={sel} setSel={setSel} />}
        {view === 'liste' && <AppList state={state} today={today} onOpen={open} />}
        {view === 'musteri' && <Clients state={state} setState={setState} onOpen={open} />}
        {view === 'hizmet' && <Services state={state} setState={setState} />}
        {view === 'personel' && <StaffView state={state} setState={setState} today={today} />}
        {view === 'kasa' && <Till state={state} today={today} onOpen={open} />}
        {view === 'mesaj' && <Outbox state={state} />}
      </div>
    </div>
  );
}

function H({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 mb-5"><h2 className="text-[20px] font-bold" style={{ color: T.metin }}>{children}</h2>{aside}</div>;
}

/* ── takvim ── */

function appStyle(a: Appointment, st: Staff): React.CSSProperties {
  switch (a.status) {
    case 'bekliyor': return { background: '#fff', border: `1.5px dashed ${st.color}`, color: T.metin };
    case 'onayli': return { background: `${st.color}1F`, border: `1.5px solid ${st.color}`, color: T.metin };
    case 'geldi': return { background: T.pudra, border: `1.5px solid ${st.color}`, color: T.metin };
    case 'islemde': return { background: st.color, border: `1.5px solid ${st.color}`, color: '#fff' };
    case 'tamamlandi': return { background: T.kenarSoft, border: `1.5px solid ${T.kenar}`, color: T.soluk };
    default: return { background: T.hataSoft, border: `1.5px dashed ${T.hata}`, color: T.hata };
  }
}

function Calendar({ state, setState, today, date, setDate, sel, setSel }: { state: State; setState: SetState; today: string; date: string; setDate: (d: string) => void; sel: string | null; setSel: (id: string | null) => void }) {
  const [draft, setDraft] = useState<{ staffId: string; start: number } | null>(null);
  const day = state.appointments.filter(a => a.date === date && a.status !== 'iptal');
  const working = state.staff.filter(st => shiftOf(state, st.id, date));
  const pending = state.appointments.filter(a => a.status === 'bekliyor').sort((a, b) => startsAt(a) - startsAt(b));
  const capacity = working.reduce((t, st) => { const sh = shiftOf(state, st.id, date)!; return t + sh[1] - sh[0] - BREAK_LEN; }, 0);
  const booked = day.filter(a => a.status !== 'gelmedi').reduce((t, a) => t + durationOf(state, a.serviceIds), 0);
  const revenue = state.payments.filter(p => p.kind !== 'iade' && new Date(p.at).toDateString() === fromKey(date).toDateString()).reduce((t, p) => t + p.amount, 0);
  const selected = state.appointments.find(a => a.id === sel) ?? null;
  const hours = Array.from({ length: (DAY_END - DAY_START) / 60 }, (_, i) => DAY_START + i * 60);

  const clickColumn = (st: Staff, e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const m = DAY_START + Math.floor((e.clientY - rect.top) / PX / STEP) * STEP;
    const sh = shiftOf(state, st.id, date);
    if (!sh || m < sh[0] || m >= sh[1]) return;
    setSel(null); setDraft({ staffId: st.id, start: m });
  };

  return (
    <div>
      <H aside={
        <div className="flex items-center gap-1.5">
          <Btn size="sm" aria-label="Önceki gün" onClick={() => setDate(addDays(date, -1))}><ChevronLeft size={15} /></Btn>
          <Btn size="sm" onClick={() => setDate(today)}>Bugün</Btn>
          <Btn size="sm" aria-label="Sonraki gün" onClick={() => setDate(addDays(date, 1))}><ChevronRight size={15} /></Btn>
        </div>
      }>{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</H>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-2xl overflow-hidden mb-5" style={{ background: T.kenar, border: `1px solid ${T.kenar}` }}>
        {[['Randevu', String(day.length), `${working.length} uzman çalışıyor`], ['Onay bekleyen', String(pending.length), 'Tüm günler'],
          ['Doluluk', capacity ? `%${Math.round((booked / capacity) * 100)}` : '—', `${Math.round(booked / 60)} / ${Math.round(capacity / 60)} saat`], ['Günün tahsilatı', money(revenue), 'Ön ödeme ve kasa']].map(([k, v, h]) => (
          <div key={k} className="bg-white px-4 py-3"><p className="text-[12px]" style={{ color: T.ikincil }}>{k}</p><p className="text-[22px] font-bold tabular-nums" style={{ color: T.metin }}>{v}</p><p className="text-[11px]" style={{ color: T.soluk }}>{h}</p></div>
        ))}
      </div>

      <div className="grid xl:grid-cols-[1fr_350px] gap-5">
        <div className="min-w-0">
          {working.length === 0 ? <p className="p-10 text-center rounded-2xl" style={{ border: `1px solid ${T.kenar}`, color: T.ikincil }}>Bu gün çalışan uzman yok; salon kapalı.</p> : (
            <div className="overflow-x-auto rounded-2xl" style={{ border: `1px solid ${T.kenar}` }}>
              <div style={{ minWidth: 56 + state.staff.length * 150 }}>
                <div className="grid sticky top-0 z-10" style={{ gridTemplateColumns: `56px repeat(${state.staff.length}, 1fr)`, background: T.panel, borderBottom: `1px solid ${T.kenar}` }}>
                  <span />
                  {state.staff.map(st => {
                    const sh = shiftOf(state, st.id, date);
                    return (
                      <div key={st.id} className="flex items-center gap-2 px-3 py-2.5" style={{ borderLeft: `1px solid ${T.kenar}` }}>
                        <Avatar name={st.name} color={st.color} size={28} />
                        <span className="min-w-0"><span className="block text-[13px] font-semibold" style={{ color: T.metin }}>{st.name}</span><span className="block text-[11px]" style={{ color: T.soluk }}>{sh ? `${fmtTime(sh[0])}–${fmtTime(sh[1])}` : 'İzinli'}</span></span>
                      </div>
                    );
                  })}
                </div>
                <div className="grid relative" style={{ gridTemplateColumns: `56px repeat(${state.staff.length}, 1fr)`, height: (DAY_END - DAY_START) * PX }}>
                  <div className="relative">{hours.map(h => <span key={h} className="absolute right-2 text-[10px] tabular-nums -translate-y-1/2" style={{ top: (h - DAY_START) * PX + (h === DAY_START ? 7 : 0), color: T.soluk }}>{fmtTime(h)}</span>)}</div>
                  {state.staff.map(st => {
                    const sh = shiftOf(state, st.id, date);
                    const off = (from: number, to: number, key: string) => to > from && <div key={key} className="absolute inset-x-0 pointer-events-none" style={{ top: (from - DAY_START) * PX, height: (to - from) * PX, background: 'repeating-linear-gradient(135deg, #F3ECEE 0 6px, #FAF6F7 6px 12px)' }} />;
                    return (
                      <div key={st.id} className="relative" style={{ borderLeft: `1px solid ${T.kenar}`, cursor: sh ? 'copy' : 'default' }} onClick={e => clickColumn(st, e)} title={sh ? 'Boş saate tıklayarak telefonla gelen randevuyu girin' : undefined}>
                        {hours.slice(1).map(h => <div key={h} className="absolute inset-x-0" style={{ top: (h - DAY_START) * PX, borderTop: `1px solid ${T.kenarSoft}` }} />)}
                        {!sh ? off(DAY_START, DAY_END, 'all') : <>{off(DAY_START, sh[0], 'a')}{off(sh[1], DAY_END, 'b')}
                          <div className="absolute inset-x-0 flex items-center justify-center text-[10px] pointer-events-none" style={{ top: (st.breakAt - DAY_START) * PX, height: BREAK_LEN * PX, background: T.kenarSoft, color: T.soluk }}>Mola</div></>}
                        {state.blocks.filter(b => b.staffId === st.id && b.date === date).map(b => (
                          <button key={b.id} type="button" title="Kapatmayı kaldır" onClick={() => setState(s => ({ ...s, blocks: s.blocks.filter(x => x.id !== b.id) }))}
                            className={`absolute inset-x-1 px-2 text-left text-[11px] rounded-lg ${focusRing}`} style={{ top: (b.start - DAY_START) * PX, height: (b.end - b.start) * PX, background: 'repeating-linear-gradient(135deg,#EDE3E6 0 5px,#E3D6DA 5px 10px)', color: T.ikincil, outlineColor: T.bordo }}>
                            <span className="font-semibold">{b.reason}</span>, kaldır
                          </button>
                        ))}
                        {draft?.staffId === st.id && <div className="absolute inset-x-1 rounded-lg pointer-events-none" style={{ top: (draft.start - DAY_START) * PX, height: 30 * PX, border: `2px solid ${T.bordo}`, background: T.pudraSoft }} />}
                        {day.filter(a => a.staffId === st.id).map(a => {
                          const dur = durationOf(state, a.serviceIds);
                          return (
                            <button key={a.id} type="button" onClick={() => { setDraft(null); setSel(a.id); }} aria-label={`${fmtTime(a.start)}, ${clientName(state, a)}, ${STATUS_LABEL[a.status]}`}
                              className={`absolute inset-x-1 px-2 ${dur >= 30 ? 'py-1' : 'py-0.5'} rounded-lg text-left overflow-hidden ${focusRing}`}
                              style={{ ...appStyle(a, st), top: (a.start - DAY_START) * PX, height: Math.max(dur * PX - 2, 22), outlineColor: T.bordo, boxShadow: a.id === sel ? `0 0 0 3px ${T.pudra}` : 'none', zIndex: a.id === sel ? 3 : 2 }}>
                              <span className="block text-[11.5px] font-bold leading-tight truncate">{fmtTime(a.start)} {clientName(state, a)}</span>
                              {dur >= 40 && <span className="block text-[10.5px] leading-tight truncate opacity-80">{a.serviceIds.map(id => svcOf(state, id).name).join(', ')}</span>}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
          <p className="mt-2 text-[12px]" style={{ color: T.soluk }}>Kesik çizgili randevular onay bekliyor. Taralı alanlar uzmanın çalışmadığı saatlerdir. Boş saate tıklayarak telefonla gelen randevuyu girin.</p>
        </div>

        <div className="space-y-5">
          {selected ? <Detail state={state} setState={setState} a={selected} today={today} onClose={() => setSel(null)} /> :
            draft ? <NewAppointment state={state} setState={setState} date={date} draft={draft} onClose={() => setDraft(null)} onCreated={id => { setDraft(null); setSel(id); }} /> : (
              <>
                <section className="rounded-2xl" style={{ border: `1px solid ${T.kenar}` }}>
                  <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${T.kenar}` }}>
                    <h3 className="text-[15px] font-bold" style={{ color: T.metin }}>Onay bekleyenler ({pending.length})</h3>
                    <label className="flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: T.ikincil }}>
                      <input type="checkbox" className="w-4 h-4" style={{ accentColor: T.bordo }} checked={state.autoConfirm} onChange={e => setState(s => ({ ...s, autoConfirm: e.target.checked }))} /> Otomatik onayla
                    </label>
                  </div>
                  {pending.length === 0 ? <p className="px-4 py-4 text-[14px]" style={{ color: T.ikincil }}>Bekleyen online randevu yok.</p> : (
                    <ul>{pending.slice(0, 6).map((a, i) => (
                      <li key={a.id} className="flex items-center gap-2 px-4 py-2.5" style={{ borderTop: i ? `1px solid ${T.kenarSoft}` : 'none' }}>
                        <button type="button" onClick={() => { setDate(a.date); setSel(a.id); }} className={`flex-1 min-w-0 text-left ${focusRing}`} style={{ outlineColor: T.bordo }}>
                          <span className="block text-[14px] font-semibold truncate" style={{ color: T.metin }}>{clientName(state, a)}</span>
                          <span className="block text-[12px]" style={{ color: T.ikincil }}>{fmtDate(a.date, { day: 'numeric', month: 'short' })} {fmtTime(a.start)}, {staffOf(state, a.staffId).name}{awaitingTransfer(state, a) ? `, ${money(a.deposit)} kapora bekleniyor (${timeLeftLabel(transferDeadline(a) - Date.now())})` : ''}</span>
                        </button>
                        {awaitingTransfer(state, a)
                          ? <Btn size="sm" variant="primary" title={`${money(a.deposit)} IBAN kaporası`} onClick={() => setState(s => confirmTransfer(s, a))}>Kapora geldi</Btn>
                          : <Btn size="sm" variant="primary" onClick={() => setState(s => confirmApp(s, a))}>Onayla</Btn>}
                      </li>
                    ))}</ul>
                  )}
                </section>
                <BlockForm state={state} setState={setState} date={date} />
              </>
            )}
        </div>
      </div>
    </div>
  );
}

function confirmApp(s: State, a: Appointment): State {
  const c = clientOf(s, a.clientId);
  return {
    ...s,
    appointments: s.appointments.map(x => (x.id === a.id ? { ...x, status: 'onayli' } : x)),
    messages: [...s.messages, { id: uid(), channel: 'SMS', to: c.phone, kind: 'onay', subject: `Mira Kuaför: ${fmtDate(a.date, { day: 'numeric', month: 'long' })} ${fmtTime(a.start)} randevunuz onaylandı. Kod ${a.code}`, code: a.code, at: Date.now() }],
  };
}

function Detail({ state, setState, a, today, onClose }: { state: State; setState: SetState; a: Appointment; today: string; onClose: () => void }) {
  const c = clientOf(state, a.clientId);
  const st = staffOf(state, a.staffId);
  const stats = clientStats(state, c.id);
  const held = depositHeld(state, a.code);
  const [mode, setMode] = useState<'bilgi' | 'planla' | 'odeme' | 'iptal'>('bilgi');
  const [msg, setMsg] = useState<string | null>(null);
  const [nStaff, setNStaff] = useState(a.staffId);
  const [nDate, setNDate] = useState(a.date);
  const [nTime, setNTime] = useState<number | null>(null);
  const [products, setProducts] = useState<string[]>([]);
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState<'Kart' | 'Nakit'>('Kart');
  const update = (patch: Partial<Appointment>, text: string) => { setState(s => ({ ...s, appointments: s.appointments.map(x => (x.id === a.id ? { ...x, ...patch } : x)) })); setMsg(text); };
  const serviceTotal = priceOf(state, a.serviceIds);
  const productTotal = PRODUCTS.filter(p => products.includes(p.name)).reduce((t, p) => t + p.price, 0);
  const total = Math.round((serviceTotal * (1 - discount / 100) + productTotal) / 10) * 10;
  const due = Math.max(total - held, 0);
  const started = startsAt(a) <= Date.now() || a.date < today;

  const checkout = () => setState(s => ({
    ...s,
    appointments: s.appointments.map(x => (x.id === a.id ? { ...x, status: 'tamamlandi', sale: { serviceTotal, products: PRODUCTS.filter(p => products.includes(p.name)), discountPct: discount, total } } : x)),
    payments: due > 0 ? [...s.payments, { id: uid(), ref: newRef(), code: a.code, kind: 'tahsilat', method, amount: due, at: Date.now(), note: held ? `${money(held)} ön ödeme düşüldü` : undefined }] : s.payments,
    messages: [...s.messages, { id: uid(), channel: 'SMS', to: c.phone, kind: 'tesekkur', subject: `Mira Kuaför: Bizi tercih ettiğiniz için teşekkürler ${c.first}! Bir sonraki randevunuzu sitemizden alabilirsiniz.`, code: a.code, at: Date.now() }],
  }));

  return (
    <section className="rounded-2xl" style={{ border: `1.5px solid ${T.bordo}` }} aria-label="Randevu detayı">
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={st.name} color={st.color} />
          <div className="min-w-0"><p className="text-[17px] font-bold truncate" style={{ color: T.metin }}>{c.first} {c.last}</p><p className="text-[12px] tabular-nums" style={{ color: T.ikincil }}>{a.code}, {c.phone}, {a.channel}</p></div>
        </div>
        <button type="button" aria-label="Detayı kapat" onClick={onClose} className={`w-8 h-8 rounded-full flex items-center justify-center ${focusRing}`} style={{ color: T.soluk, outlineColor: T.bordo }}><X size={16} /></button>
      </div>
      <div className="px-4 py-3 flex flex-wrap gap-1.5">
        <Badge tone={statusTone(a.status)}>{STATUS_LABEL[a.status]}</Badge>
        {awaitingTransfer(state, a) && <Badge tone="warning">{money(a.deposit)} kapora bekleniyor, {timeLeftLabel(transferDeadline(a) - Date.now())}</Badge>}
        {c.tags.map(t => <Badge key={t} tone={t === 'VIP' ? 'accent' : t === 'Alerji' || t === 'Hassas cilt' ? 'danger' : 'neutral'}>{t}</Badge>)}
        <Badge>{stats.visits ? `${stats.visits} ziyaret` : 'Yeni müşteri'}</Badge>
        {stats.noShows > 0 && <Badge tone="danger">{stats.noShows} kez gelmedi</Badge>}
      </div>
      <div className="px-4 text-[13px] space-y-1">
        <p style={{ color: T.metin }}><span className="font-semibold">{fmtDate(a.date, { day: 'numeric', month: 'long', weekday: 'short' })}, {fmtTime(a.start)}–{fmtTime(a.start + durationOf(state, a.serviceIds))}</span>, {st.name}</p>
        <ul className="pt-1">{a.serviceIds.map(id => { const sv = svcOf(state, id); return <li key={id} className="flex justify-between" style={{ color: T.metin }}><span>{sv.name} <span style={{ color: T.soluk }}>{sv.duration} dk</span></span><span className="tabular-nums">{money(sv.price)}</span></li>; })}</ul>
        {held > 0 && <p style={{ color: T.bordo }}>Ön ödeme alındı: {money(held)}</p>}
      </div>
      {a.status === 'iptal' && a.cancelReason && <p className="mx-4 mt-3 text-[13px] px-3 py-2 rounded-xl" style={{ background: T.hataSoft, color: T.hata }}>{a.cancelReason}</p>}
      {(a.note || c.note) && <p className="mx-4 mt-3 text-[13px] px-3 py-2 rounded-xl" style={{ background: T.uyariSoft, color: T.metin }}>{[a.note && `Müşteri notu: ${a.note}`, c.note && `Kart notu: ${c.note}`].filter(Boolean).join(' ')}</p>}
      {msg && <p role="status" className="mx-4 mt-3 text-[13px] px-3 py-2 rounded-xl" style={{ background: T.basariSoft, color: T.basari }}>{msg}</p>}

      {mode === 'bilgi' && (
        <div className="p-4 flex flex-wrap gap-2">
          {a.status === 'bekliyor' && awaitingTransfer(state, a) && <>
            <Btn variant="primary" onClick={() => { setState(s => confirmTransfer(s, a)); setMsg(`${money(a.deposit)} kapora havale olarak kaydedildi, randevu onaylandı; müşteriye SMS gitti.`); }}>Kapora geldi, onayla</Btn>
            <Btn variant="danger" onClick={() => { setState(s => cancelAppointment(s, a, 'salon')); onClose(); }}>Reddet</Btn>
            <Btn variant="ghost" size="sm" title="Demo: 24 saatlik süreyi beklemeden otomatik iptali gösterir"
              onClick={() => { setState(s => expireTransfers({ ...s, appointments: s.appointments.map(x => (x.id === a.id ? { ...x, createdAt: Date.now() - IBAN_DEADLINE_HOURS * 3_600_000 - 1000 } : x)) }, Date.now())); setMsg('Kapora süresi doldu: randevu otomatik iptal edildi, saat yeniden boşaldı ve müşteriye SMS gitti.'); }}>Süreyi şimdi doldur (demo)</Btn>
          </>}
          {a.status === 'bekliyor' && !awaitingTransfer(state, a) && <>
            <Btn variant="primary" onClick={() => { setState(s => confirmApp(s, a)); setMsg('Randevu onaylandı, müşteriye SMS gitti.'); }}>Onayla</Btn>
            <Btn variant="danger" onClick={() => { setState(s => cancelAppointment(s, a, 'salon')); onClose(); }}>Reddet</Btn>
          </>}
          {a.status === 'onayli' && <>
            <Btn variant="primary" onClick={() => update({ status: 'geldi' }, 'Müşteri geldi, bekleme alanında.')}>Geldi</Btn>
            <Btn onClick={() => { setMode('planla'); setNTime(null); }}>Yeniden planla</Btn>
            <Btn variant="danger" disabled={!started} title={started ? undefined : 'Randevu saati gelmeden işaretlenemez'} onClick={() => update({ status: 'gelmedi' }, held ? `Gelmedi olarak işaretlendi; ${money(held)} ön ödeme tutuldu.` : 'Gelmedi olarak işaretlendi; müşteri kartına işlendi.')}>Gelmedi</Btn>
          </>}
          {a.status === 'geldi' && <Btn variant="primary" onClick={() => update({ status: 'islemde' }, 'İşleme başlandı.')}>İşleme başla</Btn>}
          {a.status === 'islemde' && <Btn variant="success" onClick={() => setMode('odeme')}>Ödeme al</Btn>}
          {a.status === 'tamamlandi' && a.sale && <p className="text-[13px]" style={{ color: T.ikincil }}>Tamamlandı. Toplam {money(a.sale.total)}{a.sale.products.length ? `, ürün: ${a.sale.products.map(p => p.name).join(', ')}` : ''}.</p>}
          {(a.status === 'onayli' || a.status === 'geldi') && <button type="button" onClick={() => setMode('iptal')} className={`text-[13px] font-semibold underline underline-offset-2 ml-auto ${focusRing}`} style={{ color: T.hata, outlineColor: T.bordo }}>İptal et</button>}
        </div>
      )}
      {mode === 'iptal' && (
        <div className="m-4 p-3 rounded-xl flex flex-wrap items-center gap-2" style={{ background: T.hataSoft }}>
          <p className="text-[13px] flex-1 min-w-[160px]" style={{ color: T.hata }}>Müşteriye iptal mesajı gider{held ? `, ${money(held)} ön ödeme iade edilir` : ''}.</p>
          <Btn size="sm" variant="ghost" onClick={() => setMode('bilgi')}>Vazgeç</Btn>
          <Btn size="sm" onClick={() => { setState(s => cancelAppointment(s, a, 'salon')); onClose(); }} style={{ background: T.hata, color: '#fff', borderColor: T.hata }}>İptal et</Btn>
        </div>
      )}
      {mode === 'planla' && (
        <div className="p-4 space-y-3">
          <Field label="Uzman">
            <select value={nStaff} onChange={e => { setNStaff(e.target.value); setNTime(null); }} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>
              {eligibleStaff(state, a.serviceIds).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </Field>
          <SlotPicker state={state} ids={a.serviceIds} staffId={nStaff} today={today} date={nDate} setDate={d => { setNDate(d); setNTime(null); }} time={nTime} setTime={setNTime} ignoreId={a.id} />
          <div className="flex gap-2">
            <Btn variant="ghost" onClick={() => setMode('bilgi')}>Vazgeç</Btn>
            <Btn variant="primary" disabled={nTime === null} onClick={() => { setState(s => rescheduleAppointment(s, a, nDate, nTime!, nStaff)); setMode('bilgi'); setMsg(`Randevu ${fmtDate(nDate, { day: 'numeric', month: 'short' })} ${fmtTime(nTime!)} olarak taşındı; müşteriye SMS gitti.`); }}>Kaydet</Btn>
          </div>
        </div>
      )}
      {mode === 'odeme' && (
        <div className="m-4 p-4 rounded-xl space-y-3" style={{ background: T.panel }}>
          <p className="text-[14px] font-bold" style={{ color: T.metin }}>Ödeme al</p>
          <fieldset><legend className="text-[12px] font-semibold mb-1.5" style={{ color: T.ikincil }}>Ürün satışı</legend>
            <div className="space-y-1.5">{PRODUCTS.map(p => (
              <label key={p.name} className="flex items-center justify-between gap-2 text-[13px] cursor-pointer" style={{ color: T.metin }}>
                <span className="flex items-center gap-2"><input type="checkbox" className="w-4 h-4" style={{ accentColor: T.bordo }} checked={products.includes(p.name)} onChange={() => setProducts(products.includes(p.name) ? products.filter(x => x !== p.name) : [...products, p.name])} />{p.name}</span>
                <span className="tabular-nums">{money(p.price)}</span>
              </label>
            ))}</div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hizmet indirimi"><select value={discount} onChange={e => setDiscount(Number(e.target.value))} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>{[0, 5, 10, 15, 20].map(d => <option key={d} value={d}>{d ? `%${d}` : 'Yok'}</option>)}</select></Field>
            <Field label="Ödeme"><select value={method} onChange={e => setMethod(e.target.value as 'Kart' | 'Nakit')} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}><option>Kart</option><option>Nakit</option></select></Field>
          </div>
          <dl className="text-[13px] space-y-1 tabular-nums">
            <div className="flex justify-between"><dt style={{ color: T.ikincil }}>Hizmetler{discount ? ` (%${discount} indirimli)` : ''}</dt><dd style={{ color: T.metin }}>{money(serviceTotal * (1 - discount / 100))}</dd></div>
            {productTotal > 0 && <div className="flex justify-between"><dt style={{ color: T.ikincil }}>Ürünler</dt><dd style={{ color: T.metin }}>{money(productTotal)}</dd></div>}
            {held > 0 && <div className="flex justify-between"><dt style={{ color: T.ikincil }}>Ön ödeme düşülür</dt><dd style={{ color: T.basari }}>−{money(held)}</dd></div>}
            <div className="flex justify-between font-bold pt-1" style={{ borderTop: `1px solid ${T.kenar}` }}><dt style={{ color: T.metin }}>Tahsil edilecek</dt><dd style={{ color: T.metin }}>{money(due)}</dd></div>
          </dl>
          <div className="flex gap-2">
            <Btn variant="ghost" onClick={() => setMode('bilgi')}>Vazgeç</Btn>
            <Btn variant="success" onClick={() => { checkout(); setMode('bilgi'); setMsg(`${money(due)} tahsil edildi, randevu tamamlandı. Müşteriye teşekkür SMS’i gitti.`); }}>Tahsil et ve tamamla</Btn>
          </div>
        </div>
      )}
    </section>
  );
}

function NewAppointment({ state, setState, date, draft, onClose, onCreated }: { state: State; setState: SetState; date: string; draft: { staffId: string; start: number }; onClose: () => void; onCreated: (id: string) => void }) {
  const st = staffOf(state, draft.staffId);
  const [ids, setIds] = useState<string[]>([]);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const norm = (p: string) => p.replace(/\D/g, '').slice(-10);
  const known = phone.replace(/\D/g, '').length >= 10 ? state.clients.find(c => norm(c.phone) === norm(phone)) : undefined;
  const dur = durationOf(state, ids);
  const fitsTime = ids.length > 0 && freeSlots(state, st.id, date, dur).includes(draft.start);
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ids.length) { setErr('En az bir hizmet seçin.'); return; }
    if (!/^0?5\d{9}$/.test(phone.replace(/\D/g, ''))) { setErr('Müşterinin cep telefonunu yazın.'); return; }
    if (!known && name.trim().split(/\s+/).length < 2) { setErr('Yeni müşteri için ad ve soyad yazın.'); return; }
    if (!fitsTime) { setErr(`${fmtTime(draft.start)} için ${dur} dakikalık boşluk yok; başka bir saate tıklayın.`); return; }
    const id = uid();
    setState(s0 => {
      const [first, ...rest] = (known ? `${known.first} ${known.last}` : name.trim()).split(' ');
      const [s1, clientId] = upsertClient(s0, { first, last: rest.join(' '), phone: phone.trim(), email: known?.email ?? '' });
      const a: Appointment = { id, code: newCode(), clientId, staffId: st.id, date, start: draft.start, serviceIds: ids, status: 'onayli', channel: 'Telefon', deposit: 0, createdAt: Date.now() };
      return addAppointment(s1, a);
    });
    onCreated(id);
  };
  return (
    <form onSubmit={save} noValidate className="rounded-2xl p-4 space-y-3" style={{ border: `1.5px solid ${T.bordo}` }}>
      <div className="flex items-start justify-between gap-2">
        <div><p className="text-[16px] font-bold" style={{ color: T.metin }}>Yeni randevu</p><p className="text-[12px]" style={{ color: T.ikincil }}>{st.name}, {fmtDate(date, { day: 'numeric', month: 'short' })} {fmtTime(draft.start)}{dur ? `–${fmtTime(draft.start + dur)}` : ''}</p></div>
        <button type="button" aria-label="Kapat" onClick={onClose} className={`w-8 h-8 rounded-full flex items-center justify-center ${focusRing}`} style={{ color: T.soluk, outlineColor: T.bordo }}><X size={16} /></button>
      </div>
      <Field label="Cep telefonu" hint={known ? `Kayıtlı müşteri: ${known.first} ${known.last}${known.tags.length ? ` (${known.tags.join(', ')})` : ''}` : 'Kayıtlı müşteriyse otomatik bulunur.'}>
        <input value={phone} onChange={e => setPhone(e.target.value)} inputMode="tel" placeholder="0532 600 10 10" className={`${inputCls} h-10 text-[14px]`} style={inputStyle()} />
      </Field>
      {!known && <Field label="Ad soyad"><input value={name} onChange={e => setName(e.target.value)} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()} /></Field>}
      <fieldset><legend className="text-[13px] font-semibold mb-1.5" style={{ color: T.metin }}>Hizmetler</legend>
        <div className="space-y-1">{state.services.filter(sv => sv.staffIds.includes(st.id)).map(sv => (
          <label key={sv.id} className="flex items-center justify-between gap-2 text-[13px] cursor-pointer" style={{ color: T.metin }}>
            <span className="flex items-center gap-2"><input type="checkbox" className="w-4 h-4" style={{ accentColor: T.bordo }} checked={ids.includes(sv.id)} onChange={() => setIds(ids.includes(sv.id) ? ids.filter(x => x !== sv.id) : [...ids, sv.id])} />{sv.name} <span style={{ color: T.soluk }}>{sv.duration} dk</span></span>
            <span className="tabular-nums">{money(sv.price)}</span>
          </label>
        ))}</div>
      </fieldset>
      {ids.length > 0 && !fitsTime && <p className="text-[12px]" style={{ color: T.hata }}>{fmtTime(draft.start)} için {dur} dakikalık boşluk yok (sonraki randevu, mola ya da {BUFFER} dk hazırlık payı).</p>}
      {err && <p role="alert" className="text-[12px]" style={{ color: T.hata }}>{err}</p>}
      <Btn type="submit" variant="primary" disabled={ids.length > 0 && !fitsTime}>Randevuyu oluştur</Btn>
    </form>
  );
}

function BlockForm({ state, setState, date }: { state: State; setState: SetState; date: string }) {
  const working = state.staff.filter(st => shiftOf(state, st.id, date));
  const [f, setF] = useState({ staffId: working[0]?.id ?? state.staff[0].id, start: 15 * 60, end: 16 * 60, reason: 'Kişisel izin' });
  const [err, setErr] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.end <= f.start) { setErr('Bitiş başlangıçtan sonra olmalı.'); return; }
    const clash = state.appointments.some(a => blocking(a) && a.staffId === f.staffId && a.date === date && a.start < f.end && f.start < a.start + durationOf(state, a.serviceIds));
    if (clash) { setErr('Bu aralıkta randevu var; önce randevuyu taşıyın.'); return; }
    setErr(''); setState(s => ({ ...s, blocks: [...s.blocks, { id: uid(), staffId: f.staffId, date, start: f.start, end: f.end, reason: f.reason.trim() || 'Kapalı' }] }));
  };
  if (!working.length) return null;
  return (
    <form onSubmit={submit} className="rounded-2xl p-4 space-y-2.5" style={{ border: `1px solid ${T.kenar}` }}>
      <p className="text-[15px] font-bold" style={{ color: T.metin }}>Saat kapat</p>
      <select aria-label="Uzman" value={f.staffId} onChange={e => setF({ ...f, staffId: e.target.value })} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>{working.map(st => <option key={st.id} value={st.id}>{st.name}</option>)}</select>
      <div className="grid grid-cols-2 gap-2">
        <select aria-label="Başlangıç" value={f.start} onChange={e => setF({ ...f, start: Number(e.target.value) })} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>{timeOpts.slice(0, -1).map(t => <option key={t} value={t}>{fmtTime(t)}</option>)}</select>
        <select aria-label="Bitiş" value={f.end} onChange={e => setF({ ...f, end: Number(e.target.value) })} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>{timeOpts.slice(1).map(t => <option key={t} value={t}>{fmtTime(t)}</option>)}</select>
      </div>
      <input aria-label="Açıklama" value={f.reason} onChange={e => setF({ ...f, reason: e.target.value })} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()} />
      {err && <p role="alert" className="text-[12px]" style={{ color: T.hata }}>{err}</p>}
      <Btn type="submit" variant="secondary" className="w-full">Kapat</Btn>
    </form>
  );
}

/* ── randevu listesi ── */

function AppList({ state, today, onOpen }: { state: State; today: string; onOpen: (a: Appointment) => void }) {
  const [filter, setFilter] = useState<'bugun' | 'yaklasan' | 'bekleyen' | 'gecmis' | 'iptal'>('bugun');
  const [q, setQ] = useState('');
  const rows = useMemo(() => state.appointments.filter(a =>
    filter === 'bugun' ? a.date === today : filter === 'yaklasan' ? a.date >= today && (a.status === 'onayli' || a.status === 'bekliyor')
      : filter === 'bekleyen' ? a.status === 'bekliyor' : filter === 'gecmis' ? a.status === 'tamamlandi' : a.status === 'iptal' || a.status === 'gelmedi')
    .filter(a => !q || `${clientName(state, a)} ${a.code} ${clientOf(state, a.clientId).phone}`.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR')))
    .sort((a, b) => startsAt(a) - startsAt(b)), [state, filter, q, today]);
  return (
    <div>
      <H>Randevular</H>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex flex-wrap gap-1 p-1 rounded-xl" style={{ background: T.panel }} role="group" aria-label="Filtre">
          {([['bugun', 'Bugün'], ['yaklasan', 'Yaklaşan'], ['bekleyen', 'Onay bekleyen'], ['gecmis', 'Tamamlanan'], ['iptal', 'İptal ve gelmeyen']] as const).map(([id, l]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`h-8 px-3 rounded-lg text-[13px] font-semibold ${focusRing}`} style={{ background: filter === id ? '#fff' : 'transparent', color: filter === id ? T.bordo : T.ikincil, boxShadow: filter === id ? `inset 0 0 0 1px ${T.kenar}` : 'none', outlineColor: T.bordo }}>{l}</button>
          ))}
        </div>
        <label className="relative flex-1 min-w-[200px] max-w-xs"><span className="sr-only">Müşteri, kod ya da telefon ara</span><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.soluk }} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Müşteri, kod ya da telefon" className={`${inputCls} h-10 pl-9 text-[14px]`} style={inputStyle()} /></label>
      </div>
      <div className="overflow-x-auto rounded-2xl" style={{ border: `1px solid ${T.kenar}` }}>
        <table className="w-full min-w-[860px] text-[13.5px]">
          <thead><tr style={{ background: T.panel, color: T.ikincil }}>{['Tarih', 'Müşteri', 'Hizmetler', 'Uzman', 'Kanal', 'Tutar', 'Durum'].map((h, i) => <th key={h} scope="col" className={`px-3.5 py-2.5 text-[12px] font-semibold ${i === 5 ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(a => (
              <tr key={a.id} onClick={() => onOpen(a)} className="cursor-pointer hover:bg-[#FBF7F8]" style={{ borderTop: `1px solid ${T.kenarSoft}` }}>
                <td className="px-3.5 py-2.5 whitespace-nowrap tabular-nums" style={{ color: T.metin }}>{fmtDate(a.date, { day: 'numeric', month: 'short', weekday: 'short' })}, <span className="font-semibold">{fmtTime(a.start)}</span></td>
                <td className="px-3.5 py-2.5"><button type="button" onClick={e => { e.stopPropagation(); onOpen(a); }} className={`text-left ${focusRing}`} style={{ outlineColor: T.bordo }}><span className="block font-semibold" style={{ color: T.metin }}>{clientName(state, a)}</span><span className="block text-[12px]" style={{ color: T.soluk }}>{a.code}</span></button></td>
                <td className="px-3.5 py-2.5" style={{ color: T.metin }}>{a.serviceIds.map(id => svcOf(state, id).name).join(', ')}</td>
                <td className="px-3.5 py-2.5"><span className="inline-flex items-center gap-2"><Avatar name={staffOf(state, a.staffId).name} color={staffOf(state, a.staffId).color} size={22} /><span style={{ color: T.metin }}>{staffOf(state, a.staffId).name}</span></span></td>
                <td className="px-3.5 py-2.5" style={{ color: T.ikincil }}>{a.channel}</td>
                <td className="px-3.5 py-2.5 text-right tabular-nums" style={{ color: T.metin }}>{money(a.sale?.total ?? priceOf(state, a.serviceIds))}</td>
                <td className="px-3.5 py-2.5"><Badge tone={statusTone(a.status)}>{STATUS_LABEL[a.status]}</Badge></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center" style={{ color: T.ikincil }}>Bu filtrede randevu yok.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── müşteriler ── */

function Clients({ state, setState, onOpen }: { state: State; setState: SetState; onOpen: (a: Appointment) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const c = sel ? state.clients.find(x => x.id === sel) : null;
  const setClient = (id: string, patch: Partial<(typeof state.clients)[number]>) => setState(s => ({ ...s, clients: s.clients.map(x => (x.id === id ? { ...x, ...patch } : x)) }));
  if (c) {
    const st = clientStats(state, c.id);
    const history = state.appointments.filter(a => a.clientId === c.id).sort((a, b) => startsAt(b) - startsAt(a));
    return (
      <div>
        <button type="button" onClick={() => setSel(null)} className={`inline-flex items-center gap-1.5 text-[14px] font-semibold mb-4 ${focusRing}`} style={{ color: T.bordo, outlineColor: T.bordo }}><ArrowLeft size={15} /> Müşteriler</button>
        <h2 className="text-[22px] font-bold" style={{ color: T.metin }}>{c.first} {c.last}</h2>
        <p className="text-[13px]" style={{ color: T.ikincil }}>{c.phone}{c.email ? `, ${c.email}` : ''}</p>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-px rounded-2xl overflow-hidden" style={{ background: T.kenar, border: `1px solid ${T.kenar}` }}>
          {[['Ziyaret', String(st.visits)], ['Son ziyaret', st.last ? fmtDate(st.last) : '—'], ['Gelmedi', String(st.noShows)], ['Toplam harcama', money(st.spend)]].map(([k, v]) => <div key={k} className="bg-white px-4 py-3"><p className="text-[12px]" style={{ color: T.ikincil }}>{k}</p><p className="text-[18px] font-bold tabular-nums" style={{ color: k === 'Gelmedi' && st.noShows ? T.hata : T.metin }}>{v}</p></div>)}
        </div>
        <div className="mt-5 grid lg:grid-cols-2 gap-5">
          <div className="space-y-3">
            <p className="text-[14px] font-bold" style={{ color: T.metin }}>Etiketler</p>
            <div className="flex flex-wrap gap-2">{CLIENT_TAGS.map(t => { const on = c.tags.includes(t); return <button key={t} type="button" aria-pressed={on} onClick={() => setClient(c.id, { tags: on ? c.tags.filter(x => x !== t) : [...c.tags, t] })} className={`h-9 px-3.5 rounded-full text-[13px] font-semibold ${focusRing}`} style={{ outlineColor: T.bordo, border: `1px solid ${on ? T.bordo : T.kenar}`, background: on ? T.pudraSoft : '#fff', color: T.metin }}>{t}</button>; })}</div>
            <Field label="Müşteri kartı notu" hint="Boya formülü, alerji, tercih ettiği uzman gibi bilgiler. Randevu detayında uzmanın karşısına çıkar.">
              <textarea rows={4} className={`${inputCls} h-auto py-2.5 resize-none`} style={inputStyle()} value={c.note ?? ''} onChange={e => setClient(c.id, { note: e.target.value })} placeholder="Örneğin boya formülü: 7.1 + %6 oksidan, 35 dk." />
            </Field>
          </div>
          <div>
            <p className="text-[14px] font-bold mb-2" style={{ color: T.metin }}>Randevu geçmişi</p>
            <ul className="rounded-2xl" style={{ border: `1px solid ${T.kenar}` }}>{history.map((a, i) => (
              <li key={a.id} style={{ borderTop: i ? `1px solid ${T.kenarSoft}` : 'none' }}>
                <button type="button" onClick={() => onOpen(a)} className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-[#FBF7F8] ${focusRing}`} style={{ outlineColor: T.bordo }}>
                  <span className="text-[13px] min-w-0" style={{ color: T.metin }}>{fmtDate(a.date, { day: 'numeric', month: 'short' })} {fmtTime(a.start)}, {a.serviceIds.map(id => svcOf(state, id).name).join(', ')}, {staffOf(state, a.staffId).name}{a.sale ? `, ${money(a.sale.total)}` : ''}</span>
                  <Badge tone={statusTone(a.status)}>{STATUS_LABEL[a.status]}</Badge>
                </button>
              </li>
            ))}</ul>
          </div>
        </div>
      </div>
    );
  }
  const list = state.clients.filter(x => !q || `${x.first} ${x.last} ${x.phone}`.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR')));
  return (
    <div>
      <H>Müşteriler</H>
      <label className="relative block max-w-xs mb-4"><span className="sr-only">Müşteri ara</span><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.soluk }} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Ad ya da telefon" className={`${inputCls} h-10 pl-9 text-[14px]`} style={inputStyle()} /></label>
      <div className="overflow-x-auto rounded-2xl" style={{ border: `1px solid ${T.kenar}` }}>
        <table className="w-full min-w-[720px] text-[13.5px]">
          <thead><tr style={{ background: T.panel, color: T.ikincil }}>{['Müşteri', 'Telefon', 'Ziyaret', 'Son ziyaret', 'Gelmedi', 'Harcama', 'Etiketler'].map(h => <th key={h} scope="col" className="px-3.5 py-2.5 text-left text-[12px] font-semibold">{h}</th>)}</tr></thead>
          <tbody>{list.map(x => { const st = clientStats(state, x.id); return (
            <tr key={x.id} onClick={() => setSel(x.id)} className="cursor-pointer hover:bg-[#FBF7F8]" style={{ borderTop: `1px solid ${T.kenarSoft}` }}>
              <td className="px-3.5 py-2.5"><button type="button" onClick={e => { e.stopPropagation(); setSel(x.id); }} className={`font-semibold ${focusRing}`} style={{ color: T.metin, outlineColor: T.bordo }}>{x.first} {x.last}</button></td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.ikincil }}>{x.phone}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{st.visits}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.ikincil }}>{st.last ? fmtDate(st.last) : '—'}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: st.noShows ? T.hata : T.soluk, fontWeight: st.noShows ? 700 : 400 }}>{st.noShows}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{st.spend ? money(st.spend) : '—'}</td>
              <td className="px-3.5 py-2.5"><span className="flex flex-wrap gap-1">{x.tags.map(t => <Badge key={t} tone={t === 'VIP' ? 'accent' : t === 'Alerji' || t === 'Hassas cilt' ? 'danger' : 'neutral'}>{t}</Badge>)}</span></td>
            </tr>
          ); })}</tbody>
        </table>
      </div>
    </div>
  );
}

/* ── hizmetler ── */

function Services({ state, setState }: { state: State; setState: SetState }) {
  const upd = (id: string, patch: Partial<(typeof state.services)[number]>) => setState(s => ({ ...s, services: s.services.map(x => (x.id === id ? { ...x, ...patch } : x)) }));
  return (
    <div>
      <H aside={<p className="text-[13px]" style={{ color: T.ikincil }}>Değişiklikler yeni randevulara hemen yansır.</p>}>Hizmetler ve fiyatlar</H>
      <section className="mb-6 rounded-2xl p-4" style={{ border: `1px solid ${T.kenar}` }} aria-labelledby="h-onodeme">
        <p id="h-onodeme" className="text-[15px] font-bold" style={{ color: T.metin }}>Ön ödeme yöntemi</p>
        <p className="text-[13px] mt-0.5 mb-3" style={{ color: T.ikincil }}>“Ön ödemeli” işaretli hizmetlerde müşteriden kapora nasıl alınsın?</p>
        <div className="grid sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Ön ödeme yöntemi">
          {([['online', 'Online kart', 'Müşteri kartla anında öder, randevu otomatik onaylanabilir. Sanal POS hesabı ve işlem komisyonu gerekir.'], ['iban', 'IBAN ile kapora', `Müşteriye IBAN gösterilir, ${IBAN_DEADLINE_HOURS} saat içinde havale yapar; siz kaporayı görünce onaylarsınız. Komisyon yok, takibi elle yapılır.`]] as const).map(([id, label, desc]) => {
            const on = prepayMethodOf(state) === id;
            return (
              <button key={id} type="button" role="radio" aria-checked={on} onClick={() => setState(s => ({ ...s, prepayMethod: id }))}
                className={`text-left p-3.5 rounded-xl ${focusRing}`} style={{ border: `1.5px solid ${on ? T.bordo : T.kenar}`, background: on ? T.pudraSoft : '#fff', outlineColor: T.bordo }}>
                <span className="flex items-center gap-2 text-[14px] font-semibold" style={{ color: T.metin }}>
                  <span className="w-4 h-4 rounded-full flex items-center justify-center shrink-0" style={{ border: `1.5px solid ${on ? T.bordo : T.soluk}` }}>{on && <span className="w-2 h-2 rounded-full" style={{ background: T.bordo }} />}</span>
                  {label}
                </span>
                <span className="block text-[12px] mt-1 pl-6" style={{ color: T.ikincil }}>{desc}</span>
              </button>
            );
          })}
        </div>
      </section>
      {CATEGORIES.map(cat => (
        <section key={cat} className="mb-5">
          <p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>{cat}</p>
          <div className="overflow-x-auto rounded-2xl" style={{ border: `1px solid ${T.kenar}` }}>
            <table className="w-full min-w-[640px] text-[13.5px]"><tbody>
              {state.services.filter(x => x.cat === cat).map((sv, i) => (
                <tr key={sv.id} style={{ borderTop: i ? `1px solid ${T.kenarSoft}` : 'none' }}>
                  <td className="px-3.5 py-2.5 font-semibold" style={{ color: T.metin }}>{sv.name}</td>
                  <td className="px-3.5 py-2"><label className="flex items-center gap-1.5 text-[12px]" style={{ color: T.ikincil }}>Süre<select aria-label={`${sv.name} süresi`} value={sv.duration} onChange={e => upd(sv.id, { duration: Number(e.target.value) })} className={`h-9 px-2 rounded-lg text-[13px] ${focusRing}`} style={inputStyle()}>{[15, 30, 45, 60, 75, 90, 120, 150, 180].map(d => <option key={d} value={d}>{d} dk</option>)}</select></label></td>
                  <td className="px-3.5 py-2"><label className="flex items-center gap-1.5 text-[12px]" style={{ color: T.ikincil }}>Fiyat<input aria-label={`${sv.name} fiyatı`} value={sv.price} onChange={e => upd(sv.id, { price: Number(e.target.value.replace(/\D/g, '')) || 0 })} inputMode="numeric" className={`h-9 w-24 px-2 rounded-lg text-[13px] tabular-nums ${focusRing}`} style={inputStyle()} />₺</label></td>
                  <td className="px-3.5 py-2"><label className="flex items-center gap-2 text-[12px] cursor-pointer" style={{ color: T.ikincil }}><input type="checkbox" className="w-4 h-4" style={{ accentColor: T.bordo }} checked={sv.prepay} onChange={e => upd(sv.id, { prepay: e.target.checked })} />Ön ödemeli</label></td>
                  <td className="px-3.5 py-2"><span className="flex -space-x-1.5">{sv.staffIds.map(id => <span key={id} title={staffOf(state, id).name}><Avatar name={staffOf(state, id).name} color={staffOf(state, id).color} size={24} /></span>)}</span></td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </section>
      ))}
    </div>
  );
}

/* ── personel ve çalışma saatleri ── */

function StaffView({ state, setState, today }: { state: State; setState: SetState; today: string }) {
  const upd = (id: string, fn: (s: Staff) => Staff) => setState(s => ({ ...s, staff: s.staff.map(x => (x.id === id ? fn(x) : x)) }));
  const weekStart = addDays(today, -((fromKey(today).getDay() + 6) % 7));
  const weekEnd = addDays(weekStart, 7);
  return (
    <div>
      <H aside={<p className="text-[13px]" style={{ color: T.ikincil }}>Çalışma saatleri müşteri tarafındaki uygun saatleri belirler.</p>}>Personel</H>
      <div className="grid 2xl:grid-cols-2 gap-5">
        {state.staff.map(st => {
          const week = state.appointments.filter(a => a.staffId === st.id && a.date >= weekStart && a.date < weekEnd);
          const done = week.filter(a => a.status === 'tamamlandi');
          return (
            <section key={st.id} className="rounded-2xl p-4" style={{ border: `1px solid ${T.kenar}` }}>
              <div className="flex items-center gap-3 mb-3">
                <Avatar name={st.name} color={st.color} size={40} />
                <div className="flex-1"><p className="text-[16px] font-bold" style={{ color: T.metin }}>{st.name}</p><p className="text-[12px]" style={{ color: T.ikincil }}>{st.title}</p></div>
                <div className="text-right text-[12px]" style={{ color: T.ikincil }}><p><span className="font-bold tabular-nums" style={{ color: T.metin }}>{week.filter(a => a.status !== 'iptal').length}</span> randevu bu hafta</p><p><span className="font-bold tabular-nums" style={{ color: T.metin }}>{money(done.reduce((t, a) => t + (a.sale?.total ?? 0), 0))}</span> ciro</p></div>
              </div>
              <table className="w-full text-[13px]"><tbody>
                {ORDER.map(d => {
                  const sh = st.week[d];
                  return (
                    <tr key={d} style={{ borderTop: `1px solid ${T.kenarSoft}` }}>
                      <td className="py-1.5 pr-2 w-28" style={{ color: T.metin }}>{WEEKDAYS[d]}</td>
                      <td className="py-1.5"><label className="flex items-center gap-2 cursor-pointer" style={{ color: T.ikincil }}><input type="checkbox" className="w-4 h-4" style={{ accentColor: T.bordo }} checked={!!sh} onChange={e => upd(st.id, s => ({ ...s, week: { ...s.week, [d]: e.target.checked ? [10 * 60, 19 * 60] : null } }))} />{sh ? 'Çalışıyor' : 'İzinli'}</label></td>
                      <td className="py-1.5 text-right">{sh && <span className="inline-flex items-center gap-1">
                        <select aria-label={`${st.name} ${WEEKDAYS[d]} başlangıç`} value={sh[0]} onChange={e => upd(st.id, s => ({ ...s, week: { ...s.week, [d]: [Number(e.target.value), sh[1]] } }))} className={`h-8 px-1.5 rounded-lg text-[12px] ${focusRing}`} style={inputStyle()}>{timeOpts.filter(t => t < sh[1]).map(t => <option key={t} value={t}>{fmtTime(t)}</option>)}</select>
                        <span style={{ color: T.soluk }}>–</span>
                        <select aria-label={`${st.name} ${WEEKDAYS[d]} bitiş`} value={sh[1]} onChange={e => upd(st.id, s => ({ ...s, week: { ...s.week, [d]: [sh[0], Number(e.target.value)] } }))} className={`h-8 px-1.5 rounded-lg text-[12px] ${focusRing}`} style={inputStyle()}>{timeOpts.filter(t => t > sh[0]).map(t => <option key={t} value={t}>{fmtTime(t)}</option>)}</select>
                      </span>}</td>
                    </tr>
                  );
                })}
              </tbody></table>
              <label className="mt-3 flex items-center justify-between gap-2 text-[13px]" style={{ color: T.metin }}>Mola ({BREAK_LEN} dk)
                <select value={st.breakAt} onChange={e => upd(st.id, s => ({ ...s, breakAt: Number(e.target.value) }))} className={`h-8 px-1.5 rounded-lg text-[12px] ${focusRing}`} style={inputStyle()}>{timeOpts.map(t => <option key={t} value={t}>{fmtTime(t)}</option>)}</select>
              </label>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/* ── kasa ── */

function Till({ state, today, onOpen }: { state: State; today: string; onOpen: (a: Appointment) => void }) {
  const net = (from: number) => state.payments.filter(p => p.at >= from).reduce((t, p) => t + (p.kind === 'iade' ? -p.amount : p.amount), 0);
  const d0 = fromKey(today).getTime();
  const weekStart = fromKey(addDays(today, -((fromKey(today).getDay() + 6) % 7))).getTime();
  const monthStart = new Date(fromKey(today).getFullYear(), fromKey(today).getMonth(), 1).getTime();
  const rows = [...state.payments].sort((a, b) => b.at - a.at);
  const KIND: Record<string, [string, Tone]> = { onodeme: ['Ön ödeme', 'accent'], iade: ['İade', 'danger'], tahsilat: ['Tahsilat', 'success'] };
  const byStaff = state.staff.map(st => {
    const done = state.appointments.filter(a => a.staffId === st.id && a.status === 'tamamlandi' && startsAt(a) >= monthStart);
    return { st, count: done.length, service: done.reduce((t, a) => t + (a.sale ? a.sale.total - a.sale.products.reduce((x, p) => x + p.price, 0) : 0), 0), product: done.reduce((t, a) => t + (a.sale?.products.reduce((x, p) => x + p.price, 0) ?? 0), 0) };
  });
  return (
    <div>
      <H>Kasa</H>
      <div className="grid grid-cols-3 gap-px rounded-2xl overflow-hidden mb-5" style={{ background: T.kenar, border: `1px solid ${T.kenar}` }}>
        {[['Bugün', net(d0)], ['Bu hafta', net(weekStart)], ['Bu ay', net(monthStart)]].map(([k, v]) => <div key={k as string} className="bg-white px-4 py-3"><p className="text-[12px]" style={{ color: T.ikincil }}>{k} net tahsilat</p><p className="text-[20px] font-bold tabular-nums" style={{ color: T.metin }}>{money(v as number)}</p></div>)}
      </div>
      <p className="text-[14px] font-bold mb-2" style={{ color: T.metin }}>Bu ay personel performansı</p>
      <div className="overflow-x-auto rounded-2xl mb-6" style={{ border: `1px solid ${T.kenar}` }}>
        <table className="w-full min-w-[560px] text-[13.5px]">
          <thead><tr style={{ background: T.panel, color: T.ikincil }}>{['Uzman', 'Tamamlanan', 'Hizmet cirosu', 'Ürün satışı'].map((h, i) => <th key={h} scope="col" className={`px-3.5 py-2.5 text-[12px] font-semibold ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
          <tbody>{byStaff.map(({ st, count, service, product }) => (
            <tr key={st.id} style={{ borderTop: `1px solid ${T.kenarSoft}` }}>
              <td className="px-3.5 py-2.5"><span className="inline-flex items-center gap-2"><Avatar name={st.name} color={st.color} size={24} /><span className="font-semibold" style={{ color: T.metin }}>{st.name}</span></span></td>
              <td className="px-3.5 py-2.5 text-right tabular-nums" style={{ color: T.metin }}>{count}</td>
              <td className="px-3.5 py-2.5 text-right tabular-nums" style={{ color: T.metin }}>{money(service)}</td>
              <td className="px-3.5 py-2.5 text-right tabular-nums" style={{ color: T.metin }}>{money(product)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="text-[14px] font-bold mb-2" style={{ color: T.metin }}>Ödeme kayıtları</p>
      <div className="overflow-x-auto rounded-2xl" style={{ border: `1px solid ${T.kenar}` }}>
        <table className="w-full min-w-[720px] text-[13.5px]">
          <thead><tr style={{ background: T.panel, color: T.ikincil }}>{['Tarih', 'Kayıt no', 'Randevu', 'İşlem', 'Yöntem', 'Tutar'].map((h, i) => <th key={h} scope="col" className={`px-3.5 py-2.5 text-[12px] font-semibold ${i === 5 ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
          <tbody>{rows.map(p => { const a = state.appointments.find(x => x.code === p.code); return (
            <tr key={p.id} style={{ borderTop: `1px solid ${T.kenarSoft}` }}>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.ikincil }}>{fmtDateTime(p.at)}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{p.ref}</td>
              <td className="px-3.5 py-2.5">{a ? <button type="button" onClick={() => onOpen(a)} className={`text-left hover:underline underline-offset-2 ${focusRing}`} style={{ color: T.metin, outlineColor: T.bordo }}><span className="font-semibold">{clientName(state, a)}</span> <span style={{ color: T.soluk }}>{a.code}</span></button> : p.code}</td>
              <td className="px-3.5 py-2.5"><Badge tone={KIND[p.kind][1]}>{KIND[p.kind][0]}</Badge>{p.note && <span className="ml-2 text-[12px]" style={{ color: T.soluk }}>{p.note}</span>}</td>
              <td className="px-3.5 py-2.5" style={{ color: T.ikincil }}>{p.method}{p.last4 ? `, sonu ${p.last4}` : ''}</td>
              <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums" style={{ color: p.kind === 'iade' ? T.hata : T.metin }}>{p.kind === 'iade' ? '−' : ''}{money(p.amount)}</td>
            </tr>
          ); })}</tbody>
        </table>
      </div>
    </div>
  );
}

function Outbox({ state }: { state: State }) {
  const list = [...state.messages].sort((a, b) => b.at - a.at);
  const [sel, setSel] = useState(list[0]?.id ?? null);
  const m = list.find(x => x.id === sel) ?? list[0];
  const KIND = { onay: 'Onay', hatirlatma: 'Hatırlatma', iptal: 'İptal', 'saat-degisti': 'Saat değişti', tesekkur: 'Teşekkür' } as const;
  return (
    <div>
      <H>Gönderilen mesajlar</H>
      <div className="grid lg:grid-cols-[340px_1fr] gap-4">
        <ul className="rounded-2xl overflow-hidden self-start max-h-[560px] overflow-y-auto" style={{ border: `1px solid ${T.kenar}` }}>
          {list.map((x, i) => (
            <li key={x.id} style={{ borderTop: i ? `1px solid ${T.kenarSoft}` : 'none' }}>
              <button type="button" onClick={() => setSel(x.id)} aria-current={m?.id === x.id ? 'true' : undefined} className={`w-full text-left px-4 py-3 ${focusRing}`} style={{ background: m?.id === x.id ? T.pudraSoft : '#fff', outlineColor: T.bordo }}>
                <span className="flex items-center justify-between gap-2"><span className="text-[13px] font-semibold truncate" style={{ color: T.metin }}>{x.to}</span><span className="text-[11px] shrink-0 tabular-nums" style={{ color: T.soluk }}>{fmtDateTime(x.at)}</span></span>
                <span className="block text-[13px] truncate mt-0.5" style={{ color: T.ikincil }}>{x.subject}</span>
                <span className="mt-1.5 flex gap-1.5"><Badge>{x.channel}</Badge><Badge tone={x.kind === 'iptal' ? 'danger' : x.kind === 'onay' ? 'info' : 'accent'}>{KIND[x.kind]}</Badge></span>
              </button>
            </li>
          ))}
        </ul>
        <div>{m ? <MessagePreview msg={m} state={state} /> : <p style={{ color: T.ikincil }}>Henüz mesaj yok.</p>}</div>
      </div>
    </div>
  );
}

