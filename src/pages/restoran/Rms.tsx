import { useMemo, useState } from 'react';
import { ArrowLeft, CalendarClock, ChevronLeft, ChevronRight, Clock, List, Mail, Search, Users, Wallet, X } from 'lucide-react';
import {
  TABLES, STATUS_LABEL, FIRST_SEATING, CLOSE, TASTING_PRICE,
  addDays, fmtDate, fmtTime, fmtDateTime, isClosed, firstOpenDay, money, uid, newCode, newRef, duration, fits,
  tableFree, occupantAt, freeTables, tableOf, guestOf, guestName, guestStats, upsertGuest, cancelReservation, depositHeld,
  type RState, type Reservation, type RStatus,
} from './data';
import { T, Btn, Badge, Field, inputCls, inputStyle, FloorPlan, MessagePreview, focusRing, statusTone, type Tone } from './ui';

type SetState = (fn: (s: RState) => RState) => void;
type View = 'servis' | 'rez' | 'bekleme' | 'misafir' | 'odeme' | 'mesaj';

const BAR: Record<RStatus, React.CSSProperties> = {
  onayli: { background: '#fff', color: T.metin, border: `1.5px solid ${T.komur}` },
  geldi: { background: T.uyariSoft, color: T.uyari, border: `1.5px solid ${T.uyari}` },
  oturdu: { background: T.basari, color: '#fff', border: `1.5px solid ${T.basari}` },
  hesap: { background: T.bakir, color: '#fff', border: `1.5px solid ${T.bakir}` },
  kalkti: { background: T.kenarSoft, color: T.soluk, border: `1.5px solid ${T.kenar}` },
  gelmedi: { background: T.hataSoft, color: T.hata, border: `1.5px dashed ${T.hata}` },
  iptal: { background: 'transparent', color: T.soluk, border: `1.5px dashed ${T.kenar}` },
};

export default function Rms({ state, setState, today }: { state: RState; setState: SetState; today: string }) {
  const [view, setView] = useState<View>('servis');
  const [date, setDate] = useState(() => firstOpenDay(today));
  const [clock, setClock] = useState(() => { const n = new Date(); const m = n.getHours() * 60 + n.getMinutes(); return m >= FIRST_SEATING && m < CLOSE ? Math.floor(m / 15) * 15 : 20 * 60; });
  const [selected, setSelected] = useState<string | null>(null);
  const openRes = (r: Reservation) => { setDate(r.date); setSelected(r.id); setClock(Math.max(FIRST_SEATING, Math.min(r.time, CLOSE - 30))); setView('servis'); };

  const waiting = state.waitlist.filter(w => w.date === date && (w.status === 'bekliyor' || w.status === 'bildirildi')).length;
  const nav: [View, string, typeof List, number?][] = [
    ['servis', 'Servis', CalendarClock], ['rez', 'Rezervasyonlar', List], ['bekleme', 'Bekleme listesi', Clock, waiting || undefined],
    ['misafir', 'Misafirler', Users], ['odeme', 'Ödemeler', Wallet], ['mesaj', 'Mesajlar', Mail],
  ];
  return (
    <div className="grid md:grid-cols-[200px_1fr] min-h-[640px]">
      <nav aria-label="Restoran paneli" className="md:border-r p-2 md:p-3 flex md:flex-col gap-1 overflow-x-auto" style={{ borderColor: T.kenar, background: T.panel }}>
        {nav.map(([id, label, Icon, count]) => {
          const active = view === id;
          return (
            <button key={id} type="button" onClick={() => setView(id)} aria-current={active ? 'page' : undefined}
              className={`shrink-0 h-10 px-3 rounded-md flex items-center gap-2.5 text-[14px] font-semibold text-left ${focusRing}`}
              style={{ background: active ? '#fff' : 'transparent', color: active ? T.metin : T.ikincil, boxShadow: active ? `inset 0 0 0 1px ${T.kenar}, 0 1px 2px rgba(0,0,0,.05)` : 'none', outlineColor: T.bakir }}>
              <Icon size={16} style={{ color: active ? T.bakir : undefined }} /><span className="flex-1 whitespace-nowrap">{label}</span>
              {count && <span className="min-w-5 h-5 px-1.5 rounded-full text-[11px] flex items-center justify-center" style={{ background: T.bakir, color: '#fff' }}>{count}</span>}
            </button>
          );
        })}
      </nav>
      <div className="min-w-0 p-4 sm:p-6">
        {view === 'servis' && <Service state={state} setState={setState} today={today} date={date} setDate={d => { setDate(d); setSelected(null); }} clock={clock} setClock={setClock} selected={selected} setSelected={setSelected} />}
        {view === 'rez' && <ResList state={state} date={date} onOpen={openRes} />}
        {view === 'bekleme' && <Waitlist state={state} setState={setState} date={date} clock={clock} />}
        {view === 'misafir' && <Guests state={state} setState={setState} onOpen={openRes} />}
        {view === 'odeme' && <Ledger state={state} onOpen={openRes} />}
        {view === 'mesaj' && <Outbox state={state} />}
      </div>
    </div>
  );
}

function H({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 mb-5"><h2 className="text-[20px] font-bold" style={{ color: T.metin }}>{children}</h2>{aside}</div>;
}
function DateNav({ date, setDate, today }: { date: string; setDate: (d: string) => void; today: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <Btn size="sm" aria-label="Önceki gün" onClick={() => setDate(addDays(date, -1))}><ChevronLeft size={15} /></Btn>
      <Btn size="sm" onClick={() => setDate(firstOpenDay(today))}>Bugün</Btn>
      <Btn size="sm" aria-label="Sonraki gün" onClick={() => setDate(addDays(date, 1))}><ChevronRight size={15} /></Btn>
    </div>
  );
}

/* ── servis ── */

function Service({ state, setState, today, date, setDate, clock, setClock, selected, setSelected }: {
  state: RState; setState: SetState; today: string; date: string; setDate: (d: string) => void; clock: number; setClock: (n: number) => void; selected: string | null; setSelected: (id: string | null) => void;
}) {
  const [mode, setMode] = useState<'cizelge' | 'kroki'>('cizelge');
  const day = state.reservations.filter(r => r.date === date && r.status !== 'iptal').sort((a, b) => a.time - b.time);
  const covers = day.filter(r => r.status !== 'gelmedi').reduce((a, r) => a + r.party, 0);
  const seated = day.filter(r => r.status === 'oturdu' || r.status === 'hesap');
  const sel = state.reservations.find(r => r.id === selected) ?? null;
  const arrivals = day.filter(r => (r.status === 'onayli' || r.status === 'geldi') && r.time <= clock + 60).slice(0, 6);

  return (
    <div>
      <H aside={<DateNav date={date} setDate={setDate} today={today} />}>{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })} servisi</H>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-lg overflow-hidden mb-5" style={{ background: T.kenar, border: `1px solid ${T.kenar}` }}>
        {[['Rezervasyon', String(day.length), `${day.filter(r => r.channel === 'Kapıdan').length} kapıdan`], ['Beklenen kişi', String(covers), `${day.filter(r => r.status === 'kalkti').reduce((a, r) => a + r.party, 0)} kişi ağırlandı`],
          ['Şu an masada', `${seated.length} masa`, `${seated.reduce((a, r) => a + r.party, 0)} kişi, ${TABLES.length} masadan`], ['Gelmeyen', String(day.filter(r => r.status === 'gelmedi').length), 'Kapora tutuldu']].map(([k, v, h]) => (
          <div key={k} className="bg-white px-4 py-3"><p className="text-[12px]" style={{ color: T.ikincil }}>{k}</p><p className="text-[22px] font-bold tabular-nums" style={{ color: T.metin }}>{v}</p><p className="text-[11px]" style={{ color: T.soluk }}>{h}</p></div>
        ))}
      </div>

      {isClosed(date) ? <p className="p-10 text-center rounded-lg" style={{ border: `1px solid ${T.kenar}`, color: T.ikincil }}>Restoran pazartesi kapalı.</p> : (
        <div className="grid 2xl:grid-cols-[1fr_360px] xl:grid-cols-[1fr_340px] gap-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex p-1 rounded-md" style={{ background: T.panel }} role="group" aria-label="Görünüm">
                {([['cizelge', 'Zaman çizelgesi'], ['kroki', 'Kroki']] as const).map(([id, l]) => (
                  <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)} className={`h-8 px-3 rounded text-[13px] font-semibold ${focusRing}`}
                    style={{ background: mode === id ? '#fff' : 'transparent', color: mode === id ? T.metin : T.ikincil, boxShadow: mode === id ? `inset 0 0 0 1px ${T.kenar}` : 'none', outlineColor: T.bakir }}>{l}</button>
                ))}
              </div>
              <label className="flex items-center gap-3 text-[13px]" style={{ color: T.metin }}>
                <span>Servis saati <span className="text-[16px] font-bold tabular-nums">{fmtTime(clock)}</span> <span style={{ color: T.soluk }}>(simülasyon)</span></span>
                <input type="range" min={FIRST_SEATING} max={CLOSE - 15} step={15} value={clock} onChange={e => setClock(Number(e.target.value))} className="w-40" style={{ accentColor: T.bakir }} aria-label="Servis saati" />
              </label>
            </div>
            {mode === 'cizelge' ? <Timeline state={state} date={date} clock={clock} selected={selected} onSelect={setSelected} /> : (
              <FloorPlan caption="Masalar seçili servis saatindeki durumu gösterir. Dolu masaya dokunarak rezervasyonu açın."
                stateOf={t => { const o = occupantAt(state, t.id, date, clock); return o?.id === selected ? 'secili' : o ? 'dolu' : 'uygun'; }}
                toneOf={t => { const o = occupantAt(state, t.id, date, clock); return o && o.id !== selected ? (o.status === 'oturdu' ? T.basari : o.status === 'hesap' ? T.bakir : o.status === 'geldi' ? T.uyari : null) : null; }}
                labelOf={t => { const o = occupantAt(state, t.id, date, clock); return o ? `${guestOf(state, o.guestId).first}, ${o.party}` : null; }}
                onSelect={t => { const o = occupantAt(state, t.id, date, clock); if (o) setSelected(o.id); }} />
            )}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]" style={{ color: T.ikincil }}>
              {(['onayli', 'geldi', 'oturdu', 'hesap', 'kalkti', 'gelmedi'] as RStatus[]).map(s => <span key={s} className="inline-flex items-center gap-1.5"><span className="inline-block w-5 h-3 rounded-sm" style={BAR[s]} />{STATUS_LABEL[s]}</span>)}
            </div>
          </div>

          <div className="space-y-5">
            {sel ? <ResDetail state={state} setState={setState} r={sel} clock={clock} onClose={() => setSelected(null)} /> : (
              <section className="rounded-lg" style={{ border: `1px solid ${T.kenar}` }}>
                <h3 className="px-4 py-3 text-[15px] font-bold" style={{ color: T.metin, borderBottom: `1px solid ${T.kenar}` }}>Sıradaki gelişler</h3>
                {arrivals.length === 0 ? <p className="px-4 py-4 text-[14px]" style={{ color: T.ikincil }}>Önümüzdeki bir saat içinde beklenen misafir yok.</p> : (
                  <ul>{arrivals.map((r, i) => {
                    const g = guestOf(state, r.guestId);
                    const late = clock > r.time + 15 && r.status === 'onayli';
                    return (
                      <li key={r.id} style={{ borderTop: i ? `1px solid ${T.kenarSoft}` : 'none' }}>
                        <button type="button" onClick={() => setSelected(r.id)} className={`w-full grid grid-cols-[48px_1fr_auto] items-center gap-2 px-4 py-2.5 text-left hover:bg-[#F6F5F2] ${focusRing}`} style={{ outlineColor: T.bakir }}>
                          <span className="text-[15px] font-bold tabular-nums" style={{ color: T.metin }}>{fmtTime(r.time)}</span>
                          <span className="min-w-0"><span className="block text-[14px] font-semibold truncate" style={{ color: T.metin }}>{g.first} {g.last}</span><span className="block text-[12px]" style={{ color: T.ikincil }}>{r.party} kişi, {tableOf(r.tableId)?.label}{g.tags.length ? `, ${g.tags.join(', ')}` : ''}</span></span>
                          {late ? <Badge tone="danger">{clock - r.time} dk gecikti</Badge> : <Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status]}</Badge>}
                        </button>
                      </li>
                    );
                  })}</ul>
                )}
              </section>
            )}
            <WalkIn state={state} setState={setState} date={date} clock={clock} onSeated={setSelected} />
          </div>
        </div>
      )}
    </div>
  );
}

const TL_COL = 92;
function Timeline({ state, date, clock, selected, onSelect }: { state: RState; date: string; clock: number; selected: string | null; onSelect: (id: string) => void }) {
  const span = CLOSE - FIRST_SEATING;
  const hours = Array.from({ length: span / 60 }, (_, i) => FIRST_SEATING + i * 60);
  const pct = (m: number) => ((m - FIRST_SEATING) / span);
  const pos = (m: number) => `calc(${TL_COL}px + (100% - ${TL_COL}px) * ${pct(m)})`;
  return (
    <div className="overflow-x-auto rounded-lg" style={{ border: `1px solid ${T.kenar}` }}>
      <div className="relative" style={{ minWidth: TL_COL + 6 * 80 }}>
        <div className="flex" style={{ background: T.panel, borderBottom: `1px solid ${T.kenar}` }}>
          <div className="shrink-0 sticky left-0 z-20" style={{ width: TL_COL, background: T.panel }} />
          {hours.map(h => <div key={h} className="flex-1 text-[11px] font-semibold tabular-nums py-2 pl-1.5" style={{ color: T.ikincil, borderLeft: `1px solid ${T.kenar}` }}>{fmtTime(h)}</div>)}
        </div>
        {TABLES.map(t => (
          <div key={t.id} className="relative flex h-11" style={{ borderTop: `1px solid ${T.kenarSoft}` }}>
            <div className="shrink-0 sticky left-0 z-20 bg-white flex items-center gap-1.5 px-3" style={{ width: TL_COL, borderRight: `1px solid ${T.kenar}` }}>
              <span className="text-[13px] font-bold truncate" style={{ color: T.metin }} title={t.label}>{t.id === 'st' ? 'Şef' : t.label}</span><span className="text-[11px]" style={{ color: T.soluk }}>{t.capacity}</span>
            </div>
            {hours.map(h => <div key={h} className="flex-1" style={{ borderLeft: `1px solid ${T.kenarSoft}` }} />)}
            {state.reservations.filter(r => r.date === date && r.tableId === t.id && r.status !== 'iptal').map(r => (
              <button key={r.id} type="button" onClick={() => onSelect(r.id)} aria-label={`${fmtTime(r.time)}, ${guestName(state, r)}, ${r.party} kişi, ${STATUS_LABEL[r.status]}`}
                className={`absolute top-1.5 h-8 px-2 rounded text-[12px] font-semibold text-left truncate ${focusRing}`}
                style={{ ...BAR[r.status], left: `calc(${pos(r.time)} + 2px)`, width: `calc((100% - ${TL_COL}px) * ${duration(r.party) / span} - 4px)`, outlineColor: T.bakir, boxShadow: r.id === selected ? `0 0 0 3px ${T.bakirSoft}, 0 0 0 4px ${T.bakir}` : 'none', zIndex: 5 }}>
                {fmtTime(r.time)} {guestOf(state, r.guestId).first}, {r.party}
              </button>
            ))}
          </div>
        ))}
        <div className="absolute top-0 bottom-0 w-px pointer-events-none z-10" style={{ left: pos(clock), background: T.hata }} aria-hidden="true">
          <span className="absolute bottom-0 -translate-x-1/2 px-1 text-[10px] font-bold rounded-sm text-white" style={{ background: T.hata }}>{fmtTime(clock)}</span>
        </div>
      </div>
    </div>
  );
}

/* ── rezervasyon detayı ── */

function ResDetail({ state, setState, r, clock, onClose }: { state: RState; setState: SetState; r: Reservation; clock: number; onClose: () => void }) {
  const g = guestOf(state, r.guestId);
  const stats = guestStats(state, g.id);
  const held = depositHeld(state, r.code);
  const suggestion = r.tableId === 'st' ? r.party * TASTING_PRICE : r.party * 1450;
  const [bill, setBill] = useState('');
  const [method, setMethod] = useState<'Kart' | 'Nakit'>('Kart');
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const update = (patch: Partial<Reservation>) => setState(s => ({ ...s, reservations: s.reservations.map(x => (x.id === r.id ? { ...x, ...patch } : x)) }));
  const tableOptions = TABLES.filter(t => fits(t, r.party) && (t.id === r.tableId || tableFree(state, t.id, r.date, r.time, r.party, r.id)));
  const billNum = Number(bill || suggestion);
  const due = Math.max(billNum - held, 0);

  const closeBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!billNum || billNum <= 0) { setMsg('Adisyon tutarını yazın.'); return; }
    setState(s => ({
      ...s,
      reservations: s.reservations.map(x => (x.id === r.id ? { ...x, status: 'kalkti', bill: billNum } : x)),
      payments: due > 0 ? [...s.payments, { id: uid(), ref: newRef(), resCode: r.code, kind: 'hesap', method, amount: due, at: Date.now(), note: held ? `Adisyon ${money(billNum)}, ${money(held)} kapora düşüldü` : `Adisyon ${money(billNum)}` }] : s.payments,
    }));
    setMsg(`Hesap kapandı: ${money(due)} tahsil edildi. Masa ${tableOf(r.tableId)?.label} boşaldı.`);
  };

  return (
    <section className="rounded-lg" style={{ border: `1.5px solid ${T.komur}` }} aria-label="Rezervasyon detayı">
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div>
          <p className="text-[17px] font-bold" style={{ color: T.metin }}>{g.first} {g.last}</p>
          <p className="text-[12px] tabular-nums" style={{ color: T.ikincil }}>{r.code}, {g.phone}, {r.channel}</p>
        </div>
        <button type="button" aria-label="Detayı kapat" onClick={onClose} className={`w-8 h-8 flex items-center justify-center rounded ${focusRing}`} style={{ color: T.soluk, outlineColor: T.bakir }}><X size={16} /></button>
      </div>
      <div className="px-4 py-3 flex flex-wrap gap-1.5">
        <Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status]}</Badge>
        {g.tags.map(t => <Badge key={t} tone={t === 'VIP' ? 'accent' : t === 'Alerji' ? 'danger' : 'neutral'}>{t}</Badge>)}
        <Badge>{stats.visits ? `${stats.visits} ziyaret` : 'İlk ziyaret'}</Badge>
        {stats.noShows > 0 && <Badge tone="danger">{stats.noShows} kez gelmedi</Badge>}
      </div>
      <dl className="px-4 grid grid-cols-2 gap-y-2 text-[13px]">
        <div><dt style={{ color: T.ikincil }}>Saat</dt><dd className="font-semibold" style={{ color: T.metin }}>{fmtTime(r.time)}–{fmtTime(r.time + duration(r.party))}</dd></div>
        <div><dt style={{ color: T.ikincil }}>Kişi</dt><dd className="font-semibold" style={{ color: T.metin }}>{r.party}</dd></div>
        <div><dt style={{ color: T.ikincil }}>Kapora</dt><dd className="font-semibold" style={{ color: T.metin }}>{held ? money(held) : 'Yok'}</dd></div>
        <div><dt style={{ color: T.ikincil }}>Özel gün</dt><dd className="font-semibold" style={{ color: r.occasion ? T.bakirKoyu : T.soluk }}>{r.occasion ?? '—'}</dd></div>
      </dl>
      {(r.note || g.note) && <p className="mx-4 mt-3 text-[13px] px-3 py-2 rounded" style={{ background: T.uyariSoft, color: T.metin }}>{[r.note, g.note].filter(Boolean).join(' ')}</p>}

      {(r.status === 'onayli' || r.status === 'geldi') && (
        <div className="px-4 mt-4">
          <Field label="Masa">
            <select value={r.tableId} onChange={e => { update({ tableId: e.target.value }); setMsg(`Masa ${tableOf(e.target.value)?.label} olarak değişti.`); }} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>
              {tableOptions.map(t => <option key={t.id} value={t.id}>{t.label}, {t.area.toLocaleLowerCase('tr-TR')}, {t.capacity} kişilik</option>)}
            </select>
          </Field>
        </div>
      )}

      {msg && <p role="status" className="mx-4 mt-3 text-[13px] px-3 py-2 rounded" style={{ background: T.basariSoft, color: T.basari }}>{msg}</p>}

      <div className="p-4 flex flex-wrap gap-2">
        {r.status === 'onayli' && <>
          <Btn variant="primary" onClick={() => { update({ status: 'oturdu', seatedAt: Date.now() }); setMsg('Misafir masaya oturtuldu.'); }}>Masaya oturt</Btn>
          <Btn onClick={() => { update({ status: 'geldi' }); setMsg('Misafir geldi, bekleme alanında.'); }}>Geldi, bekliyor</Btn>
          <Btn variant="danger" disabled={clock < r.time + 15} title={clock < r.time + 15 ? 'Rezervasyon saatinden 15 dakika sonra işaretlenebilir' : undefined}
            onClick={() => { update({ status: 'gelmedi' }); setMsg(held ? `Gelmedi olarak işaretlendi; ${money(held)} kapora tutuldu.` : 'Gelmedi olarak işaretlendi; misafir profiline işlendi.'); }}>Gelmedi</Btn>
        </>}
        {r.status === 'geldi' && <Btn variant="primary" onClick={() => { update({ status: 'oturdu', seatedAt: Date.now() }); setMsg('Misafir masaya oturtuldu.'); }}>Masaya oturt</Btn>}
        {r.status === 'oturdu' && <Btn variant="accent" onClick={() => { update({ status: 'hesap' }); setMsg('Hesap istendi.'); }}>Hesap istendi</Btn>}
      </div>
      {r.status === 'onayli' && clock < r.time + 15 && <p className="px-4 -mt-2 pb-2 text-[12px]" style={{ color: T.soluk }}>“Gelmedi”, rezervasyon saatinden 15 dakika sonra açılır.</p>}

      {r.status === 'hesap' && (
        <form onSubmit={closeBill} className="mx-4 mb-4 p-3.5 rounded-md space-y-3" style={{ background: T.panel }}>
          <p className="text-[14px] font-bold" style={{ color: T.metin }}>Hesabı kapat</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Adisyon tutarı (₺)"><input value={bill} onChange={e => setBill(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder={String(suggestion)} className={`${inputCls} h-10 text-[14px] tabular-nums`} style={inputStyle()} /></Field>
            <Field label="Ödeme">
              <select value={method} onChange={e => setMethod(e.target.value as 'Kart' | 'Nakit')} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}><option>Kart</option><option>Nakit</option></select>
            </Field>
          </div>
          <dl className="text-[13px] space-y-1 tabular-nums">
            <div className="flex justify-between"><dt style={{ color: T.ikincil }}>Adisyon</dt><dd style={{ color: T.metin }}>{money(billNum)}</dd></div>
            {held > 0 && <div className="flex justify-between"><dt style={{ color: T.ikincil }}>Kapora düşülür</dt><dd style={{ color: T.basari }}>−{money(held)}</dd></div>}
            <div className="flex justify-between font-bold pt-1" style={{ borderTop: `1px solid ${T.kenar}` }}><dt style={{ color: T.metin }}>Tahsil edilecek</dt><dd style={{ color: T.metin }}>{money(due)}</dd></div>
          </dl>
          <Btn type="submit" variant="success">Tahsil et ve masayı boşalt</Btn>
        </form>
      )}

      {(r.status === 'onayli' || r.status === 'geldi') && (
        <div className="px-4 pb-4">
          {!confirmCancel ? <button type="button" onClick={() => setConfirmCancel(true)} className={`text-[13px] font-semibold underline underline-offset-2 ${focusRing}`} style={{ color: T.hata, outlineColor: T.bakir }}>Rezervasyonu iptal et</button> : (
            <div className="p-3 rounded flex flex-wrap items-center gap-2" style={{ background: T.hataSoft }}>
              <p className="text-[13px] flex-1 min-w-[160px]" style={{ color: T.hata }}>Misafire iptal mesajı gider{held ? `, ${money(held)} kapora iade edilir` : ''}.</p>
              <Btn size="sm" variant="ghost" onClick={() => setConfirmCancel(false)}>Vazgeç</Btn>
              <Btn size="sm" onClick={() => { setState(s => cancelReservation(s, r, Date.now(), 'restoran')); onClose(); }} style={{ background: T.hata, color: '#fff', borderColor: T.hata }}>İptal et</Btn>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function WalkIn({ state, setState, date, clock, onSeated }: { state: RState; setState: SetState; date: string; clock: number; onSeated: (id: string) => void }) {
  const [party, setParty] = useState(2);
  const [name, setName] = useState('');
  const [tableId, setTableId] = useState('');
  const options = freeTables(state, date, clock, party);
  const chosen = options.find(t => t.id === tableId) ?? options.sort((a, b) => a.capacity - b.capacity)[0];
  const seat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosen) return;
    const id = uid();
    setState(s0 => {
      const [first, ...rest] = (name.trim() || 'Kapıdan misafir').split(' ');
      const [s1, guestId] = upsertGuest(s0, { first, last: rest.join(' ') || '', phone: `walkin-${id}`, email: '' });
      const r: Reservation = { id, code: newCode(), guestId, date, time: clock, party, tableId: chosen.id, status: 'oturdu', channel: 'Kapıdan', deposit: 0, createdAt: Date.now(), seatedAt: Date.now() };
      return { ...s1, reservations: [...s1.reservations, r] };
    });
    setName(''); onSeated(id);
  };
  return (
    <form onSubmit={seat} className="rounded-lg p-4 space-y-3" style={{ border: `1px solid ${T.kenar}` }}>
      <p className="text-[15px] font-bold" style={{ color: T.metin }}>Kapıdan gelen misafir</p>
      <div className="grid grid-cols-[90px_1fr] gap-3">
        <Field label="Kişi"><select value={party} onChange={e => { setParty(Number(e.target.value)); setTableId(''); }} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>{Array.from({ length: 8 }, (_, i) => i + 1).map(n => <option key={n}>{n}</option>)}</select></Field>
        <Field label="Ad" optional><input value={name} onChange={e => setName(e.target.value)} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()} placeholder="Kapıdan misafir" /></Field>
      </div>
      {options.length ? (
        <Field label={`${fmtTime(clock)} için boş masa`}>
          <select value={chosen?.id} onChange={e => setTableId(e.target.value)} className={`${inputCls} h-10 text-[14px]`} style={inputStyle()}>
            {options.map(t => <option key={t.id} value={t.id}>{t.label}, {t.area.toLocaleLowerCase('tr-TR')}, {fmtTime(clock + duration(party))}’e kadar boş</option>)}
          </select>
        </Field>
      ) : <p className="text-[13px]" style={{ color: T.hata }}>{fmtTime(clock)} için {party} kişilik boş masa yok. Misafiri bekleme listesine ekleyin.</p>}
      <Btn type="submit" variant="primary" disabled={!chosen}>Masaya oturt</Btn>
    </form>
  );
}

/* ── rezervasyon listesi ── */

function ResList({ state, date, onOpen }: { state: RState; date: string; onOpen: (r: Reservation) => void }) {
  const [filter, setFilter] = useState<'gun' | 'yaklasan' | 'gecmis' | 'iptal'>('gun');
  const [q, setQ] = useState('');
  const rows = useMemo(() => state.reservations
    .filter(r => filter === 'gun' ? r.date === date : filter === 'yaklasan' ? r.status === 'onayli' : filter === 'gecmis' ? r.status === 'kalkti' : r.status === 'iptal' || r.status === 'gelmedi')
    .filter(r => !q || `${guestName(state, r)} ${r.code} ${guestOf(state, r.guestId).phone}`.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR')))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time - b.time), [state, filter, q, date]);
  return (
    <div>
      <H>Rezervasyonlar</H>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex flex-wrap gap-1 p-1 rounded-md" style={{ background: T.panel }} role="group" aria-label="Filtre">
          {([['gun', fmtDate(date, { day: 'numeric', month: 'short' })], ['yaklasan', 'Yaklaşan'], ['gecmis', 'Geçmiş'], ['iptal', 'İptal ve gelmeyen']] as const).map(([id, l]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`h-8 px-3 rounded text-[13px] font-semibold ${focusRing}`}
              style={{ background: filter === id ? '#fff' : 'transparent', color: filter === id ? T.metin : T.ikincil, boxShadow: filter === id ? `inset 0 0 0 1px ${T.kenar}` : 'none', outlineColor: T.bakir }}>{l}</button>
          ))}
        </div>
        <label className="relative flex-1 min-w-[200px] max-w-xs">
          <span className="sr-only">Misafir, kod ya da telefon ara</span>
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.soluk }} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Misafir, kod ya da telefon" className={`${inputCls} h-10 pl-9 text-[14px]`} style={inputStyle()} />
        </label>
      </div>
      <div className="overflow-x-auto rounded-lg" style={{ border: `1px solid ${T.kenar}` }}>
        <table className="w-full min-w-[820px] text-[13.5px]">
          <thead><tr style={{ background: T.panel, color: T.ikincil }}>{['Tarih', 'Misafir', 'Kişi', 'Masa', 'Kanal', 'Kapora', 'Durum'].map(h => <th key={h} scope="col" className="px-3.5 py-2.5 text-left text-[12px] font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(r => {
              const g = guestOf(state, r.guestId);
              return (
                <tr key={r.id} onClick={() => onOpen(r)} className="cursor-pointer hover:bg-[#F6F5F2]" style={{ borderTop: `1px solid ${T.kenarSoft}` }}>
                  <td className="px-3.5 py-2.5 tabular-nums whitespace-nowrap" style={{ color: T.metin }}>{fmtDate(r.date, { day: 'numeric', month: 'short', weekday: 'short' })}, <span className="font-semibold">{fmtTime(r.time)}</span></td>
                  <td className="px-3.5 py-2.5"><button type="button" onClick={e => { e.stopPropagation(); onOpen(r); }} className={`text-left ${focusRing}`} style={{ outlineColor: T.bakir }}><span className="block font-semibold" style={{ color: T.metin }}>{g.first} {g.last}</span><span className="block text-[12px]" style={{ color: T.soluk }}>{r.code}{g.tags.length ? `, ${g.tags.join(', ')}` : ''}</span></button></td>
                  <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{r.party}</td>
                  <td className="px-3.5 py-2.5" style={{ color: T.metin }}>{tableOf(r.tableId)?.label ?? '—'}</td>
                  <td className="px-3.5 py-2.5" style={{ color: T.ikincil }}>{r.channel}</td>
                  <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{r.deposit ? money(r.deposit) : '—'}</td>
                  <td className="px-3.5 py-2.5"><Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status]}</Badge></td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center" style={{ color: T.ikincil }}>Bu filtrede rezervasyon yok.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── bekleme listesi ── */

function Waitlist({ state, setState, date, clock }: { state: RState; setState: SetState; date: string; clock: number }) {
  const list = state.waitlist.filter(w => w.date === date).sort((a, b) => a.addedAt - b.addedAt);
  const [f, setF] = useState({ name: '', phone: '', party: 2, quoted: 20 });
  const [err, setErr] = useState('');
  const setW = (id: string, patch: Partial<(typeof list)[number]>) => setState(s => ({ ...s, waitlist: s.waitlist.map(w => (w.id === id ? { ...w, ...patch } : w)) }));
  const notify = (w: (typeof list)[number]) => setState(s => ({
    ...s, waitlist: s.waitlist.map(x => (x.id === w.id ? { ...x, status: 'bildirildi' } : x)),
    messages: [...s.messages, { id: uid(), channel: 'SMS', to: w.phone, kind: 'masa-hazir', subject: `Atelye Sofra: Masanız hazır! ${w.party} kişilik masanızı 10 dakika tutuyoruz.`, waitId: w.id, at: Date.now() }],
  }));
  const seat = (w: (typeof list)[number]) => {
    const t = freeTables(state, date, clock, w.party).sort((a, b) => a.capacity - b.capacity).find(x => x.id !== 'st');
    if (!t) return;
    setState(s0 => {
      const [first, ...rest] = w.name.split(' ');
      const [s1, guestId] = upsertGuest(s0, { first, last: rest.join(' '), phone: w.phone, email: '' });
      const r: Reservation = { id: uid(), code: newCode(), guestId, date, time: clock, party: w.party, tableId: t.id, status: 'oturdu', channel: 'Kapıdan', deposit: 0, createdAt: Date.now(), seatedAt: Date.now() };
      return { ...s1, reservations: [...s1.reservations, r], waitlist: s1.waitlist.map(x => (x.id === w.id ? { ...x, status: 'oturdu' } : x)) };
    });
  };
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2 || !/^0?5\d{9}$/.test(f.phone.replace(/\D/g, ''))) { setErr('Ad ve 05 ile başlayan telefon gerekli.'); return; }
    setErr('');
    setState(s => ({ ...s, waitlist: [...s.waitlist, { id: uid(), name: f.name.trim(), phone: f.phone.trim(), party: f.party, date, time: clock, quoted: f.quoted, status: 'bekliyor', addedAt: Date.now() }] }));
    setF({ name: '', phone: '', party: 2, quoted: 20 });
  };
  const ST: Record<string, [string, Tone]> = { bekliyor: ['Bekliyor', 'warning'], bildirildi: ['SMS gönderildi', 'info'], oturdu: ['Oturdu', 'success'], vazgecti: ['Vazgeçti', 'neutral'] };
  return (
    <div>
      <H aside={<p className="text-[13px]" style={{ color: T.ikincil }}>{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}, servis saati {fmtTime(clock)}</p>}>Bekleme listesi</H>
      <div className="grid xl:grid-cols-[1fr_320px] gap-5">
        <div className="rounded-lg overflow-hidden" style={{ border: `1px solid ${T.kenar}` }}>
          {list.length === 0 ? <p className="px-4 py-6 text-[14px]" style={{ color: T.ikincil }}>Bu gün için bekleyen yok. Kapıda bekleyen misafiri sağdaki formdan ekleyin.</p> : (
            <ul>{list.map((w, i) => {
              const canSeat = freeTables(state, date, clock, w.party).some(t => t.id !== 'st');
              const active = w.status === 'bekliyor' || w.status === 'bildirildi';
              return (
                <li key={w.id} className="flex flex-wrap items-center gap-3 px-4 py-3" style={{ borderTop: i ? `1px solid ${T.kenarSoft}` : 'none', opacity: active ? 1 : 0.55 }}>
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold tabular-nums" style={{ background: T.panel, color: T.metin }}>{i + 1}</span>
                  <span className="flex-1 min-w-[160px]">
                    <span className="block text-[14px] font-semibold" style={{ color: T.metin }}>{w.name}, {w.party} kişi</span>
                    <span className="block text-[12px] tabular-nums" style={{ color: T.ikincil }}>{w.phone}, tercih {fmtTime(w.time)}, söylenen bekleme {w.quoted} dk</span>
                  </span>
                  <Badge tone={ST[w.status][1]}>{ST[w.status][0]}</Badge>
                  {active && <span className="flex gap-1.5">
                    {w.status === 'bekliyor' && <Btn size="sm" onClick={() => notify(w)}>Masa hazır SMS’i</Btn>}
                    <Btn size="sm" variant="primary" disabled={!canSeat} title={canSeat ? undefined : `${fmtTime(clock)} için uygun masa yok`} onClick={() => seat(w)}>Masaya oturt</Btn>
                    <Btn size="sm" variant="ghost" onClick={() => setW(w.id, { status: 'vazgecti' })}>Vazgeçti</Btn>
                  </span>}
                </li>
              );
            })}</ul>
          )}
        </div>
        <form onSubmit={add} className="rounded-lg p-4 space-y-3 self-start" style={{ border: `1px solid ${T.kenar}` }}>
          <p className="text-[15px] font-bold" style={{ color: T.metin }}>Listeye ekle</p>
          <Field label="Ad soyad"><input className={`${inputCls} h-10 text-[14px]`} style={inputStyle()} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Cep telefonu"><input className={`${inputCls} h-10 text-[14px]`} style={inputStyle()} inputMode="tel" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kişi"><select className={`${inputCls} h-10 text-[14px]`} style={inputStyle()} value={f.party} onChange={e => setF({ ...f, party: Number(e.target.value) })}>{Array.from({ length: 8 }, (_, i) => i + 1).map(n => <option key={n}>{n}</option>)}</select></Field>
            <Field label="Bekleme (dk)"><select className={`${inputCls} h-10 text-[14px]`} style={inputStyle()} value={f.quoted} onChange={e => setF({ ...f, quoted: Number(e.target.value) })}>{[10, 20, 30, 45, 60].map(n => <option key={n}>{n}</option>)}</select></Field>
          </div>
          {err && <p role="alert" className="text-[12px]" style={{ color: T.hata }}>{err}</p>}
          <Btn type="submit" variant="primary">Listeye ekle</Btn>
        </form>
      </div>
    </div>
  );
}

/* ── misafirler (CRM) ── */

const TAGS = ['VIP', 'Alerji', 'Bebek sandalyesi', 'Vejetaryen'];
function Guests({ state, setState, onOpen }: { state: RState; setState: SetState; onOpen: (r: Reservation) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const list = state.guests.filter(g => !g.phone.startsWith('walkin-') && (!q || `${g.first} ${g.last} ${g.phone}`.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR'))));
  const g = sel ? state.guests.find(x => x.id === sel) : null;
  const setGuest = (id: string, patch: Partial<(typeof state.guests)[number]>) => setState(s => ({ ...s, guests: s.guests.map(x => (x.id === id ? { ...x, ...patch } : x)) }));
  if (g) {
    const st = guestStats(state, g.id);
    const history = state.reservations.filter(r => r.guestId === g.id).sort((a, b) => b.date.localeCompare(a.date));
    return (
      <div>
        <button type="button" onClick={() => setSel(null)} className={`inline-flex items-center gap-1.5 text-[14px] font-semibold mb-4 ${focusRing}`} style={{ color: T.bakirKoyu, outlineColor: T.bakir }}><ArrowLeft size={15} /> Misafirler</button>
        <h2 className="text-[22px] font-bold" style={{ color: T.metin }}>{g.first} {g.last}</h2>
        <p className="text-[13px]" style={{ color: T.ikincil }}>{g.phone}{g.email ? `, ${g.email}` : ''}</p>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-px rounded-lg overflow-hidden" style={{ background: T.kenar, border: `1px solid ${T.kenar}` }}>
          {[['Ziyaret', String(st.visits)], ['Son ziyaret', st.last ? fmtDate(st.last) : '—'], ['Gelmedi', String(st.noShows)], ['Toplam harcama', money(st.spend)]].map(([k, v]) => <div key={k} className="bg-white px-4 py-3"><p className="text-[12px]" style={{ color: T.ikincil }}>{k}</p><p className="text-[18px] font-bold tabular-nums" style={{ color: k === 'Gelmedi' && st.noShows ? T.hata : T.metin }}>{v}</p></div>)}
        </div>
        <div className="mt-5 grid lg:grid-cols-2 gap-5">
          <div className="space-y-3">
            <p className="text-[14px] font-bold" style={{ color: T.metin }}>Etiketler</p>
            <div className="flex flex-wrap gap-2">{TAGS.map(t => { const on = g.tags.includes(t); return (
              <button key={t} type="button" aria-pressed={on} onClick={() => setGuest(g.id, { tags: on ? g.tags.filter(x => x !== t) : [...g.tags, t] })} className={`h-9 px-3.5 rounded-full text-[13px] font-semibold ${focusRing}`}
                style={{ outlineColor: T.bakir, border: `1px solid ${on ? T.bakir : T.kenar}`, background: on ? T.bakirSoft : '#fff', color: T.metin }}>{t}</button>
            ); })}</div>
            <Field label="Misafir notu" hint="Rezervasyon detayında ve gelişte personel bu notu görür.">
              <textarea rows={3} className={`${inputCls} h-auto py-2.5 resize-none`} style={inputStyle()} value={g.note ?? ''} onChange={e => setGuest(g.id, { note: e.target.value })} placeholder="Örneğin pencere kenarını sever, şarap tercihi kırmızı." />
            </Field>
          </div>
          <div>
            <p className="text-[14px] font-bold mb-2" style={{ color: T.metin }}>Rezervasyon geçmişi</p>
            <ul className="rounded-lg" style={{ border: `1px solid ${T.kenar}` }}>{history.map((r, i) => (
              <li key={r.id} style={{ borderTop: i ? `1px solid ${T.kenarSoft}` : 'none' }}>
                <button type="button" onClick={() => onOpen(r)} className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-[#F6F5F2] ${focusRing}`} style={{ outlineColor: T.bakir }}>
                  <span className="text-[13px]" style={{ color: T.metin }}>{fmtDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' })}, {fmtTime(r.time)}, {r.party} kişi{r.bill ? `, ${money(r.bill)}` : ''}</span>
                  <Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status]}</Badge>
                </button>
              </li>
            ))}</ul>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <H>Misafirler</H>
      <label className="relative block max-w-xs mb-4"><span className="sr-only">Misafir ara</span><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: T.soluk }} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Ad ya da telefon" className={`${inputCls} h-10 pl-9 text-[14px]`} style={inputStyle()} /></label>
      <div className="overflow-x-auto rounded-lg" style={{ border: `1px solid ${T.kenar}` }}>
        <table className="w-full min-w-[720px] text-[13.5px]">
          <thead><tr style={{ background: T.panel, color: T.ikincil }}>{['Misafir', 'Telefon', 'Ziyaret', 'Son ziyaret', 'Gelmedi', 'Harcama', 'Etiketler'].map(h => <th key={h} scope="col" className="px-3.5 py-2.5 text-left text-[12px] font-semibold">{h}</th>)}</tr></thead>
          <tbody>{list.map(x => { const st = guestStats(state, x.id); return (
            <tr key={x.id} onClick={() => setSel(x.id)} className="cursor-pointer hover:bg-[#F6F5F2]" style={{ borderTop: `1px solid ${T.kenarSoft}` }}>
              <td className="px-3.5 py-2.5"><button type="button" onClick={e => { e.stopPropagation(); setSel(x.id); }} className={`font-semibold ${focusRing}`} style={{ color: T.metin, outlineColor: T.bakir }}>{x.first} {x.last}</button></td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.ikincil }}>{x.phone}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{st.visits}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.ikincil }}>{st.last ? fmtDate(st.last) : '—'}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: st.noShows ? T.hata : T.soluk, fontWeight: st.noShows ? 700 : 400 }}>{st.noShows}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{st.spend ? money(st.spend) : '—'}</td>
              <td className="px-3.5 py-2.5"><span className="flex flex-wrap gap-1">{x.tags.map(t => <Badge key={t} tone={t === 'VIP' ? 'accent' : t === 'Alerji' ? 'danger' : 'neutral'}>{t}</Badge>)}</span></td>
            </tr>
          ); })}</tbody>
        </table>
      </div>
    </div>
  );
}

/* ── ödemeler ve mesajlar ── */

function Ledger({ state, onOpen }: { state: RState; onOpen: (r: Reservation) => void }) {
  const rows = [...state.payments].sort((a, b) => b.at - a.at);
  const sum = (k: string) => rows.filter(p => p.kind === k).reduce((a, p) => a + p.amount, 0);
  const KIND: Record<string, [string, Tone]> = { kapora: ['Kapora', 'accent'], iade: ['İade', 'danger'], hesap: ['Hesap', 'success'] };
  return (
    <div>
      <H>Ödemeler</H>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-lg overflow-hidden mb-4" style={{ background: T.kenar, border: `1px solid ${T.kenar}` }}>
        {[['Kapora', sum('kapora'), T.metin], ['İade', sum('iade'), T.hata], ['Hesap tahsilatı', sum('hesap'), T.metin], ['Net', sum('kapora') + sum('hesap') - sum('iade'), T.bakirKoyu]].map(([k, v, c]) => (
          <div key={k as string} className="bg-white px-4 py-3"><p className="text-[12px]" style={{ color: T.ikincil }}>{k}</p><p className="text-[19px] font-bold tabular-nums" style={{ color: c as string }}>{money(v as number)}</p></div>
        ))}
      </div>
      <div className="overflow-x-auto rounded-lg" style={{ border: `1px solid ${T.kenar}` }}>
        <table className="w-full min-w-[760px] text-[13.5px]">
          <thead><tr style={{ background: T.panel, color: T.ikincil }}>{['Tarih', 'Kayıt no', 'Rezervasyon', 'İşlem', 'Yöntem', 'Tutar'].map((h, i) => <th key={h} scope="col" className={`px-3.5 py-2.5 text-[12px] font-semibold ${i === 5 ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
          <tbody>{rows.map(p => { const r = state.reservations.find(x => x.code === p.resCode); return (
            <tr key={p.id} style={{ borderTop: `1px solid ${T.kenarSoft}` }}>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.ikincil }}>{fmtDateTime(p.at)}</td>
              <td className="px-3.5 py-2.5 tabular-nums" style={{ color: T.metin }}>{p.ref}</td>
              <td className="px-3.5 py-2.5">{r ? <button type="button" onClick={() => onOpen(r)} className={`text-left hover:underline underline-offset-2 ${focusRing}`} style={{ color: T.metin, outlineColor: T.bakir }}><span className="font-semibold">{guestName(state, r)}</span> <span style={{ color: T.soluk }}>{r.code}</span></button> : p.resCode}</td>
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

function Outbox({ state }: { state: RState }) {
  const list = [...state.messages].sort((a, b) => b.at - a.at);
  const [sel, setSel] = useState(list[0]?.id ?? null);
  const m = list.find(x => x.id === sel) ?? list[0];
  const KIND = { onay: 'Onay', hatirlatma: 'Hatırlatma', iptal: 'İptal', 'masa-hazir': 'Masa hazır', bekleme: 'Bekleme listesi' } as const;
  return (
    <div>
      <H>Gönderilen mesajlar</H>
      <div className="grid lg:grid-cols-[340px_1fr] gap-4">
        <ul className="rounded-lg overflow-hidden self-start max-h-[560px] overflow-y-auto" style={{ border: `1px solid ${T.kenar}` }}>
          {list.map((x, i) => (
            <li key={x.id} style={{ borderTop: i ? `1px solid ${T.kenarSoft}` : 'none' }}>
              <button type="button" onClick={() => setSel(x.id)} aria-current={m?.id === x.id ? 'true' : undefined} className={`w-full text-left px-4 py-3 ${focusRing}`} style={{ background: m?.id === x.id ? T.bakirSoft : '#fff', outlineColor: T.bakir }}>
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
