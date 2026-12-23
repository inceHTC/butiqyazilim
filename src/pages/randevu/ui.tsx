import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { SALON, SALON_BANK, IBAN_DEADLINE_HOURS, TEST_CARD, fmtDate, fmtTime, money, clientOf, staffOf, svcOf, durationOf, priceOf, depositHeld, type Message, type State, type Status } from './data';

/* Mira Kuaför tasarım tokenları. Ürün arayüzü: tek sans aile; bordo yalnızca eylem ve seçimde. */
export const T = {
  bordo: '#6E2442',
  bordoKoyu: '#561A33',
  pudra: '#E9B8C4',
  pudraSoft: '#FBF1F4',
  zemin: '#FFFFFF',
  panel: '#F8F4F5',
  kenar: '#EADFE2',
  kenarSoft: '#F3ECEE',
  metin: '#2A1A20',
  ikincil: '#6B5A60',
  soluk: '#9A8A90',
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

type V = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'soft';
export function Btn({ variant = 'secondary', size = 'md', className = '', style, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: V; size?: 'sm' | 'md' | 'lg' }) {
  const h = size === 'sm' ? 'h-9 px-3 text-[13px]' : size === 'lg' ? 'h-12 px-6 text-[15px]' : 'h-10 px-4 text-[14px]';
  const v: Record<V, React.CSSProperties> = {
    primary: { background: T.bordo, color: '#fff', border: `1px solid ${T.bordo}` },
    soft: { background: T.pudraSoft, color: T.bordo, border: `1px solid ${T.pudra}` },
    secondary: { background: '#fff', color: T.metin, border: `1px solid ${T.kenar}` },
    ghost: { background: 'transparent', color: T.bordo, border: '1px solid transparent' },
    danger: { background: '#fff', color: T.hata, border: `1px solid ${T.kenar}` },
    success: { background: T.basari, color: '#fff', border: `1px solid ${T.basari}` },
  };
  return (
    <button type="button" {...rest}
      className={`${h} inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap shrink-0 rounded-full transition-[filter,opacity] duration-150 disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:brightness-95 ${focusRing} ${className}`}
      style={{ ...v[variant], outlineColor: T.bordo, ...style }}>{children}</button>
  );
}

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const c: Record<Tone, [string, string]> = {
    neutral: [T.kenarSoft, T.ikincil], info: [T.bilgiSoft, T.bilgi], success: [T.basariSoft, T.basari],
    warning: [T.uyariSoft, T.uyari], danger: [T.hataSoft, T.hata], accent: [T.pudraSoft, T.bordo],
  };
  return <span className="inline-flex items-center h-6 px-2 rounded-md text-[12px] font-semibold whitespace-nowrap" style={{ background: c[tone][0], color: c[tone][1] }}>{children}</span>;
}
export const statusTone = (s: Status): Tone => ({ bekliyor: 'warning', onayli: 'info', geldi: 'accent', islemde: 'success', tamamlandi: 'neutral', gelmedi: 'danger', iptal: 'danger' } as const)[s];

export function Field({ label, hint, error, optional, children }: { label: string; hint?: string; error?: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-semibold mb-1.5" style={{ color: T.metin }}>{label}{optional && <span className="font-normal" style={{ color: T.soluk }}> (isteğe bağlı)</span>}</span>
      {children}
      {(error || hint) && <span role={error ? 'alert' : undefined} className="block text-[12px] mt-1.5" style={{ color: error ? T.hata : T.ikincil }}>{error ?? hint}</span>}
    </label>
  );
}
export const inputCls = `w-full h-11 px-3.5 text-[15px] rounded-xl bg-white ${focusRing}`;
export const inputStyle = (bad?: boolean): React.CSSProperties => ({ border: `1px solid ${bad ? T.hata : T.kenar}`, color: T.metin, outlineColor: T.bordo });

export function TestCardTile() {
  return (
    <div role="radio" aria-checked="true" aria-label="Test kartı seçili: Visa, sonu 4242" className="flex items-center gap-4 p-4 rounded-2xl" style={{ border: `2px solid ${T.bordo}`, background: T.pudraSoft }}>
      <span className="w-12 h-8 rounded-md flex items-center justify-center text-[11px] font-extrabold italic shrink-0" style={{ background: '#1A1F71', color: '#fff' }}>VISA</span>
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-semibold tabular-nums" style={{ color: T.metin }}>•••• •••• •••• 4242</span>
        <span className="block text-[12px]" style={{ color: T.ikincil }}>{TEST_CARD.holder}, son kullanma {TEST_CARD.exp}</span>
      </span>
      <span className="text-[13px] font-semibold shrink-0" style={{ color: T.bordo }}>Test kartı seçili</span>
    </div>
  );
}

/** IBAN ile kapora talimatı: alıcı, IBAN ve açıklamaya yazılacak randevu kodu, kopyalama butonlarıyla. */
export function IbanCard({ amount, code, deadline }: { amount: number; code?: string; deadline?: number }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (label: string, value: string) => {
    try { await navigator.clipboard.writeText(value.replace(/\s/g, label === 'IBAN' ? '' : ' ')); setCopied(label); setTimeout(() => setCopied(null), 1800); } catch { /* panoya erişim yoksa yok say */ }
  };
  const Row = ({ label, value, copyable }: { label: string; value: string; copyable?: boolean }) => (
    <div className="flex items-center justify-between gap-3 py-2.5" style={{ borderTop: `1px solid ${T.kenar}` }}>
      <div className="min-w-0"><p className="text-[12px]" style={{ color: T.ikincil }}>{label}</p><p className="text-[14px] font-semibold tabular-nums break-all" style={{ color: T.metin }}>{value}</p></div>
      {copyable && <button type="button" onClick={() => copy(label, value)} aria-label={`${label} kopyala`} className={`h-8 px-3 rounded-full text-[12px] font-semibold shrink-0 ${focusRing}`} style={{ border: `1px solid ${T.kenar}`, background: '#fff', color: T.bordo, outlineColor: T.bordo }}>{copied === label ? 'Kopyalandı' : 'Kopyala'}</button>}
    </div>
  );
  return (
    <div className="rounded-2xl px-4 pt-3.5 pb-1" style={{ border: `2px solid ${T.bordo}`, background: T.pudraSoft }}>
      <p className="text-[14px] font-semibold pb-2.5" style={{ color: T.metin }}>
        {money(amount)} kaporayı {deadline ? `${new Date(deadline).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} saatine kadar` : `${IBAN_DEADLINE_HOURS} saat içinde`} aşağıdaki hesaba gönderin
        {deadline && <span className="block text-[12px] font-normal mt-0.5" style={{ color: T.ikincil }}>Bu saate kadar ulaşmazsa randevu talebi otomatik iptal edilir.</span>}
      </p>
      <Row label="Alıcı" value={SALON_BANK.name} />
      <Row label="Banka" value={SALON_BANK.bank} />
      <Row label="IBAN" value={SALON_BANK.iban} copyable />
      <Row label="Açıklama" value={code ?? 'Randevu kodunuz (onay ekranında verilir)'} copyable={!!code} />
    </div>
  );
}

/** Uzman avatarı: baş harf ve uzmana özgü renk. */
export function Avatar({ name, color, size = 36 }: { name: string; color: string; size?: number }) {
  return <span className="rounded-full flex items-center justify-center font-bold shrink-0" style={{ width: size, height: size, background: color, color: '#fff', fontSize: size * 0.4 }} aria-hidden="true">{name[0]}</span>;
}

export function MessagePreview({ msg, state }: { msg: Message; state: State }) {
  if (msg.channel === 'SMS') {
    return (
      <div className="rounded-2xl p-4 max-w-sm" style={{ background: T.panel, border: `1px solid ${T.kenar}` }} aria-label="SMS önizlemesi">
        <p className="text-[12px] mb-2" style={{ color: T.soluk }}>SMS, {msg.to}</p>
        <p className="inline-block px-3.5 py-2.5 rounded-2xl rounded-tl-sm text-[14px] leading-relaxed" style={{ background: '#fff', color: T.metin, border: `1px solid ${T.kenar}` }}>{msg.subject}</p>
      </div>
    );
  }
  const a = state.appointments.find(x => x.code === msg.code);
  if (!a) return null;
  const c = clientOf(state, a.clientId);
  const held = depositHeld(state, a.code);
  const refunded = state.payments.filter(p => p.code === a.code && p.kind === 'iade').reduce((t, p) => t + p.amount, 0);
  const Row = ({ k, v }: { k: string; v: string }) => <tr><td className="py-1.5 pr-4 align-top" style={{ color: T.ikincil }}>{k}</td><td className="py-1.5 font-semibold" style={{ color: T.metin }}>{v}</td></tr>;
  return (
    <article className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${T.kenar}`, background: '#fff' }} aria-label="E-posta önizlemesi">
      <div className="px-5 py-3 text-[12px] space-y-0.5" style={{ background: T.panel, borderBottom: `1px solid ${T.kenar}`, color: T.ikincil }}>
        <p><span className="inline-block w-12">Kimden</span> {SALON.name} &lt;{SALON.email}&gt;</p>
        <p><span className="inline-block w-12">Kime</span> {msg.to}</p>
        <p className="font-semibold" style={{ color: T.metin }}><span className="inline-block w-12 font-normal" style={{ color: T.ikincil }}>Konu</span> {msg.subject}</p>
      </div>
      <div className="px-5 sm:px-7 py-6 text-[14px] leading-relaxed" style={{ color: T.metin }}>
        <p className="text-[18px] font-bold" style={{ color: T.bordo }}>{SALON.name}</p>
        <p className="mt-4">Merhaba {c.first},</p>
        {msg.kind === 'onay' && <p className="mt-2">{a.status === 'bekliyor' ? 'Randevu talebiniz alındı; salonumuz onayladığında SMS ile haber vereceğiz.' : 'Randevunuz onaylandı. Sizi görmek için sabırsızlanıyoruz.'}</p>}
        {msg.kind === 'iptal' && <p className="mt-2">Randevunuz iptal edildi. {refunded ? `${money(refunded)} ön ödeme kartınıza 3–7 iş günü içinde iade edilir.` : held ? 'Randevuya 12 saatten az kala iptal edildiği için ön ödeme iade edilmemiştir.' : ''}</p>}
        <table className="mt-5 text-[13px]"><tbody>
          <Row k="Randevu kodu" v={a.code} />
          <Row k="Tarih ve saat" v={`${fmtDate(a.date, { day: 'numeric', month: 'long', weekday: 'long' })}, ${fmtTime(a.start)}`} />
          <Row k="Uzman" v={staffOf(state, a.staffId).name} />
          <Row k="Hizmetler" v={a.serviceIds.map(id => svcOf(state, id).name).join(', ')} />
          <Row k="Süre ve ücret" v={`${durationOf(state, a.serviceIds)} dk, ${money(priceOf(state, a.serviceIds))}`} />
          {a.deposit > 0 && <Row k={a.depositMethod === 'iban' ? 'Kapora' : 'Ön ödeme'} v={msg.kind === 'iptal' ? `${money(refunded)} iade` : held > 0 ? `${money(held)} alındı, ödemeden düşülür` : `${money(a.deposit)} bekleniyor; ${SALON_BANK.iban} IBAN’a, açıklamaya ${a.code} yazarak gönderin`} />}
        </tbody></table>
        {msg.kind === 'onay' && <p className="mt-5 text-[13px] px-3.5 py-3 rounded-xl" style={{ background: T.pudraSoft, color: T.bordo }}>Randevunuzdan 12 saat öncesine kadar ücretsiz değiştirebilir ya da iptal edebilirsiniz. Lütfen 5 dakika önce salonda olun.</p>}
        <p className="mt-5 text-[13px]" style={{ color: T.ikincil }}>{SALON.place}, {SALON.phone}. Randevunuzu sitemizdeki “Randevumu yönet” sayfasından yönetebilirsiniz.</p>
      </div>
    </article>
  );
}
