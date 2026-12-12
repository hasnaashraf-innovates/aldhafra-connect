import { Component, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../../core/api.service';
import { LanguageService } from '../../core/language.service';
import { EventDetail } from '../../core/models';
import { BusinessCard } from '../../shared/business-card';
import { Loading } from '../../shared/loading';

@Component({
  selector: 'app-event-detail',
  imports: [RouterLink, MatButtonModule, TranslatePipe, BusinessCard, Loading],
  template: `
    <div class="page">
      <a class="back" routerLink="/">← {{ 'event.back' | translate }}</a>

      @if (loading()) {
        <app-loading />
      } @else if (notFound()) {
        <p class="state-message">{{ 'event.notFound' | translate }}</p>
      } @else if (failed()) {
        <div class="state-message">
          <p>{{ 'state.error' | translate }}</p>
          <button mat-stroked-button type="button" (click)="load()">{{ 'state.retry' | translate }}</button>
        </div>
      } @else if (event(); as e) {
        <h1>{{ e.name }}</h1>
        <p class="text">{{ e.description }}</p>
        @if (e.note) {
          <p class="pilot" role="note">{{ e.note }}</p>
        }

        <h2>{{ 'event.businesses' | translate }}</h2>
        @if (!e.businesses.length) {
          <p class="text">{{ 'event.none' | translate }}</p>
        } @else {
          <div class="grid">
            @for (b of e.businesses; track b.id) {
              <app-business-card [business]="b" />
            }
          </div>
        }

        <p class="share">
          <a mat-stroked-button [routerLink]="['/poster/event', e.slug]">{{ 'event.qr' | translate }}</a>
        </p>
      }
    </div>
  `,
  styles: `
    .back {
      display: inline-block;
      margin-block-end: 8px;
      text-decoration: none;
    }
    h1 {
      font: var(--mat-sys-headline-medium);
      margin: 0 0 8px;
    }
    h2 {
      font: var(--mat-sys-title-large);
      margin: 24px 0 12px;
    }
    .text {
      margin: 0 0 12px;
      line-height: 1.5;
      max-inline-size: 46em;
    }
    .pilot {
      margin: 0 0 8px;
      padding: 12px 16px;
      border-radius: 12px;
      border-inline-start: 4px solid var(--mat-sys-primary);
      background: var(--mat-sys-surface-container);
      font: var(--mat-sys-body-medium);
      line-height: 1.5;
      max-inline-size: 46em;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 16px;
    }
    .share {
      margin: 24px 0 0;
      text-align: center;
    }
  `,
})
export class EventDetailPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly language = inject(LanguageService);
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });

  protected readonly event = signal<EventDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly notFound = signal(false);

  constructor() {
    effect(() => {
      this.params();
      this.language.current();
      untracked(() => this.load());
    });
  }

  protected load(): void {
    const slug = this.params().get('slug');
    if (!slug) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.failed.set(false);
    this.notFound.set(false);

    this.api.event(slug).subscribe({
      next: (event) => {
        this.event.set(event);
        this.loading.set(false);
      },
      error: (error) => {
        this.event.set(null);
        if (error?.status === 404) {
          this.notFound.set(true);
        } else {
          this.failed.set(true);
        }
        this.loading.set(false);
      },
    });
  }
}
