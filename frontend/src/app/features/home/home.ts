import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';
import { BusinessSummary, LookupItem } from '../../core/models';
import { BusinessCard } from '../../shared/business-card';
import { Loading } from '../../shared/loading';

@Component({
  selector: 'app-home',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    TranslatePipe,
    BusinessCard,
    Loading,
  ],
  template: `
    <section class="hero">
      <div class="page hero-inner">
        <h1>{{ 'home.heroTitle' | translate }}</h1>
        <p class="sub">{{ 'home.heroSubtitle' | translate }}</p>

        <form class="search" (ngSubmit)="search()">
          <mat-form-field appearance="outline" class="field" subscriptSizing="dynamic">
            <mat-label>{{ 'home.searchLabel' | translate }}</mat-label>
            <input matInput name="q" [(ngModel)]="query" [placeholder]="'home.searchPlaceholder' | translate" />
          </mat-form-field>
          <button mat-flat-button type="submit">{{ 'home.searchButton' | translate }}</button>
        </form>
      </div>
    </section>

    <section class="liwa">
      <div class="page liwa-inner">
        <div class="liwa-text">
          <h2>{{ 'home.liwaTitle' | translate }}</h2>
          <p>{{ 'home.liwaText' | translate }}</p>
        </div>
        <a mat-flat-button routerLink="/events/liwa-festival">{{ 'home.liwaButton' | translate }}</a>
      </div>
    </section>

    <div class="page">
      @if (categories().length) {
        <h2>{{ 'home.categories' | translate }}</h2>
        <div class="chips">
          @for (c of categories(); track c.id) {
            <a mat-stroked-button class="chip-link" routerLink="/businesses" [queryParams]="{ category: c.id }">{{ c.name }}</a>
          }
        </div>
      }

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

      <p class="note">{{ 'home.demoNote' | translate }}</p>
    </div>
  `,
  styles: `
    .hero {
      background: linear-gradient(135deg, var(--mat-sys-primary-container), var(--mat-sys-tertiary-container));
    }
    .hero-inner {
      padding-block: 32px;
    }
    h1 {
      margin: 0 0 8px;
      font: var(--mat-sys-headline-medium);
    }
    .sub {
      margin: 0 0 20px;
      max-inline-size: 38em;
    }
    .search {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: flex-start;
    }
    .field {
      flex: 1 1 260px;
      background: var(--mat-sys-surface);
      border-radius: 8px;
    }
    .liwa {
      background: var(--mat-sys-surface-container);
    }
    .liwa-inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px 24px;
      padding-block: 16px;
    }
    .liwa-text {
      flex: 1 1 300px;
    }
    .liwa-text h2 {
      margin: 0 0 4px;
    }
    .liwa-text p {
      margin: 0;
    }
    h2 {
      font: var(--mat-sys-title-large);
      margin: 24px 0 12px;
    }
    .chips {
      display: block;
    }
    .chip-link {
      margin-inline-end: 8px;
      margin-block-end: 8px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 16px;
    }
    .all {
      text-align: center;
      margin: 24px 0;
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
