import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { TESTIMONIALS, Testimonial, embedAddress } from './testimonials';

/** One owner's comment, with photo and video when there are any. Used on the dashboard and on business pages. */
@Component({
  selector: 'app-owner-card',
  imports: [RouterLink, TranslatePipe],
  template: `
    <article class="card" [class.compact]="compact()">
      <div class="head">
        @if (t().photo) {
          <img class="avatar" [src]="t().photo" [alt]="t().name" loading="lazy" />
        }
        <div>
          <strong class="who">{{ t().name }}</strong>
          <span class="biz">{{ t().business }}</span>
        </div>
      </div>
      @if (t().quote) {
        <blockquote dir="ltr" lang="en">“{{ t().quote }}”</blockquote>
      }
      @if (video(); as src) {
        <iframe
          class="video"
          [src]="src"
          [title]="t().name"
          loading="lazy"
          allow="encrypted-media; picture-in-picture"
          allowfullscreen
          referrerpolicy="no-referrer"
        ></iframe>
      } @else if (t().video) {
        <a class="watch" [href]="t().video" target="_blank" rel="noopener">▶ {{ 'voices.watch' | translate }}</a>
      }
      @if (!compact()) {
        <div class="links">
          @for (l of t().links; track l.slug) {
            <a [routerLink]="['/businesses', l.slug]">{{ l.label }} →</a>
          }
        </div>
      }
    </article>
  `,
  styles: `
    .card {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 16px;
      border-radius: 16px;
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
    }
    .head {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .avatar {
      inline-size: 64px;
      block-size: 64px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #fff;
      box-shadow: 0 1px 6px rgba(0, 0, 0, 0.2);
    }
    .compact .avatar {
      inline-size: 52px;
      block-size: 52px;
    }
    .who {
      display: block;
      font: var(--mat-sys-title-medium);
    }
    .biz {
      font: var(--mat-sys-label-medium);
      opacity: 0.85;
    }
    blockquote {
      margin: 0;
      padding-inline-start: 12px;
      border-inline-start: 4px solid var(--mat-sys-primary);
      font: var(--mat-sys-body-large);
      font-style: italic;
      line-height: 1.55;
      text-align: start;
    }
    .compact blockquote {
      font: var(--mat-sys-body-medium);
      font-style: italic;
    }
    .video {
      inline-size: 100%;
      aspect-ratio: 16 / 9;
      border: 0;
      border-radius: 12px;
      background: #000;
    }
    .watch,
    .links a {
      font: var(--mat-sys-label-large);
      font-weight: 600;
      color: var(--mat-sys-primary);
    }
    .links {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 16px;
    }
  `,
})
export class OwnerCard {
  private readonly sanitizer = inject(DomSanitizer);

  readonly t = input.required<Testimonial>();
  readonly compact = input(false);

  /** A safe embed address, built only from a validated YouTube or Drive id. */
  protected readonly video = computed<SafeResourceUrl | null>(() => {
    const address = embedAddress(this.t().video);
    return address ? this.sanitizer.bypassSecurityTrustResourceUrl(address) : null;
  });
}

/** The owners' own words, with permission, shown on the dashboard. */
@Component({
  selector: 'app-owner-voices',
  imports: [TranslatePipe, OwnerCard],
  template: `
    @if (items.length) {
      <section class="voices">
        <h2>{{ 'voices.title' | translate }}</h2>
        <p class="sub">{{ 'voices.sub' | translate }}</p>
        <div class="cards">
          @for (t of items; track t.id) {
            <app-owner-card [t]="t" />
          }
        </div>
        <p class="note">{{ 'voices.note' | translate }}</p>
      </section>
    }
  `,
  styles: `
    .voices {
      margin-block: 24px;
      padding: 20px;
      border-radius: var(--dh-radius);
      background: var(--mat-sys-surface-container-lowest);
      border: 1px solid var(--mat-sys-outline-variant);
      box-shadow: var(--dh-shadow);
    }
    h2 {
      margin: 0 0 4px;
      font: var(--mat-sys-headline-small);
      font-weight: 600;
    }
    .sub,
    .note {
      margin: 0 0 14px;
      color: var(--mat-sys-on-surface-variant);
    }
    .note {
      margin: 14px 0 0;
      font: var(--mat-sys-label-medium);
    }
    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 16px;
    }
  `,
})
export class OwnerVoices {
  protected readonly items: Testimonial[] = TESTIMONIALS;
}
