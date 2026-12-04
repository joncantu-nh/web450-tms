import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { TaskStatus } from '../../models/task-status.enum';
import { TaskPriority } from '../../models/task-priority.enum';
import { TaskAddComponent } from './task-add.component';

describe('TaskAddComponent', () => {
  let component: TaskAddComponent;
  let http: HttpTestingController;
  const url = `${environment.apiBaseUrl}/api/tasks`;
  const projectsUrl = `${environment.apiBaseUrl}/api/projects`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TaskAddComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    const fixture = TestBed.createComponent(TaskAddComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(projectsUrl).flush([{ projectId: 1000, name: 'Project Alpha' }]);
  });

  afterEach(() => http.verify());

  function fillForm() {
    component.taskForm.patchValue({ projectId: 1000, title: 'Design', dueDate: '2026-12-15' });
  }

  it('loads projects and submits valid task details with the generated ID displayed', () => {
    expect(component.projects.length).toBe(1);
    fillForm();
    expect(component.taskForm.valid).toBeTrue();
    component.onSubmit();
    const request = http.expectOne(url);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      projectId: 1000, title: 'Design', description: undefined,
      status: TaskStatus.Pending, priority: TaskPriority.Medium, dueDate: '2026-12-15T00:00:00.000Z'
    });
    request.flush({ message: 'Task created successfully', taskId: 1000 });
    expect(component.successMessage).toContain('1000');
    expect(component.taskForm.controls.title.value).toBe('');
  });

  it('prevents submission of missing required fields', () => {
    component.onSubmit();
    expect(component.taskForm.invalid).toBeTrue();
    expect(component.taskForm.controls.title.touched).toBeTrue();
    http.expectNone(url);
  });

  it('rejects invalid status and priority values', () => {
    fillForm();
    component.taskForm.patchValue({ status: 'Unknown' as TaskStatus, priority: 'Urgent' as TaskPriority });
    expect(component.taskForm.controls.status.invalid).toBeTrue();
    expect(component.taskForm.controls.priority.invalid).toBeTrue();
    component.onSubmit();
    http.expectNone(url);
  });

  it('displays server errors and retains the form for correction', () => {
    fillForm();
    component.onSubmit();
    http.expectOne(url).flush({ message: 'A task with that title already exists' }, { status: 409, statusText: 'Conflict' });
    expect(component.errorMessage).toContain('already exists');
    expect(component.taskForm.controls.title.value).toBe('Design');
    expect(component.saving).toBeFalse();
  });
});
