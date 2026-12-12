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
