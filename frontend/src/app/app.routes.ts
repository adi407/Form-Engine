import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'x-demo',
    loadComponent: () =>
      import('./pages/x-demo/x-demo.component').then(m => m.XDemoComponent)
  },
  {
    path: 'builder',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./pages/builder/builder-page.component').then(m => m.BuilderPageComponent)
  },
  {
    path: 'builder/:id',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./pages/builder/builder-page.component').then(m => m.BuilderPageComponent)
  },
  {
    path: 'forms/:slug',
    loadComponent: () =>
      import('./pages/form-runner/form-runner-page.component').then(m => m.FormRunnerPageComponent)
  },
  {
    path: 'responses/:formId',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./pages/responses/responses-page.component').then(m => m.ResponsesPageComponent)
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
