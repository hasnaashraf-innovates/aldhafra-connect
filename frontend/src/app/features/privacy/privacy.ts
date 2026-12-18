import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

/** Plain-language privacy notice: what the site records, and what signing in adds. */
@Component({
  selector: 'app-privacy',
  imports: [RouterLink, TranslatePipe],
  template: `
    <article class="page">
      <h1>{{ 'privacy.title' | translate }}</h1>
      <p class="lead">{{ 'privacy.intro' | translate }}</p>

      @for (s of sections; track s) {
        <section>
          <h2>{{ 'privacy.' + s + 'Title' | translate }}</h2>
          <p>{{ 'privacy.' + s + 'Text' | translate }}</p>
        </section>
      }

      <p><a routerLink="/">{{ 'privacy.back' | translate }}</a></p>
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
export class Privacy {
  protected readonly sections = ['guest', 'signIn', 'saved', 'reviews', 'business', 'contact'];
}
