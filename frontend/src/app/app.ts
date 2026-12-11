import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from './core/language.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, MatToolbarModule, MatButtonModule, TranslatePipe],
  template: `
    <mat-toolbar class="bar">
      <a class="brand" routerLink="/">{{ 'app.name' | translate }}</a>
      <span class="spacer"></span>
      <a mat-button routerLink="/businesses" class="nav-link">{{ 'nav.browse' | translate }}</a>
      <button mat-stroked-button type="button" (click)="language.toggle()" lang="{{ language.current() === 'en' ? 'ar' : 'en' }}">
        {{ 'nav.language' | translate }}
      </button>
    </mat-toolbar>

    <main>
      <router-outlet />
    </main>

    <footer class="footer">{{ 'footer.text' | translate }}</footer>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100%;
    }
    .bar {
      position: sticky;
      top: 0;
      z-index: 10;
      gap: 8px;
      background: var(--mat-sys-surface-container);
    }
    .brand {
      font: var(--mat-sys-title-medium);
      color: var(--mat-sys-primary);
      text-decoration: none;
      font-weight: 600;
    }
    .spacer {
      flex: 1;
    }
    main {
      flex: 1;
    }
    .footer {
      padding: 16px;
      text-align: center;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    @media (max-width: 480px) {
      .nav-link {
        display: none;
      }
    }
  `,
})
export class App {
  protected readonly language = inject(LanguageService);
}
