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

export type TaskChanges = Partial<Omit<AddTaskDTO, 'dueDate'>> & { dueDate?: string | null };

export interface TaskDetails extends TaskListItem {
  _id: string;
  description?: string;
  dateCreated: string;
  dateModified: string;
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

  updateTask(id: string, changes: TaskChanges) {
    return this.http.patch<AddTaskResponse>(`${environment.apiBaseUrl}/api/tasks/${encodeURIComponent(id)}`, changes);
  }

  deleteTask(id: string) {
    return this.http.delete<{ message: string }>(`${environment.apiBaseUrl}/api/tasks/${encodeURIComponent(id)}`);
  }

  listTasks(params: { taskTitle?: string; taskDueDate?: string } = {}) {
    return this.http.get<TaskListItem[]>(environment.apiBaseUrl + '/api/tasks', { params });
  }

  getTask(id: string) {
    return this.http.get<TaskDetails>(`${environment.apiBaseUrl}/api/tasks/${encodeURIComponent(id)}`);
  }
}
