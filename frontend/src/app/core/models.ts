// Shapes returned by the Al Dhafra Connect API (camelCase JSON).

export interface LookupItem {
  id: number;
  name: string;
}

export interface BusinessSummary {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: LookupItem;
  area: LookupItem;
  serviceArea: string | null;
  imageUrl: string | null;
  productCount: number;
  offer: string | null;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ProductItem {
  id: number;
  name: string;
  description: string;
  priceFrom: number | null;
  isCustomisable: boolean;
  images: string[];
}

export interface BusinessDetail {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: LookupItem;
  area: LookupItem;
  serviceArea: string | null;
  offer: string | null;
  instagram: string | null;
  contactUrl: string | null;
  contactChannel: 'whatsapp' | 'instagram' | null;
  images: string[];
  products: ProductItem[];
}

export interface EventDetail {
  id: number;
  slug: string;
  name: string;
  description: string;
  note: string | null;
  businesses: BusinessSummary[];
}

export interface BusinessQuery {
  category?: number | null;
  area?: number | null;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface NameCount {
  name: string;
  count: number;
}

export interface DayCount {
  day: string;
  count: number;
}

export interface FestivalStats {
  name: string;
  listedBusinesses: string[];
  contactsFromFestivalPage: number;
  contactsFromFestivalQr: number;
  contactsToListedBusinesses: number;
  /** Festival QR taps for every business on the festival page, including those with none. */
  qrByBusiness: NameCount[];
}

/** Aggregated contact taps for the pilot dashboard. A tap is a potential contact, not a confirmed message or sale. */
export interface PilotStats {
  generatedAt: string;
  days: number | null;
  publishedBusinesses: number;
  publishedProducts: number;
  totalContacts: number;
  contactsWhatsApp: number;
  contactsInstagram: number;
  byBusiness: NameCount[];
  topProducts: NameCount[];
  byArrival: NameCount[];
  byDay: DayCount[];
  festival: FestivalStats | null;
}

/** The signed-in person: their verified email, whether they are an admin and the business they own, if any. */
export interface MeBusiness {
  id: number;
  slug: string;
  nameEn: string;
  nameAr: string | null;
}

export interface Me {
  email: string;
  isAdmin: boolean;
  business: MeBusiness | null;
}

export interface OwnerLink {
  id: number;
  email: string;
  businessId: number;
  businessName: string;
}

export interface AdminBusiness {
  id: number;
  slug: string;
  nameEn: string;
  isPublished: boolean;
}

/** The saved list as the API stores it for a signed-in visitor. */
export interface SavedStateDto {
  businesses: string[];
  products: { slug: string; id: number }[];
}

export interface ReviewView {
  id: number;
  name: string;
  stars: number;
  comment: string | null;
  createdAt: string;
}

/** What anyone may see about a product. There is deliberately no dislike figure here. */
export interface FeedbackView {
  likes: number;
  reviewCount: number;
  averageStars: number | null;
  reviews: ReviewView[];
}

export interface MyReview {
  id: number;
  stars: number;
  comment: string | null;
  displayName: string;
}

export interface MyFeedback {
  vote: number;
  review: MyReview | null;
  /** The name this account used in its most recent review, to pre-fill the form. Null if it has none. */
  suggestedName: string | null;
}

export interface TopLikedProduct {
  productId: number;
  name: string;
  nameAr: string | null;
  businessSlug: string;
  businessName: string;
  businessNameAr: string | null;
  image: string | null;
  likes: number;
}

/** Per-product figures shown only to the owner of that business and to the admin. */
export interface ProductFeedbackRow {
  productId: number;
  product: string;
  business: string;
  likes: number;
  dislikes: number;
  reviews: number;
  averageStars: number | null;
}
