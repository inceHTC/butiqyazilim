import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// #root derlemede ön render edilmiş HTML içerir: içerik JS beklemeden görünür,
// React de onu sıfırdan çizmek yerine üzerine bağlanır (hydrate).
// Demo sayfaları ziyaretçinin localStorage verisiyle açıldığı için derlemedeki
// HTML ile eşleşmez; onlar ve boş kabuk (/admin) istemcide yeniden çizilir.
const canHydrate = root.hasChildNodes() && !window.location.pathname.startsWith('/demo/');

if (canHydrate) {
  hydrateRoot(root, app);
} else {
  root.textContent = '';
  createRoot(root).render(app);
}
