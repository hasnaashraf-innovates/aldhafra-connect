import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslateService } from '@ngx-translate/core';
import { ApiService } from './api.service';

/**
 * Handles "Ask about this" on a product. WhatsApp gets the product in the link itself. Instagram cannot
 * fill in a message from a link, so the message is copied and a note says to paste it in the chat.
 */
@Injectable({ providedIn: 'root' })
export class EnquiryService {
  private readonly api = inject(ApiService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);

  ask(event: Event, channel: string | null, productId: number, productName: string, href: string): void {
    if (channel !== 'instagram') return; // the normal link opens WhatsApp with the product in the message

    event.preventDefault();
    const text =
      `Hello, I found your business on Al Dhafra Connect. I am asking about: ${productName}\n` +
      this.api.productShareLink(productId);
    navigator.clipboard?.writeText(text)?.catch(() => undefined);
    this.snackBar.open(this.translate.instant('detail.instagramCopied'), undefined, { duration: 2600 });

    if (this.api.contactTarget === '_self') {
      // Stay long enough to read the note, then open the chat in this tab.
      setTimeout(() => window.location.assign(href), 1500);
    } else {
      window.open(href, '_blank', 'noopener');
    }
  }
}
