import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, RotateCcw } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { RESTAURANT, seed, loadState, saveState, clearState, todayKey, type RState } from './restoran/data';
import { T, focusRing } from './restoran/ui';
import Widget from './restoran/Widget';
import Rms from './restoran/Rms';

/* Demo restoran sistemi: misafirin kullandığı rezervasyon ekranı + restoranın kullandığı servis paneli. */
export default function DemoRestoran() {
  useSEO({
    title: 'Restoran Rezervasyon ve Yönetim Sistemi Demo — Özel Yazılım Örneği',
    description: 'Restoranlar için örnek rezervasyon ve servis yönetimi: krokiden masa seçimi, kapora, bekleme listesi, SMS ve e-posta, zaman çizelgesi, misafir profilleri ve hesap kapatma.',
    path: '/demo/restoran',
  });

  const today = useMemo(() => todayKey(), []);
  const [state, setState] = useState<RState>(() => loadState() ?? seed(today));
  const [tab, setTab] = useState<'misafir' | 'panel'>('misafir');
  useEffect(() => { saveState(state); }, [state]);
  const reset = () => { clearState(); setState(seed(today)); };

  return (
    <div className="min-h-screen bg-background">
      {/* Bodoni Moda yalnızca restoranın logosu ve e-posta başlığı için. */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,600&display=swap" precedence="default" />
      <div className="bg-background border-b border-border pt-28 pb-12 px-6">
        <div className="max-w-7xl mx-auto">
          <Link to="/hizmet/ozel-yazilim" className="flex w-fit items-center gap-2 text-[12px] text-secondary hover:text-primary transition-colors mb-8">
            <ArrowLeft size={13} /> Özel Yazılım Geliştirme
          </Link>
          <h1 className="font-bold text-primary leading-[1.02]" style={{ fontSize: 'clamp(2.2rem, 5.5vw, 4.5rem)', letterSpacing: '-0.04em' }}>
            Restoran rezervasyon ve yönetim sistemi
          </h1>
          <p className="text-secondary text-[15px] leading-relaxed mt-5 max-w-2xl">
            Hayali bir restoran için çalışan örnek sistem. Misafir olarak krokiden masanızı seçip ayırtın; ardından restoran panelinde
            akşam servisini yönetin: gelenleri masaya oturtun, kapıdan gelen misafiri ve bekleme listesini yönetin, hesabı kapatıp masayı boşaltın.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-[12px] text-secondary">
            <Info size={13} style={{ color: 'var(--color-highlight)' }} />
            Demo verileri yalnızca sizin tarayıcınızda saklanır; kapora ödemesi test modundadır ve hiçbir yere gönderilmez.
          </p>
        </div>
      </div>

      <section style={{ background: '#EEEDE9' }}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-8 md:py-12">
          <div className="rounded-xl overflow-hidden bg-white [&_:is(h2,h3,h4)]:font-sans [&_:is(h2,h3,h4)]:tracking-normal" style={{ border: `1px solid ${T.kenar}`, boxShadow: '0 12px 32px -18px rgba(0,0,0,.22)' }}>
            <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5" style={{ borderBottom: `1px solid ${T.kenar}` }}>
              <div>
                <p className="text-[22px] leading-none" style={{ fontFamily: "'Bodoni Moda', Didot, Georgia, serif", fontWeight: 600, color: T.komur }}>{RESTAURANT.name}</p>
                <p className="text-[12px] mt-1" style={{ color: T.ikincil }}>{RESTAURANT.place}, salı–pazar 18:00–24:00</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex p-1 rounded-lg" role="tablist" aria-label="Görünüm" style={{ background: T.panel }}>
                  {([['misafir', 'Misafir: rezervasyon'], ['panel', 'Restoran paneli']] as const).map(([id, label]) => (
                    <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                      className={`h-9 px-3.5 rounded-md text-[13px] font-semibold ${focusRing}`}
                      style={{ background: tab === id ? T.komur : 'transparent', color: tab === id ? '#fff' : T.ikincil, outlineColor: T.bakir }}>{label}</button>
                  ))}
                </div>
                <button type="button" onClick={reset} aria-label="Demoyu sıfırla" title="Demoyu sıfırla"
                  className={`w-10 h-10 rounded-md flex items-center justify-center hover:bg-[#F6F5F2] ${focusRing}`}
                  style={{ border: `1px solid ${T.kenar}`, color: T.ikincil, outlineColor: T.bakir }}><RotateCcw size={15} /></button>
              </div>
            </header>
            {tab === 'misafir'
              ? <Widget state={state} setState={setState} today={today} onOpenPanel={() => setTab('panel')} />
              : <Rms state={state} setState={setState} today={today} />}
          </div>

          <div className="mt-8 grid md:grid-cols-3 gap-x-10 gap-y-6 px-1">
            {[
              ['Masa asla iki kez satılmaz', 'Oturma süresi kişi sayısına göre hesaplanır; çakışan saatte aynı masa ikinci kez ayırtılamaz, kapıdan gelen misafir de boş masaya oturtulur.'],
              ['Gelmeme kaybını azaltır', 'Kalabalık gruplarda ve şef tezgâhında kapora alınır; 24 saat kuralıyla iade edilir, gelinmezse tutulur ve hesaptan düşülür.'],
              ['Gerçek projede', 'Sanal POS, toplu SMS sağlayıcısı, adisyon/POS sistemi ve Google ile rezervasyon bağlantısı eklenir.'],
            ].map(([t, d]) => (
              <div key={t} className="pt-4" style={{ borderTop: `2px solid ${T.komur}` }}>
                <p className="text-[16px] font-bold mb-1.5" style={{ color: 'var(--color-light-text)' }}>{t}</p>
                <p className="text-[14px] leading-relaxed" style={{ color: T.ikincil }}>{d}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 sm:p-8" style={{ background: 'var(--color-light-text)', borderRadius: 14 }}>
            <div>
              <p className="text-[18px] font-bold text-primary">Restoranınız ya da kafeniz için benzer bir sistem mi istiyorsunuz?</p>
              <p className="text-[14px] text-secondary mt-1">Salon düzeninizi ve servis akışınızı dinleyelim, kapsamı ve teklifi birlikte netleştirelim.</p>
            </div>
            <Link to="/iletisim" className="h-12 px-6 inline-flex items-center text-[14px] font-semibold shrink-0" style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: 2 }}>Teklif alın</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
