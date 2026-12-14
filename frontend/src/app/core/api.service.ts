import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { LanguageService } from './language.service';
import { Observable, map } from 'rxjs';
import { BusinessDetail, BusinessQuery, BusinessSummary, EventDetail, LookupItem, PagedResult, PilotStats } from './models';
import { SourceService } from './source.service';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly language = inject(LanguageService);
  private readonly sources = inject(SourceService);

  private get base(): string {
    return environment.apiUrl.replace(/\/+$/, '');
  }

  categories(): Observable<LookupItem[]> {
    return this.http.get<LookupItem[]>(`${this.base}/api/categories`, { params: this.langParams() });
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

  /** Aggregated contact counts for the pilot dashboard. */
  stats(days: number | null): Observable<PilotStats> {
    let params = new HttpParams();
    if (days) {
      params = params.set("days", days);
    }
    return this.http.get<PilotStats>(`${this.base}/api/stats/pilot`, { params });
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

  /**
   * Instagram cannot fill in a message from a link, so when someone asks about a product there
   * the enquiry text is copied, ready to paste into the chat. WhatsApp gets it in the link itself.
   */
  copyEnquiry(channel: string | null, productName: string, imageUrl?: string): void {
    if (channel !== 'instagram') return;
    const photo = imageUrl ? `\n${imageUrl.replace('f_auto,q_auto,w_1200', 'f_jpg,q_auto,w_800')}` : '';
    const text = `Hello, I found your business on Al Dhafra Connect. I am asking about: ${productName}${photo}`;
    navigator.clipboard?.writeText(text)?.catch(() => undefined);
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
