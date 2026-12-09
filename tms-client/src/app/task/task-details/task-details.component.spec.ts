import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../environments/environment';
import { routes } from '../../app.routes';
import { TaskDetailsComponent } from './task-details.component';

describe('TaskDetailsComponent', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const endpoint = `${environment.apiBaseUrl}/api/tasks`;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  it('loads and renders the task from the detail route', async () => {
    await harness.navigateByUrl('/tasks/1000', TaskDetailsComponent);
    expect(harness.routeNativeElement?.querySelector('[role="status"]')?.textContent).toContain('Loading task');
    const request = http.expectOne(`${endpoint}/1000`);
    expect(request.request.method).toBe('GET');
    request.flush({ taskId: 1000, title: 'Design', description: 'Draft the layout', projectId: 1000,
      status: 'Pending', priority: 'High', dueDate: '2026-12-15T00:00:00.000Z',
      dateCreated: '2026-12-01T00:00:00.000Z', dateModified: '2026-12-01T00:00:00.000Z' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h3')?.textContent).toBe('Design');
    expect(harness.routeNativeElement?.textContent).toContain('Draft the layout');
    expect(harness.routeNativeElement?.textContent).toContain('Dec 15, 2026');
  });

  it('shows a specific message when the task does not exist', async () => {
    await harness.navigateByUrl('/tasks/1001', TaskDetailsComponent);
    http.expectOne(`${endpoint}/1001`).flush({}, { status: 404, statusText: 'Not Found' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('[role="alert"]')?.textContent)
      .toContain('No task found for ID 1001');
  });

  it('cancels a pending request when the route changes to another task', async () => {
    await harness.navigateByUrl('/tasks/1000', TaskDetailsComponent);
    const first = http.expectOne(`${endpoint}/1000`);
    await harness.navigateByUrl('/tasks/1001', TaskDetailsComponent);
    expect(first.cancelled).toBeTrue();
    http.expectOne(`${endpoint}/1001`).flush({}, { status: 500, statusText: 'Server error' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('[role="alert"]')?.textContent)
      .toContain('Unable to load task details');
  });
});
