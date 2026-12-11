import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { LanguageService } from './language.service';
import { BusinessDetail, BusinessQuery, BusinessSummary, LookupItem, PagedResult } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly language = inject(LanguageService);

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

  /**
   * Full address of the tracked contact link. The API records a contact click and then sends the
   * visitor to the business on WhatsApp or Instagram.
   */
  contactLink(contactUrl: string, source: string, productId?: number): string {
    const params = new URLSearchParams({ source });
    if (productId) params.set('productId', String(productId));
    return `${this.base}${contactUrl}?${params.toString()}`;
  }

  private langParams(): HttpParams {
    return new HttpParams().set('lang', this.language.current());
  }
}
