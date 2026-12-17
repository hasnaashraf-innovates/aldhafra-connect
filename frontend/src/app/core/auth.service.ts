import { Injectable, computed, inject, signal } from '@angular/core';
import { User, UserManager, WebStorageStateStore } from 'oidc-client-ts';
import { environment } from '../../environments/environment';
import { ApiService } from './api.service';
import { Me } from './models';

/**
 * Sign-in through Amazon Cognito (authorization code flow with PKCE, handled by oidc-client-ts).
 * The site never sees a password: the visitor types it on Cognito's own sign-in page. What the site keeps
 * is the signed ID token, in this browser tab only (session storage), and sends it to the API for the
 * account pages. Visitors who do not sign in use the site exactly as before.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);

  /** False when no sign-in settings are present, so the site hides every sign-in control. */
  readonly enabled = !!environment.auth?.authority && !!environment.auth?.clientId;

  private readonly manager = this.enabled
    ? new UserManager({
        authority: environment.auth.authority,
        client_id: environment.auth.clientId,
        redirect_uri: window.location.origin,
        response_type: 'code',
        scope: 'openid email',
        userStore: new WebStorageStateStore({ store: window.sessionStorage }),
        automaticSilentRenew: true,
        loadUserInfo: false,
      })
    : null;

  private readonly user = signal<User | null>(null);

  /** The signed-in person as the API sees them (verified email, admin flag, owned business). */
  readonly me = signal<Me | null>(null);
  readonly isSignedIn = computed(() => this.user() !== null);
  readonly isAdmin = computed(() => this.me()?.isAdmin === true);
  readonly business = computed(() => this.me()?.business ?? null);

  /** Runs once when the site opens: finishes a sign-in that has just returned from Cognito, and restores a session. */
  async init(): Promise<void> {
    const manager = this.manager;
    if (!manager) return;

    manager.events.addUserLoaded((user) => this.user.set(user));
    manager.events.addUserUnloaded(() => this.clear());
    manager.events.addAccessTokenExpired(() => void this.expired());

    const params = new URLSearchParams(window.location.search);
    if (params.has('code') && params.has('state')) {
      try {
        const user = await manager.signinRedirectCallback();
        const back = (user.state as { returnUrl?: string } | undefined)?.returnUrl || '/account';
        window.history.replaceState({}, '', back);
      } catch (error) {
        // A stale or repeated sign-in link: drop it and carry on as a visitor. The reason is logged (no tokens).
        console.error('Sign-in could not be completed:', error instanceof Error ? error.message : error);
        window.history.replaceState({}, '', window.location.pathname);
      }
    } else if (params.has('error')) {
      console.error('Cognito returned an error:', params.get('error'), params.get('error_description'));
      window.history.replaceState({}, '', window.location.pathname);
    }

    const user = await manager.getUser();
    if (user && !user.expired) {
      this.user.set(user);
      await this.refreshMe();
    } else if (user) {
      await manager.removeUser();
    }
  }

  /** The ID token to send to the API, or null when nobody is signed in or it has run out. */
  token(): string | null {
    const user = this.user();
    return user && !user.expired ? (user.id_token ?? null) : null;
  }

  /** Sends the visitor to Cognito's sign-in page and brings them back to where they were. */
  async signIn(returnUrl?: string): Promise<void> {
    await this.manager?.signinRedirect({ state: { returnUrl: returnUrl ?? window.location.pathname } });
  }

  async signOut(): Promise<void> {
    const manager = this.manager;
    if (!manager) return;
    await manager.removeUser();
    this.clear();
    // Also end the session on Cognito's side, otherwise "Sign in" would sign the person straight back in.
    const authorizationEndpoint = await manager.metadataService.getAuthorizationEndpoint();
    const cognito = new URL(authorizationEndpoint).origin;
    const returnTo = encodeURIComponent(window.location.origin);
    window.location.href = `${cognito}/logout?client_id=${environment.auth.clientId}&logout_uri=${returnTo}`;
  }

  /** Asks the API who is signed in. Safe to call again, for example after a failed first attempt. */
  async refreshMe(): Promise<void> {
    try {
      this.me.set(await new Promise<Me>((resolve, reject) => this.api.me().subscribe({ next: resolve, error: reject })));
    } catch (error) {
      console.error('Could not load the account from the API:', (error as { status?: number })?.status ?? error);
      this.me.set(null);
    }
  }

  private async expired(): Promise<void> {
    await this.manager?.removeUser();
    this.clear();
  }

  private clear(): void {
    this.user.set(null);
    this.me.set(null);
  }
}
