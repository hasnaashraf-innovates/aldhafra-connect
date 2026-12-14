/**
 * Owner comments shown on the dashboard. Each one is shown only with the owner's permission.
 * Photos and short videos are hosted on Cloudinary, longer videos are linked from YouTube or Google Drive. Videos are never stored in the repository.
 * To add one, append an entry here: a short quote, an optional photo address and an optional video link.
 */
export interface Testimonial {
  id: string;
  name: string;
  /** Business names as shown to visitors. */
  business: string;
  /** Business pages to link to, with the name shown on each link. */
  links: { slug: string; label: string }[];
  /** The owner's own words. */
  quote?: string;
  photo?: string;
  /** A YouTube watch/short link or a Google Drive file link. */
  video?: string;
  /** A short video file hosted on this project's Cloudinary account, played in the page. */
  videoFile?: string;
  /** A still picture shown before the video plays. */
  videoPoster?: string;
}

const CLOUD = 'https://res.cloudinary.com/yxzsegef/image/upload';
const CLOUD_VIDEO = 'https://res.cloudinary.com/yxzsegef/video/upload';

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'sona',
    name: 'Sona',
    business: 'SONArt Calligraphy and SONArt Henna Art',
    links: [
      { slug: 'sonart-calligraphy', label: 'SONArt Calligraphy' },
      { slug: 'sonart-henna-art', label: 'SONArt Henna Art' },
    ],
    quote:
      'In Ramadan I get more orders, and I want more people to find my calligraphy and organic henna cones. This page helps me reach them.',
    photo: `${CLOUD}/f_auto,q_auto,w_480,h_480,c_fill,g_face/aldhafra-connect/testimonials/sona-sonart`,
  },
  {
    id: 'tarika',
    name: 'Tarika',
    business: 'Tarika Herbals',
    links: [{ slug: 'tarika-herbals', label: 'Tarika Herbals' }],
    quote:
      'I make herbal hair, lip and skin care products. I hope this page helps more people in Al Dhafra find them and message me on Instagram.',
    photo: `${CLOUD}/f_auto,q_auto,w_480,h_480,c_fill,g_face/aldhafra-connect/testimonials/tarika-herbals`,
  },
  {
    id: 'aimy',
    name: 'Aimy',
    business: 'Bouquet Scentique Candles',
    links: [{ slug: 'bouquet-scentique-candles', label: 'Bouquet Scentique Candles' }],
    videoFile: `${CLOUD_VIDEO}/f_mp4,q_auto,w_480/aldhafra-connect/testimonials/aimy-candles.mp4`,
    videoPoster: `${CLOUD_VIDEO}/f_jpg,so_2,w_480/aldhafra-connect/testimonials/aimy-candles.jpg`,
  },
];

/** Accepts a video file only when it is hosted on this project's Cloudinary account. */
export function cloudVideo(link: string | undefined): string | null {
  return link && link.startsWith('https://res.cloudinary.com/yxzsegef/video/upload/') ? link : null;
}

/** Turns a YouTube or Google Drive link into a safe embed address, or null when it is anything else. */
export function embedAddress(link: string | undefined): string | null {
  if (!link) return null;
  const yt = /^https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[&?].*)?$/.exec(link);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const drive = /^https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,60})(?:\/.*)?$/.exec(link);
  if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`;
  return null;
}

