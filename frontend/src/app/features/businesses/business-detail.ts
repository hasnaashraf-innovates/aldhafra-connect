import { Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { EnquiryService } from '../../core/enquiry.service';
import { LanguageService } from '../../core/language.service';
import { BusinessDetail } from '../../core/models';
import { OwnerOffer } from './owner-offer';
import { Gallery } from '../../shared/gallery';
import { HeartButton } from '../../shared/heart-button';
import { Loading } from '../../shared/loading';
import { EqualRows } from '../../shared/equal-rows.directive';
import { ProductFeedback } from '../../shared/product-feedback';
import { ShareButton } from '../../shared/share-button';

@Component({
  selector: 'app-business-detail',
  imports: [RouterLink, MatButtonModule, TranslatePipe, Loading, HeartButton, OwnerOffer, Gallery, ProductFeedback, EqualRows, ShareButton],
  template: `
    <div class="page">
      <a class="back" [routerLink]="cameFromDashboard ? '/dashboard' : '/businesses'">← {{ (cameFromDashboard ? 'nav.dashboard' : 'detail.back') | translate }}</a>

      @if (loading()) {
        <app-loading />
      } @else if (notFound()) {
        <p class="state-message">{{ 'detail.notFound' | translate }}</p>
      } @else if (failed()) {
        <div class="state-message">
          <p>{{ 'state.error' | translate }}</p>
          <button mat-stroked-button type="button" (click)="load()">{{ 'state.retry' | translate }}</button>
        </div>
      } @else if (business(); as b) {
        <div class="layout">
          <div class="main">
            @if (b.images.length) {
              <app-gallery [images]="b.images" [alt]="b.name" />
            }

            <section class="block">
              <h2>{{ 'detail.about' | translate }}</h2>
              <p class="text">{{ b.description }}</p>
              @if (b.serviceArea) {
                <p class="delivery">
                  <span aria-hidden="true">🚚</span>
                  <span><strong>{{ 'detail.delivery' | translate }}:</strong> {{ b.serviceArea }}</span>
                </p>
              }
            </section>

            <section class="block">
              <h2>{{ 'detail.products' | translate }}</h2>
              @if (!b.products.length) {
                <p class="text">{{ 'detail.noProducts' | translate }}</p>
              } @else {
                @if (b.contactChannel === 'instagram' && b.contactUrl) {
                  <p class="note">{{ 'detail.instagramHint' | translate }}</p>
                }
                <div class="products" [appEqualRows]="['.product-name', '.product-desc', '.tags']">
                  @for (p of b.products; track p.id) {
                    <article class="product">
                      <span class="product-heart"><app-heart kind="product" [slug]="b.slug" [productId]="p.id" /></span>
                      @if (p.images.length) {
                        <img class="product-photo" [src]="p.images[0]" [alt]="p.name" loading="lazy" />
                      }
                      <div class="product-body">
                        <h3 class="product-name" [attr.title]="p.name">{{ p.name }}</h3>
                        <p class="text small product-desc" [attr.title]="p.description">{{ p.description }}</p>
                        <div class="tags">
                          @if (p.priceFrom !== null) {
                            <span class="price">{{ p.priceFrom }} AED</span>
                          }
                          @if (p.isCustomisable) {
                            <span class="tag">{{ 'detail.customisable' | translate }}</span>
                          }
                        </div>
                        <app-product-feedback [productId]="p.id" />
                        @if (b.contactUrl; as contactUrl) {
                          <a
                            class="ask"
                            [href]="api.contactLink(contactUrl, 'product', p.id)"
                            [attr.target]="api.contactTarget"
                            rel="noopener"
                            (click)="enquiry.ask($event, b.contactChannel, p.id, p.name, api.contactLink(contactUrl, 'product', p.id))"
                          >
                            {{ 'detail.askAbout' | translate }}
                          </a>
                        }
                      </div>
                    </article>
                  }
                </div>
              }
            </section>

          </div>

          <aside class="side">
            <div class="info">
              <span class="chip">{{ b.category.name }}</span>
              <div class="title-row">
                <h1>{{ b.name }}</h1>
                <app-heart kind="business" [slug]="b.slug" />
              </div>
              <p class="meta">📍 {{ b.area.name }}</p>

              @if (b.offer) {
                <div class="offer">
                  <strong>{{ 'detail.offer' | translate }}</strong>
                  <span>{{ b.offer }}</span>
                </div>
              }

              @if (b.contactUrl; as contactUrl) {
                <a
                  class="contact-button"
                  [class.instagram]="b.contactChannel === 'instagram'"
                  [href]="api.contactLink(contactUrl, 'profile')"
                  [attr.target]="api.contactTarget"
                  rel="noopener"
                >
                  {{ (b.contactChannel === 'instagram' ? 'detail.contactInstagram' : 'detail.contactWhatsapp') | translate }}
                </a>
                <p class="note">{{ 'detail.contactNote' | translate }}</p>
              } @else {
                <p class="note">{{ 'detail.contactUnavailable' | translate }}</p>
              }

              <app-share-button [name]="b.name" [slug]="b.slug" />

              <app-owner-offer [slug]="b.slug" />
            </div>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .title-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .product-heart {
      position: absolute;
      inset-block-start: 8px;
      inset-inline-end: 8px;
      z-index: 2;
    }
    .back {
      display: inline-block;
      margin-block-end: 12px;
      text-decoration: none;
      font: var(--mat-sys-label-large);
      font-weight: 500;
    }
    .layout {
      display: grid;
      grid-template-columns: 1fr;
      gap: 20px;
      align-items: start;
    }
    .side {
      order: -1;
    }
    .info {
      padding: 20px;
      border-radius: 24px;
      background: var(--mat-sys-surface-container-lowest);
      border: 1px solid var(--mat-sys-outline-variant);
      box-shadow: var(--dh-shadow);
    }
    .chip {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
      font: var(--mat-sys-label-medium);
      font-weight: 600;
    }
    h1 {
      margin: 10px 0 4px;
      font: var(--mat-sys-headline-medium);
      font-weight: 700;
      line-height: 1.15;
    }
    h2 {
      margin: 0 0 12px;
      font: var(--mat-sys-headline-small);
      font-weight: 600;
    }
    h3 {
      margin: 0 0 4px;
      font: var(--mat-sys-title-medium);
      font-weight: 600;
    }
    .meta {
      margin: 0 0 16px;
      color: var(--mat-sys-on-surface-variant);
    }
    .block {
      margin-block-start: 28px;
    }
    .text {
      margin: 0 0 10px;
      line-height: 1.65;
      color: var(--dh-ink);
    }
    .text.small {
      font-size: 0.92rem;
      color: var(--mat-sys-on-surface-variant);
    }
    .delivery {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      margin: 14px 0 0;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--mat-sys-surface-container);
      line-height: 1.5;
    }
    .offer {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-block: 0 16px;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
      line-height: 1.45;
    }
    .contact-button {
      display: block;
      padding: 14px 20px;
      border-radius: 999px;
      background: #1f9d55;
      color: #fff;
      text-align: center;
      text-decoration: none;
      font: var(--mat-sys-label-large);
      font-weight: 700;
      font-size: 1rem;
      box-shadow: 0 6px 16px rgba(31, 157, 85, 0.35);
      transition: transform 0.15s, box-shadow 0.15s;
    }
    .contact-button.instagram {
      background: linear-gradient(45deg, #f09433, #dc2743 55%, #bc1888);
      box-shadow: 0 6px 16px rgba(220, 39, 67, 0.3);
    }
    .contact-button:hover {
      transform: translateY(-2px);
    }
    .note {
      margin: 10px 0 0;
      font: var(--mat-sys-body-small);
      line-height: 1.45;
      color: var(--mat-sys-on-surface-variant);
      text-align: center;
    }
    .products {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 16px;
    }
    /* When someone opens the reviews of one product, the other cards keep their own height instead of stretching. */
    .products:has(.reviews) {
      align-items: start;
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
    .product-photo {
      display: block;
      inline-size: 100%;
      aspect-ratio: 1;
      object-fit: cover;
      background: var(--mat-sys-surface-container-high);
    }
    .product-body {
      display: flex;
      flex-direction: column;
      flex: 1;
      padding: 14px 16px 16px;
    }
    /* Name, description and tags are levelled row by row (see EqualRows), so the like, review and Ask rows line up without extra empty space. Long text ends in … and the full text shows on hover. */
    .product-name {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      overflow: hidden;
      line-height: 1.3;
      margin-block: 0 6px;
    }
    .product-desc {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 3;
      line-clamp: 3;
      overflow: hidden;
      line-height: 1.5;
      margin-block: 0 8px;
    }
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-block: 2px 4px;
    }
    .price {
      font-weight: 700;
      color: var(--mat-sys-primary);
    }
    .tag {
      padding: 2px 10px;
      border-radius: 999px;
      font: var(--mat-sys-label-small);
      font-weight: 600;
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }
    .ask {
      margin-block-start: auto;
      padding: 9px 14px;
      border-radius: 999px;
      border: 1.5px solid var(--mat-sys-primary);
      color: var(--mat-sys-primary);
      text-align: center;
      text-decoration: none;
      font: var(--mat-sys-label-large);
      font-weight: 600;
      transition: background 0.15s, color 0.15s;
    }
    .ask:hover {
      background: var(--mat-sys-primary);
      color: #fff;
    }
    @media (min-width: 900px) {
      .layout {
        grid-template-columns: minmax(0, 1fr) 340px;
        gap: 32px;
      }
      .side {
        order: 0;
        position: sticky;
        inset-block-start: 88px;
      }
    }
  `,
})

export class BusinessDetailPage {
  /** Set by the dashboard's business pills, so the back link returns there. */
  protected readonly cameFromDashboard = history.state?.from === 'dashboard';

  protected readonly api = inject(ApiService);
  protected readonly enquiry = inject(EnquiryService);
  private readonly route = inject(ActivatedRoute);
  private readonly language = inject(LanguageService);
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });

  protected readonly business = signal<BusinessDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly notFound = signal(false);

  constructor() {
    effect(() => {
      this.params();
      this.language.current();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    const slug = this.params().get('slug');
    if (!slug) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.failed.set(false);
    this.notFound.set(false);

    this.api.business(slug).subscribe({
      next: (business) => {
        this.business.set(business);
        this.loading.set(false);
      },
      error: (error) => {
        this.business.set(null);
        if (error?.status === 404) {
          this.notFound.set(true);
        } else {
          this.failed.set(true);
        }
        this.loading.set(false);
      },
    });
  }
}
