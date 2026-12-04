import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { TaskPriority } from '../models/task-priority.enum';
import { TaskStatus } from '../models/task-status.enum';

export interface TaskListItem {
  taskId: number;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  projectId: number;
}

export interface AddTaskDTO {
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  projectId: number;
}

export interface AddTaskResponse {
  message: string;
  taskId: number;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  constructor(private http: HttpClient) {}

  addTask(task: AddTaskDTO) {
    return this.http.post<AddTaskResponse>(`${environment.apiBaseUrl}/api/tasks`, task);
  }

  listTasks() {
    return this.http.get<TaskListItem[]>(environment.apiBaseUrl + '/api/tasks');
  }
}
