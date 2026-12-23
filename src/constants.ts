import { 
  ShoppingBag, 
  User, 
  Building2, 
  Smartphone,
  Code,
  Palette,
  Clapperboard
} from 'lucide-react';

export const NAV_LINKS = [
  { label: 'Hizmetler', href: '/hizmetler' },
  { label: 'Projeler', href: '/projeler' },
  { label: 'Fiyatlar', href: '/fiyatlar' },
  { label: 'Hakkımızda', href: '/hakkimizda' },
  { label: 'İletişim', href: '/iletisim' },
];

export const SERVICES = [
  {
    id: 'e-commerce',
    title: 'E-Ticaret Sitesi Kurulumu',
    description: 'İşletmenizi internete taşıyan, kolay yönetilebilir online satış siteleri.',
    icon: ShoppingBag,
    details: 'Ürünlerinizi sergileyebileceğiniz, güvenli ödeme altyapısına sahip kullanıcı dostu mağazalar.',
    image: '/e-tic.jpg'
  },
  {
    id: 'corporate',
    title: 'Kurumsal Web Tasarımı',
    description: 'Şirketinizin vizyonunu yansıtan, modern ve mobil uyumlu web siteleri.',
    icon: Building2,
    details: 'İşletmenizi profesyonel bir şekilde tanıtan, hızlı ve güvenilir web sayfaları.',
    image: '/kurumsal1.webp'
  },
  {
    id: 'personal',
    title: 'Kişisel Web Siteleri',
    description: 'Projelerinizi ve özgeçmişinizi paylaşabileceğiniz şık kişisel sayfalar.',
    icon: User,
    details: 'Profesyonel imajınızı destekleyen, özgün ve sade tasarımlı portfolyo siteleri.',
    image: '/kisisel.webp'
  },

  {
    id: 'mobile-dev',
    title: 'Mobil Çözümler',
    description: 'Mobil veya sıfırdan e-ticaret uygulaması dahil, telefon öncelikli dijital çözümler.',
    icon: Smartphone,
    details: 'Mevcut e-ticaret siteniz için mobil uygulama veya sıfırdan özel bir e-ticaret uygulaması; her cihazda sorunsuz çalışan kullanıcı deneyimi.',
    image: '/mobile.webp'
  },
  {
    id: 'ozel-yazilim',
    title: 'Özel Yazılım Geliştirme',
    description: 'Randevu sistemleri, yönetim panelleri ve müşteri takip araçları gibi işinize özel web tabanlı yazılımlar.',
    icon: Code,
    details: 'Hazır programların karşılamadığı iş süreçleriniz için tarayıcıdan çalışan, size özel yazılımlar geliştiriyoruz.',
    image: '/ozel-yazilim.webp'
  },
  {
    id: 'logo-marka-kimligi',
    title: 'Logo ve Marka Kimliği',
    description: 'Logo, renk, yazı karakteri ve kullanım kurallarıyla markanıza tek ve tutarlı bir görsel dil.',
    icon: Palette,
    details: 'Logonuzu, renk paletinizi ve tipografinizi birlikte tasarlıyor; web sitenizden ambalajınıza, sosyal medyanızdan tabelanıza kadar her yerde aynı görünen bir marka kimliği kuruyoruz.',
    image: '/logo-marka.webp'
  },
  {
    id: 'motion-3d-reklam-filmi',
    title: 'Motion, 3D ve Reklam Filmi',
    description: 'Sosyal medya videoları, 3D ürün görselleri ve yapay zekâ destekli reklam filmleri.',
    icon: Clapperboard,
    details: 'Markanızı hareketle anlatan motion tasarım, ürününüz daha üretilmeden çekilebilen 3D (CGI) ürün filmleri ve görselleri, yapay zekâ destekli reklam filmleri hazırlıyoruz.',
    image: '/motion-3d.webp'
  },


];

export const PROCESS = [
  {
    title: 'Keşif ve planlama',
    description: 'Hedefinizi, kullanıcılarınızı ve projenin kapsamını birlikte netleştiriyoruz.',
    image: '/designer.webp',
    imageAlt: 'Arayüz taslakları üzerinde çalışan tasarımcı'
  },
  {
    title: 'Tasarım ve geliştirme',
    description: 'Markanıza uygun arayüzü tasarlayıp tüm cihazlara uyumlu şekilde geliştiriyoruz.',
    image: '/webdesg2.jpg',
    imageAlt: 'Arayüz tasarımı ve dijital ürün geliştirme çalışması'
  },
  {
    title: 'Yayın ve destek',
    description: 'Son kontrolleri tamamlayıp projenizi yayına alıyor, yayın sonrası destek kapsamını teklifinizde netleştiriyoruz.',
    image: '/hosting.webp',
    imageAlt: 'Web hosting ve yayın altyapısı'
  }
];

export const PROJECTS = [
  {
    title: 'Online Randevu ve Salon Yönetim Sistemi (Demo)',
    description: 'Kuaför ve güzellik salonları için online randevu ve salon yönetimi: çoklu hizmet, uzman çalışma saatleri, ön ödeme, SMS onayı, saat değiştirme, takvim, müşteri kartı ve kasa. Tarayıcıda canlı deneyebilirsiniz.',
    serviceId: 'ozel-yazilim',
    group: 'rezervasyon',
    image: '/demo-randevu.webp',
    tags: [] as string[],
    url: 'https://butiqyazilim.com.tr/demo/randevu',
  },
  {
    title: 'Otel Rezervasyon ve Yönetim Sistemi (Demo)',
    description: 'Butik oteller için rezervasyon motoru ve yönetim paneli: müsaitlik araması, fiyat planları, online ön ödeme, onay e-postası, iptal politikası, check-in, check-out ve folyo. Tarayıcıda canlı deneyebilirsiniz.',
    serviceId: 'ozel-yazilim',
    group: 'rezervasyon',
    image: '/demo-otel.webp',
    tags: [] as string[],
    url: 'https://butiqyazilim.com.tr/demo/otel',
  },
  {
    title: 'Restoran Rezervasyon ve Yönetim Sistemi (Demo)',
    description: 'Restoranlar için rezervasyon ve servis yönetimi: krokiden masa seçimi, kapora, bekleme listesi, SMS ve e-posta, zaman çizelgesi, misafir profilleri ve hesap kapatma. Tarayıcıda canlı deneyebilirsiniz.',
    serviceId: 'ozel-yazilim',
    group: 'rezervasyon',
    image: '/demo-restoran.webp',
    tags: [] as string[],
    url: 'https://butiqyazilim.com.tr/demo/restoran',
  },
];


export const FAQS = [
  {
    question: 'Bir projenin tamamlanma süresi nedir?',
    answer: 'Süre proje kapsamına göre değişir. Standart kurumsal siteler yaklaşık 1 hafta, e-ticaret projeleri yaklaşık 2 hafta sürer. Net takvimi, ihtiyaçları belirledikten sonra işe başlamadan önce paylaşırız.'
  },
  {
    question: 'Süreç bittikten sonra destek veriyor musunuz?',
    answer: 'Yayın sonrası destek sağlıyoruz. Destek süresi ve kapsamını proje teklifinde netleştiriyoruz; bakım ve güncelleme ihtiyaçlarını da buna göre planlıyoruz.'
  },
  {
    question: 'Tasarımlar mobil uyumlu mu?',
    answer: 'Kesinlikle. Geliştirdiğimiz tüm projeler mobil, tablet ve masaüstü cihazlarda kusursuz çalışacak şekilde tasarlanmaktadır.'
  },
  {
    question: 'Fiyatlandırma nasıl belirleniyor?',
    answer: 'Her proje benzersizdir. İhtiyaçlarınızı dinledikten sonra projenin karmaşıklığına ve gereken özelliklere göre size özel bir teklif hazırlıyoruz.'
  }
];







export const TECHNOLOGIES = [
  'React', 'Next.js', 'Tailwind CSS', 'TypeScript', 'Node.js', 
  'Firebase', 'MongoDB', 'PostgreSQL', 'Three.js', 'Framer Motion', 
  'Stripe', 'Python', 'Go', 'Express', 'Laravel', 'WordPress', 
  'Web3', 'Gemini API', 'OpenAI', 'Google Maps'
];

export const PRICING_PLANS = [
  {
    title: 'E-Ticaret Sitesi',
    price: '30.000 TL',
    description: 'Ürün, ödeme ve sipariş süreçleri için yönetilebilir mağaza.',
    href: '/hizmet/e-commerce',
    features: ['Ürün ve kategori yönetimi', 'Kargo ve ödeme entegrasyonları', 'Stok ve sipariş takibi', 'İndirim ve kampanya sistemi', 'Mobil uyumlu ödeme akışı', 'Teknik SEO ve ürün sayfaları'],
  },
  {
    title: 'Kurumsal Web Tasarımı',
    price: '25.000 TL',
    description: 'Marka kimliğine özel, güven veren kurumsal web sitesi.',
    href: '/hizmet/corporate',
    features: ['Markaya özel UI/UX tasarımı', 'Kurumsal sayfa ve içerik yapısı', 'İletişim ve teklif formları', 'İçerik yönetim sistemi', 'Teknik SEO altyapısı', 'Hız ve güvenlik optimizasyonu'],
  },
  {
    title: 'Kişisel Web Sitesi',
    price: '10.000 TL',
    description: 'Portfolyo, özgeçmiş ve kişisel marka için şık web sitesi.',
    href: '/hizmet/personal',
    features: ['Kişisel marka ve renk uyarlaması', 'Proje ve portfolyo alanları', 'Özgeçmiş ve hizmet sayfaları', 'İletişim ve sosyal medya bağlantıları', 'Mobil uyumlu tasarım', 'Temel SEO yapılandırması'],
  },
  {
    title: 'Mobil Çözümler',
    price: '50.000 TL',
    description: 'Mevcut veya sıfırdan e-ticaret uygulaması, mobil odaklı dijital ürünler.',
    href: '/hizmet/mobile-dev',
    featured: true,
    features: ['Android ve iOS desteği', 'Ana sayfa', 'Ürün listeleme', 'Ürün detay sayfası', 'Kategori sayfaları', 'Sepet', 'Temel API entegrasyonu', 'Mevcut veya sıfırdan e-ticaret uygulaması'],
  },
];

/** Sadece Projeler sayfasında gösterilen, ekran kaydıyla sunulan projeler. */
export const VIDEO_PROJECTS = [
  {
    title: 'Tuny Baby Mobil Uygulama',
    description: 'Bebek giyim mağazası için uçtan uca e-ticaret uygulaması: ürün keşfi, renk ve beden seçimi, sepet, ödeme ve sipariş takibi.',
    serviceId: 'mobile-dev',
    image: '/videos/tunybaby-demo-poster.jpg',
    video: '/videos/tunybaby-demo.mp4',
    statusBarBg: '#F7F2EA',
    statusBarFg: '#2B2118',
    tags: [] as string[],
    url: '',
  },
];
