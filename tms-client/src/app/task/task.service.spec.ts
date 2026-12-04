import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { TaskStatus } from '../models/task-status.enum';
import { TaskPriority } from '../models/task-priority.enum';
import { AddTaskDTO, TaskService } from './task.service';

describe('TaskService', () => {
  it('posts the add task DTO and returns the generated ID', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(TaskService);
    const http = TestBed.inject(HttpTestingController);
    const task: AddTaskDTO = { title: 'Design', projectId: 1000, status: TaskStatus.Pending, priority: TaskPriority.Medium };
    const response = { message: 'Task created successfully', taskId: 1000 };
    service.addTask(task).subscribe(result => expect(result).toEqual(response));
    const request = http.expectOne(`${environment.apiBaseUrl}/api/tasks`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(task);
    request.flush(response);
    http.verify();
  });
});
