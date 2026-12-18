import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthService } from './core/auth.service';
import { LanguageService } from './core/language.service';
import { SavedService } from './core/saved.service';
import { WelcomeCard } from './shared/welcome-card';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, TranslatePipe, WelcomeCard],
  template: `
    <header class="bar">
      <div class="bar-inner">
        <a class="brand" routerLink="/" [attr.aria-label]="'app.name' | translate">
          <svg class="mark" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="28" cy="13" r="6" fill="#f2b84b" />
            <path d="M0 32 C8 20 16 20 22 27 C28 33 34 30 40 24 V40 H0 Z" fill="#9a4a1c" />
            <path d="M0 36 C9 28 17 29 24 33 C30 36 35 35 40 31 V40 H0 Z" fill="#0f6a6d" />
          </svg>
          <span class="brand-text">{{ 'app.name' | translate }}</span>
        </a>

        <nav class="nav" aria-label="Main">
          <a class="nav-link" routerLink="/businesses" routerLinkActive="active">{{ 'nav.browse' | translate }}</a>
          <a class="nav-link" routerLink="/events/liwa-festival" routerLinkActive="active">{{ 'nav.liwa' | translate }}</a>
          <a class="nav-link" routerLink="/saved" routerLinkActive="active">♥ {{ 'nav.saved' | translate }}@if (saved.count() > 0) { <bdi class="saved-count">({{ saved.count() }})</bdi> }</a>
          <a class="nav-link" routerLink="/dashboard" routerLinkActive="active">{{ 'nav.dashboard' | translate }}</a>
        </nav>

        @if (auth.enabled) {
          @if (auth.isSignedIn()) {
            <a class="nav-link account" routerLink="/account" routerLinkActive="active">{{ 'nav.account' | translate }}</a>
            <button mat-stroked-button class="signin" type="button" (click)="auth.signOut()">{{ 'nav.signOut' | translate }}</button>
          } @else {
            <button mat-stroked-button class="signin" type="button" (click)="auth.signIn()">{{ 'nav.signIn' | translate }}</button>
          }
        }

        <button
          mat-stroked-button
          class="lang"
          type="button"
          (click)="language.toggle()"
          lang="{{ language.current() === 'en' ? 'ar' : 'en' }}"
        >
          {{ 'nav.language' | translate }}
        </button>
      </div>
    </header>

    <main>
      <router-outlet />
    </main>

    <app-welcome-card />

    <footer class="footer">
      <div class="footer-inner">
        <svg class="mark small" viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="28" cy="13" r="6" fill="#f2b84b" />
          <path d="M0 32 C8 20 16 20 22 27 C28 33 34 30 40 24 V40 H0 Z" fill="#9a4a1c" />
          <path d="M0 36 C9 28 17 29 24 33 C30 36 35 35 40 31 V40 H0 Z" fill="#0f6a6d" />
        </svg>
        <p>{{ 'footer.text' | translate }} <a routerLink="/privacy">{{ 'footer.privacy' | translate }}</a> · <a routerLink="/terms">{{ 'footer.terms' | translate }}</a></p>
      </div>
    </footer>
  `,
  styles: `
    .saved-count {
      margin-inline-start: 0.3em;
    }
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100%;
    }
    .bar {
      position: sticky;
      top: 0;
      z-index: 10;
      background: color-mix(in srgb, var(--mat-sys-surface) 88%, transparent);
      backdrop-filter: blur(10px);
      border-block-end: 1px solid var(--mat-sys-outline-variant);
    }
    .bar-inner {
      display: flex;
      align-items: center;
      gap: 12px;
      max-inline-size: 1140px;
      margin-inline: auto;
      padding: 10px 16px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: var(--dh-ink);
      margin-inline-end: auto;
    }
    .mark {
      inline-size: 36px;
      block-size: 36px;
      border-radius: 10px;
      background: #fff6e4;
      box-shadow: inset 0 0 0 1px var(--mat-sys-outline-variant);
    }
    .mark.small {
      inline-size: 28px;
      block-size: 28px;
    }
    .brand-text {
      font: var(--mat-sys-title-large);
      font-weight: 700;
      line-height: 1.1;
    }
    .nav {
      display: flex;
      gap: 4px;
    }
    .nav-link {
      padding: 8px 14px;
      border-radius: 999px;
      text-decoration: none;
      color: var(--mat-sys-on-surface-variant);
      font: var(--mat-sys-label-large);
      font-weight: 500;
      transition: background 0.15s, color 0.15s;
    }
    .nav-link:hover {
      background: var(--mat-sys-surface-container);
      color: var(--dh-ink);
    }
    .nav-link.active {
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
    }
    main {
      flex: 1;
    }
    .footer {
      margin-block-start: 48px;
      padding: 28px 16px;
      background: var(--dh-teal-deep);
      color: #d9efee;
    }
    .footer-inner {
      display: flex;
      align-items: center;
      gap: 12px;
      max-inline-size: 1140px;
      margin-inline: auto;
    }
    .footer p {
      margin: 0;
      font: var(--mat-sys-body-small);
      line-height: 1.5;
    }
    @media (max-width: 720px) {
      .bar-inner {
        flex-wrap: wrap;
        row-gap: 6px;
      }
      .nav {
        order: 3;
        inline-size: 100%;
        overflow-x: auto;
        padding-block-end: 2px;
        scrollbar-width: none;
      }
      .nav-link {
        white-space: nowrap;
        padding: 6px 12px;
      }
      .brand-text {
        font-size: 1.1rem;
      }
    }
  `,
})
export class App {
  protected readonly language = inject(LanguageService);
  protected readonly saved = inject(SavedService);
  protected readonly auth = inject(AuthService);
}
