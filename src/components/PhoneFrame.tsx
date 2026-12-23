import { useEffect, useState } from 'react';
import type React from 'react';

interface PhoneFrameProps {
  src: string;
  alt?: string;
  width?: number;
  lazy?: boolean;
  /** src bir video ise: sessiz, döngülü ve otomatik oynar; poster ilk karedir. */
  video?: boolean;
  poster?: string;
  /** Durum çubuğu renkleri (varsayılan siyah zemin, beyaz yazı). Açık renkli uygulamalarda uygulama zeminiyle eşleştirin. */
  statusBarBg?: string;
  statusBarFg?: string;
}

/*
  iPhone tarzı çerçeve. Ekran görüntüleri genelde durum çubuğu içermediği için
  ekranın üstüne gerçek bir durum çubuğu (saat + ada + ikonlar) eklenir ve
  görsel onun altından başlar; böylece uygulamanın üst menüsü adanın veya
  yuvarlak köşelerin altında kalmaz.
*/

const BASE = 300;          // tasarım genişliği (px) — her şey buna göre ölçeklenir
const BEZEL = 11;          // eşit çerçeve kalınlığı
const OUTER_R = 50;
const STATUS_H = 40;       // durum çubuğu yüksekliği
const CROP_PCT = 2.2;      // ekran görüntüsü kenarındaki ince çerçeveyi kırpma (% genişlik)

export default function PhoneFrame({
  src,
  alt = '',
  width = 140,
  lazy = true,
  video = false,
  poster,
  statusBarBg = '#000',
  statusBarFg = '#fff',
}: PhoneFrameProps) {
  const s = width / BASE;
  const innerR = (OUTER_R - BEZEL) * s;

  const side = (style: React.CSSProperties, dir: 'left' | 'right') => (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        width: 3 * s,
        background: `linear-gradient(to ${dir}, #0d0d0e, #3a3a3d)`,
        borderRadius: dir === 'left' ? `${2 * s}px 0 0 ${2 * s}px` : `0 ${2 * s}px ${2 * s}px 0`,
        [dir]: -2.5 * s,
        ...style,
      }}
    />
  );

  const imgCommon: React.CSSProperties = {
    position: 'absolute',
    display: 'block',
    pointerEvents: 'none',
  };

  return (
    <div
      style={{
        width,
        position: 'relative',
        flexShrink: 0,
        borderRadius: OUTER_R * s,
        padding: BEZEL * s,
        background: 'linear-gradient(145deg, #4a4a4e 0%, #1d1d20 38%, #0f0f11 62%, #38383c 100%)',
        boxShadow: [
          'inset 0 0 0 1px rgba(255,255,255,0.14)',
          `inset 0 0 0 ${2.5 * s}px #08080a`,
          '0 0 0 1px rgba(0,0,0,0.6)',
          `0 ${30 * s}px ${60 * s}px -${10 * s}px rgba(0,0,0,0.55)`,
          `0 ${10 * s}px ${20 * s}px rgba(0,0,0,0.25)`,
        ].join(', '),
      }}
    >
      {/* Yan tuşlar */}
      {side({ top: 96 * s, height: 22 * s }, 'left')}
      {side({ top: 136 * s, height: 42 * s }, 'left')}
      {side({ top: 188 * s, height: 42 * s }, 'left')}
      {side({ top: 150 * s, height: 70 * s }, 'right')}

      {/* Ekran */}
      <div
        style={{
          position: 'relative',
          aspectRatio: '390 / 844',
          borderRadius: innerR,
          overflow: 'hidden',
          background: '#000',
          // Safari'de border-radius + overflow kırpmasını garantiler
          WebkitMaskImage: '-webkit-radial-gradient(white, black)',
        }}
      >
        {/* Uygulama ekran görüntüsü */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: STATUS_H * s,
            bottom: 0,
            overflow: 'hidden',
          }}
        >
          {video ? (
            <PhoneVideo src={src} poster={poster} label={alt} />
          ) : (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            loading={lazy ? 'lazy' : 'eager'}
            decoding="async"
            fetchPriority={lazy ? 'auto' : 'high'}
            draggable={false}
            style={{
              ...imgCommon,
              top: `-${CROP_PCT / 2}%`,
              left: `-${CROP_PCT}%`,
              width: `${100 + 2 * CROP_PCT}%`,
              height: `${100 + CROP_PCT}%`,
              objectFit: 'cover',
              objectPosition: 'top center',
            }}
          />
          )}
        </div>

        {/* Durum çubuğu içeriği */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: STATUS_H * s,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: `0 ${26 * s}px 0 ${30 * s}px`,
            color: statusBarFg,
            background: statusBarBg,
            fontSize: 12.5 * s,
            fontWeight: 600,
            fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
            zIndex: 3,
          }}
        >
          <span style={{ letterSpacing: '-0.01em' }}>9:41</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 * s }}>
            {/* Sinyal */}
            <svg width={15 * s} height={10 * s} viewBox="0 0 15 10" fill="currentColor">
              <rect x="0" y="7" width="2.6" height="3" rx="0.7" />
              <rect x="4" y="5" width="2.6" height="5" rx="0.7" />
              <rect x="8" y="2.6" width="2.6" height="7.4" rx="0.7" />
              <rect x="12" y="0" width="2.6" height="10" rx="0.7" />
            </svg>
            {/* Wi-Fi */}
            <svg width={13 * s} height={10 * s} viewBox="0 0 13 10" fill="currentColor">
              <path d="M6.5 2.2c1.9 0 3.6.7 4.9 1.9l1-1A8.3 8.3 0 0 0 6.5.8 8.3 8.3 0 0 0 .6 3.1l1 1a7 7 0 0 1 4.9-1.9Z" />
              <path d="M6.5 5c1.1 0 2.1.4 2.9 1.1l1-1A5.6 5.6 0 0 0 6.5 3.6c-1.5 0-2.9.6-3.9 1.5l1 1C4.4 5.4 5.4 5 6.5 5Z" />
              <path d="M6.5 7.6c.5 0 .9.2 1.2.5L6.5 9.4 5.3 8.1c.3-.3.7-.5 1.2-.5Z" />
            </svg>
            {/* Pil */}
            <svg width={24 * s} height={11 * s} viewBox="0 0 24 11">
              <rect x="0.5" y="0.5" width="20.5" height="10" rx="3" fill="none" stroke="currentColor" strokeOpacity="0.45" />
              <rect x="2" y="2" width="17.5" height="7" rx="1.8" fill="currentColor" />
              <path d="M22.3 3.8v3.4c.7-.3 1.2-1 1.2-1.7s-.5-1.4-1.2-1.7Z" fill="currentColor" fillOpacity="0.45" />
            </svg>
          </span>
        </div>

        {/* Dinamik ada */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            top: 9 * s,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 92 * s,
            height: 26 * s,
            background: '#000',
            borderRadius: 14 * s,
            zIndex: 4,
            boxShadow: '0 0 0 0.5px rgba(255,255,255,0.06)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              right: 9 * s,
              top: '50%',
              width: 8 * s,
              height: 8 * s,
              marginTop: -4 * s,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #2a3550 0%, #0b0d14 60%)',
            }}
          />
        </div>

        {/* Ana ekran çubuğu (ekran kaydında telefonun kendi çubuğu görünür) */}
        {!video && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            bottom: 7 * s,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 112 * s,
            height: 4.5 * s,
            borderRadius: 3 * s,
            background: 'rgba(20,20,20,0.55)',
            boxShadow: '0 0 0 1px rgba(255,255,255,0.35)',
            zIndex: 4,
          }}
        />
        )}

        {/* Cam yansıması */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(125deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 38%)',
            pointerEvents: 'none',
            zIndex: 5,
          }}
        />
      </div>
    </div>
  );
}

/*
  Ekran kaydı: sessiz, döngülü ve satır içi oynar (mobil tarayıcılarda tam ekrana geçmez).
  Hareketi azalt tercihi olan ziyaretçide otomatik başlamaz; poster ve oynat düğmesi görünür.
  Kayıt üstteki durum çubuğu kırpılmış olarak beklenir; kenar kırpması uygulanmaz.
*/
function PhoneVideo({ src, poster, label }: { src: string; poster?: string; label: string }) {
  // Tercih efektte okunur ki ilk render ön render HTML'iyle aynı olsun (hydrate).
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    setReduceMotion(!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }, []);
  return (
    <video
      src={src}
      poster={poster}
      aria-label={label}
      autoPlay={!reduceMotion}
      controls={reduceMotion}
      muted
      loop
      playsInline
      preload="metadata"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        // Kayıt oranı ekran alanından ~%2,5 dar: kırpınca alt menü yuvarlak köşelere kayıyordu,
        // hafif yatay esneme gözle fark edilmez.
        objectFit: 'fill',
        display: 'block',
      }}
    />
  );
}
