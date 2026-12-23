import { useEffect, useState } from 'react';
import { collection, getDocs, orderBy, query, limit as fsLimit } from 'firebase/firestore/lite';
import { db } from '../lib/firestore';
import { PROJECTS as STATIC_PROJECTS } from '../constants';

export interface FeaturedProject {
  id?: string;
  title: string;
  description: string;
  serviceId: string;
  image: string;
  tags: string[];
  url: string;
}

/** Firestore projeleri + statik projeler (başlığa göre tekilleştirilmiş). */
export function useFeaturedProjects(max = 8) {
  const [projects, setProjects] = useState<FeaturedProject[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      let fromDb: FeaturedProject[] = [];
      try {
        const q = query(collection(db, 'projects'), orderBy('createdAt', 'desc'), fsLimit(max));
        const snap = await getDocs(q);
        fromDb = snap.docs.map(d => ({ id: d.id, ...d.data() } as FeaturedProject));
      } catch {
        fromDb = [];
      }
      const merged = [...fromDb];
      (STATIC_PROJECTS as FeaturedProject[]).forEach(sp => {
        const key = sp.title.trim().toLowerCase();
        if (!merged.some(p => p.title.trim().toLowerCase() === key)) merged.push(sp);
      });
      if (alive) {
        setProjects(merged.slice(0, max));
        setLoaded(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [max]);

  return { projects, loaded };
}
