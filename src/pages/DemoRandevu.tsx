import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, RotateCcw } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { SALON, seed, loadState, saveState, clearState, todayKey, expireTransfers, type State } from './randevu/data';
import { T, focusRing } from './randevu/ui';
import Booking from './randevu/Booking';
import Salon from './randevu/Salon';

/* Demo randevu sistemi: müşterinin kullandığı online randevu ekranı + salonun kullandığı yönetim paneli. */
export default function DemoRandevu() {
  useSEO({
    title: 'Online Randevu Sistemi Demo — Kuaför ve Güzellik Salonu',
    description: 'Kuaför ve güzellik salonları için örnek online randevu sistemi: çoklu hizmet, uzman ve çalışma saatleri, ön ödeme, SMS onayı, saat değiştirme, salon takvimi, müşteri kartı ve kasa.',
    path: '/demo/randevu',
  });

  const today = useMemo(() => todayKey(), []);
  const [state, setState] = useState<State>(() => loadState() ?? seed(today));
  const [tab, setTab] = useState<'musteri' | 'salon'>('musteri');
  useEffect(() => { saveState(state); }, [state]);
  // Süresi dolan IBAN kaporalı talepleri açılışta ve sayfa açık kaldıkça yarım dakikada bir iptal et.
  useEffect(() => {
    const run = () => setState(s => expireTransfers(s, Date.now()));
    run();
    const t = setInterval(run, 30_000);
    return () => clearInterval(t);
  }, []);
  const reset = () => { clearState(); setState(seed(today)); };

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-background border-b border-border pt-28 pb-12 px-6">
        <div className="max-w-7xl mx-auto">
          <Link to="/hizmet/ozel-yazilim" className="flex w-fit items-center gap-2 text-[12px] text-secondary hover:text-primary transition-colors mb-8">
            <ArrowLeft size={13} /> Özel Yazılım Geliştirme
          </Link>
          <h1 className="font-bold text-primary leading-[1.02]" style={{ fontSize: 'clamp(2.2rem, 5.5vw, 4.5rem)', letterSpacing: '-0.04em' }}>
            Online randevu ve salon yönetim sistemi
          </h1>
          <p className="text-secondary text-[15px] leading-relaxed mt-5 max-w-2xl">
            Hayali bir kuaför salonu için çalışan örnek sistem. Müşteri olarak hizmetlerinizi seçip uzmanınızdan randevu alın; ardından
            salon panelinde randevuyu onaylayın, müşteriyi karşılayın, ödemeyi alın ve personelin çalışma saatlerini düzenleyin.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-[12px] text-secondary">
            <Info size={13} style={{ color: 'var(--color-highlight)' }} />
            Demo verileri yalnızca sizin tarayıcınızda saklanır; ön ödeme test modundadır ve hiçbir yere gönderilmez.
          </p>
        </div>
      </div>

      <section style={{ background: '#F2ECEE' }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-8 md:py-12">
          <div className="rounded-3xl overflow-hidden bg-white [&_:is(h2,h3,h4)]:font-sans [&_:is(h2,h3,h4)]:tracking-normal" style={{ border: `1px solid ${T.kenar}`, boxShadow: '0 12px 32px -18px rgba(110,36,66,.28)' }}>
            <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5" style={{ borderBottom: `1px solid ${T.kenar}` }}>
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full flex items-center justify-center text-[17px] font-bold" style={{ background: T.bordo, color: T.pudra }} aria-hidden="true">M</span>
                <div>
                  <p className="text-[17px] font-bold leading-tight" style={{ color: T.metin }}>{SALON.name}</p>
                  <p className="text-[12px]" style={{ color: T.ikincil }}>{SALON.place}, salı–pazar</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex p-1 rounded-full" role="tablist" aria-label="Görünüm" style={{ background: T.panel }}>
                  {([['musteri', 'Müşteri: randevu al'], ['salon', 'Salon paneli']] as const).map(([id, label]) => (
                    <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                      className={`h-9 px-4 rounded-full text-[13px] font-semibold ${focusRing}`}
                      style={{ background: tab === id ? T.bordo : 'transparent', color: tab === id ? '#fff' : T.ikincil, outlineColor: T.bordo }}>{label}</button>
                  ))}
                </div>
                <button type="button" onClick={reset} aria-label="Demoyu sıfırla" title="Demoyu sıfırla"
                  className={`w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#F8F4F5] ${focusRing}`}
                  style={{ border: `1px solid ${T.kenar}`, color: T.ikincil, outlineColor: T.bordo }}><RotateCcw size={15} /></button>
              </div>
            </header>
            {tab === 'musteri'
              ? <Booking state={state} setState={setState} today={today} onOpenPanel={() => setTab('salon')} />
              : <Salon state={state} setState={setState} today={today} />}
          </div>

          <div className="mt-8 grid md:grid-cols-3 gap-x-10 gap-y-6 px-1">
            {[
              ['Gerçek çalışma saatleri', 'Her uzmanın kendi günleri, saatleri ve molası var; randevular arasında hazırlık payı bırakılır. Müşteri yalnızca gerçekten boş saatleri görür.'],
              ['Gelmeme kaybını azaltır', 'Uzun işlemlerde ön ödeme alınır; 12 saat kuralıyla iade edilir, müşteri kartına gelmeme geçmişi işlenir. SMS hatırlatma unutmayı azaltır.'],
              ['Gerçek projede', 'Toplu SMS sağlayıcısı, sanal POS, Google ve Instagram’dan randevu, otomatik hatırlatma ve prim hesabı eklenir.'],
            ].map(([t, d]) => (
              <div key={t} className="pt-4" style={{ borderTop: `2px solid ${T.bordo}` }}>
                <p className="text-[16px] font-bold mb-1.5" style={{ color: 'var(--color-light-text)' }}>{t}</p>
                <p className="text-[14px] leading-relaxed" style={{ color: T.ikincil }}>{d}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 sm:p-8" style={{ background: 'var(--color-light-text)', borderRadius: 14 }}>
            <div>
              <p className="text-[18px] font-bold text-primary">Salonunuz, kliniğiniz ya da stüdyonuz için benzer bir sistem mi istiyorsunuz?</p>
              <p className="text-[14px] text-secondary mt-1">Hizmetlerinizi ve çalışma düzeninizi dinleyelim, kapsamı ve teklifi birlikte netleştirelim.</p>
            </div>
            <Link to="/iletisim" className="h-12 px-6 inline-flex items-center text-[14px] font-semibold shrink-0" style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: 2 }}>Teklif alın</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
