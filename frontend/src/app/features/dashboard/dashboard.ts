import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { OwnerVoices } from './owner-voices';
import { LanguageService } from '../../core/language.service';
import { NameCount, PilotStats, TopLikedProduct } from '../../core/models';
import { Loading } from '../../shared/loading';

interface Period {
  days: number | null;
  today?: boolean;
  key: string;
}

/**
 * The pilot dashboard: how many times visitors tapped a contact button, by business, by how they
 * arrived (including the Liwa Festival page and QR code) and by day. It shows totals only. A tap is a
 * potential customer contact: it does not prove that a message was sent or a sale made.
 */
@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, RouterLink, MatButtonModule, TranslatePipe, Loading, OwnerVoices],
  template: `
    <div class="page">
      <header class="head">
        <div>
          <p class="eyebrow">{{ 'dashboard.eyebrow' | translate }}</p>
          <h1>{{ 'dashboard.title' | translate }}</h1>
          <p class="sub">{{ 'dashboard.subtitle' | translate }}</p>
        </div>
        <div class="periods" role="group" [attr.aria-label]="'dashboard.period' | translate">
          @for (p of periods; track p.key) {
            <button type="button" class="period" [class.on]="period() === p" (click)="setPeriod(p)">
              {{ 'dashboard.' + p.key | translate }}
            </button>
          }
        </div>
      </header>

      @if (loading() && !stats()) {
        <app-loading />
      } @else if (failed()) {
        <div class="state-message">
          <p>{{ 'state.error' | translate }}</p>
          <button mat-stroked-button type="button" (click)="load()">{{ 'state.retry' | translate }}</button>
        </div>
      } @else if (stats(); as s) {
        <p class="honest" role="note">ℹ️ {{ 'dashboard.honest' | translate }}</p>

        <section class="kpis">
          <div class="kpi accent">
            <span class="kpi-num">{{ s.totalContacts }}</span>
            <span class="kpi-label">{{ 'dashboard.contacts' | translate }}</span>
          </div>
          <div class="kpi">
            <span class="kpi-num">{{ s.contactsWhatsApp }}</span>
            <span class="kpi-label">{{ 'dashboard.whatsapp' | translate }}</span>
          </div>
          <div class="kpi">
            <span class="kpi-num">{{ s.contactsInstagram }}</span>
            <span class="kpi-label">{{ 'dashboard.instagram' | translate }}</span>
          </div>
        </section>
        <p class="on-site">
          {{ 'dashboard.onSite' | translate: { businesses: s.publishedBusinesses, products: s.publishedProducts } }}
        </p>

        @if (s.festival; as f) {
          <section class="liwa">
            <p class="liwa-eyebrow">{{ 'home.liwaEyebrow' | translate }}</p>
            <h2>{{ f.name }}</h2>
            <p class="liwa-note">{{ 'dashboard.liwaNote' | translate }}</p>

            <div class="liwa-kpis">
              <div>
                <span class="liwa-num">{{ f.listedBusinesses.length }}</span>
                <span class="liwa-label">{{ 'dashboard.liwaListed' | translate }}</span>
              </div>
              <div>
                <span class="liwa-num">{{ f.contactsFromFestivalPage }}</span>
                <span class="liwa-label">{{ 'dashboard.liwaPage' | translate }}</span>
              </div>
              <div>
                <span class="liwa-num">{{ f.contactsFromFestivalQr }}</span>
                <span class="liwa-label">{{ 'dashboard.liwaQr' | translate }}</span>
              </div>
            </div>

            @if (f.qrByBusiness.length) {
              <h3 class="liwa-sub">{{ 'dashboard.liwaQrByBusiness' | translate }}</h3>
              <ul class="listed">
                @for (n of f.qrByBusiness; track n.name) {
                  <li>
                    @if (slugs()[n.name]; as slug) {
                      <a [routerLink]="['/businesses', slug]" [state]="{ from: 'dashboard' }">
                        <span>{{ n.name }}</span>
                        <strong>{{ n.count }}</strong>
                      </a>
                    } @else {
                      <span class="plain">
                        <span>{{ n.name }}</span>
                        <strong>{{ n.count }}</strong>
                      </span>
                    }
                  </li>
                }
              </ul>
            }
            <a class="liwa-link" routerLink="/events/liwa-festival">{{ 'home.liwaButton' | translate }} →</a>
          </section>
        }

        <section class="panel liked">
          <h2>{{ 'dashboard.topLikedTitle' | translate }}</h2>
          <p class="hint">{{ 'dashboard.topLikedNote' | translate }}</p>
          @if (!topLiked().length) {
            <p class="empty">{{ 'dashboard.topLikedNone' | translate }}</p>
          } @else {
            <ol class="liked-list">
              @for (p of topLiked(); track p.productId; let i = $index) {
                <li>
                  <span class="rank">{{ i + 1 }}</span>
                  @if (p.image) {
                    <img class="liked-photo" [src]="p.image" [alt]="localName(p.name, p.nameAr)" loading="lazy" />
                  }
                  <span class="liked-text">
                    <a [routerLink]="['/businesses', p.businessSlug]">{{ localName(p.name, p.nameAr) }}</a>
                    <span class="liked-biz">{{ localName(p.businessName, p.businessNameAr) }}</span>
                  </span>
                  <span class="liked-count">👍 {{ p.likes }}</span>
                </li>
              }
            </ol>
          }
        </section>

        <app-owner-voices />

        <div class="panels">
          <section class="panel">
            <h2>{{ 'dashboard.byArrival' | translate }}</h2>
            @if (!s.byArrival.length) {
              <p class="empty">{{ 'dashboard.none' | translate }}</p>
            } @else {
              @for (row of s.byArrival; track row.name) {
                <div class="bar-row">
                  <span class="bar-name">{{ arrivalLabel(row.name) | translate }}</span>
                  <span class="bar"><span class="fill teal" [style.inline-size.%]="pct(row, s.byArrival)"></span></span>
                  <span class="bar-count">{{ row.count }}</span>
                </div>
              }
            }
          </section>

          <section class="panel">
            <h2>{{ 'dashboard.byBusiness' | translate }}</h2>
            @if (!s.byBusiness.length) {
              <p class="empty">{{ 'dashboard.none' | translate }}</p>
            } @else {
              @for (row of s.byBusiness; track row.name) {
                <div class="bar-row">
                  <span class="bar-name">{{ row.name }}</span>
                  <span class="bar"><span class="fill" [style.inline-size.%]="pct(row, s.byBusiness)"></span></span>
                  <span class="bar-count">{{ row.count }}</span>
                </div>
              }
            }
          </section>

          <section class="panel">
            <h2>{{ 'dashboard.topProducts' | translate }}</h2>
            @if (!s.topProducts.length) {
              <p class="empty">{{ 'dashboard.none' | translate }}</p>
            } @else {
              @for (row of s.topProducts; track row.name) {
                <div class="bar-row">
                  <span class="bar-name">{{ row.name }}</span>
                  <span class="bar"><span class="fill" [style.inline-size.%]="pct(row, s.topProducts)"></span></span>
                  <span class="bar-count">{{ row.count }}</span>
                </div>
              }
            }
          </section>

          <section class="panel">
            <h2>{{ 'dashboard.byDay' | translate }}</h2>
            @if (!s.byDay.length) {
              <p class="empty">{{ 'dashboard.none' | translate }}</p>
            } @else {
              <div class="days">
                @for (d of s.byDay; track d.day) {
                  <div class="day" [attr.title]="d.day + ': ' + d.count">
                    <span class="day-bar" [style.block-size.%]="dayPct(d.count, s)"></span>
                    <span class="day-count">{{ d.count }}</span>
                    <span class="day-label">{{ d.day.slice(5) }}</span>
                  </div>
                }
              </div>
            }
          </section>
        </div>

        <p class="stamp">{{ 'dashboard.updated' | translate }} {{ s.generatedAt | date: 'medium' }}</p>
      }
    </div>
  `,
  styles: `
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px 24px;
      margin-block-end: 16px;
    }
    .eyebrow {
      margin: 0 0 6px;
      color: var(--mat-sys-primary);
      font: var(--mat-sys-label-medium);
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    h1 {
      margin: 0 0 6px;
      font: var(--mat-sys-headline-large);
      font-weight: 700;
    }
    .sub {
      margin: 0;
      max-inline-size: 40em;
      font: var(--mat-sys-body-small);
      line-height: 1.5;
      color: var(--mat-sys-on-surface-variant);
    }
    .periods {
      display: inline-flex;
      padding: 4px;
      gap: 4px;
      border-radius: 999px;
      background: var(--mat-sys-surface-container);
    }
    .period {
      border: 0;
      cursor: pointer;
      padding: 8px 16px;
      border-radius: 999px;
      background: transparent;
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-label-large);
      font-weight: 600;
    }
    .period.on {
      background: var(--mat-sys-primary);
      color: #fff;
    }
    .honest {
      margin: 0 0 16px;
      padding: 10px 16px;
      border-radius: 12px;
      border-inline-start: 4px solid var(--mat-sys-primary);
      background: #fff3d6;
      font: var(--mat-sys-body-small);
      line-height: 1.45;
    }
    /* One panel with three equal columns and thin dividers, so the figures do not look like buttons. */
    .kpis {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      padding-block: 16px;
      border-radius: 16px;
      background: var(--mat-sys-surface-container-lowest);
      border: 1px solid var(--mat-sys-outline-variant);
    }
    .on-site {
      margin: 10px 0 0;
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-body-small);
    }
    .kpi {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-inline: 18px;
    }
    .kpi + .kpi {
      border-inline-start: 1px solid var(--mat-sys-outline-variant);
    }
    .kpi.accent .kpi-num {
      color: var(--mat-sys-primary);
    }
    .kpi-num {
      font: var(--mat-sys-headline-large);
      font-weight: 700;
      line-height: 1;
    }
    .kpi-label {
      font: var(--mat-sys-label-large);
      opacity: 0.85;
    }
    .liwa {
      margin-block: 20px;
      padding: 24px;
      border-radius: 24px;
      color: #fff;
      background:
        radial-gradient(circle at 100% 0%, rgba(242, 184, 75, 0.35), transparent 45%),
        linear-gradient(135deg, var(--dh-teal-deep), #14787b);
      box-shadow: var(--dh-shadow);
    }
    .liwa-eyebrow {
      margin: 0 0 4px;
      color: #f6d58f;
      font: var(--mat-sys-label-medium);
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .liwa h2 {
      margin: 0 0 6px;
      font: var(--mat-sys-headline-medium);
      font-weight: 700;
    }
    .liwa-note {
      margin: 0 0 18px;
      max-inline-size: 46em;
      line-height: 1.55;
      color: #e3f4f3;
    }
    .liwa-kpis {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      padding-block: 14px;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.1);
    }
    .liwa-kpis > div {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-inline: 16px;
    }
    .liwa-kpis > div + div {
      border-inline-start: 1px solid rgba(255, 255, 255, 0.25);
    }
    .liwa-num {
      font: var(--mat-sys-headline-medium);
      font-weight: 700;
      line-height: 1;
    }
    .liwa-label {
      font: var(--mat-sys-label-medium);
      line-height: 1.35;
      color: #d9efee;
    }
    .listed {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 16px 0 0;
      padding: 0;
      list-style: none;
    }
    .liwa-sub {
      margin: 20px 0 0;
      font: var(--mat-sys-title-small);
      color: #fff;
    }
    .listed li a,
    .listed li .plain {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 4px 6px 4px 12px;
      border-radius: 999px;
      background: #fff;
      color: var(--dh-teal-deep);
      font: var(--mat-sys-label-large);
      font-weight: 600;
    }
    .listed li a {
      text-decoration: none;
      transition: transform 0.15s;
    }
    .listed li a:hover,
    .listed li a:focus-visible {
      transform: translateY(-2px);
      text-decoration: underline;
    }
    .listed li strong {
      min-inline-size: 26px;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--dh-teal-deep);
      color: #fff;
      text-align: center;
    }
    .liwa-link {
      display: inline-block;
      margin-block-start: 16px;
      color: #fff;
      font: var(--mat-sys-label-large);
      font-weight: 700;
    }
    .liked { margin-block-end: 20px; }
    .liked .hint { margin: 0 0 10px; font: var(--mat-sys-body-small); color: var(--mat-sys-on-surface-variant); }
    .liked-list { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
    .liked-list li { display: flex; align-items: center; gap: 12px; }
    .rank { flex: none; display: grid; place-items: center; inline-size: 30px; block-size: 30px; border-radius: 50%; background: #fff1d6; color: #9a4a1c; font-weight: 700; }
    .liked-photo { flex: none; inline-size: 48px; block-size: 48px; border-radius: 10px; object-fit: cover; }
    .liked-text { display: grid; min-inline-size: 0; flex: 1; }
    .liked-text a { font-weight: 600; overflow-wrap: anywhere; }
    .liked-biz { font: var(--mat-sys-body-small); color: var(--mat-sys-on-surface-variant); }
    .liked-count { flex: none; font-weight: 700; }
    .panels {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 16px;
    }
    .panel {
      padding: 20px;
      border-radius: 20px;
      background: var(--mat-sys-surface-container-lowest);
      border: 1px solid var(--mat-sys-outline-variant);
      box-shadow: var(--dh-shadow);
    }
    .panel h2 {
      margin: 0 0 14px;
      font: var(--mat-sys-title-large);
      font-weight: 600;
    }
    .empty {
      margin: 0;
      color: var(--mat-sys-on-surface-variant);
    }
    .bar-row {
      display: grid;
      grid-template-columns: minmax(90px, 40%) 1fr auto;
      align-items: center;
      gap: 10px;
      margin-block-end: 10px;
    }
    .bar-name {
      font: var(--mat-sys-label-large);
      overflow-wrap: anywhere;
    }
    .bar {
      block-size: 12px;
      border-radius: 999px;
      background: var(--mat-sys-surface-container);
      overflow: hidden;
    }
    .fill {
      display: block;
      block-size: 100%;
      border-radius: 999px;
      background: var(--mat-sys-primary);
      min-inline-size: 6px;
    }
    .fill.teal {
      background: var(--mat-sys-tertiary);
    }
    .bar-count {
      font-weight: 700;
      min-inline-size: 1.5em;
      text-align: end;
    }
    .days {
      display: flex;
      align-items: flex-end;
      gap: 8px;
      block-size: 150px;
      overflow-x: auto;
      padding-block-end: 4px;
    }
    .day {
      display: flex;
      flex: 0 0 38px;
      flex-direction: column;
      justify-content: flex-end;
      align-items: center;
      block-size: 100%;
      gap: 4px;
    }
    .day-bar {
      inline-size: 100%;
      min-block-size: 4px;
      border-radius: 8px 8px 2px 2px;
      background: var(--mat-sys-primary);
    }
    .day-count {
      font: var(--mat-sys-label-small);
      font-weight: 700;
    }
    .day-label {
      font: var(--mat-sys-label-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .stamp {
      margin: 20px 0 0;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class Dashboard {
  private readonly api = inject(ApiService);

  protected readonly periods: Period[] = [
    { days: null, key: 'periodAll' },
    { days: 7, key: 'period7' },
    { days: null, today: true, key: 'periodToday' },
  ];

  protected readonly period = signal<Period>(this.periods[0]);
  protected readonly stats = signal<PilotStats | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly topLiked = signal<TopLikedProduct[]>([]);
  protected readonly slugs = signal<Record<string, string>>({});
  private readonly language = inject(LanguageService);

  constructor() {
    this.load();
    this.api.festivalBusinessSlugs().subscribe({ next: (s) => this.slugs.set(s), error: () => this.slugs.set({}) });
    this.api.topLiked().subscribe({ next: (t) => this.topLiked.set(t), error: () => this.topLiked.set([]) });
  }

  protected localName(en: string, ar: string | null): string {
    return this.language.current() === 'ar' && ar ? ar : en;
  }

  protected setPeriod(p: Period): void {
    this.period.set(p);
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.api.stats(this.period().days, this.period().today === true).subscribe({
      next: (s) => {
        this.stats.set(s);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  /** The longest bar in a list fills the row; the others are in proportion. */
  protected pct(row: NameCount, rows: NameCount[]): number {
    const max = Math.max(...rows.map((r) => r.count), 1);
    return Math.round((row.count / max) * 100);
  }

  protected dayPct(count: number, s: PilotStats): number {
    const max = Math.max(...s.byDay.map((d) => d.count), 1);
    return Math.max(Math.round((count / max) * 70), 4);
  }

  /** The server names the stage of a visit in English; this maps it to a translation key. */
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
