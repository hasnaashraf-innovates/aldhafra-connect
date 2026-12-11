import { Routes } from '@angular/router';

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
  { path: '**', redirectTo: '' },
];
