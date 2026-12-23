import { useMemo, useState } from 'react';
import { Check, ChevronLeft, Clock, CreditCard, Lock, Minus, Plus, ShieldCheck } from 'lucide-react';
import {
  TABLES, AREAS, SLOTS, MAX_PARTY, OCCASIONS, TASTING_PRICE, FREE_CANCEL_HOURS, TEST_CARD, DECLINE_CARD, STATUS_LABEL,
  addDays, fmtDate, fmtTime, fromKey, isClosed, firstOpenDay, money, uid, newCode, duration, fits, tableFree, freeTables, bestTable,
  depositFor, tableOf, luhn, upsertGuest, addReservation, cancelReservation, cancelTerms, guestOf, startsAt,
  type Area, type RState, type Reservation,
} from './data';
import { T, Btn, Badge, Field, inputCls, inputStyle, FloorPlan, MessagePreview, TestCardTile, focusRing, statusTone, type TableState } from './ui';

type SetState = (fn: (s: RState) => RState) => void;
interface Pick { party: number; date: string; time: number | null; area: Area | null; table: string | 'auto' }

export default function Widget({ state, setState, today, onOpenPanel }: { state: RState; setState: SetState; today: string; onOpenPanel: () => void }) {
  const [view, setView] = useState<'ara' | 'bilgi' | 'tamam' | 'yonet' | 'bekleme'>('ara');
  const [pick, setPick] = useState<Pick>(() => ({ party: 2, date: firstOpenDay(today), time: null, area: null, table: 'auto' }));
  const [doneCode, setDoneCode] = useState<string | null>(null);
  const [waitId, setWaitId] = useState<string | null>(null);
  const done = doneCode ? state.reservations.find(r => r.code === doneCode) ?? null : null;

  return (
    <div>
      <nav className="flex gap-1 px-4 sm:px-8 pt-4" aria-label="Rezervasyon">
        {([['ara', 'Masa ayırt'], ['yonet', 'Rezervasyonumu yönet']] as const).map(([id, label]) => {
          const active = id === 'yonet' ? view === 'yonet' : view !== 'yonet';
          return (
            <button key={id} type="button" onClick={() => setView(id)} aria-current={active ? 'page' : undefined}
              className={`h-10 px-3 text-[14px] font-semibold border-b-2 ${focusRing}`}
              style={{ borderColor: active ? T.bakir : 'transparent', color: active ? T.metin : T.ikincil, outlineColor: T.bakir }}>{label}</button>
          );
        })}
      </nav>
      <div style={{ borderTop: `1px solid ${T.kenar}` }} />
      {view === 'ara' && <Search state={state} setState={setState} today={today} pick={pick} setPick={setPick} onNext={() => setView('bilgi')} onWaitlisted={id => { setWaitId(id); setView('bekleme'); }} />}
      {view === 'bilgi' && <Details state={state} setState={setState} pick={pick} onBack={() => setView('ara')} onDone={code => { setDoneCode(code); setView('tamam'); }} />}
      {view === 'tamam' && done && <Done state={state} r={done} onManage={() => setView('yonet')} onOpenPanel={onOpenPanel} onNew={() => { setPick(p => ({ ...p, time: null, table: 'auto' })); setView('ara'); }} />}
      {view === 'bekleme' && waitId && <WaitDone state={state} id={waitId} onBack={() => setView('ara')} />}
      {view === 'yonet' && <Manage state={state} setState={setState} initial={done ? { code: done.code, last: guestOf(state, done.guestId).last } : undefined} />}
    </div>
  );
}

/* ── seçim ── */

function minSlot(date: string, today: string) {
  if (date !== today) return -1;
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes() + 60;
}

function Search({ state, setState, today, pick, setPick, onNext, onWaitlisted }: {
  state: RState; setState: SetState; today: string; pick: Pick; setPick: (fn: (p: Pick) => Pick) => void; onNext: () => void; onWaitlisted: (id: string) => void;
}) {
  const { party, date, time, area, table } = pick;
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => addDays(today, i)), [today]);
  const minT = minSlot(date, today);
  const areaPossible = (a: Area) => TABLES.some(t => t.area === a && fits(t, party));
  const open = (t: number) => t >= minT && freeTables(state, date, t, party, area ?? undefined).length > 0;
  const remaining = (t: number) => freeTables(state, date, t, party, area ?? undefined).length;
  const allClosed = SLOTS.every(t => !open(t));
  const chosen = time !== null ? (table === 'auto' ? bestTable(state, date, time, party, area ?? undefined) : tableOf(table)) : undefined;
  const deposit = chosen ? depositFor(party, chosen.id) : 0;

  const set = (patch: Partial<Pick>) => setPick(p => {
    const next = { ...p, ...patch };
    if (next.area && !TABLES.some(t => t.area === next.area && fits(t, next.party))) next.area = null;
    if (next.time !== null && !(next.time >= minSlot(next.date, today) && freeTables(state, next.date, next.time, next.party, next.area ?? undefined).length)) next.time = null;
    if (next.table !== 'auto') { const tb = tableOf(next.table); if (!tb || next.time === null || !fits(tb, next.party) || (next.area && tb.area !== next.area) || !tableFree(state, tb.id, next.date, next.time, next.party)) next.table = 'auto'; }
    return next;
  });

  const stateOf = (t: { id: string; area: Area } & Parameters<typeof fits>[0]): TableState => {
    if (!fits(t, party) || (area && t.area !== area)) return 'uymaz';
    if (time === null) return 'uygun';
    if (!tableFree(state, t.id, date, time, party)) return 'dolu';
    return table === t.id ? 'secili' : 'uygun';
  };

  return (
    <div className="grid lg:grid-cols-[1fr_320px]">
      <div className="px-4 sm:px-8 py-6 min-w-0 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[20px] font-bold" style={{ color: T.metin }}>Masa ayırtın</h2>
          <div className="flex items-center gap-2" aria-label="Kişi sayısı">
            <span className="text-[14px]" style={{ color: T.ikincil }}>Kişi</span>
            <button type="button" aria-label="Kişi sayısını azalt" disabled={party <= 1} onClick={() => set({ party: party - 1 })} className={`w-10 h-10 rounded-full flex items-center justify-center disabled:opacity-30 ${focusRing}`} style={{ border: `1px solid ${T.kenar}`, color: T.metin, outlineColor: T.bakir }}><Minus size={14} /></button>
            <span className="w-6 text-center text-[18px] font-bold tabular-nums" aria-live="polite" style={{ color: T.metin }}>{party}</span>
            <button type="button" aria-label="Kişi sayısını artır" disabled={party >= MAX_PARTY} onClick={() => set({ party: party + 1 })} className={`w-10 h-10 rounded-full flex items-center justify-center disabled:opacity-30 ${focusRing}`} style={{ border: `1px solid ${T.kenar}`, color: T.metin, outlineColor: T.bakir }}><Plus size={14} /></button>
          </div>
        </div>

        <div>
          <p className="text-[13px] font-semibold mb-2" style={{ color: T.metin }}>Gün</p>
          <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
            {days.map(k => {
              const closed = isClosed(k); const active = k === date;
              return (
                <button key={k} type="button" disabled={closed} aria-pressed={active} onClick={() => set({ date: k })}
                  className={`shrink-0 w-[58px] py-2 rounded-md text-center disabled:cursor-not-allowed ${focusRing}`}
                  style={{ outlineColor: T.bakir, border: `1px solid ${active ? T.komur : T.kenar}`, background: active ? T.komur : '#fff', color: active ? '#fff' : closed ? '#C2BFB8' : T.metin }}>
                  <span className="block text-[11px] opacity-75">{k === today ? 'Bugün' : fmtDate(k, { weekday: 'short' })}</span>
                  <span className="block text-[18px] font-bold leading-tight tabular-nums">{fromKey(k).getDate()}</span>
                  <span className="block text-[10px] opacity-75">{closed ? 'Kapalı' : fmtDate(k, { month: 'short' })}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-[13px] font-semibold mb-2" style={{ color: T.metin }}>Oturmak istediğiniz yer</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Bölge tercihi">
            {([null, ...AREAS] as (Area | null)[]).map(a => {
              const possible = a === null || areaPossible(a);
              const active = area === a;
              return (
                <button key={a ?? 'fark'} type="button" disabled={!possible} aria-pressed={active} onClick={() => set({ area: a })}
                  className={`h-10 px-4 rounded-full text-[13px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed ${focusRing}`}
                  style={{ outlineColor: T.bakir, border: `1px solid ${active ? T.bakir : T.kenar}`, background: active ? T.bakirSoft : '#fff', color: T.metin }}>
                  {a ?? 'Fark etmez'}
                </button>
              );
            })}
          </div>
          {area === 'Şef tezgâhı' && <p className="mt-2 text-[12px]" style={{ color: T.ikincil }}>Şef tezgâhında yalnızca 7 tabaklık tadım menüsü servis edilir: kişi başı {money(TASTING_PRICE)}.</p>}
        </div>

        <div>
          <p className="text-[13px] font-semibold mb-2" style={{ color: T.metin }}>Saat</p>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-1.5">
            {SLOTS.map(t => {
              const ok = open(t); const active = time === t; const few = ok && remaining(t) <= 2;
              return (
                <button key={t} type="button" disabled={!ok} aria-pressed={active} onClick={() => set({ time: t, table: 'auto' })}
                  aria-label={`${fmtTime(t)}${ok ? (few ? ', son masalar' : '') : ', dolu'}`}
                  className={`h-12 rounded-md flex flex-col items-center justify-center text-[14px] font-semibold tabular-nums disabled:cursor-not-allowed ${focusRing}`}
                  style={{ outlineColor: T.bakir, border: `1px solid ${active ? T.bakir : T.kenar}`, background: active ? T.bakir : '#fff', color: active ? '#fff' : ok ? T.metin : '#C2BFB8', textDecoration: ok ? 'none' : 'line-through' }}>
                  {fmtTime(t)}
                  {few && <span className="text-[9.5px] font-normal leading-none mt-0.5" style={{ color: active ? '#fff' : T.bakirKoyu }}>son masalar</span>}
                </button>
              );
            })}
          </div>
          {allClosed && <WaitlistForm state={state} setState={setState} party={party} date={date} onDone={onWaitlisted} />}
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <p className="text-[16px] font-bold" style={{ color: T.metin }}>{time === null ? 'Salon düzeni' : 'Masanız'}</p>
            {time !== null && (
              <Btn size="sm" variant={table === 'auto' ? 'accent' : 'secondary'} aria-pressed={table === 'auto'} onClick={() => set({ table: 'auto' })}>
                {table === 'auto' && <Check size={14} />} Masayı restoran seçsin
              </Btn>
            )}
          </div>
          <FloorPlan stateOf={stateOf} onSelect={t => time !== null && set({ table: t.id })}
            caption={time === null ? 'Saat seçtiğinizde o saatte boş olan masalar burada açılır.' : `${fmtTime(time)} için boş masalar beyaz, dolu masalar gri.${table === 'auto' && chosen ? ` Restoranın önerisi: ${chosen.label}.` : ''}`} />
        </div>
      </div>

      <aside className="lg:border-l border-t lg:border-t-0 px-4 sm:px-6 py-6 lg:sticky lg:top-20 self-start" style={{ borderColor: T.kenar, background: T.panel }} aria-label="Rezervasyon özeti">
        <p className="text-[16px] font-bold mb-4" style={{ color: T.metin }}>Rezervasyonunuz</p>
        <dl className="text-[14px]" style={{ borderTop: `1px solid ${T.kenar}` }}>
          {[
            ['Kişi', `${party} kişi`],
            ['Gün', fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })],
            ['Saat', time !== null ? `${fmtTime(time)}, masa ${fmtTime(time + duration(party))}’e kadar sizin` : 'Seçilmedi'],
            ['Masa', chosen ? `${chosen.label}, ${chosen.area.toLocaleLowerCase('tr-TR')}${table === 'auto' ? ' (öneri)' : ''}` : 'Seçilmedi'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3" style={{ borderBottom: `1px solid ${T.kenar}` }}>
              <dt style={{ color: T.ikincil }}>{k}</dt><dd className="text-right font-semibold" style={{ color: v === 'Seçilmedi' ? T.soluk : T.metin }}>{v}</dd>
            </div>
          ))}
        </dl>
        {chosen?.id === 'st' && <p className="mt-4 text-[13px] px-3 py-2.5 rounded" style={{ background: T.bakirSoft, color: T.bakirKoyu }}>Tadım menüsü: {party} kişi × {money(TASTING_PRICE)} = {money(TASTING_PRICE * party)}</p>}
        {deposit > 0 && <p className="mt-4 text-[13px] leading-relaxed" style={{ color: T.metin }}>Bu rezervasyon için <span className="font-semibold">{money(deposit)} kapora</span> alınır ve hesabınızdan düşülür. {FREE_CANCEL_HOURS} saat öncesine kadar iptalde iade edilir.</p>}
        {chosen && deposit === 0 && <p className="mt-4 text-[13px]" style={{ color: T.ikincil }}>Kapora gerekmez. Masanızı 15 dakika tutarız.</p>}
        <Btn variant="primary" size="lg" className="mt-6 w-full" disabled={!chosen} onClick={onNext}>Devam et</Btn>
        {!chosen && <p className="mt-3 text-[12px]" style={{ color: T.soluk }}>Devam etmek için bir saat seçin.</p>}
      </aside>
    </div>
  );
}

function WaitlistForm({ state, setState, party, date, onDone }: { state: RState; setState: SetState; party: number; date: string; onDone: (id: string) => void }) {
  const [f, setF] = useState({ name: '', phone: '', time: 20 * 60 });
  const [err, setErr] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 3 || !/^0?5\d{9}$/.test(f.phone.replace(/\D/g, ''))) { setErr('Adınızı ve 05 ile başlayan cep telefonunuzu yazın.'); return; }
    const id = uid();
    setState(s => ({
      ...s,
      waitlist: [...s.waitlist, { id, name: f.name.trim(), phone: f.phone.trim(), party, date, time: f.time, quoted: 30, status: 'bekliyor', addedAt: Date.now() }],
      messages: [...s.messages, { id: uid(), channel: 'SMS', to: f.phone.trim(), kind: 'bekleme', subject: `Atelye Sofra: ${fmtDate(date, { day: 'numeric', month: 'long' })} için ${party} kişilik bekleme listesindesiniz. Masa açılınca SMS ile haber vereceğiz.`, waitId: id, at: Date.now() }],
    }));
    void state;
    onDone(id);
  };
  return (
    <form onSubmit={submit} noValidate className="mt-4 p-4 rounded-lg space-y-3" style={{ border: `1px solid ${T.kenar}`, background: T.panel }}>
      <p className="text-[14px] font-semibold" style={{ color: T.metin }}>Bu gün {party} kişi için boş masa kalmadı</p>
      <p className="text-[13px]" style={{ color: T.ikincil }}>Bekleme listesine yazılın; iptal olursa sizi SMS ile ilk biz arayalım. Ya da başka bir gün seçin.</p>
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Ad soyad"><input className={inputCls} style={inputStyle()} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Cep telefonu"><input className={inputCls} style={inputStyle()} inputMode="tel" placeholder="0555 123 45 67" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Tercih ettiğiniz saat">
          <select className={inputCls} style={inputStyle()} value={f.time} onChange={e => setF({ ...f, time: Number(e.target.value) })}>{SLOTS.map(t => <option key={t} value={t}>{fmtTime(t)}</option>)}</select>
        </Field>
      </div>
      {err && <p role="alert" className="text-[12px]" style={{ color: T.hata }}>{err}</p>}
      <Btn type="submit" variant="primary">Bekleme listesine yazıl</Btn>
    </form>
  );
}

function WaitDone({ state, id, onBack }: { state: RState; id: string; onBack: () => void }) {
  const w = state.waitlist.find(x => x.id === id);
  const sms = [...state.messages].reverse().find(m => m.waitId === id);
  if (!w) return null;
  return (
    <div className="px-4 sm:px-8 py-10 max-w-xl">
      <p className="inline-flex items-center gap-2 text-[14px] font-semibold" style={{ color: T.basari }}><Clock size={16} /> Bekleme listesindesiniz</p>
      <h2 className="mt-2 text-[22px] font-bold" style={{ color: T.metin }}>{w.name.split(' ')[0]}, masa açılır açılmaz size yazacağız.</h2>
      <p className="mt-2 text-[14px]" style={{ color: T.ikincil }}>{fmtDate(w.date, { day: 'numeric', month: 'long', weekday: 'long' })}, {fmtTime(w.time)} civarı, {w.party} kişi.</p>
      {sms && <div className="mt-6"><MessagePreview msg={sms} state={state} /></div>}
      <Btn className="mt-6" onClick={onBack}>Başka gün ara</Btn>
    </div>
  );
}

/* ── bilgiler ve kapora ── */

function Details({ state, setState, pick, onBack, onDone }: { state: RState; setState: SetState; pick: Pick; onBack: () => void; onDone: (code: string) => void }) {
  const time = pick.time!;
  const table = pick.table === 'auto' ? bestTable(state, pick.date, time, pick.party, pick.area ?? undefined) : tableOf(pick.table);
  const deposit = table ? depositFor(pick.party, table.id) : 0;
  const [g, setG] = useState({ first: '', last: '', phone: '', email: '', occasion: '', note: '' });
  const [card, setCard] = useState(TEST_CARD);
  const [otherCard, setOtherCard] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<'form' | 'isleniyor' | 'red'>('form');
  if (!table) return <div className="px-8 py-10"><p style={{ color: T.hata }}>Seçtiğiniz saatte masa kalmadı.</p><Btn className="mt-4" onClick={onBack}>Geri dön</Btn></div>;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (g.first.trim().length < 2) x.first = 'Adınızı yazın.';
    if (g.last.trim().length < 2) x.last = 'Soyadınızı yazın.';
    if (!/^0?5\d{9}$/.test(g.phone.replace(/\D/g, ''))) x.phone = 'Cep telefonunuzu 05 ile başlayarak yazın; onay SMS’i buraya gelir.';
    if (g.email && !/^\S+@\S+\.\S+$/.test(g.email)) x.email = 'E-posta adresini kontrol edin.';
    if (deposit > 0) {
      if (!luhn(card.number)) x.number = 'Kart numarası geçersiz.';
      if (!/^\d{2}\/\d{2}$/.test(card.exp)) x.exp = 'AA/YY olarak yazın.';
      if (!/^\d{3,4}$/.test(card.cvc)) x.cvc = '3 haneli kod.';
    }
    setErr(x);
    if (Object.keys(x).length) return;
    if (!tableFree(state, table.id, pick.date, time, pick.party)) { setErr({ form: 'Bu masa az önce doldu. Lütfen başka bir saat ya da masa seçin.' }); return; }
    const finish = () => {
      const code = newCode();
      setState(s0 => {
        const [s1, guestId] = upsertGuest(s0, { first: g.first.trim(), last: g.last.trim(), phone: g.phone.trim(), email: g.email.trim() });
        const r: Reservation = { id: uid(), code, guestId, date: pick.date, time, party: pick.party, area: pick.area ?? undefined, tableId: table.id, occasion: g.occasion || undefined, note: g.note.trim() || undefined, status: 'onayli', channel: 'Web sitesi', deposit, createdAt: Date.now() };
        return addReservation(s1, r, deposit ? { last4: card.number.replace(/\D/g, '').slice(-4) } : undefined);
      });
      onDone(code);
    };
    if (!deposit) { finish(); return; }
    setPhase('isleniyor');
    setTimeout(() => { if (card.number.replace(/\D/g, '') === DECLINE_CARD.replace(/\D/g, '')) setPhase('red'); else finish(); }, 1300);
  };
  const busy = phase === 'isleniyor';
  const fmtCard = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  const fmtExp = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

  return (
    <form onSubmit={submit} noValidate className="px-4 sm:px-8 py-6 grid lg:grid-cols-[1fr_320px] gap-8">
      <div className="space-y-7 min-w-0">
        <button type="button" onClick={onBack} className={`inline-flex items-center gap-1 text-[14px] font-semibold ${focusRing}`} style={{ color: T.bakirKoyu, outlineColor: T.bakir }}><ChevronLeft size={16} /> Saati ve masayı değiştir</button>
        <section className="space-y-4" aria-labelledby="h-bilgi">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="h-bilgi" className="text-[18px] font-bold" style={{ color: T.metin }}>İletişim bilgileri</h2>
            <button type="button" onClick={() => setG({ ...g, first: 'Deniz', last: 'Yılmaz', phone: '0532 123 45 67', email: 'deniz.yilmaz@ornek.com' })} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.bakirKoyu, outlineColor: T.bakir }}>Örnek bilgilerle doldur</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Ad" error={err.first}><input className={inputCls} style={inputStyle(!!err.first)} autoComplete="given-name" value={g.first} onChange={e => setG({ ...g, first: e.target.value })} /></Field>
            <Field label="Soyad" error={err.last}><input className={inputCls} style={inputStyle(!!err.last)} autoComplete="family-name" value={g.last} onChange={e => setG({ ...g, last: e.target.value })} /></Field>
            <Field label="Cep telefonu" error={err.phone}><input className={inputCls} style={inputStyle(!!err.phone)} inputMode="tel" autoComplete="tel" placeholder="0555 123 45 67" value={g.phone} onChange={e => setG({ ...g, phone: e.target.value })} /></Field>
            <Field label="E-posta" optional error={err.email}><input className={inputCls} style={inputStyle(!!err.email)} type="email" autoComplete="email" value={g.email} onChange={e => setG({ ...g, email: e.target.value })} /></Field>
          </div>
        </section>
        <section className="space-y-4" aria-labelledby="h-ozel">
          <h2 id="h-ozel" className="text-[18px] font-bold" style={{ color: T.metin }}>Mutfağa iletelim</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Özel gün">
            {OCCASIONS.map(o => (
              <button key={o} type="button" aria-pressed={g.occasion === o} onClick={() => setG({ ...g, occasion: g.occasion === o ? '' : o })} className={`h-10 px-4 rounded-full text-[13px] ${focusRing}`}
                style={{ outlineColor: T.bakir, border: `1px solid ${g.occasion === o ? T.bakir : T.kenar}`, background: g.occasion === o ? T.bakirSoft : '#fff', color: T.metin }}>{o}</button>
            ))}
          </div>
          <Field label="Alerji ya da notunuz" optional><textarea rows={2} className={`${inputCls} h-auto py-2.5 resize-none`} style={inputStyle()} placeholder="Örneğin fıstık alerjim var, bebek sandalyesi rica ediyoruz." value={g.note} onChange={e => setG({ ...g, note: e.target.value })} /></Field>
        </section>

        {deposit > 0 && (
          <section className="space-y-3" aria-labelledby="h-kapora">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="h-kapora" className="text-[18px] font-bold" style={{ color: T.metin }}>Kapora</h2>
              <Badge tone="warning">Test modu, gerçek ödeme alınmaz</Badge>
            </div>
            {!otherCard ? (
              <>
                <TestCardTile />
                <button type="button" onClick={() => { setOtherCard(true); setCard({ holder: '', number: '', exp: '', cvc: '' }); }} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.bakirKoyu, outlineColor: T.bakir }}>Başka kart kullan</button>
              </>
            ) : (
              <div className="p-4 rounded-lg space-y-3" style={{ border: `1px solid ${T.kenar}`, background: T.panel }}>
                <div className="flex justify-between items-center"><p className="inline-flex items-center gap-2 text-[14px] font-semibold" style={{ color: T.metin }}><CreditCard size={16} /> Kart bilgileri</p>
                  <button type="button" onClick={() => { setOtherCard(false); setCard(TEST_CARD); }} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.bakirKoyu, outlineColor: T.bakir }}>Test kartına dön</button></div>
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

        <p className="text-[13px] leading-relaxed px-3.5 py-2.5 rounded" style={{ background: T.panel, color: T.metin }}>
          {deposit > 0
            ? `Rezervasyonu tamamlayarak kapora koşullarını kabul edersiniz: rezervasyondan ${FREE_CANCEL_HOURS} saat öncesine kadar iptalde kapora iade edilir; sonrasında ya da gelinmediğinde kapora tutulur.`
            : 'Masanızı 15 dakika tutarız. Planınız değişirse rezervasyonunuzu iptal etmeniz yeterli.'}
        </p>
        {err.form && <p role="alert" className="text-[13px] px-4 py-3 rounded" style={{ background: T.hataSoft, color: T.hata }}>{err.form}</p>}
        {phase === 'red' && <p role="alert" className="text-[13px] px-4 py-3 rounded" style={{ background: T.hataSoft, color: T.hata }}>Kapora ödemesi bankanız tarafından reddedildi; rezervasyon oluşturulmadı. Başka bir kartla deneyin.</p>}
        <Btn type="submit" variant="primary" size="lg" className="w-full sm:w-auto" disabled={busy}>
          {busy ? <><span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" /> Bankanızla doğrulanıyor</>
            : deposit > 0 ? <><ShieldCheck size={17} /> {money(deposit)} kapora öde ve rezervasyonu tamamla</> : 'Rezervasyonu tamamla'}
        </Btn>
      </div>
      <aside className="self-start p-5 rounded-lg" style={{ background: T.panel, border: `1px solid ${T.kenar}` }}>
        <p className="text-[13px]" style={{ color: T.ikincil }}>Rezervasyonunuz</p>
        <p className="mt-1 text-[18px] font-bold" style={{ color: T.metin }}>{fmtDate(pick.date, { day: 'numeric', month: 'long', weekday: 'long' })}, {fmtTime(time)}</p>
        <p className="mt-1 text-[14px]" style={{ color: T.metin }}>{pick.party} kişi, masa {table.label} ({table.area.toLocaleLowerCase('tr-TR')})</p>
        <p className="mt-1 text-[13px]" style={{ color: T.ikincil }}>{table.note}.</p>
        {table.id === 'st' && <p className="mt-3 text-[13px]" style={{ color: T.bakirKoyu }}>Tadım menüsü toplamı {money(TASTING_PRICE * pick.party)}; kapora hesaptan düşülür.</p>}
      </aside>
    </form>
  );
}

function Done({ state, r, onManage, onOpenPanel, onNew }: { state: RState; r: Reservation; onManage: () => void; onOpenPanel: () => void; onNew: () => void }) {
  const email = [...state.messages].reverse().find(m => m.resCode === r.code && m.channel === 'E-posta' && m.kind === 'onay');
  const sms = [...state.messages].reverse().find(m => m.resCode === r.code && m.channel === 'SMS');
  const t = tableOf(r.tableId)!;
  const g = guestOf(state, r.guestId);
  return (
    <div className="px-4 sm:px-8 py-8 grid lg:grid-cols-[1fr_1.1fr] gap-8">
      <div>
        <p className="inline-flex items-center gap-2 text-[14px] font-semibold" style={{ color: T.basari }}><span className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: T.basari }}><Check size={14} color="#fff" strokeWidth={3} /></span> Rezervasyonunuz onaylandı</p>
        <h2 className="mt-3 text-[24px] font-bold leading-tight" style={{ color: T.metin }}>Teşekkürler {g.first}, {fmtDate(r.date, { day: 'numeric', month: 'long', weekday: 'long' })} saat {fmtTime(r.time)}’de görüşmek üzere.</h2>
        <dl className="mt-6 grid grid-cols-2 gap-px rounded-lg overflow-hidden text-[14px]" style={{ background: T.kenar, border: `1px solid ${T.kenar}` }}>
          {[['Rezervasyon kodu', r.code], ['Masa', `${t.label}, ${t.area.toLocaleLowerCase('tr-TR')}`], ['Kişi', `${r.party} kişi`], ['Kapora', r.deposit ? `${money(r.deposit)} alındı` : 'Yok']].map(([k, v]) => (
            <div key={k} className="px-4 py-3 bg-white"><dt className="text-[12px]" style={{ color: T.ikincil }}>{k}</dt><dd className="font-semibold mt-0.5 tabular-nums" style={{ color: T.metin }}>{v}</dd></div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <Btn variant="primary" onClick={onOpenPanel}>Restoran panelinde görün</Btn>
          <Btn onClick={onManage}>Rezervasyonumu yönet</Btn>
          <Btn variant="ghost" onClick={onNew}>Yeni rezervasyon</Btn>
        </div>
        {sms && <div className="mt-8"><p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>Telefonunuza giden SMS</p><MessagePreview msg={sms} state={state} /></div>}
      </div>
      <div>
        {email && <><p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>{g.email} adresine giden e-posta</p><MessagePreview msg={email} state={state} /></>}
      </div>
    </div>
  );
}

/* ── rezervasyonumu yönet ── */

function Manage({ state, setState, initial }: { state: RState; setState: SetState; initial?: { code: string; last: string } }) {
  const [code, setCode] = useState(initial?.code ?? '');
  const [last, setLast] = useState(initial?.last ?? '');
  const [found, setFound] = useState<string | null>(initial?.code ?? null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const r = found ? state.reservations.find(x => x.code === found) ?? null : null;
  const example = state.reservations.find(x => x.status === 'onayli' && x.deposit > 0) ?? state.reservations.find(x => x.status === 'onayli');
  const now = Date.now();
  const terms = r ? cancelTerms(state, r, now) : null;

  const lookup = (e: React.FormEvent) => {
    e.preventDefault(); setConfirm(false);
    const hit = state.reservations.find(x => x.code.toUpperCase() === code.trim().toUpperCase() && guestOf(state, x.guestId).last.toLocaleLowerCase('tr-TR') === last.trim().toLocaleLowerCase('tr-TR'));
    if (!hit) { setFound(null); setError('Bu kod ve soyadla eşleşen rezervasyon bulunamadı. Onay SMS’inizdeki kodu kontrol edin.'); return; }
    setError(''); setFound(hit.code);
  };
  const lastMsg = r ? [...state.messages].reverse().find(m => m.resCode === r.code && m.channel === 'E-posta') : null;

  return (
    <div className="px-4 sm:px-8 py-6 grid lg:grid-cols-[minmax(0,400px)_1fr] gap-8">
      <form onSubmit={lookup} noValidate className="space-y-4">
        <h2 className="text-[18px] font-bold" style={{ color: T.metin }}>Rezervasyonunuzu bulun</h2>
        <Field label="Rezervasyon kodu"><input className={`${inputCls} uppercase tabular-nums`} style={inputStyle()} placeholder="AS-XXXX" value={code} onChange={e => setCode(e.target.value)} /></Field>
        <Field label="Soyad"><input className={inputCls} style={inputStyle()} value={last} onChange={e => setLast(e.target.value)} /></Field>
        {error && <p role="alert" className="text-[13px] px-3.5 py-2.5 rounded" style={{ background: T.hataSoft, color: T.hata }}>{error}</p>}
        <Btn type="submit" variant="primary">Rezervasyonu göster</Btn>
        {example && <p className="text-[12px]" style={{ color: T.ikincil }}>Denemek için: <button type="button" className={`font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.bakirKoyu, outlineColor: T.bakir }} onClick={() => { setCode(example.code); setLast(guestOf(state, example.guestId).last); }}>{example.code}, {guestOf(state, example.guestId).last}</button></p>}
      </form>

      {r && terms && (
        <div className="space-y-5">
          <div className="rounded-lg overflow-hidden" style={{ border: `1px solid ${T.kenar}` }}>
            <div className="flex items-center justify-between gap-2 px-5 py-4" style={{ background: T.panel, borderBottom: `1px solid ${T.kenar}` }}>
              <div><p className="text-[16px] font-bold" style={{ color: T.metin }}>{fmtDate(r.date, { day: 'numeric', month: 'long', weekday: 'long' })}, {fmtTime(r.time)}</p><p className="text-[12px] tabular-nums" style={{ color: T.ikincil }}>{r.code}, {r.party} kişi, masa {tableOf(r.tableId)?.label ?? 'atanacak'}</p></div>
              <Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status]}</Badge>
            </div>
            {r.status === 'onayli' ? (
              <div className="px-5 py-4">
                {terms.held > 0 ? (
                  <p className="text-[14px]" style={{ color: T.metin }}>
                    {terms.free ? <>Rezervasyona {Math.floor(terms.hoursLeft)} saat var; şimdi iptal ederseniz <span className="font-bold" style={{ color: T.basari }}>{money(terms.refund)} kapora iade</span> edilir.</>
                      : <>Rezervasyona {FREE_CANCEL_HOURS} saatten az kaldı; şimdi iptal ederseniz <span className="font-bold" style={{ color: T.hata }}>{money(terms.held)} kapora iade edilmez</span>.</>}
                  </p>
                ) : <p className="text-[14px]" style={{ color: T.metin }}>Bu rezervasyonda kapora yok; ücretsiz iptal edebilirsiniz.</p>}
                {!confirm ? <Btn variant="danger" className="mt-4" onClick={() => setConfirm(true)}>Rezervasyonu iptal et</Btn> : (
                  <div className="mt-4 p-3 rounded flex flex-wrap items-center gap-2" style={{ background: T.hataSoft }}>
                    <p className="text-[13px] flex-1 min-w-[180px]" style={{ color: T.hata }}>Masanız başka misafirlere açılacak. Bu işlem geri alınamaz.</p>
                    <Btn variant="ghost" onClick={() => setConfirm(false)}>Vazgeç</Btn>
                    <Btn onClick={() => { setState(s => cancelReservation(s, r, Date.now(), 'misafir')); setConfirm(false); }} style={{ background: T.hata, color: '#fff', borderColor: T.hata }}>Evet, iptal et</Btn>
                  </div>
                )}
              </div>
            ) : r.status === 'iptal' ? (
              <p className="px-5 py-4 text-[14px]" style={{ color: T.metin }}>Bu rezervasyon iptal edildi.{state.payments.some(p => p.resCode === r.code && p.kind === 'iade') ? ' Kapora iadesi başlatıldı.' : ''}</p>
            ) : (
              <p className="px-5 py-4 text-[13px]" style={{ color: T.ikincil }}>{startsAt(r) < now ? 'Geçmiş rezervasyonlar online değiştirilemez.' : 'Bu rezervasyon için restoranı arayın.'}</p>
            )}
          </div>
          {lastMsg && <div><p className="text-[13px] font-semibold mb-2" style={{ color: T.ikincil }}>Bu rezervasyonla ilgili son e-posta</p><MessagePreview msg={lastMsg} state={state} /></div>}
        </div>
      )}
    </div>
  );
}
