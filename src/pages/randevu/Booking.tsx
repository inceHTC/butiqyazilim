import { useMemo, useState } from 'react';
import { CalendarPlus, Check, ChevronLeft, Clock, CreditCard, Lock, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import {
  CATEGORIES, TEST_CARD, DECLINE_CARD, FREE_CANCEL_HOURS, STATUS_LABEL, PREPAY_RATE,
  addDays, fmtDate, fmtTime, fromKey, money, uid, newCode, svcOf, staffOf, clientOf, durationOf, priceOf, prepayOf, eligibleStaff,
  slotsFor, assignStaff, firstAvailable, freeSlots, minStartFor, shiftOf, luhn, upsertClient, addAppointment, rescheduleAppointment,
  cancelAppointment, cancelTerms, icsFor, startsAt, prepayMethodOf, awaitingTransfer, transferDeadline, IBAN_DEADLINE_HOURS,
  type Appointment, type State,
} from './data';
import { T, Btn, Badge, Field, inputCls, inputStyle, TestCardTile, IbanCard, MessagePreview, Avatar, focusRing, statusTone } from './ui';

type SetState = (fn: (s: State) => State) => void;

/* ── ortak gün ve saat seçici (müşteri ve salon paneli kullanır) ── */

export function SlotPicker({ state, ids, staffId, today, date, setDate, time, setTime, ignoreId }: {
  state: State; ids: string[]; staffId: string | 'any'; today: string; date: string; setDate: (d: string) => void; time: number | null; setTime: (t: number) => void; ignoreId?: string;
}) {
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => addDays(today, i)), [today]);
  const slots = slotsFor(state, ids, staffId, date, today, ignoreId);
  const dayInfo = (k: string) => {
    const pool = staffId === 'any' ? eligibleStaff(state, ids).map(s => s.id) : [staffId];
    if (!pool.some(id => shiftOf(state, id, k))) return 'kapali';
    return slotsFor(state, ids, staffId, k, today, ignoreId).length ? 'acik' : 'dolu';
  };
  const groups: [string, number[]][] = [['Sabah', slots.filter(t => t < 12 * 60)], ['Öğleden sonra', slots.filter(t => t >= 12 * 60 && t < 17 * 60)], ['Akşam', slots.filter(t => t >= 17 * 60)]];
  return (
    <div>
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {days.map(k => {
          const info = dayInfo(k); const active = k === date;
          return (
            <button key={k} type="button" disabled={info !== 'acik'} aria-pressed={active} onClick={() => setDate(k)}
              className={`shrink-0 w-[58px] py-2 rounded-2xl text-center disabled:cursor-not-allowed ${focusRing}`}
              style={{ outlineColor: T.bordo, border: `1px solid ${active ? T.bordo : T.kenar}`, background: active ? T.bordo : '#fff', color: active ? '#fff' : info === 'acik' ? T.metin : '#C9BCC0' }}>
              <span className="block text-[11px] opacity-75">{k === today ? 'Bugün' : fmtDate(k, { weekday: 'short' })}</span>
              <span className="block text-[18px] font-bold leading-tight tabular-nums">{fromKey(k).getDate()}</span>
              <span className="block text-[10px] opacity-75">{info === 'kapali' ? 'İzinli' : info === 'dolu' ? 'Dolu' : fmtDate(k, { month: 'short' })}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-5 space-y-4">
        {slots.length === 0 ? <p className="text-[14px] px-4 py-3 rounded-xl" style={{ background: T.panel, color: T.ikincil }}>Bu gün için uygun saat kalmadı. Başka bir gün seçin.</p>
          : groups.filter(([, l]) => l.length).map(([label, list]) => (
            <div key={label}>
              <p className="text-[12px] font-semibold mb-2" style={{ color: T.ikincil }}>{label}</p>
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-1.5">
                {list.map(t => (
                  <button key={t} type="button" aria-pressed={time === t} onClick={() => setTime(t)} className={`h-11 rounded-xl text-[14px] font-semibold tabular-nums ${focusRing}`}
                    style={{ outlineColor: T.bordo, border: `1px solid ${time === t ? T.bordo : T.kenar}`, background: time === t ? T.bordo : '#fff', color: time === t ? '#fff' : T.metin }}>{fmtTime(t)}</button>
                ))}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

/* ── müşteri akışı ── */

const STEPS = ['Hizmet', 'Uzman', 'Gün ve saat', 'Bilgiler'];

export default function Booking({ state, setState, today, onOpenPanel }: { state: State; setState: SetState; today: string; onOpenPanel: () => void }) {
  const [view, setView] = useState<'akis' | 'tamam' | 'yonet'>('akis');
  const [step, setStep] = useState(0);
  const [ids, setIds] = useState<string[]>([]);
  const [staffId, setStaffId] = useState<string | 'any'>('any');
  const [date, setDate] = useState(today);
  const [time, setTime] = useState<number | null>(null);
  const [doneCode, setDoneCode] = useState<string | null>(null);
  const done = doneCode ? state.appointments.find(a => a.code === doneCode) ?? null : null;

  const dur = durationOf(state, ids);
  const price = priceOf(state, ids);
  const deposit = prepayOf(state, ids);
  const eligible = eligibleStaff(state, ids);
  const assigned = time !== null ? (staffId === 'any' ? assignStaff(state, ids, date, time, today) : staffId) : undefined;

  const goTime = (sid: string | 'any') => {
    setStaffId(sid);
    const first = firstAvailable(state, ids, sid, today);
    if (first) { setDate(first.date); setTime(null); }
    setStep(2);
  };
  const reset = () => { setStep(0); setIds([]); setStaffId('any'); setTime(null); setDate(today); };
  /** Sepetten hizmet çıkarılınca süre değişir: seçili saat geçersiz olur, uzman artık uygun değilse "fark etmez"e döner. */
  const removeService = (id: string) => {
    const next = ids.filter(x => x !== id);
    setIds(next);
    setTime(null);
    if (!next.length) { setStep(0); setStaffId('any'); return; }
    if (staffId !== 'any' && !eligibleStaff(state, next).some(s => s.id === staffId)) { setStaffId('any'); if (step > 1) setStep(1); return; }
    if (step === 3) setStep(2);
  };

  return (
    <div>
      <nav className="flex gap-1 px-4 sm:px-8 pt-4" aria-label="Randevu">
        {([['akis', 'Randevu al'], ['yonet', 'Randevumu yönet']] as const).map(([id, label]) => {
          const active = id === 'yonet' ? view === 'yonet' : view !== 'yonet';
          return <button key={id} type="button" onClick={() => setView(id)} aria-current={active ? 'page' : undefined} className={`h-10 px-3 text-[14px] font-semibold border-b-2 ${focusRing}`} style={{ borderColor: active ? T.bordo : 'transparent', color: active ? T.bordo : T.ikincil, outlineColor: T.bordo }}>{label}</button>;
        })}
      </nav>
      <div style={{ borderTop: `1px solid ${T.kenar}` }} />

      {view === 'yonet' && <Manage state={state} setState={setState} today={today} initial={done ? { code: done.code, last: clientOf(state, done.clientId).last } : undefined} />}
      {view === 'tamam' && done && <Done state={state} a={done} onManage={() => setView('yonet')} onOpenPanel={onOpenPanel} onNew={() => { reset(); setView('akis'); }} />}
      {view === 'akis' && (
        <div className="grid lg:grid-cols-[1fr_330px]">
          <div className="px-4 sm:px-8 py-6 min-w-0">
            <ol className="flex items-center gap-2 mb-7 overflow-x-auto" aria-label="Adımlar">
              {STEPS.map((label, i) => (
                <li key={label} className="flex items-center gap-2 shrink-0">
                  <button type="button" disabled={i > step} onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined} className={`flex items-center gap-2 text-[13px] font-semibold disabled:cursor-default ${focusRing}`} style={{ color: i <= step ? T.metin : T.soluk, outlineColor: T.bordo }}>
                    <span className="w-6 h-6 rounded-full flex items-center justify-center text-[11px]" style={{ background: i < step ? T.bordo : i === step ? T.pudra : T.kenarSoft, color: i < step ? '#fff' : T.metin }}>{i < step ? <Check size={12} strokeWidth={3} /> : i + 1}</span>{label}
                  </button>
                  {i < STEPS.length - 1 && <span className="w-6 h-px" style={{ background: T.kenar }} />}
                </li>
              ))}
            </ol>

            {step === 0 && (
              <div className="space-y-6">
                <h2 className="text-[20px] font-bold" style={{ color: T.metin }}>Hangi hizmetleri almak istersiniz?</h2>
                <p className="text-[13px] -mt-4" style={{ color: T.ikincil }}>Birden fazla hizmet seçebilirsiniz; aynı randevuda art arda yapılır.</p>
                {CATEGORIES.map(cat => (
                  <section key={cat} aria-label={cat}>
                    <p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>{cat}</p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {state.services.filter(s => s.cat === cat).map(s => {
                        const on = ids.includes(s.id);
                        const compatible = on || eligibleStaff(state, [...ids, s.id]).length > 0;
                        return (
                          <label key={s.id} className={`flex items-start gap-3 p-3.5 rounded-2xl ${compatible ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'} has-[:focus-visible]:outline-2`} style={{ border: `1px solid ${on ? T.bordo : T.kenar}`, background: on ? T.pudraSoft : '#fff', outlineColor: T.bordo }}>
                            <input type="checkbox" className="mt-1 w-4 h-4" style={{ accentColor: T.bordo }} disabled={!compatible} checked={on} onChange={() => setIds(on ? ids.filter(x => x !== s.id) : [...ids, s.id])} />
                            <span className="flex-1">
                              <span className="flex justify-between gap-2 text-[14px] font-semibold" style={{ color: T.metin }}>{s.name}<span className="tabular-nums">{money(s.price)}</span></span>
                              <span className="flex items-center gap-1.5 text-[12px] mt-0.5" style={{ color: T.ikincil }}><Clock size={12} /> {s.duration} dk{s.prepay ? ', ön ödemeli' : ''}{!compatible ? ', seçtiğiniz hizmetlerle aynı uzmanda yapılmıyor' : ''}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="text-[20px] font-bold mb-4" style={{ color: T.metin }}>Uzmanınızı seçin</h2>
                <div className="grid sm:grid-cols-2 gap-2">
                  {[{ id: 'any' as const, name: 'Fark etmez', title: 'İlk uygun uzman atanır', color: T.pudra }, ...eligible].map(p => {
                    const first = firstAvailable(state, ids, p.id, today);
                    return (
                      <button key={p.id} type="button" onClick={() => goTime(p.id)} className={`flex items-center gap-3 p-4 rounded-2xl text-left hover:bg-[#FBF1F4] ${focusRing}`} style={{ border: `1px solid ${staffId === p.id ? T.bordo : T.kenar}`, outlineColor: T.bordo }}>
                        {p.id === 'any' ? <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: T.pudraSoft, color: T.bordo }}><Users size={17} /></span> : <Avatar name={p.name} color={p.color} size={40} />}
                        <span className="min-w-0">
                          <span className="block text-[15px] font-semibold" style={{ color: T.metin }}>{p.name}</span>
                          <span className="block text-[12px]" style={{ color: T.ikincil }}>{p.title}</span>
                          <span className="block text-[12px] mt-1 font-semibold" style={{ color: first ? T.basari : T.hata }}>{first ? `İlk uygun: ${first.date === today ? 'bugün' : fmtDate(first.date, { day: 'numeric', month: 'short', weekday: 'short' })} ${fmtTime(first.start)}` : '3 hafta içinde boş saat yok'}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-[20px] font-bold" style={{ color: T.metin }}>Gün ve saat seçin</h2>
                  <Btn size="sm" variant="soft" onClick={() => { const f = firstAvailable(state, ids, staffId, today); if (f) { setDate(f.date); setTime(f.start); } }}><Sparkles size={14} /> İlk uygun saati seç</Btn>
                </div>
                <SlotPicker state={state} ids={ids} staffId={staffId} today={today} date={date} setDate={d => { setDate(d); setTime(null); }} time={time} setTime={setTime} />
              </div>
            )}

            {step === 3 && time !== null && assigned && (
              <Details state={state} setState={setState} ids={ids} staffId={assigned} date={date} time={time} today={today} onBack={() => setStep(2)} onDone={code => { setDoneCode(code); setView('tamam'); }} />
            )}
          </div>

          <aside className="lg:border-l border-t lg:border-t-0 px-4 sm:px-6 py-6 lg:sticky lg:top-20 self-start" style={{ borderColor: T.kenar, background: T.panel }} aria-label="Randevu özeti">
            <p className="text-[16px] font-bold mb-4" style={{ color: T.metin }}>Randevunuz</p>
            {ids.length === 0 ? <p className="text-[13px]" style={{ color: T.soluk }}>Henüz hizmet seçmediniz.</p> : (
              <ul className="space-y-1.5 text-[14px]">
                {ids.map(id => { const s = svcOf(state, id); return (
                  <li key={id} className="flex items-center justify-between gap-2">
                    <span className="min-w-0" style={{ color: T.metin }}>{s.name} <span style={{ color: T.soluk }}>{s.duration} dk</span></span>
                    <span className="flex items-center gap-1 shrink-0">
                      <span className="tabular-nums" style={{ color: T.metin }}>{money(s.price)}</span>
                      <button type="button" onClick={() => removeService(id)} aria-label={`${s.name} hizmetini kaldır`} title="Kaldır"
                        className={`w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#F3ECEE] ${focusRing}`} style={{ color: T.soluk, outlineColor: T.bordo }}>
                        <X size={14} />
                      </button>
                    </span>
                  </li>
                ); })}
              </ul>
            )}
            {ids.length > 0 && (
              <dl className="mt-4 pt-4 space-y-2 text-[14px]" style={{ borderTop: `1px solid ${T.kenar}` }}>
                <div className="flex justify-between"><dt style={{ color: T.ikincil }}>Toplam süre</dt><dd className="font-semibold" style={{ color: T.metin }}>{dur} dk</dd></div>
                <div className="flex justify-between"><dt style={{ color: T.ikincil }}>Uzman</dt><dd className="font-semibold" style={{ color: T.metin }}>{assigned ? staffOf(state, assigned).name : staffId === 'any' ? 'Fark etmez' : staffOf(state, staffId).name}</dd></div>
                <div className="flex justify-between"><dt style={{ color: T.ikincil }}>Zaman</dt><dd className="font-semibold text-right" style={{ color: time !== null ? T.metin : T.soluk }}>{time !== null ? `${fmtDate(date, { day: 'numeric', month: 'short', weekday: 'short' })}, ${fmtTime(time)}–${fmtTime(time + dur)}` : 'Seçilmedi'}</dd></div>
                <div className="flex justify-between pt-2 text-[16px] font-bold" style={{ borderTop: `1px solid ${T.kenar}` }}><dt style={{ color: T.metin }}>Toplam</dt><dd className="tabular-nums" style={{ color: T.metin }}>{money(price)}</dd></div>
                {deposit > 0 && <div className="flex justify-between font-semibold" style={{ color: T.bordo }}><dt>Şimdi ön ödeme (%{PREPAY_RATE * 100})</dt><dd className="tabular-nums">{money(deposit)}</dd></div>}
              </dl>
            )}
            {step === 0 && <Btn variant="primary" size="lg" className="mt-6 w-full" disabled={!ids.length || !eligible.length} onClick={() => setStep(1)}>Devam et</Btn>}
            {step === 2 && <Btn variant="primary" size="lg" className="mt-6 w-full" disabled={time === null} onClick={() => setStep(3)}>Devam et</Btn>}
            {step === 2 && time === null && <p className="mt-2 text-[12px]" style={{ color: T.soluk }}>Devam etmek için bir saat seçin.</p>}
          </aside>
        </div>
      )}
    </div>
  );
}

function Details({ state, setState, ids, staffId, date, time, today, onBack, onDone }: {
  state: State; setState: SetState; ids: string[]; staffId: string; date: string; time: number; today: string; onBack: () => void; onDone: (code: string) => void;
}) {
  const deposit = prepayOf(state, ids);
  const viaIban = deposit > 0 && prepayMethodOf(state) === 'iban';
  const [f, setF] = useState({ first: '', last: '', phone: '', email: '', note: '' });
  const [card, setCard] = useState(TEST_CARD);
  const [other, setOther] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<'form' | 'isleniyor' | 'red'>('form');
  const fmtCard = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  const fmtExp = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (f.first.trim().length < 2) x.first = 'Adınızı yazın.';
    if (f.last.trim().length < 2) x.last = 'Soyadınızı yazın.';
    if (!/^0?5\d{9}$/.test(f.phone.replace(/\D/g, ''))) x.phone = 'Cep telefonunuzu 05 ile başlayarak yazın; onay SMS’i buraya gelir.';
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) x.email = 'E-posta adresini kontrol edin.';
    if (deposit && !viaIban) { if (!luhn(card.number)) x.number = 'Kart numarası geçersiz.'; if (!/^\d{2}\/\d{2}$/.test(card.exp)) x.exp = 'AA/YY'; if (!/^\d{3,4}$/.test(card.cvc)) x.cvc = '3 haneli kod.'; }
    setErr(x);
    if (Object.keys(x).length) return;
    if (!freeSlots(state, staffId, date, durationOf(state, ids), minStartFor(date, today)).includes(time)) { setErr({ form: 'Bu saat az önce doldu. Lütfen başka bir saat seçin.' }); return; }
    const finish = () => {
      const code = newCode();
      setState(s0 => {
        const [s1, clientId] = upsertClient(s0, { first: f.first.trim(), last: f.last.trim(), phone: f.phone.trim(), email: f.email.trim() });
        const a: Appointment = { id: uid(), code, clientId, staffId, date, start: time, serviceIds: ids, status: s1.autoConfirm && !viaIban ? 'onayli' : 'bekliyor', channel: 'Online', deposit, depositMethod: deposit ? prepayMethodOf(s1) : undefined, createdAt: Date.now(), note: f.note.trim() || undefined };
        return addAppointment(s1, a, deposit && !viaIban ? { last4: card.number.replace(/\D/g, '').slice(-4) } : undefined);
      });
      onDone(code);
    };
    if (!deposit || viaIban) { finish(); return; }
    setPhase('isleniyor');
    setTimeout(() => { if (card.number.replace(/\D/g, '') === DECLINE_CARD.replace(/\D/g, '')) setPhase('red'); else finish(); }, 1300);
  };
  const busy = phase === 'isleniyor';

  return (
    <form onSubmit={submit} noValidate className="space-y-7">
      <button type="button" onClick={onBack} className={`inline-flex items-center gap-1 text-[14px] font-semibold ${focusRing}`} style={{ color: T.bordo, outlineColor: T.bordo }}><ChevronLeft size={16} /> Saati değiştir</button>
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[20px] font-bold" style={{ color: T.metin }}>İletişim bilgileriniz</h2>
          <button type="button" onClick={() => setF({ ...f, first: 'Deniz', last: 'Yılmaz', phone: '0532 123 45 67', email: 'deniz.yilmaz@ornek.com' })} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.bordo, outlineColor: T.bordo }}>Örnek bilgilerle doldur</button>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Ad" error={err.first}><input className={inputCls} style={inputStyle(!!err.first)} autoComplete="given-name" value={f.first} onChange={e => setF({ ...f, first: e.target.value })} /></Field>
          <Field label="Soyad" error={err.last}><input className={inputCls} style={inputStyle(!!err.last)} autoComplete="family-name" value={f.last} onChange={e => setF({ ...f, last: e.target.value })} /></Field>
          <Field label="Cep telefonu" error={err.phone}><input className={inputCls} style={inputStyle(!!err.phone)} inputMode="tel" autoComplete="tel" placeholder="0555 123 45 67" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="E-posta" optional error={err.email}><input className={inputCls} style={inputStyle(!!err.email)} type="email" autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
        </div>
        <Field label="Uzmanınıza notunuz" optional><textarea rows={2} className={`${inputCls} h-auto py-2.5 resize-none`} style={inputStyle()} placeholder="Örneğin geçen sefer yaptırdığım rengin bir ton açığı olsun." value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></Field>
      </section>
      {viaIban && (
        <section className="space-y-3">
          <h2 className="text-[20px] font-bold" style={{ color: T.metin }}>Kapora</h2>
          <p className="text-[13px]" style={{ color: T.ikincil }}>Balyaj ve keratin gibi uzun işlemlerde randevunuzu güvenceye almak için bu hizmetlerin tutarının %{PREPAY_RATE * 100}’si kapora olarak alınır ve salonda ödemenizden düşülür. Kaporayı havale ya da EFT ile gönderirsiniz; salon kaporayı görünce randevunuzu onaylar.</p>
          <IbanCard amount={deposit} />
        </section>
      )}
      {deposit > 0 && !viaIban && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-[20px] font-bold" style={{ color: T.metin }}>Ön ödeme</h2><Badge tone="warning">Test modu, gerçek ödeme alınmaz</Badge></div>
          <p className="text-[13px]" style={{ color: T.ikincil }}>Balyaj ve keratin gibi uzun işlemlerde randevunuzu güvenceye almak için yalnızca bu hizmetlerin tutarının %{PREPAY_RATE * 100}’si şimdi alınır ve salonda ödemenizden düşülür. Diğer hizmetler için ön ödeme alınmaz.</p>
          {!other ? <>
            <TestCardTile />
            <button type="button" onClick={() => { setOther(true); setCard({ holder: '', number: '', exp: '', cvc: '' }); }} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.bordo, outlineColor: T.bordo }}>Başka kart kullan</button>
          </> : (
            <div className="p-4 rounded-2xl space-y-3" style={{ border: `1px solid ${T.kenar}`, background: T.panel }}>
              <div className="flex justify-between items-center"><p className="inline-flex items-center gap-2 text-[14px] font-semibold" style={{ color: T.metin }}><CreditCard size={16} /> Kart bilgileri</p>
                <button type="button" onClick={() => { setOther(false); setCard(TEST_CARD); }} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.bordo, outlineColor: T.bordo }}>Test kartına dön</button></div>
              <Field label="Kart numarası" error={err.number}><input className={`${inputCls} tabular-nums`} style={inputStyle(!!err.number)} inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000" value={card.number} onChange={e => setCard({ ...card, number: fmtCard(e.target.value) })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Son kullanma" error={err.exp}><input className={`${inputCls} tabular-nums`} style={inputStyle(!!err.exp)} inputMode="numeric" placeholder="AA/YY" value={card.exp} onChange={e => setCard({ ...card, exp: fmtExp(e.target.value) })} /></Field>
                <Field label="Güvenlik kodu" error={err.cvc}><input className={`${inputCls} tabular-nums`} style={inputStyle(!!err.cvc)} inputMode="numeric" placeholder="123" value={card.cvc} onChange={e => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></Field>
              </div>
              <p className="text-[12px]" style={{ color: T.ikincil }}>Reddedilen ödemeyi görmek için {DECLINE_CARD} numarasını deneyin.</p>
            </div>
          )}
          <p className="text-[12px] flex gap-2" style={{ color: T.ikincil }}><Lock size={13} className="shrink-0 mt-0.5" /> Demo: kart bilgisi saklanmaz; kayıtta yalnızca son 4 hane görünür.</p>
        </section>
      )}
      <p className="text-[13px] leading-relaxed px-3.5 py-2.5 rounded-xl" style={{ background: T.panel, color: T.metin }}>
        Randevuyu tamamlayarak koşulları kabul edersiniz: randevudan {FREE_CANCEL_HOURS} saat öncesine kadar ücretsiz değiştirip iptal edebilirsiniz{deposit ? `; sonrasında ya da gelinmediğinde ${viaIban ? 'kapora' : 'ön ödeme'} iade edilmez` : ''}{viaIban ? `. Kapora ${IBAN_DEADLINE_HOURS} saat içinde ulaşmazsa talep iptal edilebilir` : ''}.
      </p>
      {err.form && <p role="alert" className="text-[13px] px-4 py-3 rounded-xl" style={{ background: T.hataSoft, color: T.hata }}>{err.form}</p>}
      {phase === 'red' && <p role="alert" className="text-[13px] px-4 py-3 rounded-xl" style={{ background: T.hataSoft, color: T.hata }}>Ön ödeme bankanız tarafından reddedildi; randevu oluşturulmadı. Başka bir kartla deneyin.</p>}
      <Btn type="submit" variant="primary" size="lg" className="w-full sm:w-auto" disabled={busy}>
        {busy ? <><span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" /> Bankanızla doğrulanıyor</> : viaIban ? 'Randevu talebini gönder' : deposit ? <><ShieldCheck size={17} /> {money(deposit)} öde ve randevuyu tamamla</> : 'Randevuyu tamamla'}
      </Btn>
    </form>
  );
}

function Done({ state, a, onManage, onOpenPanel, onNew }: { state: State; a: Appointment; onManage: () => void; onOpenPanel: () => void; onNew: () => void }) {
  const sms = [...state.messages].reverse().find(m => m.code === a.code && m.channel === 'SMS');
  const email = [...state.messages].reverse().find(m => m.code === a.code && m.channel === 'E-posta');
  const st = staffOf(state, a.staffId);
  const c = clientOf(state, a.clientId);
  const waitingIban = awaitingTransfer(state, a);
  return (
    <div className="px-4 sm:px-8 py-8 grid lg:grid-cols-[1fr_1.1fr] gap-8">
      <div>
        <p className="inline-flex items-center gap-2 text-[14px] font-semibold" style={{ color: a.status === 'onayli' ? T.basari : T.uyari }}>
          <span className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: a.status === 'onayli' ? T.basari : T.uyari }}><Check size={14} color="#fff" strokeWidth={3} /></span>
          {a.status === 'onayli' ? 'Randevunuz onaylandı' : waitingIban ? 'Randevunuz kapora bekliyor' : 'Randevu talebiniz alındı'}
        </p>
        <h2 className="mt-3 text-[24px] font-bold leading-tight" style={{ color: T.metin }}>{c.first}, {fmtDate(a.date, { day: 'numeric', month: 'long', weekday: 'long' })} saat {fmtTime(a.start)}’de {st.name} sizi bekliyor.</h2>
        {waitingIban ? (
          <div className="mt-5 space-y-2">
            <IbanCard amount={a.deposit} code={a.code} deadline={transferDeadline(a)} />
            <p className="text-[13px]" style={{ color: T.ikincil }}>Bu bilgiler SMS ile de gönderildi. Kapora ulaştığında randevunuz onaylanır ve SMS alırsınız (demo: salon panelinde “Kapora geldi” ile onaylayabilirsiniz).</p>
          </div>
        ) : a.status === 'bekliyor' && <p className="mt-2 text-[14px]" style={{ color: T.ikincil }}>Salon randevunuzu onayladığında SMS ile bilgilendirileceksiniz (demo: salon panelinden onaylayabilirsiniz).</p>}
        <dl className="mt-6 grid grid-cols-2 gap-px rounded-2xl overflow-hidden text-[14px]" style={{ background: T.kenar, border: `1px solid ${T.kenar}` }}>
          {[['Randevu kodu', a.code], ['Uzman', st.name], ['Hizmetler', a.serviceIds.map(id => svcOf(state, id).name).join(', ')], ['Süre ve ücret', `${durationOf(state, a.serviceIds)} dk, ${money(priceOf(state, a.serviceIds))}`]].map(([k, v]) => (
            <div key={k} className="px-4 py-3 bg-white"><dt className="text-[12px]" style={{ color: T.ikincil }}>{k}</dt><dd className="font-semibold mt-0.5" style={{ color: T.metin }}>{v}</dd></div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <a href={icsFor(state, a)} download={`${a.code}.ics`} className={`h-10 px-4 inline-flex items-center gap-2 rounded-full text-[14px] font-semibold ${focusRing}`} style={{ background: T.pudraSoft, color: T.bordo, border: `1px solid ${T.pudra}`, outlineColor: T.bordo }}><CalendarPlus size={15} /> Takvime ekle</a>
          <Btn variant="primary" onClick={onOpenPanel}>Salon panelinde görün</Btn>
          <Btn onClick={onManage}>Randevumu yönet</Btn>
          <Btn variant="ghost" onClick={onNew}>Yeni randevu</Btn>
        </div>
        {sms && <div className="mt-8"><p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>Telefonunuza giden SMS</p><MessagePreview msg={sms} state={state} /></div>}
      </div>
      <div>{email && <><p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>{c.email} adresine giden e-posta</p><MessagePreview msg={email} state={state} /></>}</div>
    </div>
  );
}

function Manage({ state, setState, today, initial }: { state: State; setState: SetState; today: string; initial?: { code: string; last: string } }) {
  const [code, setCode] = useState(initial?.code ?? '');
  const [last, setLast] = useState(initial?.last ?? '');
  const [found, setFound] = useState<string | null>(initial?.code ?? null);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'bilgi' | 'degistir' | 'iptal'>('bilgi');
  const [nDate, setNDate] = useState(today);
  const [nTime, setNTime] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const a = found ? state.appointments.find(x => x.code === found) ?? null : null;
  const example = state.appointments.find(x => (x.status === 'onayli' || x.status === 'bekliyor') && x.deposit > 0 && startsAt(x) > Date.now()) ?? state.appointments.find(x => x.status === 'onayli');
  const terms = a ? cancelTerms(state, a, Date.now()) : null;
  const editable = a && (a.status === 'onayli' || a.status === 'bekliyor') && terms && terms.hoursLeft > 0;

  const lookup = (e: React.FormEvent) => {
    e.preventDefault(); setMode('bilgi'); setMsg(null);
    const hit = state.appointments.find(x => x.code.toUpperCase() === code.trim().toUpperCase() && clientOf(state, x.clientId).last.toLocaleLowerCase('tr-TR') === last.trim().toLocaleLowerCase('tr-TR'));
    if (!hit) { setFound(null); setError('Bu kod ve soyadla eşleşen randevu bulunamadı. SMS’inizdeki kodu kontrol edin.'); return; }
    setError(''); setFound(hit.code); setNDate(hit.date);
  };
  const lastMsg = a ? [...state.messages].reverse().find(m => m.code === a.code) : null;

  return (
    <div className="px-4 sm:px-8 py-6 grid lg:grid-cols-[minmax(0,380px)_1fr] gap-8">
      <form onSubmit={lookup} noValidate className="space-y-4">
        <h2 className="text-[20px] font-bold" style={{ color: T.metin }}>Randevunuzu bulun</h2>
        <Field label="Randevu kodu"><input className={`${inputCls} uppercase tabular-nums`} style={inputStyle()} placeholder="MR-XXXX" value={code} onChange={e => setCode(e.target.value)} /></Field>
        <Field label="Soyad"><input className={inputCls} style={inputStyle()} value={last} onChange={e => setLast(e.target.value)} /></Field>
        {error && <p role="alert" className="text-[13px] px-3.5 py-2.5 rounded-xl" style={{ background: T.hataSoft, color: T.hata }}>{error}</p>}
        <Btn type="submit" variant="primary">Randevuyu göster</Btn>
        {example && <p className="text-[12px]" style={{ color: T.ikincil }}>Denemek için: <button type="button" className={`font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.bordo, outlineColor: T.bordo }} onClick={() => { setCode(example.code); setLast(clientOf(state, example.clientId).last); }}>{example.code}, {clientOf(state, example.clientId).last}</button></p>}
      </form>

      {a && terms && (
        <div className="space-y-5 min-w-0">
          <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${T.kenar}` }}>
            <div className="flex items-center justify-between gap-2 px-5 py-4" style={{ background: T.panel, borderBottom: `1px solid ${T.kenar}` }}>
              <div className="flex items-center gap-3">
                <Avatar name={staffOf(state, a.staffId).name} color={staffOf(state, a.staffId).color} />
                <div><p className="text-[16px] font-bold" style={{ color: T.metin }}>{fmtDate(a.date, { day: 'numeric', month: 'long', weekday: 'long' })}, {fmtTime(a.start)}</p>
                  <p className="text-[12px]" style={{ color: T.ikincil }}>{a.code}, {staffOf(state, a.staffId).name}, {a.serviceIds.map(id => svcOf(state, id).name).join(', ')}</p></div>
              </div>
              <Badge tone={statusTone(a.status)}>{STATUS_LABEL[a.status]}</Badge>
            </div>
            {msg && <p role="status" className="mx-5 mt-4 text-[13px] px-3 py-2 rounded-xl" style={{ background: T.basariSoft, color: T.basari }}>{msg}</p>}
            {awaitingTransfer(state, a) && <div className="mx-5 mt-4"><IbanCard amount={a.deposit} code={a.code} deadline={transferDeadline(a)} /></div>}
            {editable ? (
              <div className="px-5 py-4 space-y-4">
                <p className="text-[14px]" style={{ color: T.metin }}>
                  {terms.free ? `Randevunuza ${Math.floor(terms.hoursLeft)} saat var; ücretsiz değiştirebilir ya da iptal edebilirsiniz.` : `Randevunuza ${FREE_CANCEL_HOURS} saatten az kaldı.`}
                  {terms.held > 0 && (terms.free ? ` İptalde ${money(terms.held)} ön ödeme iade edilir.` : ` İptalde ${money(terms.held)} ön ödeme iade edilmez.`)}
                </p>
                {mode === 'bilgi' && <div className="flex flex-wrap gap-2">
                  <Btn variant="primary" disabled={!terms.free} title={terms.free ? undefined : '12 saatten az kala saat değişikliği için salonu arayın'} onClick={() => { setMode('degistir'); setNTime(null); }}>Saati değiştir</Btn>
                  <Btn variant="danger" onClick={() => setMode('iptal')}>Randevuyu iptal et</Btn>
                </div>}
                {mode === 'degistir' && (
                  <div className="space-y-4">
                    <p className="text-[14px] font-semibold" style={{ color: T.metin }}>Yeni gün ve saat ({staffOf(state, a.staffId).name})</p>
                    <SlotPicker state={state} ids={a.serviceIds} staffId={a.staffId} today={today} date={nDate} setDate={d => { setNDate(d); setNTime(null); }} time={nTime} setTime={setNTime} ignoreId={a.id} />
                    <div className="flex gap-2">
                      <Btn variant="ghost" onClick={() => setMode('bilgi')}>Vazgeç</Btn>
                      <Btn variant="primary" disabled={nTime === null} onClick={() => { setState(s => rescheduleAppointment(s, a, nDate, nTime!, a.staffId)); setMode('bilgi'); setMsg(`Randevunuz ${fmtDate(nDate, { day: 'numeric', month: 'long' })} ${fmtTime(nTime!)} olarak güncellendi; SMS gönderildi.`); }}>Yeni saati kaydet</Btn>
                    </div>
                  </div>
                )}
                {mode === 'iptal' && (
                  <div className="p-3 rounded-xl flex flex-wrap items-center gap-2" style={{ background: T.hataSoft }}>
                    <p className="text-[13px] flex-1 min-w-[180px]" style={{ color: T.hata }}>Randevunuz iptal edilecek{terms.refund ? ` ve ${money(terms.refund)} iade edilecek` : ''}. Bu işlem geri alınamaz.</p>
                    <Btn variant="ghost" onClick={() => setMode('bilgi')}>Vazgeç</Btn>
                    <Btn onClick={() => { setState(s => cancelAppointment(s, a, 'musteri')); setMode('bilgi'); }} style={{ background: T.hata, color: '#fff', borderColor: T.hata }}>Evet, iptal et</Btn>
                  </div>
                )}
              </div>
            ) : <p className="px-5 py-4 text-[14px]" style={{ color: T.ikincil }}>{a.status === 'iptal' ? (a.cancelReason ?? 'Bu randevu iptal edildi.') : 'Bu randevu online değiştirilemez; salonu arayın.'}</p>}
          </div>
          {lastMsg && <div><p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>Bu randevuyla ilgili son mesaj</p><MessagePreview msg={lastMsg} state={state} /></div>}
        </div>
      )}
    </div>
  );
}
