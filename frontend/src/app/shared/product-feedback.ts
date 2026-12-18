import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { FeedbackView, MyFeedback } from '../core/models';

/**
 * Likes and reviews under one product. Anyone sees the like count and the reviews. Liking, disliking and
 * reviewing need a signed-in visitor, so a person cannot vote many times. Dislike counts are never shown here:
 * only the business owner and the admin see them, on the account page.
 */
@Component({
  selector: 'app-product-feedback',
  imports: [DatePipe, TranslatePipe],
  template: `
    <div class="bar">
      <button type="button" class="vote" [class.on]="vote() === 1" [attr.aria-pressed]="vote() === 1"
        [attr.aria-label]="'feedback.like' | translate" (click)="cast(1)">
        <span aria-hidden="true">👍</span>
        <span class="count">{{ view()?.likes ?? 0 }}</span>
      </button>
      <button type="button" class="vote" [class.on]="vote() === -1" [attr.aria-pressed]="vote() === -1"
        [attr.aria-label]="'feedback.dislike' | translate" (click)="cast(-1)">
        <span aria-hidden="true">👎</span>
      </button>
      <button type="button" class="toggle" [attr.aria-expanded]="open()" (click)="open.set(!open())">
        ★ {{ view()?.averageStars ?? '–' }} · {{ 'feedback.reviews' | translate }} ({{ view()?.reviewCount ?? 0 }})
      </button>
    </div>

    @if (needSignIn()) {
      <p class="hint">
        {{ 'feedback.signInToVote' | translate }}
        <button type="button" class="link" (click)="signIn()">{{ 'welcome.signIn' | translate }}</button>
      </p>
    }

    @if (open()) {
      <div class="reviews">
        @if (!view()?.reviews?.length) {
          <p class="empty">{{ 'feedback.noReviews' | translate }}</p>
        }
        @for (r of view()?.reviews ?? []; track r.id) {
          <article class="review">
            <span class="avatar" [style.background]="colour(r.name)" aria-hidden="true">{{ initial(r.name) }}</span>
            <div class="review-body">
              <p class="who">
                <strong>{{ r.name }}</strong>
                <span class="verified">{{ 'feedback.verified' | translate }}</span>
              </p>
              <p class="stars" [attr.aria-label]="r.stars + ' / 5'">{{ starsText(r.stars) }}
                <span class="date">{{ r.createdAt | date: 'mediumDate' }}</span></p>
              @if (r.comment) {
                <p class="comment">{{ r.comment }}</p>
              }
              @if (mine()?.review?.id === r.id) {
                <p class="actions">
                  <button type="button" class="link" (click)="startEdit()">{{ 'feedback.editMine' | translate }}</button>
                  <span class="sep" aria-hidden="true">/</span>
                  <button type="button" class="link danger" (click)="deleteMine()">{{ 'feedback.deleteMine' | translate }}</button>
                </p>
              } @else if (auth.isAdmin()) {
                <button type="button" class="link danger" (click)="adminDelete(r.id)">{{ 'feedback.adminDelete' | translate }}</button>
              }
            </div>
          </article>
        }

        @if (auth.enabled) {
          @if (auth.isSignedIn() && (editing() || writing())) {
            <form class="form" (submit)="submit($event)">
              <h4>{{ (mine()?.review ? 'feedback.editYours' : 'feedback.writeYours') | translate }}</h4>
              <div class="pick" role="group" [attr.aria-label]="'feedback.rating' | translate">
                @for (n of [1, 2, 3, 4, 5]; track n) {
                  <button type="button" class="star" [class.on]="n <= stars()" [attr.aria-pressed]="n <= stars()"
                    [attr.aria-label]="n + ' / 5'" (click)="stars.set(n)">★</button>
                }
              </div>
              <label>
                <span>{{ 'feedback.name' | translate }}</span>
                <input type="text" maxlength="40" [value]="name()" (input)="name.set($any($event.target).value)" />
              </label>
              <label>
                <span>{{ 'feedback.comment' | translate }}</span>
                <textarea rows="3" maxlength="1000" [value]="comment()" (input)="comment.set($any($event.target).value)"></textarea>
              </label>
              <p class="note">{{ 'feedback.publicNote' | translate }}</p>
              @if (error()) {
                <p class="error" role="alert">{{ error() | translate }}</p>
              }
              <div class="row">
                <button type="submit" class="post" [disabled]="busy()">
                  {{ (mine()?.review ? 'feedback.update' : 'feedback.post') | translate }}
                </button>
                <button type="button" class="link" (click)="cancelForm()">{{ 'feedback.cancel' | translate }}</button>
              </div>
            </form>
          } @else if (auth.isSignedIn() && !mine()?.review) {
            <p class="write">
              <button type="button" class="link" (click)="startWrite()">{{ 'feedback.writeLink' | translate }}</button>
            </p>
          } @else if (!auth.isSignedIn()) {
            <p class="hint">
              {{ 'feedback.signInToReview' | translate }}
              <button type="button" class="link" (click)="signIn()">{{ 'welcome.signIn' | translate }}</button>
            </p>
          }
        }
      </div>
    }
  `,
  styles: `
    :host { display: block; margin-block: 10px 14px; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .vote, .toggle {
      display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; cursor: pointer;
      border: 1px solid var(--mat-sys-outline-variant); background: var(--mat-sys-surface); color: inherit; font: inherit; font-size: 0.9rem;
    }
    .vote.on { background: #fff1d6; border-color: #9a4a1c; }
    .toggle { flex: 1 1 100%; justify-content: center; }
    .count { font-weight: 600; }
    .hint { margin: 8px 0 0; font-size: 0.9rem; color: var(--mat-sys-on-surface-variant); }
    .link { border: 0; padding: 0; background: none; font: inherit; color: #9a4a1c; text-decoration: underline; cursor: pointer; }
    .link.danger { color: #a3261a; }
    .reviews { margin-block-start: 10px; padding: 12px; border-radius: 14px; background: var(--mat-sys-surface-container); }
    .empty { margin: 0 0 8px; color: var(--mat-sys-on-surface-variant); }
    .review { display: flex; gap: 10px; padding-block: 8px; border-block-end: 1px solid var(--mat-sys-outline-variant); }
    .avatar { flex: none; display: grid; place-items: center; inline-size: 36px; block-size: 36px; border-radius: 50%; color: #fff; font-weight: 700; }
    .review-body { min-inline-size: 0; }
    .review-body p { margin: 0; }
    .write { margin: 10px 0 0; }
    .actions { display: flex; align-items: center; gap: 8px; margin-block-start: 4px !important; }
    .sep { color: var(--mat-sys-outline); }
    .who { display: flex; flex-wrap: wrap; gap: 8px; align-items: baseline; }
    .verified { font-size: 0.75rem; color: #0f6a6d; }
    .stars { color: #c98512; }
    .date { margin-inline-start: 8px; font-size: 0.75rem; color: var(--mat-sys-on-surface-variant); }
    .comment { margin-block-start: 4px; white-space: pre-line; overflow-wrap: anywhere; }
    .form { display: grid; gap: 10px; margin-block-start: 12px; }
    .form h4 { margin: 0; }
    .pick { display: flex; gap: 4px; }
    .star { border: 0; background: none; font-size: 1.7rem; line-height: 1; color: #c9c0b4; cursor: pointer; padding: 0 2px; }
    .star.on { color: #e0a030; }
    label { display: grid; gap: 4px; font-size: 0.9rem; }
    input, textarea {
      font: inherit; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--mat-sys-outline); background: var(--mat-sys-surface);
      color: inherit; box-sizing: border-box; inline-size: 100%;
    }
    .note { margin: 0; font-size: 0.8rem; color: var(--mat-sys-on-surface-variant); }
    .error { margin: 0; color: #a3261a; }
    .row { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; }
    .post { padding: 9px 18px; border: 0; border-radius: 999px; background: #9a4a1c; color: #fff; font: inherit; cursor: pointer; }
    .post[disabled] { opacity: 0.6; cursor: default; }
  `,
})
export class ProductFeedback {
  protected readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);

  readonly productId = input.required<number>();

  protected readonly view = signal<FeedbackView | null>(null);
  protected readonly mine = signal<MyFeedback | null>(null);
  protected readonly vote = signal(0);
  protected readonly open = signal(false);
  protected readonly needSignIn = signal(false);
  protected readonly editing = signal(false);
  protected readonly writing = signal(false);

  protected readonly stars = signal(0);
  protected readonly name = signal('');
  protected readonly comment = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    effect(() => {
      const id = this.productId();
      const signedIn = this.auth.isSignedIn();
      untracked(() => this.load(id, signedIn));
    });
  }

  private load(id: number, signedIn: boolean): void {
    this.api.feedback(id).subscribe({ next: (v) => this.view.set(v), error: () => this.view.set(null) });
    if (signedIn) {
      this.api.myFeedback(id).subscribe({
        next: (m) => this.applyMine(m),
        error: () => this.applyMine(null),
      });
    } else {
      this.applyMine(null);
    }
  }

  private applyMine(m: MyFeedback | null): void {
    this.mine.set(m);
    this.vote.set(m?.vote ?? 0);
    // Do not overwrite what someone is typing when a like or a reload refreshes the data.
    if (!this.editing() && !this.writing()) this.resetFields();
  }

  /** Fields start from this account's own review, or empty. The name starts from this account's last name, never another account's. */
  private resetFields(): void {
    const m = this.mine();
    this.stars.set(m?.review?.stars ?? 0);
    this.comment.set(m?.review?.comment ?? '');
    this.name.set(m?.review?.displayName ?? m?.suggestedName ?? '');
  }

  protected cast(value: number): void {
    if (!this.auth.enabled || !this.auth.isSignedIn()) {
      this.needSignIn.set(true);
      return;
    }
    const previous = this.vote();
    const next = previous === value ? 0 : value;
    this.vote.set(next);
    this.view.update((v) => (v ? { ...v, likes: v.likes + (next === 1 ? 1 : 0) - (previous === 1 ? 1 : 0) } : v));
    this.api.vote(this.productId(), next).subscribe({
      error: () => this.load(this.productId(), true),
    });
  }

  protected signIn(): void {
    void this.auth.signIn(window.location.pathname);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.error.set('');
    if (this.stars() < 1) {
      this.error.set('feedback.pickStars');
      return;
    }
    this.busy.set(true);
    this.api.saveReview(this.productId(), this.stars(), this.comment(), this.name()).subscribe({
      next: () => {
        this.busy.set(false);
        this.editing.set(false);
        this.writing.set(false);
        this.load(this.productId(), true);
      },
      error: () => {
        this.busy.set(false);
        this.error.set('feedback.failed');
      },
    });
  }

  protected startEdit(): void {
    this.error.set('');
    this.editing.set(true);
  }

  protected startWrite(): void {
    this.error.set('');
    this.resetFields();
    this.writing.set(true);
  }

  /** Closes the form and puts the saved values (or empty fields) back. */
  protected cancelForm(): void {
    this.editing.set(false);
    this.writing.set(false);
    this.error.set('');
    this.resetFields();
  }

  protected deleteMine(): void {
    this.api.deleteMyReview(this.productId()).subscribe({
      next: () => {
        this.editing.set(false);
        this.writing.set(false);
        this.load(this.productId(), true);
      },
      error: () => this.error.set('feedback.failed'),
    });
  }

  protected adminDelete(reviewId: number): void {
    this.api.adminDeleteReview(reviewId).subscribe({ next: () => this.load(this.productId(), this.auth.isSignedIn()) });
  }

  protected starsText(n: number): string {
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  protected initial(name: string): string {
    return (name.trim()[0] ?? '?').toUpperCase();
  }

  /** A calm colour chosen from the name, so the same person always gets the same circle. */
  protected colour(name: string): string {
    const palette = ['#9a4a1c', '#0f6a6d', '#7a5c14', '#5b4a8a', '#8a3b4f', '#3f6b2f'];
    let hash = 0;
    for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return palette[hash % palette.length];
  }
}
