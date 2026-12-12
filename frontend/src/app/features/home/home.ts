import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';
import { BusinessSummary, LookupItem } from '../../core/models';
import { BusinessCard } from '../../shared/business-card';
import { Loading } from '../../shared/loading';

/** A small picture for each category, keyed by the seeded category id. */
const CATEGORY_ICONS: Record<number, string> = { 1: '🍰', 2: '🕯️', 3: '🌿', 4: '📚', 5: '🎨', 6: '✨' };

@Component({
  selector: 'app-home',
  imports: [FormsModule, RouterLink, MatButtonModule, TranslatePipe, BusinessCard, Loading],
  template: `
    <section class="hero">
      <div class="page hero-inner">
        <p class="eyebrow">{{ 'home.eyebrow' | translate }}</p>
        <h1>{{ 'home.heroTitle' | translate }}</h1>
        <p class="sub">{{ 'home.heroSubtitle' | translate }}</p>

        <form class="search" (ngSubmit)="search()">
          <label class="visually-hidden" for="q">{{ 'home.searchLabel' | translate }}</label>
          <span class="search-icon" aria-hidden="true">🔍</span>
          <input id="q" name="q" type="search" [(ngModel)]="query" [placeholder]="'home.searchPlaceholder' | translate" autocomplete="off" />
          <button class="go" type="submit">{{ 'home.searchButton' | translate }}</button>
        </form>
      </div>
      <svg class="dunes" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 70 C240 10 420 20 640 60 C860 100 1100 90 1440 30 V120 H0 Z" fill="#f0d3a6" opacity="0.7" />
        <path d="M0 95 C260 50 480 60 720 90 C960 120 1200 105 1440 70 V120 H0 Z" fill="#fcf8f1" />
      </svg>
    </section>

    <div class="page">
      @if (categories().length) {
        <h2>{{ 'home.categories' | translate }}</h2>
        <div class="tiles">
          @for (c of categories(); track c.id) {
            <a class="tile" routerLink="/businesses" [queryParams]="{ category: c.id }">
              <span class="tile-icon" aria-hidden="true">{{ icon(c.id) }}</span>
              <span class="tile-name">{{ c.name }}</span>
            </a>
          }
        </div>
      }

      <section class="liwa">
        <div class="liwa-text">
          <p class="liwa-eyebrow">{{ 'home.liwaEyebrow' | translate }}</p>
          <h2>{{ 'home.liwaTitle' | translate }}</h2>
          <p>{{ 'home.liwaText' | translate }}</p>
        </div>
        <a class="liwa-button" routerLink="/events/liwa-festival">{{ 'home.liwaButton' | translate }} →</a>
      </section>

      <h2>{{ 'home.featured' | translate }}</h2>
      @if (loading()) {
        <app-loading />
      } @else if (failed()) {
        <div class="state-message">
          <p>{{ 'state.error' | translate }}</p>
          <button mat-stroked-button type="button" (click)="load()">{{ 'state.retry' | translate }}</button>
        </div>
      } @else {
        <div class="grid">
          @for (b of featured(); track b.id) {
            <app-business-card [business]="b" />
          }
        </div>
        <p class="all">
          <a mat-flat-button routerLink="/businesses">{{ 'home.browseAll' | translate }}</a>
        </p>
      }

      <h2>{{ 'home.how.title' | translate }}</h2>
      <ol class="steps">
        <li>
          <span class="num">1</span>
          <h3>{{ 'home.how.1' | translate }}</h3>
          <p>{{ 'home.how.1text' | translate }}</p>
        </li>
        <li>
          <span class="num">2</span>
          <h3>{{ 'home.how.2' | translate }}</h3>
          <p>{{ 'home.how.2text' | translate }}</p>
        </li>
        <li>
          <span class="num">3</span>
          <h3>{{ 'home.how.3' | translate }}</h3>
          <p>{{ 'home.how.3text' | translate }}</p>
        </li>
      </ol>

      <p class="note">{{ 'home.demoNote' | translate }}</p>
    </div>
  `,
  styles: `
    .hero {
      position: relative;
      background:
        radial-gradient(circle at 85% 10%, rgba(242, 184, 75, 0.55), transparent 38%),
        linear-gradient(180deg, #fde9cf 0%, #fcf1de 70%, #fcf8f1 100%);
    }
    .hero-inner {
      position: relative;
      z-index: 1;
      padding-block: 20px 44px;
    }
    .eyebrow {
      display: inline-block;
      margin: 0 0 12px;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.7);
      color: var(--mat-sys-primary);
      font: var(--mat-sys-label-medium);
      font-weight: 600;
      letter-spacing: 0.04em;
    }
    h1 {
      margin: 0 0 12px;
      font: var(--mat-sys-headline-large);
      font-weight: 700;
      font-size: clamp(2rem, 6vw, 3.2rem);
      line-height: 1.1;
      color: var(--dh-ink);
      max-inline-size: 16em;
    }
    .sub {
      margin: 0 0 16px;
      max-inline-size: 36em;
      font-size: 1.05rem;
      line-height: 1.55;
      color: var(--mat-sys-on-surface-variant);
    }
    .search {
      display: flex;
      align-items: center;
      gap: 8px;
      max-inline-size: 560px;
      padding: 6px 6px 6px 16px;
      padding-inline: 16px 6px;
      border-radius: 999px;
      background: #fff;
      box-shadow: var(--dh-shadow);
      border: 1px solid var(--mat-sys-outline-variant);
    }
    .search:focus-within {
      border-color: var(--mat-sys-primary);
      box-shadow: 0 0 0 3px rgba(154, 74, 28, 0.2), var(--dh-shadow);
    }
    .search input {
      flex: 1;
      min-inline-size: 0;
      border: 0;
      outline: 0;
      background: transparent;
      font: var(--mat-sys-body-large);
      color: var(--dh-ink);
      padding-block: 10px;
    }
    .go {
      border: 0;
      cursor: pointer;
      padding: 12px 22px;
      border-radius: 999px;
      background: var(--mat-sys-primary);
      color: #fff;
      font: var(--mat-sys-label-large);
      font-weight: 600;
    }
    .go:hover {
      background: #823d15;
    }
    .visually-hidden {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .dunes {
      position: absolute;
      inset-inline: 0;
      inset-block-end: -1px;
      inline-size: 100%;
      block-size: 40px;
    }
    h2 {
      margin: 20px 0 12px;
      font: var(--mat-sys-headline-small);
      font-weight: 600;
    }
    .tiles {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 12px;
    }
    .tile {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px;
      border-radius: 16px;
      background: var(--mat-sys-surface-container-lowest);
      border: 1px solid var(--mat-sys-outline-variant);
      text-decoration: none;
      color: var(--dh-ink);
      transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s;
    }
    .tile:hover {
      transform: translateY(-2px);
      box-shadow: var(--dh-shadow);
      border-color: var(--mat-sys-primary);
    }
    .tile-icon {
      display: grid;
      place-items: center;
      flex: 0 0 auto;
      inline-size: 40px;
      block-size: 40px;
      border-radius: 12px;
      background: var(--mat-sys-primary-container);
      font-size: 1.3rem;
    }
    .tile-name {
      font: var(--mat-sys-label-large);
      font-weight: 600;
      line-height: 1.25;
    }
    .liwa {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px 24px;
      margin-block-start: 24px;
      padding: 24px;
      border-radius: 24px;
      color: #fff;
      background:
        radial-gradient(circle at 100% 0%, rgba(242, 184, 75, 0.35), transparent 45%),
        linear-gradient(135deg, var(--dh-teal-deep), #14787b);
      box-shadow: var(--dh-shadow);
    }
    .liwa-text {
      flex: 1 1 280px;
    }
    .liwa-eyebrow {
      margin: 0 0 6px;
      color: #f6d58f;
      font: var(--mat-sys-label-medium);
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .liwa h2 {
      margin: 0 0 6px;
      font-size: 1.6rem;
    }
    .liwa p {
      margin: 0;
      line-height: 1.55;
      color: #e3f4f3;
    }
    .liwa .liwa-eyebrow {
      color: #f6d58f;
    }
    .liwa-button {
      padding: 12px 22px;
      border-radius: 999px;
      background: #fff;
      color: var(--dh-teal-deep);
      text-decoration: none;
      font: var(--mat-sys-label-large);
      font-weight: 700;
    }
    .liwa-button:hover {
      background: #fff3d6;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 20px;
    }
    .all {
      text-align: center;
      margin: 20px 0 0;
    }
    .steps {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .steps li {
      padding: 20px;
      border-radius: 20px;
      background: var(--mat-sys-surface-container);
    }
    .steps h3 {
      margin: 10px 0 4px;
      font: var(--mat-sys-title-medium);
      font-weight: 600;
    }
    .steps p {
      margin: 0;
      line-height: 1.5;
      color: var(--mat-sys-on-surface-variant);
    }
    .num {
      display: inline-grid;
      place-items: center;
      inline-size: 32px;
      block-size: 32px;
      border-radius: 50%;
      background: var(--mat-sys-primary);
      color: #fff;
      font-weight: 700;
    }
    .note {
      margin-block: 24px 0;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class Home {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);

  protected query = '';
  protected readonly categories = signal<LookupItem[]>([]);
  protected readonly featured = signal<BusinessSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  constructor() {
    // Reload when the language changes so names and descriptions follow it.
    effect(() => {
      this.language.current();
      untracked(() => this.load());
    });
  }

  protected icon(id: number): string {
    return CATEGORY_ICONS[id] ?? '✨';
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);

    this.api.categories().subscribe({
      next: (items) => this.categories.set(items),
      error: () => this.categories.set([]),
    });

    this.api.businesses({ pageSize: 6 }).subscribe({
      next: (result) => {
        this.featured.set(result.items);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  protected search(): void {
    this.router.navigate(['/businesses'], { queryParams: { q: this.query.trim() || null } });
  }
}
