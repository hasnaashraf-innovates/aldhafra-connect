import { Component, inject, input, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

/**
 * Sends a business page to a friend. On a phone it opens the share menu (WhatsApp and other apps); on a
 * computer it copies the link. Nothing is sent to our server and nothing about the visitor is recorded.
 */
@Component({
  selector: 'app-share-button',
  imports: [TranslatePipe],
  template: `
    <button type="button" class="share" (click)="share()">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <path d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-3.6l6.7-3.4A3 3 0 1 0 15 5v.3L8.200 8.700a3 3 0 1 0 0 6.600L15 18.700v.3a3 3 0 1 0 3-3z" />
      </svg>
      <span>{{ 'share.button' | translate }}</span>
    </button>
    <p class="status" role="status">
      @if (status(); as s) {
        {{ s | translate }}
        @if (s === 'share.failed') {
          <span class="link">{{ url() }}</span>
        }
      }
    </p>
  `,
  styles: `
    :host { display: block; margin-block-start: 12px; }
    .share {
      display: flex; align-items: center; justify-content: center; gap: 8px; inline-size: 100%; padding: 11px 16px;
      border: 1.5px solid var(--mat-sys-primary); border-radius: 999px; background: transparent;
      color: var(--mat-sys-primary); font: var(--mat-sys-label-large); font-weight: 600; cursor: pointer;
    }
    .share svg { fill: currentColor; }
    .status { margin: 6px 0 0; text-align: center; font: var(--mat-sys-body-small); color: var(--mat-sys-on-surface-variant); }
    .status:empty { display: none; }
    .link { display: block; overflow-wrap: anywhere; user-select: all; }
  `,
})
export class ShareButton {
  private readonly translate = inject(TranslateService);

  readonly name = input.required<string>();
  readonly slug = input.required<string>();

  protected readonly status = signal('');

  protected url(): string {
    return `${window.location.origin}/businesses/${encodeURIComponent(this.slug())}`;
  }

  protected async share(): Promise<void> {
    this.status.set('');
    const url = this.url();
    const text = this.translate.instant('share.message', { name: this.name() });

    // The share menu is what people expect on a phone; on a computer a copied link is simpler.
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text, url });
        return;
      } catch (error) {
        if ((error as Error).name === 'AbortError') return; // The visitor closed the menu.
      }
    }

    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      this.status.set('share.copied');
    } catch {
      this.status.set('share.failed');
    }
  }
}
