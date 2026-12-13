import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { TaskPriority } from '../../models/task-priority.enum';
import { TaskStatus } from '../../models/task-status.enum';
import { Project } from '../../project/project';
import { ProjectService } from '../../project/project.service';
import { TaskChanges, TaskService } from '../task.service';

@Component({
  selector: 'app-task-edit',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './task-edit.component.html',
  styleUrl: '../task-add/task-add.component.css'
})
export class TaskEditComponent implements OnInit {
  private readonly tasks = inject(TaskService);
  private readonly projectService = inject(ProjectService);
  private readonly router = inject(Router);
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  readonly statuses = Object.values(TaskStatus);
  readonly priorities = Object.values(TaskPriority);
  projects: Project[] = [];
  loading = true;
  saving = false;
  error = '';

  readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.pattern(/\S/)]],
    description: [''],
    status: [TaskStatus.Pending, Validators.required],
    priority: [TaskPriority.Medium, Validators.required],
    projectId: [0, [Validators.required, Validators.min(1000)]],
    dueDate: ['']
  });
  private original = this.form.getRawValue();

  ngOnInit() {
    forkJoin({
      task: this.tasks.getTask(this.id),
      projects: this.projectService.listProjects()
    }).subscribe({
      next: ({ task, projects }) => {
        this.projects = projects;
        this.original = {
          title: task.title, description: task.description ?? '',
          status: task.status, priority: task.priority,
          projectId: task.projectId, dueDate: task.dueDate?.slice(0, 10) ?? ''
        };
        this.form.reset(this.original);
        this.loading = false;
      },
      error: () => this.error = 'Unable to load the task or projects.'
    });
  }

  save() {
    if (this.loading || this.saving || this.form.invalid) return;
    const values = this.form.getRawValue();
    values.title = values.title.trim();
    const changes: TaskChanges = Object.fromEntries(
      Object.entries(values).filter(([key, value]) => value !== this.original[key as keyof typeof values])
    );
    if (changes.dueDate === '') changes.dueDate = null;
    if (!Object.keys(changes).length) {
      this.error = 'Make a change before saving.';
      return;
    }
    this.error = '';
    this.saving = true;
    this.tasks.updateTask(this.id, changes).pipe(finalize(() => this.saving = false)).subscribe({
      next: () => void this.router.navigate(['/tasks', this.id]),
      error: err => this.error = err.error?.message || 'Unable to save changes. Please try again.'
    });
  }
}
