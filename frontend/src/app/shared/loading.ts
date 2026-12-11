import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Loading indicator. The demo server and database can take several seconds to wake up after a
 * quiet period, so after a few seconds it explains the wait instead of looking stuck.
 */
@Component({
  selector: 'app-loading',
  imports: [MatProgressSpinnerModule, TranslatePipe],
  template: `
    <div class="loading" role="status" aria-live="polite">
      <mat-progress-spinner mode="indeterminate" diameter="36" />
      <p>{{ (slow() ? 'state.waking' : 'state.loading') | translate }}</p>
    </div>
  `,
  styles: `
    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding: 32px 16px;
      text-align: center;
      color: var(--mat-sys-on-surface-variant);
    }
    p {
      margin: 0;
    }
  `,
})
export class Loading implements OnInit, OnDestroy {
  protected readonly slow = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.timer = setTimeout(() => this.slow.set(true), 5000);
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }
}
