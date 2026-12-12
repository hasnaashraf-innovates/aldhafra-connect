import { Component, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { BusinessSummary } from '../core/models';

@Component({
  selector: 'app-business-card',
  imports: [MatCardModule, RouterLink, TranslatePipe],
  template: `
    <a class="card-link" [routerLink]="['/businesses', business().slug]">
      <mat-card appearance="outlined" class="card">
        @if (business().imageUrl) {
          <img class="photo" [src]="business().imageUrl" [alt]="business().name" loading="lazy" />
        } @else {
          <div class="photo placeholder" aria-hidden="true"></div>
        }
        <mat-card-content class="body">
          <h3 class="name">{{ business().name }}</h3>
          <p class="meta">{{ business().category.name }} · {{ business().area.name }}</p>
          <p class="desc">{{ business().description }}</p>
          @if (business().offer) {
            <p class="offer">{{ business().offer }}</p>
          }
          @if (business().productCount > 0) {
            <p class="count">
              {{
                (business().productCount === 1 ? 'list.productsOne' : 'list.products')
                  | translate: { count: business().productCount }
              }}
            </p>
          }
        </mat-card-content>
      </mat-card>
    </a>
  `,
  styles: `
    .card-link {
      display: block;
      text-decoration: none;
      color: inherit;
      block-size: 100%;
    }
    .card {
      block-size: 100%;
      overflow: hidden;
    }
    .photo {
      display: block;
      inline-size: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
      background: var(--mat-sys-surface-container-high);
    }
    .placeholder {
      background: linear-gradient(135deg, var(--mat-sys-primary-container), var(--mat-sys-tertiary-container));
    }
    .body {
      padding-block: 12px;
    }
    .name {
      margin: 0 0 4px;
      font: var(--mat-sys-title-medium);
    }
    .meta {
      margin: 0 0 8px;
      font: var(--mat-sys-label-medium);
      color: var(--mat-sys-primary);
    }
    .desc {
      margin: 0;
      color: var(--mat-sys-on-surface-variant);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .offer {
      margin: 8px 0 0;
      padding: 4px 10px;
      border-radius: 8px;
      font: var(--mat-sys-label-medium);
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }
    .count {
      margin: 8px 0 0;
      font: var(--mat-sys-label-small);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class BusinessCard {
  readonly business = input.required<BusinessSummary>();
}
