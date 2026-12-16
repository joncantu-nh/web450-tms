import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, distinctUntilChanged, finalize, map, of, startWith, switchMap, tap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TaskDetails, TaskService } from '../task.service';

type TaskView = { state: 'loading' } | { state: 'ready'; task: TaskDetails } | { state: 'error'; message: string };

@Component({
  selector: 'app-task-details',
  standalone: true,
  imports: [AsyncPipe, DatePipe, RouterLink],
  templateUrl: './task-details.component.html'
})
export class TaskDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly taskService = inject(TaskService);

  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  deleting = false;
  deleteError = '';

  readonly view$ = this.route.paramMap.pipe(
    map(params => params.get('id') ?? ''),
    distinctUntilChanged(),
    tap(() => this.deleteError = ''),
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

  deleteTask(task: TaskDetails) {
    if (this.deleting || !window.confirm(`Permanently delete "${task.title}" (Task ID ${task.taskId})?`)) return;

    const routeId = this.route.snapshot.paramMap.get('id');
    this.deleteError = '';
    this.deleting = true;
    this.taskService.deleteTask(String(task.taskId)).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.deleting = false)
    ).subscribe({
      next: () => {
        if (this.route.snapshot.paramMap.get('id') === routeId) {
          void this.router.navigate(['/tasks']);
        }
      },
      error: error => {
        if (this.route.snapshot.paramMap.get('id') === routeId) {
          this.deleteError = error.status === 404
            ? 'This task no longer exists. Return to the task list.'
            : 'Unable to delete the task. Please try again.';
        }
      }
    });
  }
}
