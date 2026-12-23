import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { PROJECTS as STATIC_PROJECTS, SERVICES } from '../constants';
import { db } from '../lib/firestore';
import { collection, query, where, getDocs } from 'firebase/firestore/lite';
import { ArrowLeft, ArrowUpRight, ExternalLink, X, Maximize2, ChevronLeft, ChevronRight, Check, Globe } from 'lucide-react';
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

/* Henüz projesi olmayan bu hizmetlerde "Örnek projeler" bölümü boş mesajla değil, hiç gösterilmez. */
const HIDE_EMPTY_PROJECTS = new Set(['logo-marka-kimligi', 'motion-3d-reklam-filmi']);

// Paylaşım önizlemesi (OG) için JPG: LinkedIn vb. WebP göstermez. Bu görsellerin JPG kopyası public/ altında duruyor.
const OG_JPG = new Set(['/designer.webp', '/hosting.webp', '/kisisel.webp', '/kurumsal1.webp', '/mobile.webp']);
const ogImage = (src: string) => (OG_JPG.has(src) ? src.replace(/\.webp$/, '.jpg') : src);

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
  /** Google'da görünen sayfa başlığı ve açıklaması (aranan ifadelere göre). */
  seoTitle: string;
  seoDescription: string;
  faqs: { q: string; a: string }[];
  /** Hizmeti yürüten ekip üyesi. */
  expert?: { name: string; role: string; photo: string; note: string; website?: string };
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
    seoTitle: 'E-Ticaret Sitesi Yaptırma ve Kurulumu',
    seoDescription: 'E-ticaret sitesi yaptırmak isteyenler için markanıza özel, mobil uyumlu online mağaza: ürün ve stok yönetimi, online ödeme, sipariş takibi. Ücretsiz teklif alın.',
    faqs: [
      { q: 'E-ticaret sitesi yaptırmak ne kadar sürer?', a: 'Standart bir e-ticaret projesi yaklaşık 2 hafta sürer. Ürün sayısı, ödeme ve kargo entegrasyonları ile özel özelliklere göre süre değişebilir; net takvimi kapsamı belirledikten sonra paylaşırız.' },
      { q: 'Ürünleri ve siparişleri kendim yönetebilir miyim?', a: 'Evet. Ürün, kategori, stok ve siparişleri yönetim panelinden kendiniz eklersiniz ve takip edersiniz. Teslimde paneli nasıl kullanacağınızı da gösteriyoruz.' },
      { q: 'Online ödeme alabilir miyim?', a: 'Evet. Sitenize Türkiye\'de yaygın kullanılan sanal POS ve ödeme altyapılarından birini entegre ediyoruz. Ödeme hesabını işletmeniz adına siz açarsınız, kurulum ve testleri biz yaparız.' },
      { q: 'Site telefonda da düzgün çalışır mı?', a: 'Evet. Alışverişlerin büyük kısmı telefondan yapıldığı için mağazayı önce mobil için tasarlıyor, ardından tablet ve bilgisayarda test ediyoruz.' },
    ],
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
    seoTitle: 'Kurumsal Web Sitesi Yaptırma',
    seoDescription: 'Kurumsal web sitesi yaptırmak isteyen firmalar için markanıza özel tasarım, mobil uyum, hız ve teknik SEO. Hizmetlerinizi güven veren bir siteyle anlatın.',
    faqs: [
      { q: 'Kurumsal web sitesi ne kadar sürede hazır olur?', a: 'Standart bir kurumsal site yaklaşık 1 hafta sürer. Sayfa sayısı ve içeriklerin hazır olma durumuna göre süre değişebilir; net takvimi işe başlamadan önce paylaşırız.' },
      { q: 'Site içeriğini sonradan kendim güncelleyebilir miyim?', a: 'Evet. İçerik yönetim sistemi sayesinde metin, görsel ve hizmet bilgilerinizi teknik bilgi gerektirmeden güncelleyebilirsiniz.' },
      { q: 'Metinleri ve görselleri kim hazırlıyor?', a: 'Firmanıza ait bilgileri sizden alıyoruz; metinlerin düzenlenmesi ve sayfalara yerleştirilmesinde yardımcı oluyoruz. Görseliniz yoksa uygun lisanslı görseller öneriyoruz.' },
      { q: 'Site Google\'da çıkacak mı?', a: 'Sitenizi Google\'ın doğru okuyabileceği teknik SEO altyapısıyla kuruyoruz: hızlı açılış, doğru sayfa başlıkları, site haritası ve mobil uyum. Sıralama rekabete ve içeriğe göre zamanla oluşur.' },
    ],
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
    seoTitle: 'Kişisel Web Sitesi ve Portfolyo Yaptırma',
    seoDescription: 'Serbest çalışanlar, danışmanlar ve yaratıcı profesyoneller için kişisel web sitesi ve portfolyo: özgün tasarım, mobil uyum, kolay paylaşılabilir tek adres.',
    faqs: [
      { q: 'Kişisel web sitesi kimler için uygun?', a: 'Serbest çalışanlar, tasarımcılar, yazılımcılar, danışmanlar, akademisyenler ve çalışmalarını tek bir adreste göstermek isteyen herkes için uygundur.' },
      { q: 'Portfolyoma sonradan yeni projeler ekleyebilir miyim?', a: 'Evet. Proje ve portfolyo alanlarını yeni çalışmalar ekleyebileceğiniz şekilde kuruyoruz.' },
      { q: 'Kendi alan adımı (isimsoyisim.com) kullanabilir miyim?', a: 'Evet. Siteniz sizin alan adınız üzerinden yayınlanır; alan adının bağlanması ve yayına alma sürecini biz yürütüyoruz.' },
    ],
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
    seoTitle: 'Mobil Uygulama Geliştirme (Android & iOS)',
    seoDescription: 'Mevcut e-ticaret siteniz için Android ve iOS mobil uygulama ya da sıfırdan mobil e-ticaret uygulaması. Tasarım, geliştirme, test ve mağaza yayımlama.',
    faqs: [
      { q: 'Mevcut e-ticaret sitem için uygulama yapılabilir mi?', a: 'Evet. Uygulama, mevcut sitenizin ürün, stok ve sipariş verileriyle çalışacak şekilde entegre edilebilir. Önce mevcut altyapınızı inceleyip uygunluğunu birlikte değerlendiriyoruz.' },
      { q: 'Uygulama hem Android hem iOS\'ta çalışır mı?', a: 'Evet. Uygulamayı iki platform için de geliştiriyor, gerçek cihazlarda test ediyoruz.' },
      { q: 'App Store ve Google Play\'e yükleme işini kim yapıyor?', a: 'Mağaza yayımlama sürecini biz yürütüyoruz. Geliştirici hesaplarının işletmeniz adına açılması gerekir; bu adımda size yol gösteriyoruz.' },
    ],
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
    seoTitle: 'Özel Yazılım ve Randevu Sistemi Geliştirme',
    seoDescription: 'İşletmenize özel web tabanlı yazılım: online randevu ve rezervasyon sistemi, yönetim paneli, müşteri ve sipariş takibi. Canlı demoyu deneyin, teklif alın.',
    faqs: [
      { q: 'Hazır bir program yerine neden özel yazılım?', a: 'Hazır programlar herkese aynı işleyişi sunar; işletmeniz programa uymak zorunda kalır. Özel yazılımda sistem sizin çalışma şeklinize göre kurulur ve yalnızca ihtiyacınız olan özellikleri içerir.' },
      { q: 'Randevu sistemi nasıl çalışıyor?', a: 'Müşterileriniz hizmet, uzman ve uygun saati seçerek randevu alır; siz de yönetim panelinden randevuları onaylar, saat kapatır ve günün doluluğunu görürsünüz. Örnek sistemi bu sayfadaki demo üzerinden canlı deneyebilirsiniz.' },
      { q: 'Yazılımı telefondan da kullanabilir miyim?', a: 'Evet. Geliştirdiğimiz yazılımlar tarayıcıdan çalışır; telefon, tablet ve bilgisayarda ek kurulum gerekmeden kullanılır.' },
      { q: 'Süre ve fiyat nasıl belirleniyor?', a: 'Önce iş süreçlerinizi dinleyip hangi ekranların ve özelliklerin gerektiğini birlikte netleştiriyoruz. Kapsam yazılı olarak belirlendikten sonra süreyi ve fiyatı içeren teklif hazırlıyoruz.' },
    ],
  },
  'logo-marka-kimligi': {
    eyebrow: 'Logo ve marka kimliği',
    headline: 'Her yerde aynı görünen, akılda kalan bir marka.',
    intro: 'Logo tek başına marka değildir; renkleri, yazı karakterleri ve kullanım kurallarıyla birlikte çalışır. Markanızın kime, ne söylediğini birlikte netleştiriyor; logodan kurumsal kimliğe, sosyal medya şablonlarından logo animasyonuna kadar tek bir görsel dil kuruyoruz. Web sitenizi de aynı ekip tasarladığı için kimlik siteye birebir taşınır.',
    suitable: ['Yeni kurulan işletmeler ve girişimler', 'Logosu eskimiş ya da tutarsız kullanılan markalar', 'Yeni ürün veya alt marka çıkaran firmalar', 'Web sitesiyle birlikte kimliğini yenilemek isteyenler'],
    features: ['Logo tasarımı ve alternatif kullanımlar', 'Renk paleti ve tipografi seçimi', 'Kurumsal kimlik (kartvizit, antetli kâğıt, e-posta imzası)', 'Sosyal medya şablonları', 'Logo animasyonu', 'Marka kullanım kılavuzu'],
    benefits: ['Profesyonel ve güven veren ilk izlenim', 'Her mecrada tutarlı görünüm', 'Tasarım işlerinde zaman kazancı', 'Rakiplerden ayrışan bir kimlik'],
    process: ['Marka, hedef kitle ve rakip analizi; moodboard', 'Logo ve kimlik önerileri, birlikte seçim ve revizyon', 'Kılavuz ve tüm teslim dosyalarının hazırlanması'],
    price: 'Projeye özel',
    priceLabel: 'Fiyatlandırma',
    priceNote: 'Yalnızca logo mu, yoksa kurumsal kimlik ve sosyal medya şablonlarıyla birlikte mi istediğinize göre teklif hazırlıyoruz.',
    seoTitle: 'Logo Tasarımı ve Kurumsal Kimlik',
    seoDescription: 'Logo tasarımı, renk paleti, tipografi, kurumsal kimlik, sosyal medya şablonları ve logo animasyonu. Markanız için tutarlı bir görsel dil kuralım; teklif alın.',
    faqs: [
      { q: 'Logo tasarımı süreci nasıl ilerliyor?', a: 'Önce markanızı, hedef kitlenizi ve beğendiğiniz ya da beğenmediğiniz örnekleri konuşuyoruz. Bunu bir moodboard ile netleştirdikten sonra logo önerilerini sunuyor, seçtiğiniz yön üzerinde revizyonlarla ilerliyoruz.' },
      { q: 'Teslimde hangi dosyaları alıyorum?', a: 'Logonun vektörel (SVG, PDF, AI) ve görsel (PNG, JPG) dosyalarını; renkli, tek renk, açık ve koyu zemin versiyonlarıyla teslim ediyoruz. Renk kodları ve yazı karakterleri kullanım kılavuzunda yer alır.' },
      { q: 'Logonun hakları kime ait oluyor?', a: 'Ödeme tamamlandığında seçilen logo ve kimlik çalışmasının kullanım hakları size devredilir. Marka tescil başvurusunu siz ya da bir marka vekili üzerinden yapabilirsiniz.' },
      { q: 'Logoyu web sitesiyle birlikte yaptırabilir miyim?', a: 'Evet. Kimlik ve web sitesi birlikte planlandığında renkler, yazı karakterleri ve görsel dil siteye en baştan doğru yansır; ayrı ayrı yaptırmaya göre süreç de kısalır.' },
    ],
  },
  'motion-3d-reklam-filmi': {
    eyebrow: 'Motion, 3D ve reklam filmi',
    headline: 'Markanız hareket ettiğinde ne söylüyor?',
    intro: 'Kaydırılıp geçilmeyen videolar hazırlıyoruz. Sosyal medya için motion tasarım ve hareketli afişler; ürününüz daha üretilmeden kamerada olan 3D (CGI) ürün filmleri ve e-ticaret görselleri; çekim, 3D ve yapay zekâyı işe göre birleştiren reklam filmleri. Fikirden teslimata kadar sanat yönetimini tek elden yürütüyoruz.',
    suitable: ['Sosyal medyada video ile öne çıkmak isteyen markalar', 'Ürününü lansmandan önce tanıtmak isteyen firmalar', 'E-ticaret için stüdyo çekimine alternatif arayanlar', 'Bir hizmeti ya da uygulamayı kısa filmle anlatmak isteyenler'],
    features: ['Sosyal medya motion videoları ve reels', 'Hareketli afiş ve kinetik tipografi', '3D (CGI) ürün filmi', 'E-ticaret için 3D ürün görselleri', 'Yapay zekâ destekli reklam filmi', 'Tanıtım ve bilgilendirme (explainer) filmi', 'Logo animasyonu', 'Konsept, storyboard ve sanat yönetimi'],
    benefits: ['Kaydırıp geçilmeyen içerik', 'Çekim ve stüdyo maliyeti olmadan ürün görüntüsü', 'Her mecraya uygun formatlar (9:16, 1:1, 16:9)', 'Kampanya boyunca tutarlı görsel dil'],
    process: ['Fikir, konsept ve storyboard', 'Animasyon, 3D ve yapay zekâ üretimi; ara onaylar', 'Ses, renk, son kontrol ve mecraya göre teslim'],
    price: 'Projeye özel',
    priceLabel: 'Fiyatlandırma',
    priceNote: 'Video süresine, 3D modelleme ihtiyacına, adet ve format sayısına göre teklif hazırlıyoruz.',
    seoTitle: 'Motion Tasarım, 3D Ürün Filmi ve Reklam Filmi',
    seoDescription: 'Sosyal medya motion videoları, 3D (CGI) ürün filmi ve e-ticaret ürün görselleri, yapay zekâ destekli reklam filmi ve logo animasyonu. Konseptten teslimata; teklif alın.',
    faqs: [
      { q: '3D (CGI) ürün filmi nedir, ne zaman tercih edilir?', a: 'Ürününüzün bilgisayarda birebir 3D modelini kurup ışık, malzeme ve kamera hareketleriyle film ya da görsel olarak hazırlamaktır. Ürün henüz üretilmediyse, çekimi zor ya da pahalıysa veya gerçekte çekilemeyecek sahneler istiyorsanız tercih edilir.' },
      { q: 'Yapay zekâ ile reklam filmi nasıl hazırlanıyor?', a: 'Konsept ve storyboard yine elle kurgulanır; bazı planlar yapay zekâ araçlarıyla üretilir, ardından animasyon, 3D ve kurgu ile birleştirilip markanıza göre düzenlenir. Her işin yapay zekâ ile yapılması gerekmez; hangi planda çekim, 3D ya da yapay zekâ kullanılacağına iş başında birlikte karar veriyoruz.' },
      { q: 'Videolar hangi formatlarda teslim ediliyor?', a: 'Instagram ve TikTok için dikey (9:16), gönderiler için kare (1:1) ve YouTube ya da web sitesi için yatay (16:9) olarak; ihtiyaç duyulan mecralara göre ayrı ayrı teslim ediyoruz.' },
      { q: 'Ürün fotoğrafım yoksa 3D görsel yapılabilir mi?', a: 'Evet. Ürünün ölçüleri, teknik çizimi ya da farklı açılardan çekilmiş referans fotoğraflarıyla 3D modeli oluşturabiliyoruz. Ne kadar detaylı referans olursa model o kadar gerçekçi olur.' },
    ],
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

  const seoInfo = SERVICE_INFO[serviceId || ''];
  useSEO({
    title: seoInfo?.seoTitle ?? (service ? service.title : 'Hizmet Detayı'),
    description: seoInfo?.seoDescription ?? (service
      ? `${service.details} Butiq Yazılım ile profesyonel ${service.title.toLocaleLowerCase('tr-TR')} hizmetleri. Proje kapsamını birlikte belirleyelim.`
      : 'Butiq Yazılım web tasarım ve yazılım geliştirme hizmet detayları.'),
    path: `/hizmet/${serviceId}`,
    image: service?.image ? `https://butiqyazilim.com.tr${ogImage(service.image)}` : undefined,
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
                  {info.expert && (
                    <figure className="mt-8 flex items-center gap-4 p-4 border bg-white" style={{ borderColor: 'var(--color-light-border)', borderRadius: '16px' }}>
                      <img src={info.expert.photo} alt={info.expert.name} width={72} height={72} className="w-[72px] h-[72px] rounded-full object-cover shrink-0" loading="lazy" decoding="async" />
                      <figcaption className="min-w-0">
                        <p className="text-[16px] font-bold leading-tight" style={{ color: 'var(--color-light-text)' }}>{info.expert.name}</p>
                        <p className="text-[13px] mt-0.5" style={{ color: 'var(--color-light-secondary)' }}>{info.expert.role}</p>
                        <p className="text-[12.5px] mt-2 leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>{info.expert.note}</p>
                      </figcaption>
                    </figure>
                  )}
                </div>
                <div>
                  <p className="text-[16px] leading-[1.8]" style={{ color: 'var(--color-light-secondary)' }}>{info.intro}</p>
                  <p className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium" style={{ color: 'var(--color-light-text)' }}>
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: 'var(--color-highlight)' }} />
                    Türkiye'nin her yerinden müşterilerimizle online görüşmelerle çalışıyoruz.
                  </p>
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

              {info.faqs.length > 0 && (
                <div className="mt-20 grid lg:grid-cols-[0.7fr_1.3fr] gap-8 lg:gap-16">
                  <div>
                    <div className="section-label-light mb-6">Sık sorulan sorular</div>
                    <h2 className="font-display text-[28px] sm:text-[34px] font-bold leading-[1.08]" style={{ color: 'var(--color-light-text)', letterSpacing: '-0.035em' }}>
                      Merak edilenler
                    </h2>
                  </div>
                  <div className="border-t" style={{ borderColor: 'var(--color-light-border)' }}>
                    {info.faqs.map(faq => (
                      <details key={faq.q} className="group border-b" style={{ borderColor: 'var(--color-light-border)' }}>
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-[15px] font-semibold [&::-webkit-details-marker]:hidden" style={{ color: 'var(--color-light-text)' }}>
                          {faq.q}
                          <span className="w-7 h-7 shrink-0 border flex items-center justify-center text-[16px] leading-none transition-transform group-open:rotate-45" style={{ borderColor: 'var(--color-light-border)', borderRadius: '2px' }}>+</span>
                        </summary>
                        <p className="pb-6 pr-10 text-[14px] leading-[1.8]" style={{ color: 'var(--color-light-secondary)' }}>{faq.a}</p>
                      </details>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* Projects — proje yokken bu hizmetlerde bölüm hiç gösterilmez */}
      {!(HIDE_EMPTY_PROJECTS.has(serviceId || '') && !loading && allProjects.length === 0) && (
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
                          className="shrink-0 text-[11px] font-mono font-semibold uppercase tracking-[0.15em] hover:opacity-60 transition-opacity mt-1"
                          style={{ color: '#2563EB' }}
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
          ) : seoInfo?.expert?.website ? (
            <a
              href={seoInfo.expert.website}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-7 sm:p-10 border bg-white transition-colors hover:bg-[var(--color-light-alt)]"
              style={{ borderColor: 'var(--color-light-border)', borderRadius: '16px' }}
            >
              <div className="flex items-center gap-5">
                <img src={seoInfo.expert.photo} alt="" width={64} height={64} className="w-16 h-16 rounded-full object-cover shrink-0" loading="lazy" decoding="async" />
                <div>
                  <p className="text-[18px] sm:text-[20px] font-bold leading-snug" style={{ color: 'var(--color-light-text)' }}>
                    {seoInfo.expert.name.split(' ')[0]}’un çalışmalarını web sitesinde inceleyin
                  </p>
                  <p className="mt-1 text-[14px]" style={{ color: 'var(--color-light-secondary)' }}>
                    Marka kimlikleri, motion filmler ve 3D ürün çalışmaları: {new URL(seoInfo.expert.website).hostname.replace(/^www\./, '')}
                  </p>
                </div>
              </div>
              <span
                className="shrink-0 h-11 px-5 inline-flex items-center gap-2.5 text-[13px] font-semibold"
                style={{ background: 'var(--color-light-text)', color: '#fff', borderRadius: '2px' }}
              >
                <Globe size={16} /> {new URL(seoInfo.expert.website).hostname.replace(/^www\./, '')} <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </a>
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
      )}
    </div>
  );
}
