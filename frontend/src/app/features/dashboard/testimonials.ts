/**
 * Owner comments shown on the dashboard. Each one is shown only with the owner's permission.
 * Photos are hosted on Cloudinary, videos are linked from YouTube or Google Drive (never stored in the repository).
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
}

const CLOUD = 'https://res.cloudinary.com/yxzsegef/image/upload';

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
      'It would be great to have a web application to promote my calligraphy and organic cones. During Ramadan I usually get more orders, so I need more reach.',
    photo: `${CLOUD}/f_auto,q_auto,w_480,h_480,c_fill,g_face/aldhafra-connect/testimonials/sona-sonart`,
  },
];

/** Turns a YouTube or Google Drive link into a safe embed address, or null when it is anything else. */
export function embedAddress(link: string | undefined): string | null {
  if (!link) return null;
  const yt = /^https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[&?].*)?$/.exec(link);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const drive = /^https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,60})(?:\/.*)?$/.exec(link);
  if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`;
  return null;
}

