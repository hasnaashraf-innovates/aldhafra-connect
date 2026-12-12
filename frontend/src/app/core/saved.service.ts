import { Injectable, computed, signal } from '@angular/core';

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
 * "Saved" businesses and products, kept only in this browser (localStorage).
 * Nothing is sent to the server and no account is needed, so it does not follow the visitor to another device.
 */
@Injectable({ providedIn: 'root' })
export class SavedService {
  private readonly state = signal<SavedState>(this.read());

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
    this.state.set(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage can be blocked (private mode); the heart still works until the page is closed.
    }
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
