import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { TaskListComponent } from './task-list.component';

describe('TaskListComponent', () => {
  let fixture: ComponentFixture<TaskListComponent>;
  let http: HttpTestingController;
  const endpoint = environment.apiBaseUrl + '/api/tasks';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TaskListComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TaskListComponent);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('displays the fields for each returned task', () => {
    const request = http.expectOne(endpoint);
    expect(request.request.method).toBe('GET');
    request.flush([
      { taskId: 1000, title: 'Design', status: 'Pending', priority: 'High', dueDate: '2026-12-01', projectId: 1000 },
      { taskId: 1001, title: 'Review', status: 'Completed', priority: 'Low', projectId: 1001 }
    ]);
    fixture.detectChanges();
    const rows: NodeListOf<HTMLTableRowElement> = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(Array.from(rows, row => Array.from(row.cells, cell => cell.textContent?.trim()))).toEqual([
      ['Design', 'Pending', 'High', 'Dec 1, 2026', '1000'],
      ['Review', 'Completed', 'Low', 'No due date', '1001']
    ]);
  });

  it('shows an empty-list message', () => {
    http.expectOne(endpoint).flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No tasks yet.');
  });

  it('shows an alert when the request fails', () => {
    http.expectOne(endpoint).flush({}, { status: 500, statusText: 'Server error' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Unable to load tasks');
  });
});
