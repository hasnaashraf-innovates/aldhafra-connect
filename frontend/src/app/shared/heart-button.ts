import { Component, computed, inject, input } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SavedService } from '../core/saved.service';

/** A heart that saves a business or a product on this phone only. */
@Component({
  selector: 'app-heart',
  imports: [TranslatePipe],
  template: `
    <button
      type="button"
      class="heart"
      [class.on]="saved()"
      [attr.aria-pressed]="saved()"
      [attr.aria-label]="(saved() ? 'saved.remove' : 'saved.add') | translate"
      [title]="(saved() ? 'saved.remove' : 'saved.add') | translate"
      (click)="toggle($event)"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
        <path
          d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.6 5 6 5c2.1 0 3.6 1.1 4.5 2.5h3C14.4 6.1 15.9 5 18 5c3.4 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z"
        />
      </svg>
    </button>
  `,
  styles: `
    .heart {
      display: inline-grid;
      place-items: center;
      inline-size: 40px;
      block-size: 40px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      cursor: pointer;
      background: rgba(255, 255, 255, 0.95);
      box-shadow: 0 1px 6px rgba(0, 0, 0, 0.2);
      transition: transform 0.15s ease;
    }
    .heart:hover {
      transform: scale(1.1);
    }
    .heart:focus-visible {
      outline: 3px solid var(--mat-sys-primary);
      outline-offset: 2px;
    }
    svg {
      fill: none;
      stroke: #b3402a;
      stroke-width: 2;
      stroke-linejoin: round;
    }
    .on svg {
      fill: #d64530;
      stroke: #d64530;
    }
  `,
})
export class HeartButton {
  private readonly store = inject(SavedService);

  readonly kind = input.required<'business' | 'product'>();
  readonly slug = input.required<string>();
  readonly productId = input<number | null>(null);

  protected readonly saved = computed(() =>
    this.kind() === 'business'
      ? this.store.businesses().includes(this.slug())
      : this.store.products().some((p) => p.slug === this.slug() && p.id === this.productId()),
  );

  protected toggle(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.kind() === 'business') {
      this.store.toggleBusiness(this.slug());
    } else if (this.productId() !== null) {
      this.store.toggleProduct(this.slug(), this.productId()!);
    }
  }
}
