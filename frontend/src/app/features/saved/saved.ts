import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { EnquiryService } from '../../core/enquiry.service';
import { LanguageService } from '../../core/language.service';
import { BusinessDetail, BusinessSummary } from '../../core/models';
import { AuthService } from '../../core/auth.service';
import { SavedService } from '../../core/saved.service';
import { BusinessCard } from '../../shared/business-card';
import { HeartButton } from '../../shared/heart-button';
import { Loading } from '../../shared/loading';

interface SavedProductView {
  business: BusinessDetail;
  id: number;
  name: string;
  description: string;
  image: string | null;
  priceFrom: number | null;
}

/**
 * Hearted businesses and products. The list lives in this browser only (no account), and the details are
 * fetched again so they follow the chosen language.
 */
@Component({
  selector: 'app-saved',
  imports: [RouterLink, MatButtonModule, TranslatePipe, Loading, BusinessCard, HeartButton],
  template: `
    <div class="page">
      <h1>{{ 'saved.title' | translate }}</h1>
      @if (auth.isSignedIn()) {
        <p class="note">ℹ️ {{ 'saved.noteSignedIn' | translate }}</p>
      } @else {
        <p class="note">ℹ️ {{ 'saved.note' | translate }}</p>
        @if (auth.enabled) {
          <p class="note">
            <button mat-button type="button" (click)="auth.signIn('/saved')">{{ 'saved.signInHint' | translate }}</button>
          </p>
        }
      }

      @if (loading()) {
        <app-loading />
      } @else if (failed()) {
        <div class="state-message">
          <p>{{ 'state.error' | translate }}</p>
          <button mat-stroked-button type="button" (click)="load()">{{ 'state.retry' | translate }}</button>
        </div>
      } @else if (!businesses().length && !products().length) {
        <div class="empty">
          <p>{{ 'saved.empty' | translate }}</p>
          <a mat-flat-button routerLink="/businesses">{{ 'nav.browse' | translate }}</a>
        </div>
      } @else {
        @if (businesses().length) {
          <h2>{{ 'saved.businesses' | translate }}</h2>
          <div class="grid">
            @for (b of businesses(); track b.id) {
              <app-business-card [business]="b" />
            }
          </div>
        }

        @if (products().length) {
          <h2>{{ 'saved.products' | translate }}</h2>
          <div class="products">
            @for (p of products(); track p.business.slug + p.id) {
              <article class="product">
                <span class="heart-pos"><app-heart kind="product" [slug]="p.business.slug" [productId]="p.id" /></span>
                @if (p.image) {
                  <img class="photo" [src]="p.image" [alt]="p.name" loading="lazy" />
                }
                <div class="body">
                  <h3>{{ p.name }}</h3>
                  <a class="from" [routerLink]="['/businesses', p.business.slug]">{{ p.business.name }}</a>
                  <p class="text">{{ p.description }}</p>
                  @if (p.priceFrom !== null) {
                    <span class="price">{{ p.priceFrom }} AED</span>
                  }
                  @if (p.business.contactUrl; as contactUrl) {
                    <a
                      class="ask"
                      [href]="api.contactLink(contactUrl, 'product', p.id)"
                      [attr.target]="api.contactTarget"
                      rel="noopener"
                      (click)="enquiry.ask($event, p.business.contactChannel, p.id, p.name, api.contactLink(contactUrl, 'product', p.id))"
                    >
                      {{ 'detail.askAbout' | translate }}
                    </a>
                  }
                </div>
              </article>
            }
          </div>
        }

        @if (missing() > 0) {
          <p class="note">{{ 'saved.missing' | translate: { count: missing() } }}</p>
        }
      }
    </div>
  `,
  styles: `
    h1 {
      margin: 0 0 8px;
      font: var(--mat-sys-headline-large);
      font-weight: 700;
    }
    h2 {
      margin: 28px 0 12px;
      font: var(--mat-sys-headline-small);
      font-weight: 600;
    }
    .note {
      margin: 0 0 16px;
      padding: 10px 16px;
      border-radius: 12px;
      font: var(--mat-sys-body-small);
      line-height: 1.45;
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
    }
    .empty {
      display: grid;
      justify-items: start;
      gap: 12px;
      padding: 24px 0;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 20px;
    }
    .products {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 16px;
    }
    .product {
      position: relative;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border-radius: 20px;
      background: var(--mat-sys-surface-container-lowest);
      border: 1px solid var(--mat-sys-outline-variant);
      box-shadow: var(--dh-shadow);
    }
    .heart-pos {
      position: absolute;
      inset-block-start: 8px;
      inset-inline-end: 8px;
      z-index: 2;
    }
    .photo {
      display: block;
      inline-size: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 14px 16px 16px;
    }
    .body h3 {
      margin: 0;
      font: var(--mat-sys-title-medium);
      font-weight: 600;
    }
    .from {
      font: var(--mat-sys-label-large);
      font-weight: 600;
    }
    .text {
      margin: 0;
      line-height: 1.5;
      color: var(--mat-sys-on-surface-variant);
    }
    .price {
      font-weight: 600;
    }
    .ask {
      align-self: flex-start;
      margin-block-start: 6px;
      padding: 8px 16px;
      border-radius: 999px;
      border: 1px solid var(--mat-sys-primary);
      color: var(--mat-sys-primary);
      font: var(--mat-sys-label-large);
      font-weight: 600;
      text-decoration: none;
    }
    .ask:hover {
      background: var(--mat-sys-primary-container);
    }
  `,
})
export class Saved {
  protected readonly api = inject(ApiService);
  protected readonly enquiry = inject(EnquiryService);
  protected readonly auth = inject(AuthService);
  private readonly store = inject(SavedService);
  private readonly language = inject(LanguageService);

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly businesses = signal<BusinessSummary[]>([]);
  protected readonly products = signal<SavedProductView[]>([]);
  protected readonly missing = signal(0);

  constructor() {
    // Reload when the language changes or the saved list changes, so names follow the language.
    effect(() => {
      this.language.current();
      this.store.businesses();
      this.store.products();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    const savedBusinesses = this.store.businesses();
    const savedProducts = this.store.products();
    const slugs = [...new Set([...savedBusinesses, ...savedProducts.map((p) => p.slug)])];
    if (!slugs.length) {
      this.businesses.set([]);
      this.products.set([]);
      this.missing.set(0);
      this.loading.set(false);
      return;
    }
    this.failed.set(false);
    forkJoin(
      slugs.map((slug) =>
        this.api.business(slug).pipe(
          catchError((e) => of(e?.status === 404 ? ('gone' as const) : ('error' as const))),
        ),
      ),
    ).subscribe((results) => {
      if (results.every((r) => r === 'error')) {
        this.failed.set(true);
        this.loading.set(false);
        return;
      }
      const found = new Map<string, BusinessDetail>();
      results.forEach((r, i) => {
        if (typeof r !== 'string') found.set(slugs[i], r);
      });

      const cards: BusinessSummary[] = [];
      let missing = 0;
      for (const slug of savedBusinesses) {
        const b = found.get(slug);
        if (!b) {
          missing++;
          continue;
        }
        cards.push({
          id: b.id,
          slug: b.slug,
          name: b.name,
          description: b.description,
          category: b.category,
          area: b.area,
          serviceArea: b.serviceArea,
          imageUrl: b.images[0] ?? null,
          productCount: b.products.length,
          offer: b.offer,
        });
      }

      const items: SavedProductView[] = [];
      for (const sp of savedProducts) {
        const b = found.get(sp.slug);
        const p = b?.products.find((x) => x.id === sp.id);
        if (!b || !p) {
          missing++;
          continue;
        }
        items.push({
          business: b,
          id: p.id,
          name: p.name,
          description: p.description,
          image: p.images[0] ?? null,
          priceFrom: p.priceFrom,
        });
      }

      this.businesses.set(cards);
      this.products.set(items);
      this.missing.set(missing);
      this.loading.set(false);
    });
  }
}
