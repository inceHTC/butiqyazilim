# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Türkiye'deki küçük ve orta ölçekli işletme sahipleri (otel/pansiyon, restoran/kafe, kuaför/güzellik salonu, danışmanlık, e-ticaret) web sitesi ya da işlerine özel yazılım yaptırmayı düşünürken. Siteye çoğunlukla Google aramasından ("web sitesi yaptırma", "randevu sistemi" vb.) ya da Google İşletme Profili'nden gelirler.
- **Job on demo pages:** Demoyu kendi başlarına deneyip "bu sistem benim işletmemde çalışır, bunu yaptırabilirim" diye ikna olmak ve teklif istemek.

## Product Purpose

Butiq Yazılım'ın tanıtım sitesi: kurumsal site, e-ticaret, kişisel site, mobil uygulama ve özel yazılım hizmetlerini anlatır, teklif talebi toplar. `/demo/*` sayfaları özel yazılım hizmetinin canlı kanıtıdır. Başarı: ziyaretçinin demoyu deneyip iletişim/teklif sayfasına geçmesi.

## Positioning

Küçük, butik bir ekip; işi yapan kişilerle doğrudan çalışma, aynı anda sınırlı sayıda projeye odaklanma, şablon yerine işletmeye özel çözüm, ulaşılabilir fiyat. Demolar, satılabilir ürün derinliğinde çalışan gerçek akışlar sunar (ekran görüntüsü ya da sahte tıklama değil).

## Operating Context

- Ekip: 3 kişi, online görüşmelerle Türkiye geneline hizmet (İstanbul, Bursa, Kocaeli öncelikli). Ekip büyüklüğü ve evden çalışma müşteriye yansıtılmaz; "stüdyo/ajans" denmez.
- Stack: React 19 + Vite + Tailwind v4 SPA, build sırasında `scripts/prerender.mjs` ile sayfa bazlı statik HTML; Vercel; Firebase (projeler ve iletişim formu).
- Demolar tamamen tarayıcıda çalışır, veriler `localStorage`'da tutulur; sunucuya hiçbir şey gönderilmez.

## Capabilities and Constraints

- Demo türleri: randevu (kuaför), otel rezervasyonu (butik otel), restoran rezervasyonu (fine dining). Her demo hayali bir işletme adıyla ve kendi görsel kimliğiyle sunulur.
- Otel demosu "satılabilir ürün" derinliğinde olmalı: oda tipleri ve fiziksel odalar, tarih aralığına göre müsaitlik, fiyat planları, rezervasyon ve onay e-postası, online ödeme ve ödeme kaydı, ücretsiz iptal süresine bağlı iptal, yönetim paneli (rezervasyon listesi, check-in, check-out).
- Gerçek ödeme alınmaz ve kart numarası saklanmaz; ödeme adımı açıkça test modudur.
- Fiyatlar: Kişisel 10.000 TL, Kurumsal 25.000 TL, E-ticaret 30.000 TL, Mobil 50.000 TL başlangıç; özel yazılım "projeye özel".

## Brand Commitments

- Ad: Butiq Yazılım (sitede "(Butik Yazılım)" ifadesi kullanılmaz). Site kimliği: koyu zemin, sarı vurgu `#FDD03B`.
- Ses: Türkçe, sade, samimi ama profesyonel; abartılı iddia yok.
- Demo işletme kimlikleri kullanıcı tarafından onaylandı: otel "Mavi Koy Otel, Bitez/Bodrum" (deniz mavisi `#0E6BA8`, güneş sarısı `#F2B134`, beyaz, kum `#E6E1D6`); restoran "Atelye Sofra, Karaköy" (kömür `#1C1C1C`, bakır `#B87333`, `#FAFAF8`, `#E4E2DD`).

## Evidence on Hand

- Ekip kartları (Hatice İnce, Oğuz Kaya, Furkan İnce) temsili görselle; gerçek fotoğraf yok.
- Gerçek müşteri yorumu, vaka çalışması, rakam yok; uydurulmaz.
- Görseller `public/` altında (hero, hizmet, demo kapakları).

## Product Principles

1. Demolar gerçek kurallarla çalışır (müsaitlik, çakışma, iptal politikası); vitrin için sahte akış kurulmaz.
2. İşletme sahibinin diliyle konuş: sistemin nasıl kurulduğunu değil, işini nasıl kolaylaştırdığını anlat.
3. Söz verilen her şey sunulabilir olmalı; yapılamayacak iş vaat edilmez.
4. Küçük ekip olmak avantaj olarak anlatılır, ölçek ima edilmez.
