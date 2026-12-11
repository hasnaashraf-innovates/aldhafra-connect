import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export type Language = 'en' | 'ar';

const STORAGE_KEY = 'aldhafra.lang';

/**
 * Holds the interface language (English-first, Arabic as a stretch goal) and keeps the page
 * direction in step with it: Arabic is right-to-left, English is left-to-right.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);
  private readonly document = inject(DOCUMENT);

  readonly current = signal<Language>('en');

  init(): void {
    this.set(this.stored() ?? 'en');
  }

  toggle(): void {
    this.set(this.current() === 'en' ? 'ar' : 'en');
  }

  set(lang: Language): void {
    this.current.set(lang);
    this.translate.use(lang);

    const html = this.document.documentElement;
    html.lang = lang;
    // Direction needs to be set explicitly: translating text does not flip the layout.
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';

    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage can be blocked (private browsing); the choice then lasts for this visit only.
    }
  }

  private stored(): Language | null {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'ar' || value === 'en' ? value : null;
    } catch {
      return null;
    }
  }
}
