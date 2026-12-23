import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { LanguageService } from './language.service';
import { Observable, map } from 'rxjs';
import { AdminBusiness, BusinessDetail, BusinessQuery, BusinessSummary, EventDetail, FeedbackView, LookupItem, Me, MyFeedback, MyReview, OwnerLink, PagedResult, PilotStats, ProductFeedbackRow, SavedStateDto, TopLikedProduct } from './models';
import { SourceService } from './source.service';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly language = inject(LanguageService);
  private readonly sources = inject(SourceService);

  private get base(): string {
    return environment.apiUrl.replace(/\/+$/, '');
  }

  /** Categories in alphabetical order, with "Other" always last. */
  categories(): Observable<LookupItem[]> {
    return this.http
      .get<LookupItem[]>(`${this.base}/api/categories`, { params: this.langParams() })
      .pipe(map((items) => sortCategories(items)));
  }

  areas(): Observable<LookupItem[]> {
    return this.http.get<LookupItem[]>(`${this.base}/api/areas`, { params: this.langParams() });
  }

  businesses(query: BusinessQuery): Observable<PagedResult<BusinessSummary>> {
    let params = this.langParams();
    if (query.category) params = params.set('category', query.category);
    if (query.area) params = params.set('area', query.area);
    if (query.q?.trim()) params = params.set('q', query.q.trim());
    if (query.page) params = params.set('page', query.page);
    if (query.pageSize) params = params.set('pageSize', query.pageSize);
    return this.http.get<PagedResult<BusinessSummary>>(`${this.base}/api/businesses`, { params });
  }

  business(slug: string): Observable<BusinessDetail> {
    return this.http.get<BusinessDetail>(`${this.base}/api/businesses/${encodeURIComponent(slug)}`, {
      params: this.langParams(),
    });
  }

  event(slug: string): Observable<EventDetail> {
    return this.http.get<EventDetail>(`${this.base}/api/events/${encodeURIComponent(slug)}`, {
      params: this.langParams(),
    });
  }

  /** The festival's businesses with English names, to match the names the pilot figures use. */
  festivalBusinessSlugs(): Observable<Record<string, string>> {
    return this.http
      .get<EventDetail>(`${this.base}/api/events/liwa-festival`, { params: new HttpParams().set('lang', 'en') })
      .pipe(map((e) => Object.fromEntries(e.businesses.map((b) => [b.name, b.slug]))));
  }

  /** Aggregated contact counts for the pilot dashboard. */
  stats(days: number | null, today = false): Observable<PilotStats> {
    let params = new HttpParams();
    if (today) {
      params = params.set("today", true);
    } else if (days) {
      params = params.set("days", days);
    }
    return this.http.get<PilotStats>(`${this.base}/api/stats/pilot`, { params });
  }

  /** Who is signed in. The sign-in interceptor adds the token. */
  me(): Observable<Me> {
    return this.http.get<Me>(`${this.base}/api/me`);
  }

  /** The signed-in owner's own contact counts. */
  ownerStats(days: number | null, today = false): Observable<PilotStats> {
    let params = new HttpParams();
    if (today) {
      params = params.set('today', true);
    } else if (days) {
      params = params.set('days', days);
    }
    return this.http.get<PilotStats>(`${this.base}/api/owner/stats`, { params });
  }

  /** The signed-in visitor's saved list, kept on the server so it follows them to another phone. */
  savedList(): Observable<SavedStateDto> {
    return this.http.get<SavedStateDto>(`${this.base}/api/me/saved`);
  }

  replaceSavedList(state: SavedStateDto): Observable<SavedStateDto> {
    return this.http.put<SavedStateDto>(`${this.base}/api/me/saved`, state);
  }

  /** Public: like count and published reviews of a product. */
  feedback(productId: number): Observable<FeedbackView> {
    return this.http.get<FeedbackView>(`${this.base}/api/products/${productId}/feedback`);
  }

  topLiked(): Observable<TopLikedProduct[]> {
    return this.http.get<TopLikedProduct[]>(`${this.base}/api/stats/top-liked`);
  }

  myFeedback(productId: number): Observable<MyFeedback> {
    return this.http.get<MyFeedback>(`${this.base}/api/me/products/${productId}/feedback`);
  }

  vote(productId: number, value: number): Observable<unknown> {
    return this.http.put(`${this.base}/api/me/products/${productId}/vote`, { value });
  }

  saveReview(productId: number, stars: number, comment: string, displayName: string): Observable<MyReview> {
    return this.http.put<MyReview>(`${this.base}/api/me/products/${productId}/review`, { stars, comment, displayName });
  }

  deleteMyReview(productId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/me/products/${productId}/review`);
  }

  adminDeleteReview(reviewId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/admin/reviews/${reviewId}`);
  }

  /** Owner (own business) or admin (all): likes, dislikes and reviews per product. */
  ownerFeedback(): Observable<ProductFeedbackRow[]> {
    return this.http.get<ProductFeedbackRow[]>(`${this.base}/api/owner/feedback`);
  }

  adminBusinesses(): Observable<AdminBusiness[]> {
    return this.http.get<AdminBusiness[]>(`${this.base}/api/admin/businesses`);
  }

  adminOwners(): Observable<OwnerLink[]> {
    return this.http.get<OwnerLink[]>(`${this.base}/api/admin/owners`);
  }

  adminAddOwner(email: string, businessId: number): Observable<OwnerLink> {
    return this.http.post<OwnerLink>(`${this.base}/api/admin/owners`, { email, businessId });
  }

  adminRemoveOwner(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/admin/owners/${id}`);
  }

  /** The display name of a business or an event, for printable pages. */
  titleOf(kind: 'business' | 'event', slug: string): Observable<string> {
    return kind === 'event'
      ? this.event(slug).pipe(map((e) => e.name))
      : this.business(slug).pipe(map((b) => b.name));
  }

  /**
   * Full address of the tracked contact link. The API records a contact click and then sends the
   * visitor to the business on WhatsApp or Instagram.
   */
  /**
   * Where a contact button opens. On a phone it stays in the same tab, so WhatsApp or Instagram opens from it
   * and no blank tab is left behind; on a computer it opens a new tab so the site stays open.
   */
  readonly contactTarget: '_self' | '_blank' =
    typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? '_self' : '_blank';

  /** The link to a product that chat apps show as a picture preview. */
  productShareLink(productId: number): string {
    return `${this.base}/api/share/product/${productId}`;
  }

  contactLink(contactUrl: string, source: string, productId?: number): string {
    // A visit that started from a QR code keeps that source, so scans can be counted.
    const params = new URLSearchParams({ source: this.sources.resolve(source) });
    if (productId) params.set('productId', String(productId));
    return `${this.base}${contactUrl}?${params.toString()}`;
  }

  private langParams(): HttpParams {
    return new HttpParams().set('lang', this.language.current());
  }
}

/** The category called "Other" has this id in the seed data. */
const OTHER_CATEGORY_ID = 6;

function sortCategories(items: LookupItem[]): LookupItem[] {
  return [...items].sort((a, b) => {
    if (a.id === OTHER_CATEGORY_ID) return 1;
    if (b.id === OTHER_CATEGORY_ID) return -1;
    const locale = /[\u0600-\u06FF]/.test(a.name) ? 'ar' : 'en';
    return a.name.localeCompare(b.name, locale);
  });
}
