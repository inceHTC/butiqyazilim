// Derleme sonrası ön render: her sayfa için içeriği ve <head> bilgileri dolu
// statik bir HTML üretir. Arama motorları ve link önizlemeleri (WhatsApp,
// LinkedIn vb.) JavaScript çalıştırmadan sayfanın gerçek içeriğini görür.
//
// Çalıştırma: npm run build  (vite build → vite build --ssr → bu betik)
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DIST = resolve('dist');
const SSR_DIR = resolve('dist-ssr');

// Ön render edilen ve sitemap.xml'e yazılan tüm sayfalar. Yeni sayfa eklenince yalnızca buraya eklenir;
// sitemap derlemede bu listeden üretilir (public/ altında elle tutulan sitemap yoktur).
const ROUTES = [
  '/',
  '/hizmetler',
  '/projeler',
  '/fiyatlar',
  '/hakkimizda',
  '/iletisim',
  '/hizmet/e-commerce',
  '/hizmet/corporate',
  '/hizmet/personal',
  '/hizmet/mobile-dev',
  '/hizmet/ozel-yazilim',
  '/hizmet/logo-marka-kimligi',
  '/hizmet/motion-3d-reklam-filmi',
  '/demo/randevu',
  '/demo/otel',
  '/demo/restoran',
  '/gizlilik',
  '/kullanim-kosullari',
];

const SITE_URL = 'https://butiqyazilim.com.tr';

function buildSitemap(routes) {
  const urls = routes.map(r => `  <url><loc>${SITE_URL}${r}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

const escapeAttr = s =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeText = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// pattern: string veya RegExp. Değiştirme fonksiyonla yapılır ki içerikteki "$" karakterleri yorumlanmasın.
function replaceOnce(html, pattern, replacement, label) {
  const found = typeof pattern === 'string' ? html.includes(pattern) : pattern.test(html);
  if (!found) throw new Error(`index.html içinde bulunamadı: ${label}`);
  return html.replace(pattern, () => replacement);
}

function applyHead(template, head) {
  let html = template;
  const t = escapeAttr(head.title);
  const d = escapeAttr(head.description);
  const u = escapeAttr(head.url);
  const img = escapeAttr(head.image);

  html = replaceOnce(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeText(head.title)}</title>`, 'title');
  const metas = [
    ['name="title"', t],
    ['name="description"', d],
    ['name="robots"', head.noindex ? 'noindex, follow' : 'index, follow'],
    ['property="og:title"', t],
    ['property="og:description"', d],
    ['property="og:url"', u],
    ['property="og:image"', img],
    ['name="twitter:title"', t],
    ['name="twitter:description"', d],
    ['name="twitter:url"', u],
    ['name="twitter:image"', img],
  ];
  for (const [attr, value] of metas) {
    const re = new RegExp(`<meta ${attr} content="[^"]*" />`);
    html = replaceOnce(html, re, `<meta ${attr} content="${value}" />`, attr);
  }
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${u}" />`, 'canonical');
  return html;
}

function injectBody(template, appHtml) {
  return replaceOnce(template, '<div id="root"></div>', `<div id="root">${appHtml}</div>`, '#root');
}

function outFile(route) {
  if (route === '/') return join(DIST, 'index.html');
  return join(DIST, `${route.slice(1)}.html`);
}

async function main() {
  const template = await readFile(join(DIST, 'index.html'), 'utf8');

  // /admin gibi ön render edilmeyen sayfalar için boş uygulama kabuğu.
  await writeFile(join(DIST, 'spa.html'), template);

  const { render } = await import(pathToFileURL(join(SSR_DIR, 'entry-server.js')).href);

  const pages = [...ROUTES.map(route => ({ route, file: outFile(route) })), { route: '/__404__', file: join(DIST, '404.html') }];

  for (const { route, file } of pages) {
    const { html, head } = await render(route);

    if (html.includes('Bir şeyler ters gitti')) {
      throw new Error(`${route} render edilirken hata oluştu (ErrorBoundary devreye girdi).`);
    }
    if (!head) throw new Error(`${route} sayfası useSEO çağırmıyor.`);

    const page = injectBody(applyHead(template, head), html);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, page);
    console.log(`  ✓ ${route.padEnd(22)} → ${file.slice(DIST.length + 1)}  (${head.title})`);
  }

  await writeFile(join(DIST, 'sitemap.xml'), buildSitemap(ROUTES));
  console.log(`  ✓ sitemap.xml (${ROUTES.length} adres)`);

  await rm(SSR_DIR, { recursive: true, force: true });
  console.log(`Ön render tamamlandı: ${pages.length} sayfa.`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
