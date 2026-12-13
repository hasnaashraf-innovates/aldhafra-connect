import { Component, ElementRef, computed, input, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * A photo gallery: swipe on a phone, arrows or the arrow keys on a computer, a counter, and thumbnails.
 * It follows the reading direction, so "next" goes left in Arabic.
 */
@Component({
  selector: 'app-gallery',
  imports: [TranslatePipe],
  template: `
    <div class="gallery">
      <div class="frame">
        <div
          #track
          class="track"
          tabindex="0"
          role="group"
          [attr.aria-label]="alt()"
          (scroll)="onScroll()"
          (keydown)="onKey($event)"
        >
          @for (img of images(); track img; let i = $index) {
            <img class="slide" [src]="img" [alt]="alt()" [attr.loading]="i === 0 ? 'eager' : 'lazy'" draggable="false" />
          }
        </div>

        @if (images().length > 1) {
          <button type="button" class="arrow prev" [disabled]="index() === 0" [attr.aria-label]="'gallery.prev' | translate" (click)="step(-1)">
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            class="arrow next"
            [disabled]="index() === images().length - 1"
            [attr.aria-label]="'gallery.next' | translate"
            (click)="step(1)"
          >
            <span aria-hidden="true">›</span>
          </button>
          <span class="count" aria-live="polite">{{ index() + 1 }} / {{ images().length }}</span>
        }
      </div>

      @if (images().length > 1) {
        <div class="thumbs">
          @for (img of images(); track img; let i = $index) {
            <button type="button" class="thumb" [class.active]="i === index()" [attr.aria-label]="alt() + ' ' + (i + 1)" (click)="goTo(i)">
              <img [src]="img" alt="" loading="lazy" />
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-inline-size: 0;
    }
    .gallery {
      min-inline-size: 0;
      margin-block-end: 8px;
    }
    .frame {
      position: relative;
    }
    .track {
      display: flex;
      inline-size: 100%;
      min-inline-size: 0;
      contain: inline-size;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
      border-radius: 24px;
      box-shadow: var(--dh-shadow);
      background: var(--mat-sys-surface-container-high);
      overscroll-behavior-x: contain;
    }
    .track::-webkit-scrollbar {
      display: none;
    }
    .track:focus-visible {
      outline: 3px solid var(--mat-sys-primary);
      outline-offset: 2px;
    }
    .slide {
      flex: 0 0 100%;
      inline-size: 100%;
      aspect-ratio: 4 / 3;
      max-block-size: 520px;
      object-fit: cover;
      scroll-snap-align: center;
      scroll-snap-stop: always;
      user-select: none;
      -webkit-user-drag: none;
    }
    .arrow {
      position: absolute;
      inset-block-start: 50%;
      transform: translateY(-50%);
      display: grid;
      place-items: center;
      inline-size: 44px;
      block-size: 44px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.92);
      box-shadow: 0 1px 6px rgba(0, 0, 0, 0.3);
      color: var(--dh-ink);
      font-size: 30px;
      line-height: 1;
      cursor: pointer;
    }
    .arrow:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .arrow:focus-visible {
      outline: 3px solid var(--mat-sys-primary);
    }
    .prev {
      inset-inline-start: 10px;
    }
    .next {
      inset-inline-end: 10px;
    }
    :host-context([dir='rtl']) .arrow span {
      display: inline-block;
      transform: scaleX(-1);
    }
    @media (pointer: coarse) {
      .arrow {
        inline-size: 38px;
        block-size: 38px;
        opacity: 0.85;
      }
    }
    .count {
      position: absolute;
      inset-block-end: 10px;
      inset-inline-end: 12px;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.6);
      color: #fff;
      font: var(--mat-sys-label-medium);
    }
    .thumbs {
      display: flex;
      max-inline-size: 100%;
      contain: inline-size;
      gap: 8px;
      margin-block-start: 10px;
      overflow-x: auto;
      padding-block: 2px 6px;
    }
    .thumb {
      flex: 0 0 auto;
      inline-size: 68px;
      block-size: 68px;
      padding: 0;
      border: 3px solid transparent;
      border-radius: 14px;
      overflow: hidden;
      cursor: pointer;
      background: none;
      opacity: 0.75;
      transition: opacity 0.15s, border-color 0.15s;
    }
    .thumb:hover {
      opacity: 1;
    }
    .thumb.active {
      border-color: var(--mat-sys-primary);
      opacity: 1;
    }
    .thumb img {
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
      display: block;
    }
  `,
})
export class Gallery {
  readonly images = input.required<string[]>();
  readonly alt = input('');

  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  protected readonly index = signal(0);
  private readonly last = computed(() => this.images().length - 1);

  /** 1 when text runs left to right, -1 when it runs right to left (scroll positions go negative). */
  private direction(): number {
    return getComputedStyle(this.track().nativeElement).direction === 'rtl' ? -1 : 1;
  }

  protected onScroll(): void {
    const el = this.track().nativeElement;
    if (!el.clientWidth) return;
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    this.index.set(Math.min(Math.max(i, 0), this.last()));
  }

  protected goTo(i: number): void {
    const el = this.track().nativeElement;
    const target = Math.min(Math.max(i, 0), this.last());
    el.scrollTo({ left: this.direction() * target * el.clientWidth, behavior: 'smooth' });
    this.index.set(target);
  }

  protected step(by: number): void {
    this.goTo(this.index() + by);
  }

  protected onKey(event: KeyboardEvent): void {
    // Arrow keys move in the arrow's own direction on screen.
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const onScreen = event.key === 'ArrowRight' ? 1 : -1;
    this.step(onScreen * this.direction());
  }
}
