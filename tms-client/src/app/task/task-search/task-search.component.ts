import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TaskListItem, TaskService } from '../task.service';

@Component({
  selector: 'app-task-search',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './task-search.component.html'
})
export class TaskSearchComponent {
  private readonly service = inject(TaskService);
  readonly form = inject(FormBuilder).nonNullable.group({ taskTitle: '', taskDueDate: '' });
  results?: TaskListItem[];
  loading = false;
  error = '';

  search() {
    if (this.loading) return;
    const { taskTitle, taskDueDate } = this.form.getRawValue();
    const title = taskTitle.trim();
    this.results = undefined;
    if (!title && !taskDueDate) {
      this.error = 'Enter a title or choose a due date.';
      return;
    }

    this.error = '';
    this.loading = true;
    this.service.listTasks({
      ...(title && { taskTitle: title }),
      ...(taskDueDate && { taskDueDate })
    }).subscribe({
      next: tasks => {
        this.results = tasks;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = 'Unable to search tasks. Check your filters and try again.';
      }
    });
  }
}
