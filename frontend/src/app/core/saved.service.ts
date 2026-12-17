import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';

export interface SavedProduct {
  slug: string;
  id: number;
}

interface SavedState {
  businesses: string[];
  products: SavedProduct[];
}

const KEY = 'aldhafra.saved';

/**
 * "Saved" businesses and products. A guest's list is kept only in this browser (localStorage): nothing is sent to
 * the server, and it does not follow them to another phone. When a visitor signs in, this phone's list is merged
 * into their account and kept on the server from then on, so it follows them. Signing out clears this phone's copy,
 * so the next person on a shared phone does not see it.
 */
@Injectable({ providedIn: 'root' })
export class SavedService {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly state = signal<SavedState>(this.read());
  private wasSignedIn = false;
  private pushTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect(() => {
      const signedIn = this.auth.isSignedIn();
      untracked(() => {
        if (signedIn && !this.wasSignedIn) this.pullAndMerge();
        if (!signedIn && this.wasSignedIn) this.replace({ businesses: [], products: [] });
        this.wasSignedIn = signedIn;
      });
    });
  }

  readonly businesses = computed(() => this.state().businesses);
  readonly products = computed(() => this.state().products);
  readonly count = computed(() => this.state().businesses.length + this.state().products.length);

  isBusinessSaved(slug: string): boolean {
    return this.state().businesses.includes(slug);
  }

  isProductSaved(slug: string, id: number): boolean {
    return this.state().products.some((p) => p.slug === slug && p.id === id);
  }

  toggleBusiness(slug: string): void {
    this.update((s) => ({
      ...s,
      businesses: s.businesses.includes(slug) ? s.businesses.filter((b) => b !== slug) : [...s.businesses, slug],
    }));
  }

  toggleProduct(slug: string, id: number): void {
    this.update((s) => ({
      ...s,
      products: this.isProductSaved(slug, id)
        ? s.products.filter((p) => !(p.slug === slug && p.id === id))
        : [...s.products, { slug, id }],
    }));
  }

  private update(change: (s: SavedState) => SavedState): void {
    const next = change(this.state());
    this.replace(next);
    if (this.auth.isSignedIn()) this.pushSoon(next);
  }

  private replace(next: SavedState): void {
    this.state.set(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage can be blocked (private mode); the heart still works until the page is closed.
    }
  }

  /** On sign-in: keep what this phone saved as a guest, add what the account already has, and store the result. */
  private pullAndMerge(): void {
    this.api.savedList().subscribe({
      next: (server) => {
        const local = this.state();
        const businesses = [...new Set([...local.businesses, ...server.businesses])];
        const products = [...local.products];
        for (const p of server.products) {
          if (!products.some((x) => x.slug === p.slug && x.id === p.id)) products.push(p);
        }
        const merged = { businesses, products };
        this.replace(merged);
        this.pushSoon(merged);
      },
      // The server could not be reached: keep this phone's list and carry on as before.
      error: () => undefined,
    });
  }

  /** Waits a moment so quick taps on several hearts are stored in one request. */
  private pushSoon(next: SavedState): void {
    clearTimeout(this.pushTimer);
    this.pushTimer = setTimeout(() => {
      this.api.replaceSavedList(next).subscribe({ error: () => undefined });
    }, 500);
  }

  private read(): SavedState {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      const businesses = Array.isArray(parsed?.businesses)
        ? parsed.businesses.filter((b: unknown) => typeof b === 'string' && /^[a-z0-9-]{1,100}$/.test(b))
        : [];
      const products = Array.isArray(parsed?.products)
        ? parsed.products.filter(
            (p: SavedProduct) => p && typeof p.slug === 'string' && Number.isInteger(p.id) && /^[a-z0-9-]{1,100}$/.test(p.slug),
          )
        : [];
      return { businesses, products };
    } catch {
      return { businesses: [], products: [] };
    }
  }
}
