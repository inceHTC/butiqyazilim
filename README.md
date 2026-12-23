# Butiq Yazılım

[butiqyazilim.com.tr](https://butiqyazilim.com.tr) tanıtım sitesi: web tasarım, e-ticaret, mobil uygulama ve özel yazılım hizmetleri, fiyatlar, iletişim formu ve `/demo/*` altında tarayıcıda çalışan canlı demolar (randevu, otel, restoran).

Ürün, hedef kitle ve marka kararları için [PRODUCT.md](PRODUCT.md).

## Teknoloji

- React 19 + Vite + Tailwind CSS v4, `motion` animasyonları
- Derlemede sayfa bazlı ön render (`scripts/prerender.mjs`): her sayfa içeriği ve `<head>` bilgileri dolu statik HTML olarak üretilir, tarayıcıda React bunun üzerine bağlanır (hydrate)
- Firebase: Firestore (projeler, iletişim mesajları), Auth + Storage (yalnızca `/admin`)
- Yayın: Vercel (`vercel.json`)

## Komutlar

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # vite build + SSR build + ön render + sitemap.xml
npm run preview  # derlenmiş siteyi yerelde aç
npm run lint     # TypeScript kontrolü
```

## Yeni sayfa eklerken

1. `src/App.tsx` içine route ekleyin, sayfada `useSEO` çağırın.
2. Adresi `scripts/prerender.mjs` içindeki `ROUTES` listesine ekleyin. Sitemap bu listeden otomatik üretilir.

## Notlar

- Admin yetkisi `firestore.rules` içindeki `isAdmin()` ile sunucuda belirlenir. Yeni admin eklemek için yalnızca oradaki e-posta listesi güncellenip kurallar yayınlanır (`firebase deploy --only firestore:rules`).
- Demolar verilerini ziyaretçinin tarayıcısında (`localStorage`) tutar, sunucuya bir şey göndermez.
