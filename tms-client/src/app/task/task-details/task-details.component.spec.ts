import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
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

  describe('task deletion', () => {
    let deleteButton: HTMLButtonElement;

    beforeEach(async () => {
      await harness.navigateByUrl('/tasks/1000', TaskDetailsComponent);
      http.expectOne(`${endpoint}/1000`).flush({
        taskId: 1000, title: 'Design', projectId: 1000, status: 'Pending', priority: 'High'
      });
      harness.detectChanges();
      deleteButton = harness.routeNativeElement!.querySelector<HTMLButtonElement>('button.danger')!;
    });

    it('confirms deletion, sends DELETE once and returns to the refreshed task list', async () => {
      const confirm = spyOn(window, 'confirm').and.returnValue(true);
      const router = TestBed.inject(Router);
      const navigate = spyOn(router, 'navigate').and.callThrough();
      deleteButton.click();
      harness.detectChanges();
      expect(confirm).toHaveBeenCalledWith('Permanently delete "Design" (Task ID 1000)?');
      expect(deleteButton.disabled).toBeTrue();
      deleteButton.click();
      const request = http.expectOne({ method: 'DELETE', url: `${endpoint}/1000` });
      request.flush({ message: 'Task deleted successfully' });
      expect(navigate).toHaveBeenCalledWith(['/tasks']);
      await navigate.calls.mostRecent().returnValue;
      expect(router.url).toBe('/tasks');
      http.expectOne({ method: 'GET', url: endpoint }).flush([]);
      harness.detectChanges();
      expect(harness.routeNativeElement?.textContent).toContain('No tasks yet.');
    });

    it('does not send DELETE when the user cancels', () => {
      spyOn(window, 'confirm').and.returnValue(false);
      deleteButton.click();
      http.expectNone(req => req.method === 'DELETE');
      expect(TestBed.inject(Router).url).toBe('/tasks/1000');
    });

    it('shows an error and keeps the task details available when deletion fails', () => {
      spyOn(window, 'confirm').and.returnValue(true);
      deleteButton.click();
      http.expectOne({ method: 'DELETE', url: `${endpoint}/1000` })
        .flush({}, { status: 500, statusText: 'Server error' });
      harness.detectChanges();
      expect(harness.routeNativeElement?.querySelector('[role="alert"]')?.textContent)
        .toContain('Unable to delete the task');
      expect(harness.routeNativeElement?.querySelector('h3')?.textContent).toBe('Design');
      expect(deleteButton.disabled).toBeFalse();
      expect(TestBed.inject(Router).url).toBe('/tasks/1000');
    });
  });
});
