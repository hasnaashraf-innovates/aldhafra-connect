import { Injectable } from '@angular/core';

const STORAGE_KEY = 'aldhafra.src';
const VALID = /^[a-z0-9-]{1,30}$/i;

/**
 * Remembers how a visit started, so contact clicks can be counted by where they came from.
 * A QR code opens the site with ?src=qr (or ?src=qr-liwa-festival for the festival page). The value is
 * kept for the visit, so it survives moving between pages. It holds no personal data.
 */
@Injectable({ providedIn: 'root' })
export class SourceService {
  private landing: string | null = this.readLanding();

  /** The source to record for a contact click: where the visit started, or the page the click was made on. */
  resolve(page: string): string {
    return this.landing ?? page;
  }

  /**
   * Marks the visit as coming through a page (for example the festival page) when no QR source is
   * already set, so contacts made after browsing from that page are counted against it.
   */
  startFrom(source: string): void {
    if (this.landing || !VALID.test(source)) {
      return;
    }
    this.landing = source.toLowerCase();
    try {
      sessionStorage.setItem(STORAGE_KEY, this.landing);
    } catch {
      // Storage can be blocked; the source then lasts until the page is reloaded.
    }
  }

  private readLanding(): string | null {
    let fromUrl: string | null = null;
    try {
      const value = new URLSearchParams(window.location.search).get('src');
      if (value && VALID.test(value)) {
        fromUrl = value.toLowerCase();
      }
    } catch {
      // No address to read: treat the visit as a direct one.
    }

    try {
      if (fromUrl) {
        sessionStorage.setItem(STORAGE_KEY, fromUrl);
        return fromUrl;
      }
      const stored = sessionStorage.getItem(STORAGE_KEY);
      return stored && VALID.test(stored) ? stored : null;
    } catch {
      // Storage can be blocked (private browsing); the source then lasts only for the first page.
      return fromUrl;
    }
  }
}
