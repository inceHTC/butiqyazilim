import { useEffect, useState } from 'react';
import { useSEO } from '../hooks/useSEO';
import { motion } from 'motion/react';
import { db } from '../lib/firestore';
import { collection, query, getDocs, orderBy } from 'firebase/firestore/lite';
import { PROJECTS as STATIC_PROJECTS } from '../constants';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import SiteCard from '../components/SiteCard';

export default function ProjectsPage() {
  useSEO({
    title: 'Projeler — Portföyümüz',
    description:
      'Butiq Yazılım tarafından geliştirilen web tasarım, e-ticaret ve yazılım projelerini inceleyin. Gerçek müşteri projeleri ve referanslar.',
    path: '/projeler',
  });

  const [dynamicProjects, setDynamicProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchProjects = async () => {
      try {
        const q = query(collection(db, 'projects'), orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);
        setDynamicProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        console.error('Projeler Firestore’dan yüklenemedi:', error);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  const allProjects = [...dynamicProjects, ...STATIC_PROJECTS];

  return (
    <div className="min-h-screen bg-background">


      {/* Page header - dark */}
      <div className="bg-background border-b border-border pt-28 pb-16 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-[12px] font-mono text-secondary hover:text-primary transition-colors mb-8 group"
            >
              <ArrowLeft size={13} className="group-hover:-translate-x-0.5 transition-transform" />
              Ana Sayfa
            </Link>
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
              Neler yaptık?
            </motion.h1>
          </div>

        </div>
      </div>

      {/* Projects grid - light bg */}
      <div style={{ backgroundColor: 'var(--color-light)' }}>
        <div className="max-w-7xl mx-auto px-6 py-20">

          {loading ? (
            <div className="py-20 text-center" style={{ color: 'var(--color-light-secondary)' }}>
              <p className="font-mono text-[12px] uppercase tracking-[0.2em]">Yükleniyor...</p>
            </div>
          ) : loadError && dynamicProjects.length === 0 && STATIC_PROJECTS.length === 0 ? (
            <div
              className="py-24 text-center border"
              style={{ borderColor: 'var(--color-light-border)', borderRadius: '2px' }}
            >
              <p className="text-[14px]" style={{ color: 'var(--color-light-secondary)' }}>
                Projeler şu anda yüklenemedi. Lütfen daha sonra tekrar deneyin.
              </p>
            </div>
          ) : allProjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
              {allProjects.map((project, i) => (
                <motion.div
                  key={project.id || i}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ delay: (i % 3) * 0.06, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <SiteCard project={project} tone="light" />
                </motion.div>
              ))}
            </div>
          ) : (
            <div
              className="py-24 text-center border"
              style={{ borderColor: 'var(--color-light-border)', borderRadius: '2px' }}
            >
              <p className="text-[14px] mb-4" style={{ color: 'var(--color-light-secondary)' }}>
                Henüz proje eklenmemiş.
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
