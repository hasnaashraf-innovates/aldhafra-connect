import { Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';
import { BusinessDetail } from '../../core/models';
import { Loading } from '../../shared/loading';

@Component({
  selector: 'app-business-detail',
  imports: [RouterLink, MatButtonModule, MatCardModule, TranslatePipe, Loading],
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
        <header>
          <h1>{{ b.name }}</h1>
          <p class="meta">{{ b.category.name }} · {{ b.area.name }}</p>
        </header>

        @if (b.images.length) {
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
        }

        <section>
          <h2>{{ 'detail.about' | translate }}</h2>
          <p class="text">{{ b.description }}</p>
          @if (b.serviceArea) {
            <p class="text">
              <strong>{{ 'detail.delivery' | translate }}:</strong> {{ b.serviceArea }}
            </p>
          }
        </section>

        @if (b.offer) {
          <section class="offer">
            <strong>{{ 'detail.offer' | translate }}:</strong> {{ b.offer }}
          </section>
        }

        <section class="contact">
          @if (b.contactUrl; as contactUrl) {
            <a mat-flat-button class="contact-button" [href]="api.contactLink(contactUrl, 'profile')" target="_blank" rel="noopener">
              {{ (b.contactChannel === 'instagram' ? 'detail.contactInstagram' : 'detail.contactWhatsapp') | translate }}
            </a>
            <p class="note">{{ 'detail.contactNote' | translate }}</p>
          } @else {
            <p class="note">{{ 'detail.contactUnavailable' | translate }}</p>
          }
        </section>

        <section>
          <h2>{{ 'detail.products' | translate }}</h2>
          @if (!b.products.length) {
            <p class="text">{{ 'detail.noProducts' | translate }}</p>
          } @else {
            <div class="products">
              @for (p of b.products; track p.id) {
                <mat-card appearance="outlined" class="product">
                  @if (p.images.length) {
                    <img class="product-photo" [src]="p.images[0]" [alt]="p.name" loading="lazy" />
                  }
                  <mat-card-content class="product-body">
                    <h3>{{ p.name }}</h3>
                    <p class="text">{{ p.description }}</p>
                    @if (p.priceFrom !== null) {
                      <p class="price">{{ p.priceFrom }} AED</p>
                    }
                    @if (p.isCustomisable) {
                      <p class="tag">{{ 'detail.customisable' | translate }}</p>
                    }
                    @if (b.contactUrl; as contactUrl) {
                      <a mat-stroked-button [href]="api.contactLink(contactUrl, 'product', p.id)" target="_blank" rel="noopener">
                        {{ 'detail.askAbout' | translate }}
                      </a>
                    }
                  </mat-card-content>
                </mat-card>
              }
            </div>
          }
        </section>
        <p class="share">
          <a mat-stroked-button [routerLink]="['/poster/business', b.slug]">{{ 'detail.qr' | translate }}</a>
        </p>
      }
    </div>
  `,
  styles: `
    .back {
      display: inline-block;
      margin-block-end: 8px;
      text-decoration: none;
    }
    h1 {
      font: var(--mat-sys-headline-medium);
      margin: 0;
    }
    h2 {
      font: var(--mat-sys-title-large);
      margin: 24px 0 8px;
    }
    h3 {
      font: var(--mat-sys-title-medium);
      margin: 0 0 4px;
    }
    .meta {
      margin: 4px 0 16px;
      color: var(--mat-sys-primary);
    }
    .hero-photo {
      display: block;
      inline-size: 100%;
      max-block-size: 480px;
      object-fit: cover;
      border-radius: 12px;
      background: var(--mat-sys-surface-container-high);
    }
    .thumbs {
      display: flex;
      gap: 8px;
      margin-block-start: 8px;
      overflow-x: auto;
      padding-block-end: 4px;
    }
    .thumb {
      flex: 0 0 auto;
      inline-size: 72px;
      block-size: 72px;
      padding: 0;
      border: 2px solid transparent;
      border-radius: 8px;
      overflow: hidden;
      cursor: pointer;
      background: none;
    }
    .thumb.active {
      border-color: var(--mat-sys-primary);
    }
    .thumb img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
      display: block;
    }
    .text {
      margin: 0 0 8px;
      line-height: 1.5;
    }
    .offer {
      margin-block: 16px 0;
      padding: 12px 16px;
      border-radius: 12px;
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
      line-height: 1.5;
    }
    .share {
      margin: 24px 0 0;
      text-align: center;
    }
    .contact {
      margin-block: 20px;
      padding: 16px;
      border-radius: 12px;
      background: var(--mat-sys-surface-container);
      text-align: center;
    }
    .contact-button {
      inline-size: 100%;
      max-inline-size: 360px;
    }
    .note {
      margin: 8px 0 0;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .products {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 16px;
    }
    .product {
      overflow: hidden;
    }
    .product-photo {
      display: block;
      inline-size: 100%;
      aspect-ratio: 1;
      object-fit: cover;
      background: var(--mat-sys-surface-container-high);
    }
    .product-body {
      padding-block: 12px;
    }
    .price {
      font-weight: 500;
      margin: 0 0 4px;
    }
    .tag {
      display: inline-block;
      margin: 0 0 8px;
      padding: 2px 8px;
      border-radius: 999px;
      font: var(--mat-sys-label-small);
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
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
