import { Routes } from '@angular/router';
import { TaskListComponent } from './task/task-list/task-list.component';
import { TaskAddComponent } from './task/task-add/task-add.component';
import { TaskDetailsComponent } from './task/task-details/task-details.component';
import { TaskEditComponent } from './task/task-edit/task-edit.component';
import { HomeComponent } from './home/home.component';
import { ProjectListComponent } from './project/project-list/project-list.component';
import { ProjectAddComponent } from './project/project-add/project-add.component';
import { AboutComponent } from './about/about.component';
import { ContactComponent } from './contact/contact.component';

export const routes: Routes = [
  {
    path: '',
    component: HomeComponent
  },
  { path: 'tasks', component: TaskListComponent },
  { path: 'tasks/add', component: TaskAddComponent },
  {
    path: 'tasks/search',
    loadComponent: () => import('./task/task-search/task-search.component').then(m => m.TaskSearchComponent)
  },
  { path: 'tasks/:id/edit', component: TaskEditComponent },
  { path: 'tasks/:id', component: TaskDetailsComponent },
  { path: 'projects', component: ProjectListComponent },
  { path: 'projects/add', component: ProjectAddComponent },
  { path: 'about', component: AboutComponent },
  { path: 'contact', component: ContactComponent },
  { path: '**', redirectTo: '' }
];
