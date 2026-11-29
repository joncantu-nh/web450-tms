import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { TaskListItem, TaskService } from '../task.service';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './task-list.component.html',
  styles: [`
    :host { display: block; margin: 2rem auto; max-width: 60rem; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th, td { padding: .65rem; border-bottom: 1px solid #ccc; }
  `]
})
export class TaskListComponent implements OnInit {
  tasks?: TaskListItem[];
  failed = false;

  constructor(private taskService: TaskService) {}

  ngOnInit() {
    this.taskService.listTasks().subscribe({
      next: tasks => this.tasks = tasks,
      error: () => this.failed = true
    });
  }
}
