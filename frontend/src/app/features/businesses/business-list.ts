import { Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';
import { BusinessSummary, LookupItem } from '../../core/models';
import { BusinessCard } from '../../shared/business-card';
import { Loading } from '../../shared/loading';

const PAGE_SIZE = 12;

@Component({
  selector: 'app-business-list',
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    TranslatePipe,
    BusinessCard,
    Loading,
  ],
  template: `
    <div class="page">
      <h1>{{ 'list.title' | translate }}</h1>

      <form class="filters" (ngSubmit)="applyFilters()">
        <mat-form-field appearance="outline" class="filter search" subscriptSizing="dynamic">
          <mat-label>{{ 'list.search' | translate }}</mat-label>
          <input matInput name="q" [(ngModel)]="qInput" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter" subscriptSizing="dynamic">
          <mat-label>{{ 'list.category' | translate }}</mat-label>
          <mat-select name="category" [(ngModel)]="categoryInput" (selectionChange)="applyFilters()">
            <mat-option [value]="null">{{ 'list.all' | translate }}</mat-option>
            @for (c of categories(); track c.id) {
              <mat-option [value]="c.id">{{ c.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter" subscriptSizing="dynamic">
          <mat-label>{{ 'list.area' | translate }}</mat-label>
          <mat-select name="area" [(ngModel)]="areaInput" (selectionChange)="applyFilters()">
            <mat-option [value]="null">{{ 'list.all' | translate }}</mat-option>
            @for (a of areas(); track a.id) {
              <mat-option [value]="a.id">{{ a.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <div class="actions">
          <button mat-flat-button type="submit">{{ 'list.search' | translate }}</button>
          @if (hasFilters()) {
            <button mat-button type="button" (click)="clearFilters()">{{ 'list.clear' | translate }}</button>
          }
        </div>
      </form>

      @if (loading() && !items().length) {
        <app-loading />
      } @else if (failed()) {
        <div class="state-message">
          <p>{{ 'state.error' | translate }}</p>
          <button mat-stroked-button type="button" (click)="reload()">{{ 'state.retry' | translate }}</button>
        </div>
      } @else {
        <p class="count" aria-live="polite">
          {{ (total() === 1 ? 'list.countOne' : 'list.count') | translate: { count: total() } }}
        </p>

        @if (!items().length) {
          <p class="state-message">{{ 'list.noResults' | translate }}</p>
        } @else {
          <div class="grid">
            @for (b of items(); track b.id) {
              <app-business-card [business]="b" />
            }
          </div>

          @if (items().length < total()) {
            <p class="more">
              <button mat-stroked-button type="button" [disabled]="loading()" (click)="loadMore()">
                {{ 'list.loadMore' | translate }}
              </button>
            </p>
          }
        }
      }
    </div>
  `,
  styles: `
    h1 {
      font: var(--mat-sys-headline-medium);
      font-weight: 700;
      margin: 8px 0 16px;
    }
    .filters {
      display: grid;
      grid-template-columns: 1fr;
      gap: 12px;
      margin-block-end: 20px;
      padding: 16px;
      border-radius: 20px;
      background: var(--mat-sys-surface-container-lowest);
      border: 1px solid var(--mat-sys-outline-variant);
      box-shadow: var(--dh-shadow);
    }
    .actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .count {
      color: var(--mat-sys-on-surface-variant);
      margin: 0 0 12px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 20px;
    }
    .more {
      text-align: center;
      margin: 24px 0;
    }
    @media (min-width: 720px) {
      .filters {
        grid-template-columns: 2fr 1fr 1fr auto;
        align-items: start;
      }
    }
  `,
})
export class BusinessList {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly language = inject(LanguageService);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected qInput = '';
  protected categoryInput: number | null = null;
  protected areaInput: number | null = null;

  protected readonly categories = signal<LookupItem[]>([]);
  protected readonly areas = signal<LookupItem[]>([]);
  protected readonly items = signal<BusinessSummary[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);

  private page = 1;
  private requestId = 0;

  constructor() {
    // The address holds the filters, so a search can be shared or reopened. The list reloads when
    // they change, and when the language changes so names follow it.
    effect(() => {
      const p = this.params();
      this.language.current();
      untracked(() => {
        this.qInput = p.get('q') ?? '';
        this.categoryInput = this.toId(p.get('category'));
        this.areaInput = this.toId(p.get('area'));
        this.loadLookups();
        this.reload();
      });
    });
  }

  protected hasFilters(): boolean {
    return !!(this.qInput.trim() || this.categoryInput || this.areaInput);
  }

  protected applyFilters(): void {
    this.router.navigate([], {
      queryParams: {
        q: this.qInput.trim() || null,
        category: this.categoryInput,
        area: this.areaInput,
      },
    });
  }

  protected clearFilters(): void {
    this.qInput = '';
    this.categoryInput = null;
    this.areaInput = null;
    this.applyFilters();
  }

  protected reload(): void {
    this.page = 1;
    this.fetch(true);
  }

  protected loadMore(): void {
    this.page += 1;
    this.fetch(false);
  }

  private fetch(replace: boolean): void {
    const id = ++this.requestId;
    this.loading.set(true);
    this.failed.set(false);

    this.api
      .businesses({
        q: this.qInput,
        category: this.categoryInput,
        area: this.areaInput,
        page: this.page,
        pageSize: PAGE_SIZE,
      })
      .subscribe({
        next: (result) => {
          if (id !== this.requestId) return; // a newer search replaced this one
          this.items.update((current) => (replace ? result.items : [...current, ...result.items]));
          this.total.set(result.total);
          this.loading.set(false);
        },
        error: () => {
          if (id !== this.requestId) return;
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }

  private loadLookups(): void {
    this.api.categories().subscribe({ next: (c) => this.categories.set(c), error: () => this.categories.set([]) });
    this.api.areas().subscribe({ next: (a) => this.areas.set(a), error: () => this.areas.set([]) });
  }

  private toId(value: string | null): number | null {
    const n = value ? Number(value) : NaN;
    return Number.isInteger(n) && n > 0 ? n : null;
  }
}
