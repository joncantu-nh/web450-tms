import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { TaskStatus } from '../../models/task-status.enum';
import { TaskPriority } from '../../models/task-priority.enum';
import { Project } from '../../project/project';
import { ProjectService } from '../../project/project.service';
import { TaskService } from '../task.service';

function validDate(control: AbstractControl) {
  const value = control.value;
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
    ? null : { invalidDate: true };
}

@Component({
  selector: 'app-task-add',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './task-add.component.html',
  styleUrl: './task-add.component.css'
})
export class TaskAddComponent implements OnInit {
  statuses = Object.values(TaskStatus);
  priorities = Object.values(TaskPriority);
  projects: Project[] = [];
  loading = true;
  projectError = '';
  saving = false;
  successMessage = '';
  errorMessage = '';

  taskForm = this.fb.nonNullable.group({
    projectId: [0, [Validators.required, Validators.min(1000)]],
    title: ['', [Validators.required, Validators.pattern(/\S/)]],
    description: [''],
    status: [TaskStatus.Pending, [Validators.required, (control: AbstractControl) => this.statuses.includes(control.value) ? null : { invalidStatus: true }]],
    priority: [TaskPriority.Medium, [Validators.required, (control: AbstractControl) => this.priorities.includes(control.value) ? null : { invalidPriority: true }]],
    dueDate: ['', validDate]
  });

  constructor(private fb: FormBuilder, private taskService: TaskService, private projectService: ProjectService) {}

  ngOnInit() {
    this.loadProjects();
  }

  loadProjects() {
    this.loading = true;
    this.projectError = '';
    this.projectService.listProjects().pipe(finalize(() => this.loading = false)).subscribe({
      next: projects => this.projects = projects,
      error: () => this.projectError = 'Unable to load projects. Please try again.'
    });
  }

  onSubmit() {
    if (this.saving) return;
    this.successMessage = '';
    this.errorMessage = '';
    if (this.taskForm.invalid || this.loading || this.projectError) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const { title, description, status, priority, dueDate, projectId } = this.taskForm.getRawValue();
    if (!this.projects.some(project => project.projectId === projectId)) {
      this.errorMessage = 'Select an existing project.';
      return;
    }
    this.saving = true;
    this.taskService.addTask({
      title: title.trim(), description: description.trim() || undefined,
      status, priority, projectId,
      dueDate: dueDate ? new Date(dueDate).toISOString() : undefined
    }).pipe(finalize(() => this.saving = false)).subscribe({
      next: result => {
        this.successMessage = `${result.message} (Task ID: ${result.taskId})`;
        this.taskForm.reset({ projectId });
      },
      error: error => this.errorMessage = error.error?.message || 'Unable to create the task. Please try again.'
    });
  }
}
