import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AdminBusiness, NameCount, OwnerLink, PilotStats, ProductFeedbackRow } from '../../core/models';
import { Loading } from '../../shared/loading';

interface Period {
  days: number | null;
  today?: boolean;
  key: string;
}

/**
 * The signed-in person's page. An owner sees the contact taps for their own business only, and an admin can
 * link an email address to a business. Visitors who are signed in but own nothing just see who they are.
 */
@Component({
  selector: 'app-account',
  imports: [FormsModule, RouterLink, MatButtonModule, TranslatePipe, Loading],
  template: `
    <div class="page">
      <header class="head">
        <p class="eyebrow">{{ 'account.eyebrow' | translate }}</p>
        <h1>{{ 'account.title' | translate }}</h1>
        @if (auth.me(); as me) {
          <p class="who">
            <bdi>{{ me.email }}</bdi>
            @if (me.isAdmin) {
              <span class="badge">{{ 'account.roleAdmin' | translate }}</span>
            } @else if (me.business) {
              <span class="badge">{{ 'account.roleOwner' | translate }}</span>
            } @else {
              <span class="badge muted">{{ 'account.roleVisitor' | translate }}</span>
            }
          </p>
        }
        <button mat-stroked-button type="button" (click)="auth.signOut()">{{ 'nav.signOut' | translate }}</button>
      </header>

      @if (!auth.me()) {
        <div class="state-message">
          <p>{{ 'account.loadFailed' | translate }}</p>
          <button mat-stroked-button type="button" (click)="retry()">{{ 'state.retry' | translate }}</button>
        </div>
      }

      @if (auth.isAdmin()) {
        <section class="card">
          <h2>{{ 'account.adminTitle' | translate }}</h2>
          <p class="note">ℹ️ {{ 'account.adminNote' | translate }}</p>

          <form class="add" (ngSubmit)="addOwner()">
            <label>
              <span>{{ 'account.ownerEmail' | translate }}</span>
              <input type="email" name="email" [(ngModel)]="newEmail" required autocomplete="off" />
            </label>
            <label>
              <span>{{ 'account.business' | translate }}</span>
              <select name="business" [(ngModel)]="newBusinessId" required>
                <option [ngValue]="null" disabled>{{ 'account.choose' | translate }}</option>
                @for (b of businesses(); track b.id) {
                  <option [ngValue]="b.id">{{ b.nameEn }}{{ b.isPublished ? '' : ' (' + ('account.unpublished' | translate) + ')' }}</option>
                }
              </select>
            </label>
            <button mat-flat-button type="submit" [disabled]="busy() || !newEmail || newBusinessId === null">
              {{ 'account.link' | translate }}
            </button>
          </form>
          @if (message(); as m) {
            <p class="msg" role="status">{{ m }}</p>
          }

          <h3>{{ 'account.owners' | translate }}</h3>
          @for (o of owners(); track o.id) {
            <p class="row">
              <span><bdi>{{ o.email }}</bdi> → <bdi>{{ o.businessName }}</bdi></span>
              <button mat-button type="button" (click)="removeOwner(o)">{{ 'account.remove' | translate }}</button>
            </p>
          } @empty {
            <p class="empty">{{ 'account.noOwners' | translate }}</p>
          }
        </section>
      }

      @if (auth.business(); as b) {
        <section class="card">
          <h2>{{ 'account.ownerTitle' | translate }}</h2>
          <p class="lead">
            {{ 'account.ownerFor' | translate }}
            <a [routerLink]="['/businesses', b.slug]"><bdi>{{ b.nameEn }}</bdi></a>
          </p>
          <p class="note">ℹ️ {{ 'account.ownerNote' | translate }}</p>

          <div class="periods" role="group" [attr.aria-label]="'dashboard.period' | translate">
            @for (p of periods; track p.key) {
              <button type="button" class="period" [class.on]="period() === p" (click)="setPeriod(p)">
                {{ 'dashboard.' + p.key | translate }}
              </button>
            }
          </div>

          @if (statsLoading() && !stats()) {
            <app-loading />
          } @else if (stats(); as s) {
            <div class="kpis">
              <div class="kpi accent"><span class="num">{{ s.totalContacts }}</span><span class="lbl">{{ 'dashboard.contacts' | translate }}</span></div>
              <div class="kpi"><span class="num">{{ s.contactsWhatsApp }}</span><span class="lbl">{{ 'dashboard.whatsapp' | translate }}</span></div>
              <div class="kpi"><span class="num">{{ s.contactsInstagram }}</span><span class="lbl">{{ 'dashboard.instagram' | translate }}</span></div>
            </div>

            <div class="two">
              <div>
                <h3>{{ 'dashboard.byArrival' | translate }}</h3>
                @for (row of s.byArrival; track row.name) {
                  <p class="row"><span>{{ arrivalLabel(row.name) | translate }}</span><strong>{{ row.count }}</strong></p>
                } @empty {
                  <p class="empty">{{ 'dashboard.none' | translate }}</p>
                }
              </div>
              <div>
                <h3>{{ 'dashboard.topProducts' | translate }}</h3>
                @for (row of s.topProducts; track row.name) {
                  <p class="row"><span><bdi>{{ row.name }}</bdi></span><strong>{{ row.count }}</strong></p>
                } @empty {
                  <p class="empty">{{ 'dashboard.none' | translate }}</p>
                }
              </div>
            </div>
          }
        </section>
      } @else if (auth.me() && !auth.isAdmin()) {
        <section class="card">
          <p>{{ 'account.noBusiness' | translate }}</p>
        </section>
      }

      @if (auth.business() || auth.isAdmin()) {
        <section class="card">
          <h2>{{ 'account.feedbackTitle' | translate }}</h2>
          <p class="note">{{ 'account.feedbackNote' | translate }}</p>
          @if (!feedback().length) {
            <p class="empty">{{ 'account.feedbackNone' | translate }}</p>
          } @else {
            <div class="table-wrap">
              <table class="fb">
                <thead>
                  <tr>
                    <th>{{ 'account.colProduct' | translate }}</th>
                    @if (auth.isAdmin()) {
                      <th>{{ 'account.colBusiness' | translate }}</th>
                    }
                    <th>👍</th>
                    <th>👎</th>
                    <th>{{ 'account.colReviews' | translate }}</th>
                    <th>★</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of feedback(); track r.productId) {
                    <tr>
                      <td>{{ r.product }}</td>
                      @if (auth.isAdmin()) {
                        <td>{{ r.business }}</td>
                      }
                      <td>{{ r.likes }}</td>
                      <td>{{ r.dislikes }}</td>
                      <td>{{ r.reviews }}</td>
                      <td>{{ r.averageStars ?? '–' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: `
    .page { max-inline-size: 900px; margin-inline: auto; padding: 24px 16px; }
    .head { margin-block-end: 20px; }
    .eyebrow { margin: 0; font: var(--mat-sys-label-large); color: var(--mat-sys-primary); }
    h1 { margin: 4px 0 8px; }
    .who { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; }
    .badge { padding: 2px 10px; border-radius: 999px; background: var(--mat-sys-primary-container); color: var(--mat-sys-on-primary-container); font: var(--mat-sys-label-medium); }
    .badge.muted { background: var(--mat-sys-surface-container); color: var(--mat-sys-on-surface-variant); }
    .card { margin-block-end: 20px; padding: 18px; border: 1px solid var(--mat-sys-outline-variant); border-radius: 16px; background: var(--mat-sys-surface); }
    .card h2 { margin: 0 0 6px; }
    .lead { margin: 0 0 8px; }
    .note { margin: 0 0 12px; font: var(--mat-sys-body-small); color: var(--mat-sys-on-surface-variant); }
    .periods { display: flex; gap: 6px; flex-wrap: wrap; margin-block-end: 14px; }
    .period { padding: 6px 14px; border: 1px solid var(--mat-sys-outline-variant); border-radius: 999px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
    .period.on { background: var(--mat-sys-primary-container); color: var(--mat-sys-on-primary-container); border-color: transparent; }
    .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-block-end: 14px; }
    .kpi { padding: 12px; border-radius: 12px; background: var(--mat-sys-surface-container); text-align: center; }
    .kpi.accent { background: var(--mat-sys-primary-container); }
    .num { display: block; font-size: 1.8rem; font-weight: 700; }
    .lbl { font: var(--mat-sys-label-medium); }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    h3 { margin: 12px 0 6px; font: var(--mat-sys-title-small); }
    .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 4px 0; }
    .empty { color: var(--mat-sys-on-surface-variant); }
    .add { display: grid; grid-template-columns: 1fr 1fr auto; gap: 10px; align-items: end; margin-block-end: 8px; }
    .add label { display: grid; gap: 4px; font: var(--mat-sys-label-medium); }
    .add input, .add select { padding: 9px 10px; border: 1px solid var(--mat-sys-outline); border-radius: 8px; font: inherit; background: var(--mat-sys-surface); color: inherit; }
    .table-wrap { overflow-x: auto; }
    .fb { inline-size: 100%; border-collapse: collapse; }
    .fb th, .fb td { padding: 8px 10px; text-align: start; border-block-end: 1px solid var(--mat-sys-outline-variant); }
    .fb td:nth-last-child(-n + 4), .fb th:nth-last-child(-n + 4) { text-align: center; }
    .msg { margin: 6px 0; font: var(--mat-sys-body-small); }
    @media (max-width: 640px) { .two, .add { grid-template-columns: 1fr; } .kpis { grid-template-columns: 1fr 1fr 1fr; } }
  `,
})
export class Account {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  protected readonly periods: Period[] = [
    { days: null, key: 'periodAll' },
    { days: 7, key: 'period7' },
    { days: null, today: true, key: 'periodToday' },
  ];
  protected readonly period = signal<Period>(this.periods[0]);
  protected readonly stats = signal<PilotStats | null>(null);
  protected readonly statsLoading = signal(false);

  protected readonly businesses = signal<AdminBusiness[]>([]);
  protected readonly owners = signal<OwnerLink[]>([]);
  protected readonly feedback = signal<ProductFeedbackRow[]>([]);
  private feedbackRequested = false;
  protected newEmail = '';
  protected newBusinessId: number | null = null;
  protected readonly busy = signal(false);
  protected readonly message = signal('');

  private statsRequested = false;
  private adminRequested = false;

  constructor() {
    // The account is loaded after sign-in, so wait for it, and ask once more if the first attempt failed.
    if (!this.auth.me()) void this.auth.refreshMe();
    effect(() => {
      if (this.auth.business() && !this.statsRequested) {
        this.statsRequested = true;
        this.loadStats();
      }
      if ((this.auth.business() || this.auth.isAdmin()) && !this.feedbackRequested) {
        this.feedbackRequested = true;
        this.api.ownerFeedback().subscribe({ next: (f) => this.feedback.set(f), error: () => this.feedback.set([]) });
      }
      if (this.auth.isAdmin() && !this.adminRequested) {
        this.adminRequested = true;
        this.loadAdmin();
      }
    });
  }

  protected retry(): void {
    void this.auth.refreshMe();
  }

  protected setPeriod(p: Period): void {
    this.period.set(p);
    this.loadStats();
  }

  private loadStats(): void {
    const p = this.period();
    this.statsLoading.set(true);
    this.api.ownerStats(p.days, p.today === true).subscribe({
      next: (s) => {
        this.stats.set(s);
        this.statsLoading.set(false);
      },
      error: () => this.statsLoading.set(false),
    });
  }

  private loadAdmin(): void {
    this.api.adminBusinesses().subscribe((b) => this.businesses.set(b));
    this.api.adminOwners().subscribe((o) => this.owners.set(o));
  }

  protected addOwner(): void {
    if (this.newBusinessId === null) return;
    this.busy.set(true);
    this.message.set('');
    this.api.adminAddOwner(this.newEmail, this.newBusinessId).subscribe({
      next: () => {
        this.newEmail = '';
        this.busy.set(false);
        this.loadAdmin();
      },
      error: (e) => {
        this.busy.set(false);
        this.message.set(e?.error?.title ?? e?.error?.errors?.email?.[0] ?? e?.error?.errors?.businessId?.[0] ?? 'Could not save.');
      },
    });
  }

  protected removeOwner(o: OwnerLink): void {
    if (!window.confirm(`${o.email} → ${o.businessName}`)) return;
    this.api.adminRemoveOwner(o.id).subscribe(() => this.loadAdmin());
  }

  protected arrivalLabel(name: string): string {
    switch (name) {
      case 'Festival QR code':
        return 'dashboard.arrival.festivalQr';
      case 'Festival page':
        return 'dashboard.arrival.festivalPage';
      case 'Business QR code':
        return 'dashboard.arrival.businessQr';
      default:
        return 'dashboard.arrival.direct';
    }
  }
}

export type { NameCount };
