import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { PROJECTS as STATIC_PROJECTS, SERVICES } from '../constants';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { ArrowLeft, ArrowUpRight, ExternalLink, X, Maximize2, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import PhoneFrame from '../components/PhoneFrame';
import MobileVideoShowcase from '../components/MobileVideoShowcase';
import { useSEO } from '../hooks/useSEO';

interface Project {
  id?: string;
  title: string;
  description: string;
  serviceId: string;
  image: string;
  images?: string[];
  tags: string[];
  url: string;
}

const SERVICE_INFO: Record<string, {
  eyebrow: string;
  headline: string;
  intro: string;
  suitable: string[];
  features: string[];
  benefits: string[];
  process: string[];
  price: string;
  priceNote: string;
  /** Fiyat kutusunun etiketi; varsayılan "Başlangıç fiyatı". */
  priceLabel?: string;
}> = {
  'e-commerce': {
    eyebrow: 'E-ticaret sitesi kurulumu',
    headline: 'Ürünlerinizi güvenle, kolayca satabileceğiniz mağaza.',
    intro: 'Markanıza özel, mobil uyumlu ve yönetimi kolay bir e-ticaret sitesi. Ürün, stok, ödeme ve sipariş süreçlerini tek sistemde topluyoruz.',
    suitable: ['Ürün satmak isteyen işletmeler', 'Yeni başlayan girişimler', 'Mağazasını dijitale taşıyan markalar', 'Çoklu kategori ve varyant ihtiyacı olan firmalar'],
    features: ['Ürün ve kategori yönetimi', 'Kargo ve ödeme entegrasyonları', 'Stok ve sipariş takibi', 'İndirim ve kampanya sistemi', 'Mobil uyumlu ödeme akışı', 'Teknik SEO ve ürün sayfaları'],
    benefits: ['24 saat satış kanalı', 'Kolay ürün ve stok yönetimi', 'Güvenli ödeme deneyimi', 'Ölçülebilir satış verileri'],
    process: ['İhtiyaç ve ürün analizi', 'Mağaza tasarımı ve geliştirme', 'Ödeme testleri, eğitim ve yayın'],
    price: '30.000 TL',
    priceNote: 'Ürün sayısı, ödeme entegrasyonları ve özel özelliklere göre değişir.',
  },
  corporate: {
    eyebrow: 'Kurumsal web tasarımı',
    headline: 'Kurumsal markanızı güçlü ve güvenilir anlatan site.',
    intro: 'İşinizi, hizmetlerinizi ve marka değerlerinizi dijitalde profesyonel şekilde sunan; marka kimliğine özel ve mobil uyumlu bir kurumsal web sitesi.',
    suitable: ['Şirketler ve markalar', 'Hizmet sağlayıcı firmalar', 'B2B işletmeler', 'Kurumsal yeniden yapılanan şirketler'],
    features: ['Markaya özel UI/UX tasarımı', 'Kurumsal sayfa ve içerik yapısı', 'İletişim ve teklif formları', 'İçerik yönetim sistemi', 'Teknik SEO altyapısı', 'Hız ve güvenlik optimizasyonu'],
    benefits: ['Güven veren kurumsal görünüm', 'Hizmetlerin anlaşılır sunumu', 'Daha fazla teklif ve iletişim', 'Kolay içerik güncelleme'],
    process: ['İhtiyaç ve marka analizi', 'Arayüz tasarımı ve geliştirme', 'İçerik, test, eğitim ve yayın'],
    price: '25.000 TL',
    priceNote: 'Sayfa sayısı, içerik kapsamı ve entegrasyonlara göre değişir.',
  },
  personal: {
    eyebrow: 'Kişisel web sitesi',
    headline: 'Kendinizi ve çalışmanızı etkili biçimde anlatın.',
    intro: 'Portfolyo, özgeçmiş, projeler ve iletişim bilgileriniz için markalaşmaya destek olan sade, özgün ve hızlı bir kişisel web sitesi.',
    suitable: ['Serbest çalışanlar', 'Tasarımcılar ve geliştiriciler', 'Danışmanlar', 'Akademisyenler ve yaratıcı profesyoneller'],
    features: ['Kişisel marka ve renk uyarlaması', 'Proje ve portfolyo alanları', 'Özgeçmiş ve hizmet sayfaları', 'İletişim ve sosyal medya bağlantıları', 'Mobil uyumlu tasarım', 'Temel SEO yapılandırması'],
    benefits: ['Profesyonel dijital kimlik', 'Proje ve deneyimleri tek yerde sunma', 'Kolay paylaşılabilir portfolyo', 'Potansiyel müşteriye ulaşma'],
    process: ['Profil ve hedef analizi', 'Benzersiz tasarım ve içerik yapılandırması', 'Yayın, teslim ve kısa eğitim'],
    price: '10.000 TL',
    priceNote: 'Sayfa, portfolyo ve özel özelliklere göre değişir.',
  },
  'mobile-dev': {
    eyebrow: 'Mobil çözümler',
    headline: 'Mağazanızı cebinize taşıyan mobil çözümler.',
    intro: 'Mevcut e-ticaret siteniz için mobil uygulama yapabilir ya da sıfırdan özel bir e-ticaret uygulaması geliştirebiliriz. Ürün, ödeme, sipariş ve müşteri süreçlerini mobil odaklı ve güvenli biçimde tasarlıyoruz.',
    suitable: ['E-ticaret mağazaları', 'Mobil satış kanalı isteyen markalar', 'Sıfırdan uygulamalı mağaza kurmak isteyen girişimler', 'Operasyonlarını mobilden yönetmek isteyen firmalar'],
    features: ['Android ve iOS desteği', 'Ana sayfa', 'Ürün listeleme', 'Ürün detay sayfası', 'Kategori sayfaları', 'Sepet', 'Temel API entegrasyonu', 'Mevcut veya sıfırdan e-ticaret uygulaması', 'Mobil test, mağaza yayımlama ve destek'],
    benefits: ['Cebinden kolay satış deneyimi', 'Markaya özel mobil mağaza', 'Mevcut stok ve siparişlerle senkron çalışma', 'Genişletilebilir ve ölçeklenebilir altyapı'],
    process: ['İhtiyaç, platform ve mevcut sistem analizi', 'Mobil tasarım, geliştirme ve entegrasyon', 'Cihaz testleri, mağaza yayımlama ve destek'],
    price: '50.000 TL',
    priceNote: 'Platform, ekran, entegrasyon ve özel fonksiyonlara göre değişir.',
  },
  'ozel-yazilim': {
    eyebrow: 'Özel yazılım geliştirme',
    headline: 'İşinizin nasıl yürüdüğüne göre yazılan yazılım.',
    intro: 'Excel tabloları, defterler ve mesajlaşmalarla yürüyen işlerinizi tek bir sistemde topluyoruz. Randevu ve rezervasyon sistemlerinden yönetim panellerine, müşteri takibinden sipariş ve teklif yönetimine kadar; tarayıcıdan, telefondan ve bilgisayardan çalışan web tabanlı yazılımlar geliştiriyoruz.',
    suitable: ['Randevuyla çalışan işletmeler (kuaför, klinik, danışmanlık)', 'Rezervasyon alan işletmeler (otel, restoran, kiralama)', 'Müşteri ve satış takibini düzenlemek isteyen firmalar', 'Excel ile yürüyen süreçlerini sisteme taşımak isteyenler'],
    features: ['Randevu ve rezervasyon sistemi', 'Yönetim paneli ve raporlar', 'Müşteri takip (CRM) araçları', 'Sipariş, stok ve teklif takibi', 'Kullanıcı rolleri ve güvenli giriş', 'E-posta ve bildirim entegrasyonları'],
    benefits: ['Dağınık işler tek sistemde', 'Daha az manuel iş ve hata', 'Her yerden erişim', 'İşiniz büyüdükçe genişleyen yapı'],
    process: ['İş süreçlerinizin analizi ve kapsamın netleştirilmesi', 'Arayüz tasarımı, geliştirme ve ara demolar', 'Test, eğitim, yayın ve destek'],
    price: 'Projeye özel',
    priceLabel: 'Fiyatlandırma',
    priceNote: 'İhtiyaçlarınızı dinledikten sonra kapsamı ve süreyi netleştirip size özel teklif hazırlıyoruz.',
  },
};

function PhoneMockup({ src, onZoom, onPrev, onNext, hasMultiple }: {
  src: string; onZoom: () => void; onPrev: () => void; onNext: () => void; hasMultiple: boolean;
}) {
  const serviceId = '';
  return (
    <div className="relative flex items-center justify-center select-none" style={{ padding: '0 48px' }}>
      {hasMultiple && (
        <button
          onClick={onPrev}
          className="absolute left-0 z-10 w-9 h-9 flex items-center justify-center border transition-all hover:opacity-60"
          style={{ borderColor: 'var(--color-light-border)', color: 'var(--color-light-secondary)', borderRadius: '2px' }}
        >
          <ChevronLeft size={16} />
        </button>
      )}

      <div onClick={onZoom} style={{ cursor: 'zoom-in' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={src}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <PhoneFrame src={src} alt="Ekran görüntüsü" width={248} />
          </motion.div>
        </AnimatePresence>
      </div>

      {(() => {
        const info = SERVICE_INFO[serviceId || ''];
        if (!info) return null;
        return (
          <section style={{ backgroundColor: 'var(--color-light)' }}>
            <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-70px' }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="grid lg:grid-cols-[0.7fr_1.3fr] gap-10 lg:gap-16"
              >
                <div>
                  <div className="section-label-light mb-6">{info.eyebrow}</div>
                  <h2
                    className="font-bold leading-[1.02]"
                    style={{
                      fontFamily: 'var(--font-display)',
                      color: 'var(--color-light-text)',
                      fontSize: 'clamp(2rem, 4vw, 3.5rem)',
                      letterSpacing: '-0.045em',
                    }}
                  >
                    {info.headline}
                  </h2>
                </div>
                <div>
                  <p className="text-[16px] leading-[1.8]" style={{ color: 'var(--color-light-secondary)' }}>
                    {info.intro}
                  </p>
                  <div className="mt-8 grid sm:grid-cols-2 border-t border-l" style={{ borderColor: 'var(--color-light-border)' }}>
                    {info.features.map(feature => (
                      <div
                        key={feature}
                        className="flex items-center gap-2.5 border-b border-r px-4 py-4 text-[13px]"
                        style={{ borderColor: 'var(--color-light-border)', color: 'var(--color-light-text)' }}
                      >
                        <Check size={14} style={{ color: 'var(--color-highlight)' }} strokeWidth={2.4} />
                        {feature}
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              <div className="mt-16 grid md:grid-cols-2 gap-5">
                <motion.article
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="border p-7 sm:p-9"
                  style={{ borderColor: 'var(--color-light-border)', borderRadius: '16px', background: '#fff' }}
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] mb-6" style={{ color: 'var(--color-light-secondary)' }}>Kimler için uygun?</p>
                  <h3 className="font-display text-[24px] font-bold mb-6" style={{ color: 'var(--color-light-text)' }}>Bu hizmet size uygun olabilir.</h3>
                  <ul className="space-y-3">
                    {info.suitable.map(item => (
                      <li key={item} className="flex items-center gap-3 text-[14px]" style={{ color: 'var(--color-light-secondary)' }}>
                        <Check size={15} style={{ color: 'var(--color-highlight)' }} strokeWidth={2.4} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </motion.article>

                <motion.article
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="border p-7 sm:p-9"
                  style={{ borderColor: 'var(--color-light-border)', borderRadius: '16px', background: '#fff' }}
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] mb-6" style={{ color: 'var(--color-light-secondary)' }}>Kazandırdıkları</p>
                  <h3 className="font-display text-[24px] font-bold mb-6" style={{ color: 'var(--color-light-text)' }}>İşinizde neyi değiştirir?</h3>
                  <ul className="space-y-3">
                    {info.benefits.map(item => (
                      <li key={item} className="flex items-center gap-3 text-[14px]" style={{ color: 'var(--color-light-secondary)' }}>
                        <Check size={15} style={{ color: 'var(--color-highlight)' }} strokeWidth={2.4} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </motion.article>
              </div>

              <div className="mt-16 grid lg:grid-cols-[1.25fr_0.75fr] gap-8 items-stretch">
                <div className="border-t border-b" style={{ borderColor: 'var(--color-light-border)' }}>
                  {info.process.map((step, i) => (
                    <div key={step} className="grid grid-cols-[56px_1fr] items-center border-b py-5" style={{ borderColor: 'var(--color-light-border)' }}>
                      <span className="font-mono text-[10px] tracking-[0.16em]" style={{ color: 'var(--color-light-secondary)' }}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-[15px] font-semibold" style={{ color: 'var(--color-light-text)' }}>{step}</h3>
                    </div>
                  ))}
                </div>

                <div className="p-7 sm:p-9" style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: '16px' }}>
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] mb-4 opacity-65">{info.priceLabel ?? 'Başlangıç fiyatı'}</p>
                  <p className="font-condensed text-[44px] font-bold leading-none">{info.price}</p>
                  <p className="mt-5 text-[13px] leading-[1.7] opacity-75">{info.priceNote}</p>
                  <Link
                    to="/iletisim"
                    className="mt-7 h-11 px-5 inline-flex items-center justify-between gap-6 text-[12px] font-semibold"
                    style={{ background: 'var(--color-on-highlight)', color: 'var(--color-highlight)', borderRadius: '2px' }}
                  >
                    Teklif alın <ArrowUpRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {hasMultiple && (
        <button
          onClick={onNext}
          className="absolute right-0 z-10 w-9 h-9 flex items-center justify-center border transition-all hover:opacity-60"
          style={{ borderColor: 'var(--color-light-border)', color: 'var(--color-light-secondary)', borderRadius: '2px' }}
        >
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}

function MobileProjectCard({ project, onLightbox }: { project: Project; onLightbox: (img: string) => void }) {
  const allImages = [project.image, ...(project.images || [])].filter(Boolean);
  const [idx, setIdx] = useState(0);

  const prev = () => setIdx(i => (i - 1 + allImages.length) % allImages.length);
  const next = () => setIdx(i => (i + 1) % allImages.length);

  useEffect(() => {
    allImages.forEach(src => { const img = new Image(); img.src = src; });
  }, []);

  return (
    <div>
      <PhoneMockup
        src={allImages[idx]}
        onZoom={() => onLightbox(allImages[idx])}
        onPrev={prev}
        onNext={next}
        hasMultiple={allImages.length > 1}
      />

      {/* Dots + counter */}
      {allImages.length > 1 && (
        <div className="flex flex-col items-center gap-2 mt-5 mb-4">
          <div className="flex items-center gap-1.5">
            {allImages.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                style={{
                  width: i === idx ? 18 : 5,
                  height: 5,
                  borderRadius: '3px',
                  background: i === idx ? 'var(--color-highlight)' : 'var(--color-light-border)',
                  transition: 'all 0.3s ease',
                  flexShrink: 0,
                }}
              />
            ))}
          </div>
          <span className="font-mono text-[10px] tracking-[0.18em]" style={{ color: 'var(--color-light-secondary)' }}>
            {idx + 1} / {allImages.length}
          </span>
        </div>
      )}

      {/* Meta */}
      <div className="flex items-start justify-between gap-4 mt-5">
        <div>
          <h3 className="text-[18px] font-bold mb-1.5" style={{ color: 'var(--color-light-text)' }}>
            {project.title}
          </h3>
          <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>
            {project.description}
          </p>
        </div>
        {project.url && (
          <a
            href={project.url}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.15em] hover:opacity-60 transition-opacity mt-1"
            style={{ color: 'var(--color-highlight)' }}
          >
            <ExternalLink size={11} />
            İncele
          </a>
        )}
      </div>

      {project.tags?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {project.tags.map((tag: string) => (
            <span
              key={tag}
              className="font-mono text-[9px] uppercase tracking-[0.15em] px-2.5 py-1"
              style={{ background: 'var(--color-light-alt)', color: 'var(--color-light-secondary)', borderRadius: '2px' }}
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProjectDetail({ forcedServiceId }: { forcedServiceId?: string } = {}) {
  const { serviceId: routeServiceId } = useParams();
  const serviceId = forcedServiceId || routeServiceId;
  const [dynamicProjects, setDynamicProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const isMobileApp = serviceId === 'mobile-dev';
  const service = SERVICES.find(s => s.id === serviceId);

  useSEO({
    title: service ? service.title : 'Hizmet Detayı',
    description: service
      ? `${service.details} Butiq Yazılım ile profesyonel ${service.title.toLocaleLowerCase('tr-TR')} hizmetleri. Proje kapsamını birlikte belirleyelim.`
      : 'Butiq Yazılım web tasarım ve yazılım geliştirme hizmet detayları.',
    path: `/hizmet/${serviceId}`,
    image: service?.image ? `https://butiqyazilim.com.tr${service.image}` : undefined,
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchProjects = async () => {
      try {
        const q = query(collection(db, 'projects'), where('serviceId', '==', serviceId));
        const snapshot = await getDocs(q);
        const sorted = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() } as Project))
          .sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setDynamicProjects(sorted);
      } catch {
        // fallback
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, [serviceId]);

  const allProjects: Project[] = [
    ...dynamicProjects,
    ...(STATIC_PROJECTS as Project[]).filter(p => p.serviceId === serviceId),
  ];

  if (!service) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-background">
        <h1 className="text-4xl font-bold text-primary mb-4">Hizmet Bulunamadı</h1>
        <Link to="/" className="text-[13px] font-mono" style={{ color: 'var(--color-highlight)' }}>
          Ana Sayfaya Dön →
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">

      {/* Lightbox */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedImage(null)}
            className="fixed inset-0 z-[100] bg-black/96 flex items-center justify-center p-6 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative max-w-md w-full"
            >
              <button
                onClick={() => setSelectedImage(null)}
                className="absolute -top-12 right-0 text-white/60 hover:text-white transition-colors"
              >
                <X size={28} />
              </button>
              {isMobileApp ? (
                <div className="flex justify-center">
                  <PhoneFrame src={selectedImage} alt="Proje görüntüsü" width={320} lazy={false} />
                </div>
              ) : (
                <img
                  src={selectedImage}
                  className="w-full max-h-[85vh] object-contain"
                  alt="Proje görüntüsü"
                  referrerPolicy="no-referrer"
                  style={{ borderRadius: '2px' }}
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page header */}
      <div className="bg-background border-b border-border pt-28 pb-16 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex items-center gap-6 mb-8">
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-[12px] font-mono text-secondary hover:text-primary transition-colors group"
              >
                <ArrowLeft size={13} className="group-hover:-translate-x-0.5 transition-transform" />
                Ana Sayfa
              </Link>
              <span style={{ color: 'var(--color-border)' }}>/</span>
              <Link
                to="/projeler"
                className="inline-flex items-center gap-2 text-[12px] font-mono text-secondary hover:text-primary transition-colors group"
              >
                Tüm Projeler
              </Link>
            </div>
          </motion.div>

          <div className="section-label mb-6">Portfolyo</div>

          <div className="overflow-hidden">
            <motion.h1
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="font-bold text-primary leading-[1.0]"
              style={{ fontSize: 'clamp(2.5rem, 7vw, 6rem)', letterSpacing: '-0.04em' }}
            >
              {service.title}
            </motion.h1>
          </div>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-secondary text-[15px] leading-relaxed mt-6 max-w-xl"
          >
            {service.details}
          </motion.p>
        </div>
      </div>

      {/* Mobil uygulama — öne çıkan proje ekran kaydı */}
      {isMobileApp && <MobileVideoShowcase />}

      {/* Kurumsal web tasarım — bilgilendirme kartları */}
      {serviceId === 'corporate' && (
        <section style={{ backgroundColor: 'var(--color-light)' }}>
          <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
            <div className="grid md:grid-cols-2 gap-5">
              <motion.article
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="border p-7 sm:p-10 md:min-h-[430px]"
                style={{
                  borderColor: 'var(--color-light-border)',
                  borderRadius: '18px',
                  backgroundColor: '#fff',
                }}
              >
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full font-mono text-[11px]"
                  style={{ background: 'var(--color-light-text)', color: 'white' }}
                >
                  01
                </span>
                <h2
                  className="mt-7 font-bold leading-[1.05]"
                  style={{
                    fontFamily: 'var(--font-display)',
                    color: 'var(--color-light-text)',
                    fontSize: 'clamp(1.8rem, 3vw, 2.5rem)',
                    letterSpacing: '-0.04em',
                  }}
                >
                  Kurumsal Web
                  <br />
                  Tasarım Nedir?
                </h2>
                <p
                  className="mt-6 max-w-xl text-[15px] leading-[1.85]"
                  style={{ color: 'var(--color-light-secondary)' }}
                >
                  Kurumsal web tasarım, işletmenin hizmetlerini, değerlerini ve marka kimliğini dijital ortamda
                  profesyonel şekilde sunan stratejik bir çalışma ve geliştirme sürecidir. Güçlü bir kurumsal site;
                  müşterilerle güvene dayalı iletişim kurar, markanızı anlaşılır gösterir ve hedef kitleyle
                  aranızdaki mesafeyi azaltır. Butiq Yazılım olarak tasarımı sektörünüzün ihtiyaçlarına, marka
                  karakterinize ve kullanıcı deneyimine göre planlıyoruz.
                </p>
              </motion.article>

              <motion.article
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="border p-7 sm:p-10 md:min-h-[430px]"
                style={{
                  borderColor: 'var(--color-light-border)',
                  borderRadius: '18px',
                  backgroundColor: '#fff',
                }}
              >
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full font-mono text-[11px]"
                  style={{ background: 'var(--color-light-text)', color: 'white' }}
                >
                  02
                </span>
                <h2
                  className="mt-7 font-bold leading-[1.05]"
                  style={{
                    fontFamily: 'var(--font-display)',
                    color: 'var(--color-light-text)',
                    fontSize: 'clamp(1.8rem, 3vw, 2.5rem)',
                    letterSpacing: '-0.04em',
                  }}
                >
                  Firma Web Sitesi
                  <br />
                  Özellikleri
                </h2>
                <p
                  className="mt-6 max-w-xl text-[15px] leading-[1.85]"
                  style={{ color: 'var(--color-light-secondary)' }}
                >
                  Dijital kimliğinizin ve marka güvenilirliğinizin güçlü görünmesi için web sitenizin profesyonel,
                  hızlı ve kolay kullanılabilir olması gerekir. Marka kimliğine özel tasarım, mobil uyumlu yapı,
                  anlaşılır hizmet sayfaları, güvenli iletişim formu, teknik SEO altyapısı ve yönetilebilir içerik
                  sistemi kurumsal sitenin temel unsurlarındandır.
                </p>
              </motion.article>
            </div>
          </div>
        </section>
      )}

      {(() => {
        const info = SERVICE_INFO[serviceId || ''];
        if (!info) return null;
        return (
          <section style={{ backgroundColor: 'var(--color-light)' }}>
            <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
              <div className="grid lg:grid-cols-[0.7fr_1.3fr] gap-10 lg:gap-16">
                <div>
                  <div className="section-label-light mb-6">{info.eyebrow}</div>
                  <h2
                    className="font-bold leading-[1.02]"
                    style={{ fontFamily: 'var(--font-display)', color: 'var(--color-light-text)', fontSize: 'clamp(2rem,4vw,3.5rem)', letterSpacing: '-0.045em' }}
                  >
                    {info.headline}
                  </h2>
                </div>
                <div>
                  <p className="text-[16px] leading-[1.8]" style={{ color: 'var(--color-light-secondary)' }}>{info.intro}</p>
                  <div className="mt-8 grid sm:grid-cols-2 border-t border-l" style={{ borderColor: 'var(--color-light-border)' }}>
                    {info.features.map(feature => (
                      <div key={feature} className="flex items-center gap-2.5 border-b border-r px-4 py-4 text-[13px]" style={{ borderColor: 'var(--color-light-border)', color: 'var(--color-light-text)' }}>
                        <Check size={14} style={{ color: 'var(--color-highlight)' }} strokeWidth={2.4} />
                        {feature}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-16 grid md:grid-cols-2 gap-5">
                {[
                  { label: 'Kimler için uygun?', title: 'Bu hizmet size uygun olabilir.', items: info.suitable },
                  { label: 'Kazandırdıkları', title: 'İşinizde neyi değiştirir?', items: info.benefits },
                ].map(card => (
                  <article key={card.label} className="border p-7 sm:p-9" style={{ borderColor: 'var(--color-light-border)', borderRadius: '16px', background: '#fff' }}>
                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] mb-6" style={{ color: 'var(--color-light-secondary)' }}>{card.label}</p>
                    <h3 className="font-display text-[24px] font-bold mb-6" style={{ color: 'var(--color-light-text)' }}>{card.title}</h3>
                    <ul className="space-y-3">
                      {card.items.map(item => (
                        <li key={item} className="flex items-center gap-3 text-[14px]" style={{ color: 'var(--color-light-secondary)' }}>
                          <Check size={15} style={{ color: 'var(--color-highlight)' }} strokeWidth={2.4} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>

              <div className="mt-16 grid lg:grid-cols-[1.25fr_0.75fr] gap-8 items-stretch">
                <div className="border-t border-b" style={{ borderColor: 'var(--color-light-border)' }}>
                  {info.process.map((step, i) => (
                    <div key={step} className="grid grid-cols-[56px_1fr] items-center border-b py-5" style={{ borderColor: 'var(--color-light-border)' }}>
                      <span className="font-mono text-[10px] tracking-[0.16em]" style={{ color: 'var(--color-light-secondary)' }}>{String(i + 1).padStart(2, '0')}</span>
                      <h3 className="text-[15px] font-semibold" style={{ color: 'var(--color-light-text)' }}>{step}</h3>
                    </div>
                  ))}
                </div>
                <div className="p-7 sm:p-9" style={{ background: 'var(--color-highlight)', color: 'var(--color-on-highlight)', borderRadius: '16px' }}>
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] mb-4 opacity-65">{info.priceLabel ?? 'Başlangıç fiyatı'}</p>
                  <p className="font-condensed text-[44px] font-bold leading-none">{info.price}</p>
                  <p className="mt-5 text-[13px] leading-[1.7] opacity-75">{info.priceNote}</p>
                  <Link
                    to="/iletisim"
                    className="mt-7 h-11 px-5 inline-flex items-center justify-between gap-6 text-[12px] font-semibold"
                    style={{ background: 'var(--color-on-highlight)', color: 'var(--color-highlight)', borderRadius: '2px' }}
                  >
                    Teklif alın <ArrowUpRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Projects */}
      <div style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-7xl mx-auto px-6 py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="mb-12 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              <div className="section-label-light mb-5">Projelerimiz</div>
              <h2
                className="section-title-light"
                style={{ color: 'var(--color-light-text)' }}
              >
                Örnek projeler
              </h2>
            </div>
            <Link
              to="/projeler"
              className="inline-flex items-center gap-2 text-[12px] font-semibold transition-opacity hover:opacity-60"
              style={{ color: 'var(--color-light-text)' }}
            >
              Tüm projeleri gör <ArrowUpRight size={14} />
            </Link>
          </motion.div>

          {loading ? (
            <p className="text-center py-20 font-mono text-[12px] uppercase tracking-[0.2em]"
              style={{ color: 'var(--color-light-secondary)' }}>
              Yükleniyor...
            </p>
          ) : allProjects.length > 0 ? (

            /* ── Mobil uygulama — telefon mockup grid ── */
            isMobileApp ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12">
                {allProjects.map((project, i) => (
                  <motion.div
                    key={project.id || i}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ delay: i * 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <MobileProjectCard project={project} onLightbox={setSelectedImage} />
                  </motion.div>
                ))}
              </div>
            ) : (

              /* ── Diğer hizmetler — standart grid ── */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {allProjects.map((project, i) => (
                  <motion.div
                    key={project.id || i}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ delay: i * 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="group"
                  >
                    {/* Main image */}
                    <div
                      className="relative aspect-video overflow-hidden mb-5 border"
                      style={{ borderColor: 'var(--color-light-border)', borderRadius: '2px', background: 'var(--color-light-alt)' }}
                    >
                      <img
                        src={project.image}
                        alt={project.title}
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700 cursor-zoom-in"
                        referrerPolicy="no-referrer"
                        onClick={() => setSelectedImage(project.image)}
                      />
                      <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <button
                          onClick={() => setSelectedImage(project.image)}
                          className="w-9 h-9 bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-colors"
                          style={{ borderRadius: '2px' }}
                        >
                          <Maximize2 size={14} style={{ color: 'var(--color-light-text)' }} />
                        </button>
                        {project.url && (
                          <a
                            href={project.url}
                            target="_blank"
                            rel="noreferrer"
                            className="w-9 h-9 bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-colors"
                            style={{ borderRadius: '2px' }}
                            onClick={e => e.stopPropagation()}
                          >
                            <ExternalLink size={14} style={{ color: 'var(--color-light-text)' }} />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Extra images */}
                    {project.images && project.images.length > 0 && (
                      <div className="grid grid-cols-4 gap-2 mb-5">
                        {project.images.map((img: string, idx: number) => (
                          <div
                            key={idx}
                            className="aspect-video overflow-hidden border cursor-zoom-in"
                            style={{ borderColor: 'var(--color-light-border)', borderRadius: '2px' }}
                            onClick={() => setSelectedImage(img)}
                          >
                            <img src={img} className="w-full h-full object-cover hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" alt="" />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Meta */}
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-[18px] font-bold mb-1.5" style={{ color: 'var(--color-light-text)' }}>
                          {project.title}
                        </h3>
                        <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>
                          {project.description}
                        </p>
                      </div>
                      {project.url && (
                        <a
                          href={project.url}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 text-[11px] font-mono uppercase tracking-[0.15em] hover:opacity-60 transition-opacity mt-1"
                          style={{ color: 'var(--color-highlight)' }}
                        >
                          Canlı Site →
                        </a>
                      )}
                    </div>

                    {project.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {project.tags.map((tag: string) => (
                          <span
                            key={tag}
                            className="font-mono text-[9px] uppercase tracking-[0.15em] px-2.5 py-1"
                            style={{ background: 'var(--color-light-alt)', color: 'var(--color-light-secondary)', borderRadius: '2px' }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )
          ) : (
            <div
              className="py-24 text-center border"
              style={{ borderColor: 'var(--color-light-border)', borderRadius: '2px' }}
            >
              <p className="text-[14px] mb-4" style={{ color: 'var(--color-light-secondary)' }}>
                Bu hizmet için henüz proje eklenmemiş.
              </p>
              <Link
                to="/iletisim"
                className="text-[13px] font-semibold hover:opacity-60 transition-opacity"
                style={{ color: 'var(--color-highlight)' }}
              >
                İlk projenizi başlatın →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
