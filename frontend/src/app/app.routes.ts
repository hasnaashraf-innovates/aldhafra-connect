import { Routes } from '@angular/router';
import { signedInGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'businesses',
    loadComponent: () => import('./features/businesses/business-list').then((m) => m.BusinessList),
  },
  {
    path: 'businesses/:slug',
    loadComponent: () => import('./features/businesses/business-detail').then((m) => m.BusinessDetailPage),
  },
  {
    path: 'events/:slug',
    loadComponent: () => import('./features/events/event-detail').then((m) => m.EventDetailPage),
  },
  {
    path: 'saved',
    loadComponent: () => import('./features/saved/saved').then((m) => m.Saved),
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'privacy',
    loadComponent: () => import('./features/privacy/privacy').then((m) => m.Privacy),
  },
  {
    path: 'terms',
    loadComponent: () => import('./features/terms/terms').then((m) => m.Terms),
  },
  {
    path: 'account',
    canActivate: [signedInGuard],
    loadComponent: () => import('./features/account/account').then((m) => m.Account),
  },
  {
    path: 'poster/business/:slug',
    data: { kind: 'business' },
    loadComponent: () => import('./features/poster/poster').then((m) => m.Poster),
  },
  {
    path: 'poster/event/:slug',
    data: { kind: 'event' },
    loadComponent: () => import('./features/poster/poster').then((m) => m.Poster),
  },
  { path: '**', redirectTo: '' },
];
