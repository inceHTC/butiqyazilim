import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { RESTAURANT, TABLES, TEST_CARD, fmtDate, fmtTime, money, guestOf, depositHeld, tableOf, type Message, type RState, type RStatus, type Table } from './data';

/* Atelye Sofra tasarım tokenları. Ürün arayüzü: tek sans aile; bakır yalnızca eylem ve seçimde. */
export const T = {
  komur: '#1C1C1C',
  bakir: '#B87333',
  bakirKoyu: '#8F5726',
  bakirSoft: '#F6EADF',
  zemin: '#FFFFFF',
  panel: '#F6F5F2',
  kenar: '#E4E2DD',
  kenarSoft: '#EFEDE8',
  metin: '#1C1C1C',
  ikincil: '#5F5B55',
  soluk: '#8C8780',
  basari: '#2F6B4F',
  basariSoft: '#E5F0EA',
  uyari: '#94600F',
  uyariSoft: '#FBF0DC',
  hata: '#A33A2A',
  hataSoft: '#F9E8E4',
  bilgi: '#2D5A86',
  bilgiSoft: '#E6EEF6',
};
export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2';

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent' | 'success';
export function Btn({ variant = 'secondary', size = 'md', className = '', style, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg' }) {
  const h = size === 'sm' ? 'h-9 px-3 text-[13px]' : size === 'lg' ? 'h-12 px-6 text-[15px]' : 'h-10 px-4 text-[14px]';
  const v: Record<BtnVariant, React.CSSProperties> = {
    primary: { background: T.komur, color: '#fff', border: `1px solid ${T.komur}` },
    accent: { background: T.bakir, color: '#fff', border: `1px solid ${T.bakir}` },
    secondary: { background: '#fff', color: T.metin, border: `1px solid ${T.kenar}` },
    ghost: { background: 'transparent', color: T.bakirKoyu, border: '1px solid transparent' },
    danger: { background: '#fff', color: T.hata, border: `1px solid ${T.kenar}` },
    success: { background: T.basari, color: '#fff', border: `1px solid ${T.basari}` },
  };
  return (
    <button type="button" {...rest}
      className={`${h} inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap shrink-0 rounded-md transition-[filter,opacity] duration-150 disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:brightness-95 ${focusRing} ${className}`}
      style={{ ...v[variant], outlineColor: T.bakir, ...style }}>
      {children}
    </button>
  );
}

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const c: Record<Tone, [string, string]> = {
    neutral: [T.kenarSoft, T.ikincil], info: [T.bilgiSoft, T.bilgi], success: [T.basariSoft, T.basari],
    warning: [T.uyariSoft, T.uyari], danger: [T.hataSoft, T.hata], accent: [T.bakirSoft, T.bakirKoyu],
  };
  return <span className="inline-flex items-center h-6 px-2 rounded text-[12px] font-semibold whitespace-nowrap" style={{ background: c[tone][0], color: c[tone][1] }}>{children}</span>;
}
export const statusTone = (s: RStatus): Tone => ({ onayli: 'info', geldi: 'warning', oturdu: 'success', hesap: 'accent', kalkti: 'neutral', gelmedi: 'danger', iptal: 'danger' } as const)[s];

export function Field({ label, hint, error, optional, children }: { label: string; hint?: string; error?: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-semibold mb-1.5" style={{ color: T.metin }}>{label}{optional && <span className="font-normal" style={{ color: T.soluk }}> (isteğe bağlı)</span>}</span>
      {children}
      {(error || hint) && <span role={error ? 'alert' : undefined} className="block text-[12px] mt-1.5" style={{ color: error ? T.hata : T.ikincil }}>{error ?? hint}</span>}
    </label>
  );
}
export const inputCls = `w-full h-11 px-3.5 text-[15px] rounded-md bg-white ${focusRing}`;
export const inputStyle = (bad?: boolean): React.CSSProperties => ({ border: `1px solid ${bad ? T.hata : T.kenar}`, color: T.metin, outlineColor: T.bakir });

/** Seçili test kartı kutusu (kayıtlı kart kalıbı). */
export function TestCardTile() {
  return (
    <div role="radio" aria-checked="true" aria-label="Test kartı seçili: Visa, sonu 4242" className="flex items-center gap-4 p-4 rounded-lg" style={{ border: `2px solid ${T.bakir}`, background: T.bakirSoft }}>
      <span className="w-12 h-8 rounded flex items-center justify-center text-[11px] font-extrabold italic shrink-0" style={{ background: '#1A1F71', color: '#fff' }}>VISA</span>
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-semibold tabular-nums" style={{ color: T.metin }}>•••• •••• •••• 4242</span>
        <span className="block text-[12px]" style={{ color: T.ikincil }}>{TEST_CARD.holder}, son kullanma {TEST_CARD.exp}</span>
      </span>
      <span className="text-[13px] font-semibold shrink-0" style={{ color: T.bakirKoyu }}>Test kartı seçili</span>
    </div>
  );
}

/* ── salon krokisi ── */

export type TableState = 'secili' | 'uygun' | 'dolu' | 'uymaz';

function chairs(t: Table) {
  const out: { cx: number; cy: number }[] = [];
  const hw = t.w / 2, hh = t.h / 2;
  if (t.shape === 'round') out.push({ cx: t.x, cy: t.y - hh - 12 }, { cx: t.x, cy: t.y + hh + 12 });
  else if (t.shape === 'square') out.push({ cx: t.x, cy: t.y - hh - 12 }, { cx: t.x, cy: t.y + hh + 12 }, { cx: t.x - hw - 12, cy: t.y }, { cx: t.x + hw + 12, cy: t.y });
  else if (t.shape === 'long') [-1, 0, 1].forEach(i => out.push({ cx: t.x + i * 52, cy: t.y - hh - 12 }, { cx: t.x + i * 52, cy: t.y + hh + 12 }));
  else if (t.shape === 'counter') Array.from({ length: t.capacity }, (_, i) => out.push({ cx: t.x - hw + 20 + i * ((t.w - 40) / (t.capacity - 1)), cy: t.y - hh - 14 }));
  return out;
}

export function FloorPlan({ stateOf, labelOf, toneOf, onSelect, caption, interactive = true }: {
  stateOf: (t: Table) => TableState; labelOf?: (t: Table) => string | null; toneOf?: (t: Table) => string | null;
  onSelect: (t: Table) => void; caption: string; interactive?: boolean;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const hovered = TABLES.find(t => t.id === hover);
  return (
    <figure>
      <p className="sm:hidden mb-2 text-[12px]" style={{ color: T.soluk }}>Krokinin tamamını görmek için yana kaydırın.</p>
      <div className="overflow-x-auto rounded-lg" style={{ border: `1px solid ${T.kenar}`, background: '#fff' }}>
        <svg viewBox="0 0 800 500" className="block w-full min-w-[620px]" role="group" aria-label={caption}>
          <rect x="20" y="20" width="760" height="460" fill="none" stroke={T.komur} strokeWidth="3" />
          <line x1="70" y1="20" x2="470" y2="20" stroke="#A9C3CF" strokeWidth="7" />
          <text x="270" y="13" textAnchor="middle" fontSize="11" fill={T.soluk}>Pencereler, Haliç manzarası</text>
          <line x1="40" y1="480" x2="110" y2="480" stroke="#fff" strokeWidth="6" />
          <text x="75" y="470" textAnchor="middle" fontSize="11" fill={T.soluk}>Giriş</text>
          <rect x="450" y="440" width="330" height="40" fill={T.kenarSoft} />
          <text x="615" y="465" textAnchor="middle" fontSize="11" fill={T.soluk}>Açık mutfak</text>
          <line x1="440" y1="335" x2="440" y2="480" stroke={T.kenar} strokeWidth="2" strokeDasharray="4 4" />
          {TABLES.map(t => {
            const st = stateOf(t);
            const sel = st === 'secili';
            const custom = toneOf?.(t) ?? null;
            const clickable = interactive && st !== 'uymaz' && (st !== 'dolu' || !!labelOf);
            const fill = sel ? T.bakir : custom ?? (st === 'dolu' ? T.kenarSoft : '#fff');
            const stroke = sel ? T.bakir : st === 'uymaz' ? T.kenar : T.komur;
            const text = sel || (custom && custom !== '#fff') ? '#fff' : st === 'uymaz' ? '#B5B2AB' : T.komur;
            const sub = labelOf ? labelOf(t) : st === 'dolu' ? 'dolu' : st === 'uymaz' ? `${t.minParty}–${t.capacity} kişi` : `${t.capacity} kişi`;
            const hw = t.w / 2, hh = t.h / 2;
            return (
              <g key={t.id} role="button" tabIndex={clickable ? 0 : -1} aria-pressed={sel} aria-disabled={!clickable}
                aria-label={`${t.label}, ${sub ?? 'boş'}, ${t.note}`}
                onClick={() => clickable && onSelect(t)}
                onKeyDown={e => { if (clickable && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelect(t); } }}
                onMouseEnter={() => setHover(t.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(t.id)} onBlur={() => setHover(null)}
                style={{ cursor: clickable ? 'pointer' : 'default', outline: 'none' }} className="group">
                {chairs(t).map((c, i) => <circle key={i} cx={c.cx} cy={c.cy} r="8" fill={sel ? T.bakirSoft : '#fff'} stroke={stroke} strokeWidth="1.5" opacity={st === 'uymaz' ? 0.5 : 1} />)}
                {t.shape === 'round' ? <circle cx={t.x} cy={t.y} r={hw} fill={fill} stroke={stroke} strokeWidth="2" />
                  : t.shape === 'booth' ? <>
                    <path d={`M${t.x - hw} ${t.y + hh} V${t.y - hh + 14} q0 -14 14 -14 H${t.x + hw - 14} q14 0 14 14 V${t.y + hh}`} fill="none" stroke={stroke} strokeWidth="10" strokeOpacity=".25" />
                    <rect x={t.x - hw + 22} y={t.y - hh + 18} width={t.w - 44} height={t.h - 30} rx="4" fill={fill} stroke={stroke} strokeWidth="2" />
                  </>
                  : <rect x={t.x - hw} y={t.y - hh} width={t.w} height={t.h} rx={t.shape === 'counter' ? 2 : 4} fill={fill} stroke={stroke} strokeWidth="2" />}
                <text x={t.x} y={t.y - (sub ? 2 : -4)} textAnchor="middle" fontSize={t.shape === 'counter' ? 13 : 14} fontWeight="700" fill={text}>{t.label}</text>
                {sub && <text x={t.x} y={t.y + 14} textAnchor="middle" fontSize="10.5" fill={text === '#fff' ? '#fff' : T.soluk}>{sub.length > 18 ? sub.slice(0, 17) + '…' : sub}</text>}
                <rect x={t.x - hw - 22} y={t.y - hh - 24} width={t.w + 44} height={t.h + 48} fill="none" stroke={T.bakir} strokeWidth="2" rx="6" className="opacity-0 group-focus-visible:opacity-100" />
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-2 min-h-[20px] text-[12px]" style={{ color: T.soluk }} aria-live="polite">
        {hovered ? <><span className="font-semibold" style={{ color: T.metin }}>{hovered.label}</span>: {hovered.note}, {hovered.minParty > 1 ? `${hovered.minParty}–` : ''}{hovered.capacity} kişi.</> : caption}
      </figcaption>
    </figure>
  );
}

/* ── mesaj önizlemesi (e-posta ve SMS) ── */

export function MessagePreview({ msg, state }: { msg: Message; state: RState }) {
  const r = msg.resCode ? state.reservations.find(x => x.code === msg.resCode) : undefined;
  if (msg.channel === 'SMS') {
    return (
      <div className="rounded-2xl p-4 max-w-sm" style={{ background: T.panel, border: `1px solid ${T.kenar}` }} aria-label="SMS önizlemesi">
        <p className="text-[12px] mb-2" style={{ color: T.soluk }}>SMS, {msg.to}</p>
        <p className="inline-block px-3.5 py-2.5 rounded-2xl rounded-tl-sm text-[14px] leading-relaxed" style={{ background: '#fff', color: T.metin, border: `1px solid ${T.kenar}` }}>{msg.subject}</p>
      </div>
    );
  }
  if (!r) return null;
  const g = guestOf(state, r.guestId);
  const t = tableOf(r.tableId);
  const held = depositHeld(state, r.code);
  const refunded = state.payments.filter(p => p.resCode === r.code && p.kind === 'iade').reduce((a, p) => a + p.amount, 0);
  const Row = ({ k, v }: { k: string; v: string }) => <tr><td className="py-1.5 pr-4 align-top" style={{ color: T.ikincil }}>{k}</td><td className="py-1.5 font-semibold" style={{ color: T.metin }}>{v}</td></tr>;
  return (
    <article className="rounded-lg overflow-hidden" style={{ border: `1px solid ${T.kenar}`, background: '#fff' }} aria-label="E-posta önizlemesi">
      <div className="px-5 py-3 text-[12px] space-y-0.5" style={{ background: T.panel, borderBottom: `1px solid ${T.kenar}`, color: T.ikincil }}>
        <p><span className="inline-block w-12">Kimden</span> {RESTAURANT.name} &lt;{RESTAURANT.email}&gt;</p>
        <p><span className="inline-block w-12">Kime</span> {msg.to}</p>
        <p className="font-semibold" style={{ color: T.metin }}><span className="inline-block w-12 font-normal" style={{ color: T.ikincil }}>Konu</span> {msg.subject}</p>
      </div>
      <div className="px-5 sm:px-7 py-6 text-[14px] leading-relaxed" style={{ color: T.metin }}>
        <p className="text-[19px]" style={{ fontFamily: "'Bodoni Moda', Georgia, serif", fontWeight: 600 }}>{RESTAURANT.name}</p>
        <p className="mt-4">Merhaba {g.first},</p>
        {msg.kind === 'onay' && <p className="mt-2">Rezervasyonunuz onaylandı. Sizi {fmtDate(r.date, { day: 'numeric', month: 'long', weekday: 'long' })} akşamı ağırlamayı dört gözle bekliyoruz.</p>}
        {msg.kind === 'iptal' && <p className="mt-2">Rezervasyonunuz iptal edildi. {refunded ? `${money(refunded)} kapora kartınıza 3–7 iş günü içinde iade edilir.` : held ? 'Rezervasyona 24 saatten az kala iptal edildiği için kapora iade edilmemiştir.' : ''}</p>}
        <table className="mt-5 text-[13px]"><tbody>
          <Row k="Rezervasyon kodu" v={r.code} />
          <Row k="Tarih ve saat" v={`${fmtDate(r.date, { day: 'numeric', month: 'long' })}, ${fmtTime(r.time)}`} />
          <Row k="Kişi" v={`${r.party} kişi`} />
          {t && <Row k="Masa" v={`${t.label}, ${t.area.toLocaleLowerCase('tr-TR')}`} />}
          {r.deposit > 0 && <Row k="Kapora" v={msg.kind === 'iptal' ? `${money(refunded)} iade` : `${money(r.deposit)} alındı, hesaptan düşülür`} />}
          {r.occasion && <Row k="Özel gün" v={r.occasion} />}
        </tbody></table>
        {msg.kind === 'onay' && <p className="mt-5 text-[13px] px-3.5 py-3 rounded" style={{ background: T.bakirSoft, color: T.bakirKoyu }}>Masanızı 15 dakika tutuyoruz. {r.deposit ? '24 saat öncesine kadar yapılan iptallerde kapora iade edilir.' : 'Planınız değişirse lütfen rezervasyonunuzu iptal edin; masayı başka misafirlerimize açabilelim.'}</p>}
        <p className="mt-5 text-[13px]" style={{ color: T.ikincil }}>{RESTAURANT.place}, {RESTAURANT.phone}. Rezervasyonunuzu sitemizdeki “Rezervasyonumu yönet” sayfasından yönetebilirsiniz.</p>
      </div>
    </article>
  );
}
