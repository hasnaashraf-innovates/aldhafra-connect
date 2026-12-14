import { Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';
import { SourceService } from '../../core/source.service';
import { EventDetail, FestivalStats } from '../../core/models';
import { BusinessCard } from '../../shared/business-card';
import { Loading } from '../../shared/loading';

@Component({
  selector: 'app-event-detail',
  imports: [RouterLink, MatButtonModule, TranslatePipe, BusinessCard, Loading],
  template: `
    <div class="page">
      <a class="back" routerLink="/">← {{ 'event.back' | translate }}</a>

      @if (loading()) {
        <app-loading />
      } @else if (notFound()) {
        <p class="state-message">{{ 'event.notFound' | translate }}</p>
      } @else if (failed()) {
        <div class="state-message">
          <p>{{ 'state.error' | translate }}</p>
          <button mat-stroked-button type="button" (click)="load()">{{ 'state.retry' | translate }}</button>
        </div>
      } @else if (event(); as e) {
        <section class="banner">
          <svg class="art" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
            <defs>
              <radialGradient id="glow" cx="50%" cy="50%" r="50%">
                <stop offset="0" stop-color="#ffd98a" stop-opacity="0.9" />
                <stop offset="1" stop-color="#ffd98a" stop-opacity="0" />
              </radialGradient>
              <g id="camel">
                <ellipse cx="30" cy="22" rx="19" ry="8" />
                <ellipse cx="27" cy="13" rx="6" ry="6" />
                <path d="M47 18 Q57 5 61 0 L66 2 L62 9 Q56 19 50 25 Z" />
                <rect x="14" y="28" width="3" height="15" />
                <rect x="23" y="28" width="3" height="15" />
                <rect x="36" y="28" width="3" height="15" />
                <rect x="44" y="28" width="3" height="15" />
              </g>
              <g id="tent">
                <path d="M0 46 L36 4 L72 46 Z" />
                <path d="M30 46 L36 24 L42 46 Z" fill="#ffcf6b" />
                <path d="M36 4 L36 -10 L50 -6 L36 -2 Z" fill="#e0833a" />
              </g>
            </defs>

            <!-- sun and glow -->
            <circle cx="860" cy="120" r="120" fill="url(#glow)" />
            <circle cx="860" cy="124" r="40" fill="#ffd27a" />

            <!-- lantern string -->
            <path d="M0 18 Q300 70 600 24 T1200 22" fill="none" stroke="#f6d58f" stroke-opacity="0.5" stroke-width="1.5" />
            <g fill="#ffd27a">
              <circle cx="60" cy="34" r="5" /><circle cx="150" cy="47" r="5" /><circle cx="240" cy="57" r="5" />
              <circle cx="330" cy="61" r="5" /><circle cx="420" cy="55" r="5" /><circle cx="510" cy="42" r="5" />
              <circle cx="600" cy="26" r="5" /><circle cx="690" cy="22" r="5" /><circle cx="780" cy="30" r="5" />
              <circle cx="870" cy="40" r="5" /><circle cx="960" cy="42" r="5" /><circle cx="1050" cy="36" r="5" />
              <circle cx="1140" cy="26" r="5" />
            </g>

            <!-- far dune with a camel caravan -->
            <path d="M0 150 C180 110 330 118 520 146 C720 176 900 130 1200 140 V220 H0 Z" fill="#d98a47" fill-opacity="0.7" />
            <g fill="#5a2c12" fill-opacity="0.8" transform="translate(120 100) scale(0.7)"><use href="#camel" /></g>
            <g fill="#5a2c12" fill-opacity="0.8" transform="translate(180 106) scale(0.7)"><use href="#camel" /></g>
            <g fill="#5a2c12" fill-opacity="0.8" transform="translate(240 114) scale(0.7)"><use href="#camel" /></g>

            <!-- middle dune with the festival tents -->
            <path d="M0 190 C160 150 360 150 560 176 C760 202 980 160 1200 176 V220 H0 Z" fill="#b2612b" />
            <g fill="#4a210d"><use href="#tent" transform="translate(640 138) scale(0.9)" /></g>
            <g fill="#4a210d"><use href="#tent" transform="translate(730 144) scale(0.75)" /></g>
            <g fill="#4a210d"><use href="#tent" transform="translate(560 148) scale(0.65)" /></g>

            <!-- near dune and a palm -->
            <path d="M0 208 C220 184 420 188 640 204 C860 220 1040 192 1200 204 V220 H0 Z" fill="#7d3d17" />
            <g fill="#0b3b3e" transform="translate(1080 122)">
              <path d="M6 96 Q10 60 8 34 L12 34 Q14 60 12 96 Z" />
              <path d="M10 36 Q-14 24 -26 36 Q-4 28 10 36 Z" />
              <path d="M10 36 Q34 22 48 34 Q26 28 10 36 Z" />
              <path d="M10 36 Q-6 14 -20 14 Q-2 18 10 36 Z" />
              <path d="M10 36 Q26 12 40 12 Q22 18 10 36 Z" />
              <path d="M10 36 Q8 14 10 4 Q14 16 10 36 Z" />
            </g>
          </svg>
          <div class="banner-copy">
          <p class="banner-eyebrow">{{ 'home.liwaEyebrow' | translate }}</p>
          <h1>{{ e.name }}</h1>
          <p class="banner-text">{{ e.description }}</p>
          </div>
        </section>
        @if (e.note) {
          <p class="pilot" role="note"><span aria-hidden="true">ℹ️</span> {{ e.note }}</p>
        }

        @if (festivalStats(); as s) {
          <p class="qr-stat" role="note">
            <strong class="num">{{ s.contactsFromFestivalQr }}</strong>
            <span class="words">
              {{ 'event.figureQr' | translate }}
              <small>{{ 'event.figuresNote' | translate }}</small>
            </span>
          </p>
        }

        <h2>{{ 'event.businesses' | translate }}</h2>
        @if (!e.businesses.length) {
          <p class="text">{{ 'event.none' | translate }}</p>
        } @else {
          <div class="grid">
            @for (b of e.businesses; track b.id) {
              <app-business-card [business]="b" [festivalQr]="true" />
            }
          </div>
        }

        <p class="share">
          <a mat-stroked-button [routerLink]="['/poster/event', e.slug]">{{ 'event.qr' | translate }}</a>
        </p>
      }
    </div>
  `,
  styles: `
    .qr-stat {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-block: 22px 6px;
      padding-inline-start: 16px;
      border-inline-start: 4px solid var(--mat-sys-primary);
    }
    .qr-stat .num {
      font-family: var(--dh-display, inherit);
      font-size: clamp(2.6rem, 9vw, 3.6rem);
      font-weight: 700;
      line-height: 1;
      color: var(--mat-sys-primary);
    }
    .qr-stat .words {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font: var(--mat-sys-title-medium);
    }
    .qr-stat small {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .back {
      display: inline-block;
      margin-block-end: 8px;
      text-decoration: none;
    }
    .banner {
      position: relative;
      overflow: hidden;
      margin-block-end: 16px;
      padding: 28px 24px 120px;
      border-radius: 24px;
      color: #fff;
      background: linear-gradient(180deg, #0b4c4f 0%, #1c7a78 45%, #d99a50 100%);
      box-shadow: var(--dh-shadow);
    }
    .art {
      position: absolute;
      inset-inline: 0;
      inset-block-end: 0;
      inline-size: 100%;
      block-size: 150px;
      pointer-events: none;
    }
    .banner-copy {
      position: relative;
      z-index: 1;
    }
    .banner-eyebrow {
      margin: 0 0 6px;
      color: #f6d58f;
      font: var(--mat-sys-label-medium);
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    h1 {
      font: var(--mat-sys-headline-large);
      font-weight: 700;
      margin: 0 0 10px;
    }
    .banner-text {
      margin: 0;
      max-inline-size: 42em;
      line-height: 1.6;
      color: #e3f4f3;
    }
    h2 {
      font: var(--mat-sys-title-large);
      margin: 24px 0 12px;
    }
    .text {
      margin: 0 0 12px;
      line-height: 1.5;
      max-inline-size: 46em;
    }
    .pilot {
      margin: 0 0 8px;
      padding: 10px 16px;
      border-radius: 12px;
      border-inline-start: 4px solid var(--mat-sys-primary);
      background: #fff3d6;
      font: var(--mat-sys-body-small);
      line-height: 1.45;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 20px;
    }
    .share {
      margin: 24px 0 0;
      text-align: center;
    }
  `,
})
export class EventDetailPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly language = inject(LanguageService);
  private readonly sources = inject(SourceService);
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });

  protected readonly event = signal<EventDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly notFound = signal(false);
  protected readonly festivalStats = signal<FestivalStats | null>(null);

  constructor() {
    // Contacts made after browsing from the festival page are counted against it (a QR source wins).
    this.sources.startFrom('liwa-festival');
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

    this.api.event(slug).subscribe({
      next: (event) => {
        this.event.set(event);
        this.loadFigures(event.slug);
        this.loading.set(false);
      },
      error: (error) => {
        this.event.set(null);
        if (error?.status === 404) {
          this.notFound.set(true);
        } else {
          this.failed.set(true);
        }
        this.loading.set(false);
      },
    });
  }

  /** The pilot figures are shown for the Liwa Festival page only. A failure just hides them. */
  private loadFigures(slug: string): void {
    this.festivalStats.set(null);
    if (slug !== 'liwa-festival') return;
    this.api.stats(null).subscribe({
      next: (stats) => this.festivalStats.set(stats.festival),
      error: () => this.festivalStats.set(null),
    });
  }
}
