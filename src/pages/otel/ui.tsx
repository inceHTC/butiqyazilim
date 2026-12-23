import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { HOTEL, HOTEL_BANK, OPTION_HOURS, optionDeadline, money, fmtDate, diffDays, typeOf, bookingQuote, PLANS, freeCancelUntil, type Booking, type Email, type HotelState, paidFor } from './data';

/* Mavi Koy Otel tasarım tokenları. Ürün arayüzü: tek sans aile, sabit ölçek, vurgu yalnızca eylem ve seçim için. */
export const T = {
  mavi: '#0E6BA8',
  maviKoyu: '#0A5384',
  maviSoft: '#E6F1F8',
  gunes: '#F2B134',
  gunesSoft: '#FDF3DC',
  zemin: '#FFFFFF',
  panel: '#F7F6F2', // ikinci nötr katman (kenar çubuğu, özet)
  kum: '#E6E1D6',
  kumSoft: '#EFECE5',
  metin: '#14212B',
  ikincil: '#56636D',
  soluk: '#8A949B',
  basari: '#1F7A5C',
  basariSoft: '#E3F2EC',
  uyari: '#9A5B00',
  uyariSoft: '#FCF0DA',
  hata: '#B3402E',
  hataSoft: '#FBEAE6',
};

export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2';

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export function Btn({ variant = 'secondary', size = 'md', className = '', style, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg' }) {
  const h = size === 'sm' ? 'h-9 px-3 text-[13px]' : size === 'lg' ? 'h-12 px-6 text-[15px]' : 'h-10 px-4 text-[14px]';
  const v: Record<BtnVariant, React.CSSProperties> = {
    primary: { background: T.mavi, color: '#fff', border: `1px solid ${T.mavi}` },
    secondary: { background: '#fff', color: T.metin, border: `1px solid ${T.kum}` },
    ghost: { background: 'transparent', color: T.mavi, border: '1px solid transparent' },
    danger: { background: '#fff', color: T.hata, border: `1px solid ${T.kum}` },
    success: { background: T.basari, color: '#fff', border: `1px solid ${T.basari}` },
  };
  return (
    <button
      type="button"
      {...rest}
      className={`${h} inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap shrink-0 rounded-lg transition-[background-color,box-shadow,opacity] duration-150 disabled:opacity-45 disabled:cursor-not-allowed enabled:hover:brightness-[.97] ${focusRing} ${className}`}
      style={{ ...v[variant], outlineColor: T.mavi, ...style }}
    >
      {children}
    </button>
  );
}

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const c: Record<Tone, [string, string]> = {
    neutral: [T.kumSoft, T.ikincil], info: [T.maviSoft, T.maviKoyu], success: [T.basariSoft, T.basari],
    warning: [T.uyariSoft, T.uyari], danger: [T.hataSoft, T.hata],
  };
  return <span className="inline-flex items-center h-6 px-2 rounded-md text-[12px] font-semibold whitespace-nowrap" style={{ background: c[tone][0], color: c[tone][1] }}>{children}</span>;
}

export function Field({ label, hint, error, children, optional }: { label: string; hint?: string; error?: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-semibold mb-1.5" style={{ color: T.metin }}>
        {label}{optional && <span className="font-normal" style={{ color: T.soluk }}> (isteğe bağlı)</span>}
      </span>
      {children}
      {(error || hint) && <span role={error ? 'alert' : undefined} className="block text-[12px] mt-1.5" style={{ color: error ? T.hata : T.ikincil }}>{error ?? hint}</span>}
    </label>
  );
}
export const inputCls = `w-full h-11 px-3.5 text-[15px] rounded-lg bg-white ${focusRing}`;
export const inputStyle = (bad?: boolean): React.CSSProperties => ({ border: `1px solid ${bad ? T.hata : T.kum}`, color: T.metin, outlineColor: T.mavi });

/** Oda tipinin manzarasını anlatan küçük çizim. */
export function RoomArt({ scene, className = '' }: { scene: 'bahce' | 'deniz' | 'aile' | 'iskele'; className?: string }) {
  return (
    <svg viewBox="0 0 160 110" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="160" height="110" fill={scene === 'bahce' ? '#EAF3EA' : '#DCEEF8'} />
      <circle cx="122" cy="30" r="13" fill={T.gunes} />
      {scene === 'bahce' && <>
        <rect y="78" width="160" height="32" fill="#A8C79A" />
        <circle cx="40" cy="66" r="20" fill="#5E9A62" /><circle cx="78" cy="72" r="14" fill="#73AE74" /><circle cx="58" cy="60" r="7" fill="#D9558A" /><circle cx="86" cy="64" r="5" fill="#D9558A" />
        <rect x="38" y="80" width="4" height="12" fill="#6B5440" />
      </>}
      {scene === 'deniz' && <>
        <rect y="62" width="160" height="48" fill="#1C7DBA" />
        <path d="M0 74q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0M0 88q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" stroke="#CFE6F5" strokeWidth="1.6" fill="none" />
        <rect y="96" width="160" height="14" fill="#F4EFE6" /><rect x="0" y="92" width="160" height="4" fill={T.kum} />
      </>}
      {scene === 'aile' && <>
        <rect y="70" width="160" height="40" fill="#F1ECE2" />
        <rect x="18" y="74" width="124" height="26" rx="4" fill="#5FB4DE" /><path d="M24 86q8-4 16 0t16 0 16 0 16 0 16 0 16 0 16 0" stroke="#E2F2FA" strokeWidth="1.5" fill="none" />
        <rect x="26" y="40" width="8" height="34" fill="#C9B79C" /><circle cx="30" cy="38" r="12" fill="#6FA36F" />
      </>}
      {scene === 'iskele' && <>
        <rect y="58" width="160" height="52" fill="#1C7DBA" />
        <path d="M0 70q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" stroke="#CFE6F5" strokeWidth="1.6" fill="none" />
        <rect x="40" y="62" width="90" height="8" fill="#B58A5C" />
        {[46, 66, 86, 106, 124].map(x => <rect key={x} x={x} y="70" width="4" height="28" fill="#8B6640" />)}
      </>}
    </svg>
  );
}

/** Misafire giden e-postanın gelen kutusundaki görünümü. */
export function EmailPreview({ email, state }: { email: Email; state: HotelState }) {
  const b = state.bookings.find(x => x.code === email.bookingCode);
  if (!b) return null;
  const t = typeOf(b.typeId);
  const q = bookingQuote(b);
  const paid = paidFor(state, b.code);
  const nights = diffDays(b.checkIn, b.checkOut);
  const refund = state.payments.filter(p => p.bookingCode === b.code && p.kind === 'iade').reduce((s, p) => s + p.amount, 0);
  const Row = ({ k, v }: { k: string; v: string }) => (
    <tr><td className="py-1.5 pr-4 align-top" style={{ color: T.ikincil }}>{k}</td><td className="py-1.5 font-semibold" style={{ color: T.metin }}>{v}</td></tr>
  );
  return (
    <article className="rounded-xl overflow-hidden" style={{ border: `1px solid ${T.kum}`, background: '#fff' }} aria-label="E-posta önizlemesi">
      <div className="px-5 py-3 text-[12px] space-y-0.5" style={{ background: T.panel, borderBottom: `1px solid ${T.kum}`, color: T.ikincil }}>
        <p><span className="inline-block w-12">Kimden</span> {HOTEL.name} &lt;{HOTEL.email}&gt;</p>
        <p><span className="inline-block w-12">Kime</span> {email.to}</p>
        <p className="font-semibold" style={{ color: T.metin }}><span className="inline-block w-12 font-normal" style={{ color: T.ikincil }}>Konu</span> {email.subject}</p>
      </div>
      <div className="px-5 sm:px-7 py-6 text-[14px] leading-relaxed" style={{ color: T.metin }}>
        <p className="text-[17px] font-bold" style={{ color: T.mavi }}>{HOTEL.name}</p>
        <p className="mt-4">Merhaba {b.guest.first},</p>
        {email.kind === 'onay' && <p className="mt-2">Rezervasyonunuz onaylandı. {fmtDate(b.checkIn, { day: 'numeric', month: 'long' })} günü sizi ağırlamayı dört gözle bekliyoruz.</p>}
        {email.kind === 'odeme-talimati' && <p className="mt-2">Rezervasyon talebiniz alındı ve odanız {OPTION_HOURS} saat sizin için tutuluyor. Ön ödemeyi aşağıdaki hesaba gönderdiğinizde rezervasyonunuz onaylanır.</p>}
        {email.kind === 'hatirlatma' && <p className="mt-2">Girişinize az kaldı. Odanız {HOTEL.checkInTime}’ten itibaren hazır olacak; havalimanından transfer isterseniz bu e-postayı yanıtlamanız yeterli.</p>}
        {email.kind === 'iptal' && <p className="mt-2">Rezervasyonunuz iptal edildi. {refund > 0 ? `${money(refund)} tutarındaki iade, kartınıza 3–7 iş günü içinde yansır.` : 'Fiyat planı gereği iade yapılmamıştır.'}</p>}
        {email.kind === 'cikis' && <p className="mt-2">Bizi tercih ettiğiniz için teşekkür ederiz. Konaklamanızın özetini ve ödeme dökümünü aşağıda bulabilirsiniz.</p>}
        <table className="mt-5 text-[13px]"><tbody>
          <Row k="Rezervasyon kodu" v={b.code} />
          <Row k="Oda" v={t.name} />
          <Row k="Tarihler" v={`${fmtDate(b.checkIn, { day: 'numeric', month: 'long' })} – ${fmtDate(b.checkOut, { day: 'numeric', month: 'long' })}, ${nights} gece`} />
          <Row k="Misafir" v={`${b.adults} yetişkin${b.children ? `, ${b.children} çocuk` : ''}`} />
          <Row k="Fiyat planı" v={PLANS[b.plan].name} />
          <Row k="Toplam" v={money(q.total)} />
          {email.kind === 'odeme-talimati'
            ? <Row k="Gönderilecek ön ödeme" v={money(q.dueNow)} />
            : <Row k={email.kind === 'iptal' ? 'İade edilen' : 'Ödenen'} v={money(email.kind === 'iptal' ? refund : paid)} />}
        </tbody></table>
        {email.kind === 'odeme-talimati' && <div className="mt-5"><IbanCard amount={q.dueNow} code={b.code} deadline={optionDeadline(b)} /></div>}
        {email.kind === 'iptal' && b.cancelReason && <p className="mt-4 text-[13px]" style={{ color: T.ikincil }}>{b.cancelReason}</p>}
        {email.kind === 'onay' && (
          <p className="mt-5 text-[13px] px-3.5 py-3 rounded-lg" style={{ background: T.maviSoft, color: T.maviKoyu }}>
            {b.plan === 'esnek'
              ? `${fmtDate(freeCancelUntil(b), { day: 'numeric', month: 'long' })} gününe kadar ücretsiz iptal edebilirsiniz. Kalan ${money(q.total - paid)} girişte otelde alınır.`
              : 'Bu rezervasyon iade edilemez fiyat planıyla yapılmıştır.'}
          </p>
        )}
        <p className="mt-5 text-[13px]" style={{ color: T.ikincil }}>Giriş {HOTEL.checkInTime}, çıkış {HOTEL.checkOutTime}. Rezervasyonunuzu sitemizdeki “Rezervasyonumu yönet” sayfasından görüntüleyebilirsiniz.</p>
      </div>
    </article>
  );
}

export const statusTone = (s: Booking['status']): Tone => (s === 'konakliyor' ? 'success' : s === 'opsiyon' ? 'warning' : s === 'onayli' ? 'info' : s === 'iptal' || s === 'gelmedi' ? 'danger' : 'neutral');

/** IBAN ile ön ödeme talimatı: alıcı, IBAN ve açıklama (rezervasyon kodu), kopyalama butonlarıyla. */
export function IbanCard({ amount, code, deadline }: { amount: number; code?: string; deadline?: number }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (label: string, value: string) => {
    try { await navigator.clipboard.writeText(label === 'IBAN' ? value.replace(/\s/g, '') : value); setCopied(label); setTimeout(() => setCopied(null), 1800); } catch { /* panoya erişim yoksa yok say */ }
  };
  const Row = ({ label, value, copyable }: { label: string; value: string; copyable?: boolean }) => (
    <div className="flex items-center justify-between gap-3 py-2.5" style={{ borderTop: `1px solid ${T.kum}` }}>
      <div className="min-w-0"><p className="text-[12px]" style={{ color: T.ikincil }}>{label}</p><p className="text-[14px] font-semibold tabular-nums break-all" style={{ color: T.metin }}>{value}</p></div>
      {copyable && <button type="button" onClick={() => copy(label, value)} aria-label={`${label} kopyala`} className={`h-8 px-3 rounded-lg text-[12px] font-semibold shrink-0 ${focusRing}`} style={{ border: `1px solid ${T.kum}`, background: '#fff', color: T.mavi, outlineColor: T.mavi }}>{copied === label ? 'Kopyalandı' : 'Kopyala'}</button>}
    </div>
  );
  const when = deadline ? new Date(deadline).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : null;
  return (
    <div className="rounded-xl px-4 pt-3.5 pb-1" style={{ border: `2px solid ${T.mavi}`, background: T.maviSoft }}>
      <p className="text-[14px] font-semibold pb-2.5" style={{ color: T.metin }}>
        {money(amount)} ön ödemeyi {when ? `${when} saatine kadar` : `${OPTION_HOURS} saat içinde`} aşağıdaki hesaba gönderin
        <span className="block text-[12px] font-normal mt-0.5" style={{ color: T.ikincil }}>Odanız bu süre boyunca sizin için tutulur; ödeme ulaşmazsa opsiyon otomatik iptal edilir.</span>
      </p>
      <Row label="Alıcı" value={HOTEL_BANK.name} />
      <Row label="Banka" value={HOTEL_BANK.bank} />
      <Row label="IBAN" value={HOTEL_BANK.iban} copyable />
      <Row label="Açıklama" value={code ?? 'Rezervasyon kodunuz (onay ekranında verilir)'} copyable={!!code} />
    </div>
  );
}
