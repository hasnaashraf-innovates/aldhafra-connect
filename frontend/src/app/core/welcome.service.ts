import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './auth.service';

const KEY = 'aldhafra.guest';
const REMEMBER_DAYS = 30;

/**
 * The first-visit choice: sign in, or continue as a guest. A guest sees everything public, exactly as before.
 * The choice is remembered on this phone for 30 days. Signed-in visitors never see the card, and the printable
 * poster pages are never covered by it.
 */
@Injectable({ providedIn: 'root' })
export class WelcomeService {
  /** Pages never covered by the card: printable QR pages and the privacy notice and terms. */
  private static exempt(path: string): boolean {
    return path.startsWith('/poster/') || path.startsWith('/privacy') || path.startsWith('/terms');
  }

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly guestChosen = signal(this.readChoice());
  private readonly onPoster = signal(WelcomeService.exempt(window.location.pathname));

  readonly visible = computed(
    () => this.auth.enabled && !this.auth.isSignedIn() && !this.guestChosen() && !this.onPoster(),
  );

  constructor() {
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.onPoster.set(WelcomeService.exempt(e.urlAfterRedirects)));
  }

  continueAsGuest(): void {
    this.guestChosen.set(true);
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch {
      // Storage can be blocked (private mode): the choice then lasts until the page is closed.
    }
  }

  signIn(): void {
    void this.auth.signIn(window.location.pathname + window.location.search);
  }

  private readChoice(): boolean {
    try {
      const at = Number(localStorage.getItem(KEY));
      return Number.isFinite(at) && at > 0 && Date.now() - at < REMEMBER_DAYS * 86_400_000;
    } catch {
      return false;
    }
  }
}
