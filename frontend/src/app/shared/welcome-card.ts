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
          <button mat-button type="button" class="lang" lang="{{ language.current() === 'en' ? 'ar' : 'en' }}" (click)="language.toggle()">{{ 'nav.language' | translate }}</button>
          <h2 id="welcome-title">{{ 'welcome.title' | translate }}</h2>
          <p>{{ 'welcome.text' | translate }}</p>
          <div class="actions">
            <button mat-flat-button type="button" (click)="welcome.signIn()">{{ 'welcome.signIn' | translate }}</button>
            <button mat-stroked-button type="button" (click)="welcome.continueAsGuest()">{{ 'welcome.guest' | translate }}</button>
          </div>
          <p class="fine">{{ 'welcome.fine' | translate }}</p>
        </div>
      </div>
    }
  `,
  styles: `
    .backdrop { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; padding: 16px; background: rgb(0 0 0 / 0.3); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
    .card { max-inline-size: 440px; padding: 24px; border-radius: 20px; background: var(--mat-sys-surface); box-shadow: 0 12px 40px rgb(0 0 0 / 0.25); }
    .lang { float: inline-end; margin-block-start: -6px; margin-inline-end: -8px; }
    h2 { margin: 0 0 8px; }
    p { margin: 0 0 16px; line-height: 1.5; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-block-end: 12px; }
    .fine { margin: 0; font: var(--mat-sys-body-small); color: var(--mat-sys-on-surface-variant); }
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
