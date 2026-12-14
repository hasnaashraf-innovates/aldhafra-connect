import { Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { toDataURL } from 'qrcode';
import { environment } from '../../../environments/environment';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';
import { Loading } from '../../shared/loading';

/**
 * A printable page with a QR code that opens a business page or an event page.
 * The code carries ?src=qr, so contact clicks that follow a scan are counted as QR visits. A business poster
 * opened from the Liwa Festival page (?event=liwa-festival) carries the festival source instead, so scans at
 * a stall count towards the festival.
 */
const FESTIVAL = 'liwa-festival';

@Component({
  selector: 'app-poster',
  imports: [RouterLink, MatButtonModule, TranslatePipe, Loading],
  template: `
    <div class="page">
      <div class="toolbar no-print">
        <a mat-button [routerLink]="backLink()">← {{ 'poster.back' | translate }}</a>
        <button mat-flat-button type="button" (click)="print()">{{ 'poster.print' | translate }}</button>
      </div>

      @if (loading()) {
        <app-loading />
      } @else if (failed()) {
        <p class="state-message">{{ 'state.error' | translate }}</p>
      } @else {
        <section class="sheet">
          <p class="kicker">{{ 'poster.scan' | translate }}</p>
          <h1>{{ name() }}</h1>
          @if (festival()) {
            <p class="festival">{{ 'poster.festival' | translate }}</p>
          }
          <img class="qr" [src]="qr()" [alt]="'poster.qrAlt' | translate" />
          <p class="url" dir="ltr">{{ url() }}</p>
          <p class="small">{{ 'poster.footer' | translate }}</p>
        </section>
      }
    </div>
  `,
  styles: `
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-block-end: 16px;
    }
    .sheet {
      text-align: center;
      padding: 24px 16px;
      border: 2px solid var(--mat-sys-outline-variant);
      border-radius: 16px;
      max-inline-size: 560px;
      margin-inline: auto;
    }
    .kicker {
      margin: 0 0 8px;
      font: var(--mat-sys-title-large);
      color: var(--mat-sys-primary);
    }
    h1 {
      margin: 0 0 16px;
      font: var(--mat-sys-headline-medium);
    }
    .festival {
      margin: -8px 0 16px;
      font: var(--mat-sys-title-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    .qr {
      display: block;
      inline-size: min(100%, 420px);
      aspect-ratio: 1;
      margin-inline: auto;
    }
    .url {
      margin: 16px 0 8px;
      font: var(--mat-sys-body-medium);
      word-break: break-all;
    }
    .small {
      margin: 0;
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class Poster {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly language = inject(LanguageService);
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });
  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly name = signal('');
  protected readonly url = signal('');
  protected readonly qr = signal('');
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly festival = signal(false);

  private get kind(): 'business' | 'event' {
    return this.route.snapshot.data['kind'] === 'event' ? 'event' : 'business';
  }

  constructor() {
    effect(() => {
      this.params();
      this.query();
      this.language.current();
      untracked(() => void this.load());
    });
  }

  protected backLink(): string[] {
    const slug = this.params().get('slug') ?? '';
    if (this.isFestivalPoster()) return ['/events', FESTIVAL];
    return [this.kind === 'event' ? '/events' : '/businesses', slug];
  }

  /** Only the Liwa Festival tag is accepted, so a link cannot invent other sources. */
  private isFestivalPoster(): boolean {
    return this.kind === 'business' && this.query().get('event') === FESTIVAL;
  }

  protected print(): void {
    window.print();
  }

  private async load(): Promise<void> {
    const slug = this.params().get('slug');
    if (!slug) {
      this.failed.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.failed.set(false);

    // The address in the code always points at the public site, even if this page is opened elsewhere.
    const site = environment.siteUrl.replace(/\/+$/, '');
    const festival = this.isFestivalPoster();
    this.festival.set(festival);
    const target =
      this.kind === 'event'
        ? `${site}/events/${encodeURIComponent(slug)}?src=qr-${slug}`
        : `${site}/businesses/${encodeURIComponent(slug)}?src=${festival ? 'qr-' + FESTIVAL : 'qr'}`;

    this.api.titleOf(this.kind, slug).subscribe({
      next: async (title) => {
        try {
          this.qr.set(await toDataURL(target, { errorCorrectionLevel: 'M', margin: 2, width: 640 }));
          this.name.set(title);
          this.url.set(target);
          this.loading.set(false);
        } catch {
          this.failed.set(true);
          this.loading.set(false);
        }
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
