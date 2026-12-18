import { Directive, ElementRef, OnDestroy, afterNextRender, inject, input } from '@angular/core';

/**
 * Keeps the parts of cards in the same row of a grid level with each other, without reserving more room than
 * the tallest card in that row needs. Give it the CSS selectors of the parts to level (for example the name
 * and the description); cards in the same row then get the same height for each part, so the rows beneath
 * them line up. Re-measures when cards appear or when the width changes.
 */
@Directive({ selector: '[appEqualRows]' })
export class EqualRows implements OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Selectors of the parts to level, for example ['.product-name', '.product-desc']. */
  readonly appEqualRows = input.required<string[]>();

  private resize?: ResizeObserver;
  private mutate?: MutationObserver;
  private queued = false;

  constructor() {
    afterNextRender(() => {
      this.resize = new ResizeObserver(() => this.schedule());
      this.resize.observe(this.host);
      this.mutate = new MutationObserver(() => this.schedule());
      this.mutate.observe(this.host, { childList: true, subtree: true });
      this.schedule();
    });
  }

  ngOnDestroy(): void {
    this.resize?.disconnect();
    this.mutate?.disconnect();
  }

  private schedule(): void {
    if (this.queued) return;
    this.queued = true;
    requestAnimationFrame(() => {
      this.queued = false;
      this.level();
    });
  }

  private level(): void {
    for (const selector of this.appEqualRows()) {
      const parts = Array.from(this.host.querySelectorAll<HTMLElement>(selector));
      for (const p of parts) p.style.minBlockSize = '';

      // Group the parts by the row their card is in, then level each group to its tallest member.
      const rows = new Map<number, HTMLElement[]>();
      for (const p of parts) {
        const card = p.closest<HTMLElement>('.product') ?? p;
        const top = Math.round(card.getBoundingClientRect().top + window.scrollY);
        rows.set(top, [...(rows.get(top) ?? []), p]);
      }
      for (const group of rows.values()) {
        const tallest = Math.max(...group.map((p) => p.offsetHeight));
        if (tallest > 0) for (const p of group) p.style.minBlockSize = `${tallest}px`;
      }
    }
  }
}
