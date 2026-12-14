import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { TESTIMONIALS, Testimonial, cloudVideo, embedAddress } from './testimonials';

/** One owner's comment: photo, name, her own words and a link to her business page. */
@Component({
  selector: 'app-owner-comment',
  imports: [RouterLink],
  template: `
    <article class="card">
      <div class="head">
        @if (t().photo) {
          <img class="avatar" [src]="t().photo" [alt]="t().name" loading="lazy" />
        }
        <div>
          <strong class="who">{{ t().name }}</strong>
          <span class="biz">{{ t().business }}</span>
        </div>
      </div>
      <blockquote dir="ltr" lang="en">“{{ t().quote }}”</blockquote>
      <div class="links">
        @for (l of t().links; track l.slug) {
          <a [routerLink]="['/businesses', l.slug]">{{ l.label }} →</a>
        }
      </div>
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
    .links {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 16px;
    }
    .links a {
      font: var(--mat-sys-label-large);
      font-weight: 600;
      color: var(--mat-sys-primary);
    }
  `,
})
export class OwnerComment {
  readonly t = input.required<Testimonial>();
}

/** One owner's video, with her name and a link to her business page. */
@Component({
  selector: 'app-owner-clip',
  imports: [RouterLink, TranslatePipe],
  template: `
    <figure class="tile">
      @if (fileVideo(); as file) {
        <video class="clip" controls playsinline preload="metadata" [src]="file" [attr.poster]="t().videoPoster" [attr.aria-label]="t().name"></video>
      } @else if (embed(); as src) {
        <iframe
          class="frame"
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
      <figcaption>
        <strong>{{ t().name }}</strong>
        <span>{{ t().business }}</span>
        @for (l of t().links; track l.slug) {
          <a [routerLink]="['/businesses', l.slug]">{{ l.label }} →</a>
        }
      </figcaption>
    </figure>
  `,
  styles: `
    .tile {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin: 0;
    }
    .clip {
      inline-size: 100%;
      max-block-size: 380px;
      border-radius: 12px;
      background: #000;
      object-fit: contain;
    }
    .frame {
      inline-size: 100%;
      aspect-ratio: 16 / 9;
      border: 0;
      border-radius: 12px;
      background: #000;
    }
    figcaption {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font: var(--mat-sys-label-medium);
    }
    figcaption strong {
      font: var(--mat-sys-title-small);
    }
    figcaption span {
      color: var(--mat-sys-on-surface-variant);
    }
    a {
      font: var(--mat-sys-label-large);
      font-weight: 600;
      color: var(--mat-sys-primary);
    }
  `,
})
export class OwnerClip {
  private readonly sanitizer = inject(DomSanitizer);

  readonly t = input.required<Testimonial>();

  /** A short video hosted on our own Cloudinary account. */
  protected readonly fileVideo = computed(() => cloudVideo(this.t().videoFile));

  /** A safe embed address, built only from a validated YouTube or Drive id. */
  protected readonly embed = computed<SafeResourceUrl | null>(() => {
    const address = embedAddress(this.t().video);
    return address ? this.sanitizer.bypassSecurityTrustResourceUrl(address) : null;
  });
}

/** The owners' own words and videos, with permission, shown on the dashboard: videos on one side, comments on the other. */
@Component({
  selector: 'app-owner-voices',
  imports: [TranslatePipe, OwnerComment, OwnerClip],
  template: `
    @if (comments.length || clips.length) {
      <section class="voices">
        <h2>{{ 'voices.title' | translate }}</h2>
        <p class="sub">{{ 'voices.sub' | translate }}</p>
        <div class="board" [class.with-videos]="clips.length > 0">
          @if (clips.length) {
            <div class="panel videos">
              <h3>{{ 'voices.videos' | translate }}</h3>
              <div class="stack">
                @for (t of clips; track t.id) {
                  <app-owner-clip [t]="t" />
                }
              </div>
            </div>
          }
          @if (comments.length) {
            <div class="panel">
              <h3>{{ 'voices.comments' | translate }}</h3>
              <div class="stack">
                @for (t of comments; track t.id) {
                  <app-owner-comment [t]="t" />
                }
              </div>
            </div>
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
    h3 {
      margin: 0 0 12px;
      font: var(--mat-sys-title-medium);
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
    .board {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
      align-items: start;
    }
    .panel {
      padding: 14px;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 18px;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    /* On a phone the videos sit in a row you can swipe, above the comments. */
    .videos .stack {
      flex-direction: row;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
    }
    .videos .stack > * {
      flex: 0 0 min(230px, 70%);
      scroll-snap-align: start;
    }
    @media (min-width: 720px) {
      .board.with-videos {
        grid-template-columns: 250px minmax(0, 1fr);
      }
      .videos .stack {
        flex-direction: column;
        overflow: visible;
      }
      .videos .stack > * {
        flex: none;
      }
    }
  `,
})
export class OwnerVoices {
  protected readonly clips: Testimonial[] = TESTIMONIALS.filter((t) => t.videoFile || t.video);
  protected readonly comments: Testimonial[] = TESTIMONIALS.filter((t) => t.quote);
}
