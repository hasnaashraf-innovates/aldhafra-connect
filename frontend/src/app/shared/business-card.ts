import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { BusinessSummary } from '../core/models';
import { HeartButton } from './heart-button';

@Component({
  selector: 'app-business-card',
  imports: [RouterLink, TranslatePipe, HeartButton],
  template: `
    <div class="wrap">
    <a class="card" [routerLink]="['/businesses', business().slug]">
      <div class="media">
        @if (business().imageUrl) {
          <img class="photo" [src]="business().imageUrl" [alt]="business().name" loading="lazy" />
        } @else {
          <div class="photo placeholder" aria-hidden="true"></div>
        }
        <span class="chip">{{ business().category.name }}</span>
        @if (business().offer) {
          <span class="ribbon">{{ business().offer }}</span>
        }
      </div>
      <div class="body">
        <h3 class="name">{{ business().name }}</h3>
        <p class="meta">📍 {{ business().area.name }}</p>
        <p class="desc">{{ business().description }}</p>
        <div class="foot">
          @if (business().productCount > 0) {
            <span class="count">
              {{
                (business().productCount === 1 ? 'list.productsOne' : 'list.products')
                  | translate: { count: business().productCount }
              }}
            </span>
          }
          <span class="view">{{ 'card.view' | translate }} →</span>
        </div>
      </div>
    </a>
    <span class="heart-pos"><app-heart kind="business" [slug]="business().slug" /></span>
    @if (festivalQr()) {
      <a
        class="qr-pos"
        [routerLink]="['/poster/business', business().slug]"
        [queryParams]="{ event: 'liwa-festival' }"
        [attr.aria-label]="'event.businessQr' | translate"
        [title]="'event.businessQr' | translate"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm9-2h2v2h-2v-2zm4 0h3v2h-3v-2zm-4 4h2v2h-2v-2zm3 0h2v4h-4v-2h2v-2zm-3-2h2v2h-2v-2z"
          />
        </svg>
      </a>
    }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .wrap {
      position: relative;
      block-size: 100%;
    }
    .heart-pos {
      position: absolute;
      inset-block-start: 10px;
      inset-inline-end: 10px;
      z-index: 2;
    }
    .qr-pos {
      position: absolute;
      inset-block-start: 10px;
      inset-inline-end: 56px;
      z-index: 2;
      display: grid;
      place-items: center;
      inline-size: 40px;
      block-size: 40px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.92);
      box-shadow: 0 1px 6px rgba(0, 0, 0, 0.25);
      color: var(--mat-sys-primary);
    }
    .qr-pos:hover {
      background: #fff;
    }
    .card {
      display: flex;
      flex-direction: column;
      block-size: 100%;
      overflow: hidden;
      border-radius: var(--dh-radius);
      background: var(--mat-sys-surface-container-lowest);
      border: 1px solid var(--mat-sys-outline-variant);
      box-shadow: var(--dh-shadow);
      text-decoration: none;
      color: inherit;
      transition: transform 0.18s ease, box-shadow 0.18s ease;
    }
    .card:hover {
      transform: translateY(-4px);
      box-shadow: var(--dh-shadow-hover);
    }
    .card:focus-visible {
      outline: 3px solid var(--mat-sys-primary);
      outline-offset: 2px;
    }
    .media {
      position: relative;
      overflow: hidden;
      background: var(--mat-sys-surface-container-high);
    }
    .photo {
      display: block;
      inline-size: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
      transition: transform 0.4s ease;
    }
    .card:hover .photo {
      transform: scale(1.04);
    }
    .placeholder {
      background: linear-gradient(135deg, var(--mat-sys-primary-container), var(--mat-sys-tertiary-container));
    }
    .chip {
      position: absolute;
      inset-block-start: 12px;
      inset-inline-start: 12px;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.92);
      color: var(--mat-sys-primary);
      font: var(--mat-sys-label-medium);
      font-weight: 600;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
    }
    .ribbon {
      position: absolute;
      inset-inline: 0;
      inset-block-end: 0;
      padding: 8px 14px;
      background: linear-gradient(0deg, rgba(11, 76, 79, 0.95), rgba(11, 76, 79, 0.75));
      color: #fff;
      font: var(--mat-sys-label-large);
      font-weight: 600;
    }
    .body {
      display: flex;
      flex-direction: column;
      flex: 1;
      padding: 16px 18px 18px;
    }
    .name {
      margin: 0 0 4px;
      font: var(--mat-sys-title-large);
      font-weight: 600;
      line-height: 1.2;
    }
    .meta {
      margin: 0 0 10px;
      font: var(--mat-sys-label-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    .desc {
      margin: 0 0 14px;
      line-height: 1.5;
      color: var(--mat-sys-on-surface-variant);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-block-start: auto;
      padding-block-start: 12px;
      border-block-start: 1px dashed var(--mat-sys-outline-variant);
    }
    .count {
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
      font: var(--mat-sys-label-small);
      font-weight: 600;
    }
    .view {
      margin-inline-start: auto;
      color: var(--mat-sys-primary);
      font: var(--mat-sys-label-large);
      font-weight: 600;
    }
  `,
})
export class BusinessCard {
  readonly business = input.required<BusinessSummary>();
  /** Shows a QR code button that opens the business's Liwa Festival poster. Used on the festival page. */
  readonly festivalQr = input(false);
}
