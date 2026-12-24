const message = 'Merhaba, Butiq Yazılım. Web siteniz üzerinden ulaşıyorum. Projem hakkında görüşmek ve bilgi almak istiyorum. Müsait olduğunuzda dönüş yapabilir misiniz?';

/** Şirket telefonu: arama ve WhatsApp aynı numara. index.html'deki "telephone" alanı da bununla aynı tutulmalı. */
export const PHONE_E164 = '+905515350217';
export const PHONE_DISPLAY = '+90 (551) 535 02 17';
export const PHONE_TEL = `tel:${PHONE_E164}`;

export const WHATSAPP_URL = `https://wa.me/${PHONE_E164.slice(1)}?text=${encodeURIComponent(message)}`;
