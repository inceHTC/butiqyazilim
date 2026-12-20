import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';

const sections = [
  {
    title: 'Veri sorumlusu',
    text: '6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri sorumlusu Butiq Yazılım’dır. Kişisel verilerinizle ilgili taleplerinizi iletisim@butiqyazilim.com.tr adresine iletebilirsiniz.',
  },
  {
    title: 'İşlenen kişisel veriler ve amaçlar',
    text: 'İletişim formu üzerinden ad soyad, e-posta adresi, seçtiğiniz hizmet ve mesajınız işlenir. Bu bilgiler; talebinizi değerlendirmek, size yanıt vermek, talep ettiğiniz hizmet hakkında görüşmek ve sözleşme öncesi süreçleri yürütmek amacıyla kullanılır.',
  },
  {
    title: 'Hukuki sebep ve toplama yöntemi',
    text: 'Veriler, web sitesindeki iletişim formunu sizin doldurmanızla elektronik ortamda doğrudan sizden elde edilir. Talebinizin sözleşme kurulmasına yönelik işlemler kapsamında değerlendirilmesi gereken durumlarda KVKK’nın 5. maddesinin 2. fıkrasının (c) bendi; talebin yanıtlanması ve iletişimin yürütülmesindeki meşru menfaat için gerekli olduğu durumlarda aynı fıkranın (f) bendi hukuki sebep olarak uygulanır.',
  },
  {
    title: 'Aktarım ve saklama',
    text: 'İletişim formu verileri, veri tabanında saklanır ve hizmetin sunulması için Google’ın Firebase/Cloud Firestore altyapısı tarafından işlenebilir. Altyapının sunucu konumu ve yurt dışına aktarım durumu kullanılan proje ayarlarına bağlıdır; yurt dışına aktarım gerçekleşiyorsa KVKK’nın 9. maddesindeki şartlar ve güvenceler uygulanmalıdır. Veriler, talebin sonuçlandırılması ve ilgili hukuki yükümlülüklerin yerine getirilmesi için gerekli süre boyunca saklanır; süre sonunda silinir, yok edilir veya anonim hale getirilir.',
  },
  {
    title: 'KVKK kapsamındaki haklarınız',
    text: 'KVKK’nın 11. maddesi uyarınca kişisel verilerinizin işlenip işlenmediğini öğrenme; işlenmişse bilgi talep etme; amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme; aktarıldığı üçüncü kişileri bilme; eksik veya yanlış işlenmişse düzeltilmesini isteme; kanundaki şartlarla silinmesini veya yok edilmesini isteme; bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme; otomatik analiz sonucu aleyhinize bir sonuç çıkmasına itiraz etme ve kanuna aykırı işleme nedeniyle zararın giderilmesini talep etme haklarına sahipsiniz. Başvurularınızı kimliğinizi doğrulamaya elverişli bilgiyle iletisim@butiqyazilim.com.tr adresine iletebilirsiniz. Başvurular, mevzuattaki usul ve süreler içinde sonuçlandırılır.',
  },
];

export default function Privacy() {
  useSEO({
    title: 'Gizlilik ve KVKK Aydınlatma Metni',
    description: 'Butiq Yazılım iletişim formunda işlenen kişisel veriler ve 6698 sayılı KVKK kapsamındaki haklarınız hakkında bilgi.',
    path: '/gizlilik',
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border pt-28 pb-12 px-6">
        <div className="max-w-3xl mx-auto">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[12px] font-mono text-secondary hover:text-primary transition-colors mb-8 group"
          >
            <ArrowLeft size={13} className="group-hover:-translate-x-0.5 transition-transform" />
            Ana Sayfa
          </Link>
          <div className="overflow-hidden">
            <motion.h1
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="font-bold text-primary"
              style={{ fontSize: 'clamp(2rem, 5vw, 4rem)', letterSpacing: '-0.04em' }}
            >
              Gizlilik ve KVKK
            </motion.h1>
          </div>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-secondary">
            Bu metin, iletişim formu aracılığıyla elde edilen kişisel veriler hakkında 6698 sayılı Kanun’un 10. maddesi kapsamında bilgilendirme amacı taşır.
          </p>
        </div>
      </div>

      <div style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-3xl mx-auto px-6 py-16">
          <div className="space-y-0 border-t" style={{ borderColor: 'var(--color-light-border)' }}>
            {sections.map((section, index) => (
              <motion.section
                key={section.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.06, duration: 0.5 }}
                className="py-8 border-b"
                style={{ borderColor: 'var(--color-light-border)' }}
              >
                <h2 className="text-base font-bold mb-3" style={{ color: 'var(--color-light-text)' }}>
                  {section.title}
                </h2>
                <p className="text-[14px] leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>
                  {section.text}
                </p>
              </motion.section>
            ))}
          </div>
          <p className="mt-8 text-xs leading-relaxed" style={{ color: 'var(--color-light-secondary)' }}>
            Son güncelleme: 7 Aralık 2026
          </p>
        </div>
      </div>
    </div>
  );
}
