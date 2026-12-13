/**
 * A short "what I offer" line, in the owner's voice, shown with the owner's photo on the business page.
 * Each line is shown only after the owner has approved the wording. Photos are hosted on Cloudinary.
 */
export interface OwnerOffer {
  name: string;
  photo: string;
  en: string;
  ar: string;
}

const CLOUD = 'https://res.cloudinary.com/yxzsegef/image/upload';
const SONA_PHOTO = `${CLOUD}/f_auto,q_auto,w_480,h_480,c_fill,g_face/aldhafra-connect/testimonials/sona-sonart`;

const OFFERS: Record<string, OwnerOffer> = {
  'sonart-calligraphy': {
    name: 'Sona',
    photo: SONA_PHOTO,
    en: 'I hand-paint Arabic calligraphy on canvas. Message me to ask about available pieces and orders.',
    ar: 'أرسم الخط العربي يدويًا على اللوحات القماشية. راسلني للاستفسار عن القطع المتوفرة والطلبات.',
  },
  'sonart-henna-art': {
    name: 'Sona',
    photo: SONA_PHOTO,
    en: 'I make organic henna cones, including nail cones. Message me to ask about the range and orders.',
    ar: 'أصنع أقماع الحناء العضوية، ومنها أقماع الأظافر. راسلني للاستفسار عن المنتجات والطلبات.',
  },
};

export function offerFor(slug: string): OwnerOffer | undefined {
  return OFFERS[slug];
}
