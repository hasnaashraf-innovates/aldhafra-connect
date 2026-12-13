import { Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';
import { BusinessDetail } from '../../core/models';
import { OwnerOffer } from './owner-offer';
import { HeartButton } from '../../shared/heart-button';
import { Loading } from '../../shared/loading';

@Component({
  selector: 'app-business-detail',
  imports: [RouterLink, MatButtonModule, TranslatePipe, Loading, HeartButton, OwnerOffer],
  template: `
    <div class="page">
      <a class="back" routerLink="/businesses">← {{ 'detail.back' | translate }}</a>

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
              <div class="gallery">
                <img class="hero-photo" [src]="selectedImage() ?? b.images[0]" [alt]="b.name" />
                @if (b.images.length > 1) {
                  <div class="thumbs">
                    @for (img of b.images; track img) {
                      <button
                        type="button"
                        class="thumb"
                        [class.active]="(selectedImage() ?? b.images[0]) === img"
                        (click)="selectedImage.set(img)"
                        [attr.aria-label]="b.name"
                      >
                        <img [src]="img" alt="" loading="lazy" />
                      </button>
                    }
                  </div>
                }
              </div>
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
                <div class="products">
                  @for (p of b.products; track p.id) {
                    <article class="product">
                      <span class="product-heart"><app-heart kind="product" [slug]="b.slug" [productId]="p.id" /></span>
                      @if (p.images.length) {
                        <img class="product-photo" [src]="p.images[0]" [alt]="p.name" loading="lazy" />
                      }
                      <div class="product-body">
                        <h3>{{ p.name }}</h3>
                        <p class="text small">{{ p.description }}</p>
                        <div class="tags">
                          @if (p.priceFrom !== null) {
                            <span class="price">{{ p.priceFrom }} AED</span>
                          }
                          @if (p.isCustomisable) {
                            <span class="tag">{{ 'detail.customisable' | translate }}</span>
                          }
                        </div>
                        @if (b.contactUrl; as contactUrl) {
                          <a class="ask" [href]="api.contactLink(contactUrl, 'product', p.id)" target="_blank" rel="noopener">
                            {{ 'detail.askAbout' | translate }}
                          </a>
                        }
                      </div>
                    </article>
                  }
                </div>
              }
            </section>

            <p class="share">
              <a mat-stroked-button [routerLink]="['/poster/business', b.slug]">{{ 'detail.qr' | translate }}</a>
            </p>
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
                  target="_blank"
                  rel="noopener"
                >
                  {{ (b.contactChannel === 'instagram' ? 'detail.contactInstagram' : 'detail.contactWhatsapp') | translate }}
                </a>
                <p class="note">{{ 'detail.contactNote' | translate }}</p>
              } @else {
                <p class="note">{{ 'detail.contactUnavailable' | translate }}</p>
              }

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
    .gallery {
      margin-block-end: 8px;
    }
    .hero-photo {
      display: block;
      inline-size: 100%;
      aspect-ratio: 4 / 3;
      max-block-size: 520px;
      object-fit: cover;
      border-radius: 24px;
      box-shadow: var(--dh-shadow);
      background: var(--mat-sys-surface-container-high);
    }
    .thumbs {
      display: flex;
      gap: 8px;
      margin-block-start: 10px;
      overflow-x: auto;
      padding-block: 2px 6px;
    }
    .thumb {
      flex: 0 0 auto;
      inline-size: 68px;
      block-size: 68px;
      padding: 0;
      border: 3px solid transparent;
      border-radius: 14px;
      overflow: hidden;
      cursor: pointer;
      background: none;
      opacity: 0.75;
      transition: opacity 0.15s, border-color 0.15s;
    }
    .thumb:hover {
      opacity: 1;
    }
    .thumb.active {
      border-color: var(--mat-sys-primary);
      opacity: 1;
    }
    .thumb img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
      display: block;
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
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-block: 2px 12px;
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
    .share {
      margin: 28px 0 0;
      text-align: center;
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
  protected readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly language = inject(LanguageService);
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });

  protected readonly business = signal<BusinessDetail | null>(null);
  protected readonly selectedImage = signal<string | null>(null);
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
