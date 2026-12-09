import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TaskListItem, TaskService } from '../task.service';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './task-list.component.html',
  styles: [`
    :host { display: block; margin: 2rem auto; max-width: 60rem; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th, td { padding: .65rem; border-bottom: 1px solid #ccc; }
    form { margin-bottom: 1rem; }
    input, button { margin: .25rem; }
  `]
})
export class TaskListComponent implements OnInit {
  tasks?: TaskListItem[];
  failed = false;
  taskId = new FormControl('', { nonNullable: true, validators: [Validators.required, control => {
    const id = control.value.trim();
    return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) >= 1000
      ? null : { taskId: true };
  }] });

  readonly lookupForm = new FormGroup({ taskId: this.taskId });

  constructor(private taskService: TaskService, private router: Router) {}

  findTask() {
    this.taskId.markAsTouched();
    if (this.taskId.valid) void this.router.navigate(['/tasks', this.taskId.value.trim()]);
  }

  ngOnInit() {
    this.taskService.listTasks().subscribe({
      next: tasks => this.tasks = tasks,
      error: () => this.failed = true
    });
  }
}
