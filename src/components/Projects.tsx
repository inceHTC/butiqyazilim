import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { PROJECTS as STATIC_PROJECTS, VIDEO_PROJECTS } from '../constants';
import { db } from '../lib/firestore';
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore/lite';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import SiteCard from './SiteCard';

interface Project {
  id?: string;
  title: string;
  description: string;
  serviceId: string;
  image: string;
  tags: string[];
  url: string;
  video?: string;
  statusBarBg?: string;
  statusBarFg?: string;
}

export default function Projects() {
  const [dbProjects, setDbProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const q = query(
          collection(db, 'projects'),
          orderBy('createdAt', 'desc'),
          limit(8)
        );

        const snapshot = await getDocs(q);

        const data = snapshot.docs.map(
          doc => ({ id: doc.id, ...doc.data() } as Project)
        );

        setDbProjects(data);
      } catch (error) {
        console.error('Projeler Firestore’dan yüklenemedi:', error);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  // Ekran kayıtlı proje(ler) her zaman başta; aynı başlıklı Firestore kaydı tekrar gösterilmez.
  const mergedProjects: Project[] = [...VIDEO_PROJECTS];

  [...dbProjects, ...(STATIC_PROJECTS as Project[])].forEach(sp => {
    const exists = mergedProjects.some(
      p => p.title.trim().toLowerCase() === sp.title.trim().toLowerCase()
    );

    if (!exists) {
      mergedProjects.push(sp);
    }
  });

  const featuredProjects = mergedProjects.slice(0, 6);

  return (
    <section
      id="projeler"
      className="bg-background border-t border-border"
    >
      <div className="max-w-7xl mx-auto px-6 py-24 md:py-32">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
          <div>
            <div className="section-label mb-6">
              Portfolyo
            </div>

            <h2 className="section-title-dark">
              Örnek
              <br />
              Projelerimiz
            </h2>
          </div>
        </div>

        {featuredProjects.length > 0 ? (
          <div className="flex flex-col">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
              {featuredProjects.map((project, i) => (
                <motion.div
                  key={project.id || i}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ delay: (i % 3) * 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <SiteCard project={project} />
                </motion.div>
              ))}
            </div>

            {/* Bottom CTA */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="flex justify-center mt-12"
            >
              <Link
                to="/projeler"
                className="group h-12 px-8 inline-flex items-center gap-2 text-[15px] sm:text-[14px] font-semibold border border-border text-primary hover:bg-highlight hover:border-highlight hover:text-on-highlight transition-colors duration-200"
                style={{ borderRadius: '2px' }}
              >
                Tüm Projeleri Gör
                <ArrowUpRight
                  size={15}
                  className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200"
                />
              </Link>
            </motion.div>

          </div>
        ) : loading ? (
          <div className="border border-border py-20 text-center" style={{ borderRadius: '2px' }}>
            <p className="text-[17px] sm:text-[13px] text-secondary">Projeler yükleniyor...</p>
          </div>
        ) : loadError ? (
          <div className="border border-border py-20 text-center" style={{ borderRadius: '2px' }}>
            <p className="text-[17px] sm:text-[13px] text-secondary">
              Projeler şu anda yüklenemedi. Lütfen daha sonra tekrar deneyin.
            </p>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="border border-border py-20 text-center"
            style={{ borderRadius: '2px' }}
          >
            <p className="text-[17px] sm:text-[13px] text-secondary mb-4">
              Henüz proje eklenmemiş.
            </p>

            <Link
              to="/iletisim"
              className="text-[16px] sm:text-[12px] text-highlight hover:underline"
            >
              İlk projenizi başlatmak için iletişime geçin
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  );
}