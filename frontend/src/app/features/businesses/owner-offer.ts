import { Component, computed, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../core/language.service';
import { offerFor } from './owner-offers';

/** The owner's photo and a short "what I offer" line, shown under the contact button. */
@Component({
  selector: 'app-owner-offer',
  imports: [TranslatePipe],
  template: `
    @if (offer(); as o) {
      <div class="offer-box">
        <img class="avatar" [src]="o.photo" [alt]="o.name" loading="lazy" />
        <div>
          <strong class="title">{{ 'offer.title' | translate }} · {{ o.name }}</strong>
          <p class="text">{{ text() }}</p>
        </div>
      </div>
    }
  `,
  styles: `
    .offer-box {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      margin-block-start: 18px;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
    }
    .avatar {
      flex: none;
      inline-size: 56px;
      block-size: 56px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #fff;
      box-shadow: 0 1px 6px rgba(0, 0, 0, 0.2);
    }
    .title {
      display: block;
      margin-block-end: 2px;
      font: var(--mat-sys-label-large);
      font-weight: 700;
    }
    .text {
      margin: 0;
      font: var(--mat-sys-body-medium);
      line-height: 1.5;
    }
  `,
})
export class OwnerOffer {
  private readonly language = inject(LanguageService);

  readonly slug = input.required<string>();

  protected readonly offer = computed(() => offerFor(this.slug()));
  protected readonly text = computed(() => {
    const o = this.offer();
    return o ? (this.language.current() === 'ar' ? o.ar : o.en) : '';
  });
}
