import { 
  ShoppingBag, 
  User, 
  Building2, 
  Smartphone
} from 'lucide-react';

export const NAV_LINKS = [
  { label: 'Hizmetler', href: '#hizmetler' },
  { label: 'Projeler', href: '/projeler' },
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
    image: '/kurumsal1.jpg'
  },
  {
    id: 'personal',
    title: 'Kişisel Web Siteleri',
    description: 'Projelerinizi ve özgeçmişinizi paylaşabileceğiniz şık kişisel sayfalar.',
    icon: User,
    details: 'Profesyonel imajınızı destekleyen, özgün ve sade tasarımlı portfolyo siteleri.',
    image: '/kisisel.jpg'
  },

  {
    id: 'mobile-dev',
    title: 'Mobil Çözümler',
    description: 'Telefon öncelikli düşünülerek geliştirilen, hızlı ve kullanışlı dijital çözümler.',
    icon: Smartphone,
    details: 'Her cihazda sorunsuz çalışan, kullanıcı dostu mobil deneyimler tasarlıyoruz.',
    image: '/mobile.jpg'
  },


];

export const PROCESS = [
  {
    title: 'Keşif ve planlama',
    description: 'Hedefinizi, kullanıcılarınızı ve projenin kapsamını birlikte netleştiriyoruz.',
    image: '/designer.jpg',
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
    image: '/hosting.jpg',
    imageAlt: 'Web hosting ve yayın altyapısı'
  }
];

export const PROJECTS = [
  // E-Commerce
  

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
