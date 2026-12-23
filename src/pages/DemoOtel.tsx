import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, RotateCcw } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { HOTEL, seed, loadState, saveState, clearState, todayKey, expireOptions, type HotelState } from './otel/data';
import { T, focusRing } from './otel/ui';
import Engine from './otel/Engine';
import Pms from './otel/Pms';

/* Demo otel sistemi: misafirin kullandığı rezervasyon motoru + otelin kullandığı yönetim paneli (PMS). */
export default function DemoOtel() {
  useSEO({
    title: 'Otel Rezervasyon ve Yönetim Sistemi Demo — Özel Yazılım Örneği',
    description: 'Butik oteller için örnek rezervasyon motoru ve yönetim paneli: müsaitlik araması, fiyat planları, online ön ödeme, onay e-postası, iptal politikası, check-in, check-out ve folyo.',
    path: '/demo/otel',
  });

  const today = useMemo(() => todayKey(), []);
  const [state, setState] = useState<HotelState>(() => loadState() ?? seed(today));
  const [tab, setTab] = useState<'motor' | 'pms'>('motor');
  useEffect(() => { saveState(state); }, [state]);
  // Süresi dolan havale opsiyonlarını açılışta ve sayfa açık kaldıkça yarım dakikada bir iptal et.
  useEffect(() => {
    const run = () => setState(s => expireOptions(s, Date.now()));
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
            Otel rezervasyon ve yönetim sistemi
          </h1>
          <p className="text-secondary text-[15px] leading-relaxed mt-5 max-w-2xl">
            Hayali bir butik otel için çalışan örnek sistem. Misafir olarak müsaitlik arayın, fiyat planı seçip test kartıyla
            ön ödeme yapın; ardından otel panelinde odayı atayıp check-in yapın, folyoya masraf ekleyin, bakiyeyi tahsil edip check-out yapın.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-[12px] text-secondary">
            <Info size={13} style={{ color: 'var(--color-highlight)' }} />
            Demo verileri yalnızca sizin tarayıcınızda saklanır; ödeme test modundadır ve hiçbir yere gönderilmez.
          </p>
        </div>
      </div>

      <section style={{ background: '#EEF1F3' }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-8 md:py-12">
          {/* Ürün arayüzü tek sans aile kullanır; sitenin genel başlık fontu burada uygulanmaz. */}
          <div className="rounded-2xl overflow-hidden bg-white [&_:is(h2,h3,h4)]:font-sans [&_:is(h2,h3,h4)]:tracking-normal" style={{ border: `1px solid ${T.kum}`, boxShadow: '0 12px 32px -18px rgba(20,33,43,.25)' }}>
            <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5" style={{ borderBottom: `1px solid ${T.kum}` }}>
              <div className="flex items-center gap-3">
                <svg width="34" height="34" viewBox="0 0 38 38" aria-hidden="true">
                  <circle cx="19" cy="15" r="8" fill={T.gunes} />
                  <path d="M2 25q4.25-4 8.5 0t8.5 0 8.5 0 8.5 0" stroke={T.mavi} strokeWidth="3" fill="none" strokeLinecap="round" />
                  <path d="M2 32q4.25-4 8.5 0t8.5 0 8.5 0 8.5 0" stroke={T.mavi} strokeWidth="3" fill="none" strokeLinecap="round" opacity=".55" />
                </svg>
                <div>
                  <p className="text-[17px] font-bold leading-tight" style={{ color: T.metin }}>{HOTEL.name}</p>
                  <p className="text-[12px]" style={{ color: T.ikincil }}>{HOTEL.place}, 10 oda</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex p-1 rounded-xl" role="tablist" aria-label="Görünüm" style={{ background: T.panel }}>
                  {([['motor', 'Misafir: rezervasyon'], ['pms', 'Otel paneli']] as const).map(([id, label]) => (
                    <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                      className={`h-9 px-3.5 rounded-lg text-[13px] font-semibold ${focusRing}`}
                      style={{ background: tab === id ? T.mavi : 'transparent', color: tab === id ? '#fff' : T.ikincil, outlineColor: T.mavi }}>
                      {label}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={reset} aria-label="Demoyu sıfırla" title="Demoyu sıfırla"
                  className={`w-10 h-10 rounded-lg flex items-center justify-center hover:bg-[#F7F6F2] ${focusRing}`}
                  style={{ border: `1px solid ${T.kum}`, color: T.ikincil, outlineColor: T.mavi }}>
                  <RotateCcw size={15} />
                </button>
              </div>
            </header>
            {tab === 'motor'
              ? <Engine state={state} setState={setState} today={today} onOpenPms={() => setTab('pms')} />
              : <Pms state={state} setState={setState} today={today} />}
          </div>

          <div className="mt-8 grid md:grid-cols-3 gap-x-10 gap-y-6 px-1">
            {[
              ['Oda tipi ve fiziksel oda ayrı', 'Misafir oda tipini satın alır; resepsiyon girişte temiz ve boş bir odayı atar. Aynı gece bir tip, oda sayısından fazla satılamaz.'],
              ['Para hareketleri kayıtlı', 'Ön ödeme, resepsiyon tahsilatı ve iadeler ödeme defterine işlenir; folyo bakiyesi kapanmadan check-out yapılamaz.'],
              ['Gerçek projede', 'Sanal POS (iyzico, PayTR), e-fatura, kanal yöneticisi (Booking.com, Airbnb) ve gerçek e-posta gönderimi bağlanır.'],
            ].map(([t, d]) => (
              <div key={t} className="pt-4" style={{ borderTop: `2px solid ${T.mavi}` }}>
                <p className="text-[16px] font-bold mb-1.5" style={{ color: 'var(--color-light-text)' }}>{t}</p>
                <p className="text-[14px] leading-relaxed" style={{ color: T.ikincil }}>{d}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 sm:p-8" style={{ background: 'var(--color-light-text)', borderRadius: 14 }}>
            <div>
              <p className="text-[18px] font-bold text-primary">Oteliniz ya da pansiyonunuz için benzer bir sistem mi istiyorsunuz?</p>
              <p className="text-[14px] text-secondary mt-1">Oda yapınızı ve çalışma şeklinizi dinleyelim, kapsamı ve teklifi birlikte netleştirelim.</p>
            </div>
            <Link to="/iletisim" className="h-12 px-6 inline-flex items-center text-[14px] font-semibold shrink-0" style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: 2 }}>
              Teklif alın
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
