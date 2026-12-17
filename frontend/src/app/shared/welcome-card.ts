import { Component, HostListener, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../core/language.service';
import { WelcomeService } from '../core/welcome.service';

/** Shown once per phone on the first visit: sign in, or continue as a guest. */
@Component({
  selector: 'app-welcome-card',
  imports: [MatButtonModule, TranslatePipe],
  template: `
    @if (welcome.visible()) {
      <div class="backdrop">
        <div class="card" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
          <div class="dunes" aria-hidden="true"></div>

          <button mat-button type="button" class="lang" lang="{{ language.current() === 'en' ? 'ar' : 'en' }}" (click)="language.toggle()">
            {{ 'nav.language' | translate }}
          </button>

          <svg class="mark" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="28" cy="13" r="6" fill="#f2b84b" />
            <path d="M0 32 C8 20 16 20 22 27 C28 33 34 30 40 24 V40 H0 Z" fill="#9a4a1c" />
            <path d="M0 36 C9 28 17 29 24 33 C30 36 35 35 40 31 V40 H0 Z" fill="#0f6a6d" />
          </svg>

          <h2 id="welcome-title">{{ 'welcome.title' | translate }}</h2>
          <p class="lead">{{ 'welcome.lead' | translate }}</p>

          <ul class="perks">
            <li><span class="icon" aria-hidden="true">👋</span><span>{{ 'welcome.perkGuest' | translate }}</span></li>
            <li><span class="icon" aria-hidden="true">♥</span><span>{{ 'welcome.perkAccount' | translate }}</span></li>
          </ul>

          <div class="actions">
            <button mat-flat-button type="button" class="primary" (click)="welcome.signIn()">{{ 'welcome.signIn' | translate }}</button>
            <button mat-stroked-button type="button" (click)="welcome.continueAsGuest()">{{ 'welcome.guest' | translate }}</button>
          </div>
          <p class="fine">{{ 'welcome.fine' | translate }}</p>
        </div>
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 100;
      display: grid;
      place-items: center;
      padding: 16px;
      background: rgb(40 24 8 / 0.28);
      -webkit-backdrop-filter: blur(8px);
      backdrop-filter: blur(8px);
      animation: fade 0.25s ease-out;
    }
    .card {
      position: relative;
      overflow: hidden;
      box-sizing: border-box;
      inline-size: min(460px, 100%);
      padding: 34px 28px 22px;
      border-radius: 26px;
      background: var(--mat-sys-surface);
      box-shadow: 0 18px 60px rgb(40 24 8 / 0.3), 0 0 0 1px rgb(154 74 28 / 0.12);
      animation: rise 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .dunes {
      position: absolute;
      inset-inline: 0;
      inset-block-start: 0;
      block-size: 8px;
      background: linear-gradient(90deg, #f2b84b, #9a4a1c 55%, #0f6a6d);
    }
    .lang {
      position: absolute;
      inset-block-start: 14px;
      inset-inline-end: 12px;
    }
    .mark {
      inline-size: 52px;
      block-size: 52px;
      margin-block-end: 12px;
      border-radius: 14px;
      background: #fff6e4;
      box-shadow: inset 0 0 0 1px var(--mat-sys-outline-variant);
    }
    h2 {
      margin: 0 0 8px;
      font-size: 1.6rem;
      line-height: 1.2;
    }
    .lead {
      margin: 0 0 16px;
      line-height: 1.55;
      color: var(--mat-sys-on-surface-variant);
    }
    .perks {
      display: grid;
      gap: 10px;
      margin: 0 0 20px;
      padding: 0;
      list-style: none;
    }
    .perks li {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 14px;
      background: var(--mat-sys-surface-container);
      line-height: 1.4;
    }
    .icon {
      display: grid;
      place-items: center;
      flex: none;
      inline-size: 32px;
      block-size: 32px;
      border-radius: 50%;
      background: #fff6e4;
      color: #9a4a1c;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-block-end: 14px;
    }
    .actions button {
      flex: 1 1 150px;
      block-size: 46px;
    }
    .fine {
      margin: 0;
      text-align: center;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    @keyframes fade {
      from { opacity: 0; }
    }
    @keyframes rise {
      from { opacity: 0; transform: translateY(14px) scale(0.97); }
    }
    @media (prefers-reduced-motion: reduce) {
      .backdrop, .card { animation: none; }
    }
  `,
})
export class WelcomeCard {
  protected readonly welcome = inject(WelcomeService);
  protected readonly language = inject(LanguageService);

  /** Escape is the same as continuing as a guest, so the card never traps anyone. */
  @HostListener('document:keydown.escape')
  protected escape(): void {
    if (this.welcome.visible()) this.welcome.continueAsGuest();
  }
}
