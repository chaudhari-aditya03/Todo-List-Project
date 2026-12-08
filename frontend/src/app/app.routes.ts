import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/tasks/task-dashboard/task-dashboard.component').then(
        (component) => component.TaskDashboardComponent,
      ),
  },
  {
    path: 'tasks/new',
    loadComponent: () =>
      import('./features/tasks/task-form/task-form.component').then(
        (component) => component.TaskFormComponent,
      ),
  },
  {
    path: 'tasks/:id/edit',
    loadComponent: () =>
      import('./features/tasks/task-form/task-form.component').then(
        (component) => component.TaskFormComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
