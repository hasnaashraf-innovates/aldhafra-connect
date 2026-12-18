import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

/** Short terms of use for the demo and pilot. */
@Component({
  selector: 'app-terms',
  imports: [RouterLink, TranslatePipe],
  template: `
    <article class="page">
      <h1>{{ 'terms.title' | translate }}</h1>
      <p class="lead">{{ 'terms.intro' | translate }}</p>

      @for (s of sections; track s) {
        <section>
          <h2>{{ 'terms.' + s + 'Title' | translate }}</h2>
          <p>{{ 'terms.' + s + 'Text' | translate }}</p>
        </section>
      }

      <p>
        <a routerLink="/privacy">{{ 'terms.privacyLink' | translate }}</a> ·
        <a routerLink="/">{{ 'privacy.back' | translate }}</a>
      </p>
    </article>
  `,
  styles: `
    .page { max-inline-size: 720px; margin: 0 auto; padding: 24px 16px 40px; line-height: 1.6; }
    h1 { margin: 0 0 8px; }
    h2 { margin: 24px 0 6px; font-size: 1.15rem; }
    p { margin: 0 0 8px; }
    .lead { color: var(--mat-sys-on-surface-variant); }
  `,
})
export class Terms {
  protected readonly sections = ['what', 'contact', 'accounts', 'use'];
}
