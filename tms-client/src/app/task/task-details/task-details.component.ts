import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { TaskDetails, TaskService } from '../task.service';

type TaskView = { state: 'loading' } | { state: 'ready'; task: TaskDetails } | { state: 'error'; message: string };

@Component({
  selector: 'app-task-details',
  standalone: true,
  imports: [AsyncPipe, DatePipe, RouterLink],
  templateUrl: './task-details.component.html',
  styles: [`
    :host { display: block; max-width: 36rem; margin: 2rem auto; padding: 0 1rem; text-align: left; }
    dt { font-weight: 600; }
    dd { margin: 0 0 .75rem; overflow-wrap: anywhere; }
    .description { white-space: pre-wrap; }
  `]
})
export class TaskDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly taskService = inject(TaskService);

  readonly view$ = this.route.paramMap.pipe(
    map(params => params.get('id') ?? ''),
    distinctUntilChanged(),
    switchMap(id => this.taskService.getTask(id).pipe(
      map((task): TaskView => ({ state: 'ready', task })),
      startWith<TaskView>({ state: 'loading' }),
      catchError(error => {
        if (error.status === 400) return of<TaskView>({ state: 'error', message: 'Enter a valid Task ID.' });
        if (error.status === 404) return of<TaskView>({ state: 'error', message: `No task found for ID ${id}.` });
        return of<TaskView>({ state: 'error', message: 'Unable to load task details. Please try again.' });
      })
    ))
  );
}
