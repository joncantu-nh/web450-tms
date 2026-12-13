import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../environments/environment';
import { routes } from '../../app.routes';
import { TaskStatus } from '../../models/task-status.enum';
import { TaskEditComponent } from './task-edit.component';

describe('TaskEditComponent', () => {
  const api = environment.apiBaseUrl + '/api';
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  let editor: TaskEditComponent;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    editor = await harness.navigateByUrl('/tasks/1000/edit', TaskEditComponent);
    http.expectOne(api + '/tasks/1000').flush({
      title: 'Design', taskId: 1000, status: 'Pending', priority: 'High',
      projectId: 1001, dueDate: '2026-12-15T00:00:00.000Z'
    });
    http.expectOne(api + '/projects').flush([{ projectId: 1001, name: 'Website' }]);
    harness.detectChanges();
  });

  afterEach(() => http.verify());

  it('prefills the title, project and due date', () => {
    const page = harness.routeNativeElement!;
    expect(page.querySelector<HTMLInputElement>('#title')?.value).toBe('Design');
    expect(page.querySelector('#project option:checked')?.textContent).toContain('Website');
    expect(page.querySelector<HTMLInputElement>('#dueDate')?.value).toBe('2026-12-15');
  });

  it('blocks a blank title', () => {
    editor.form.patchValue({ title: '  ' });
    editor.save();
    expect(editor.form.invalid).toBeTrue();
    http.expectNone(req => req.method === 'PATCH');
  });

  it('sends only changed fields and returns to task details', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    editor.form.patchValue({ status: TaskStatus.Completed, dueDate: '' });
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button')!.click();
    const update = http.expectOne({ method: 'PATCH', url: api + '/tasks/1000' });
    expect(update.request.body).toEqual({ status: 'Completed', dueDate: null });
    update.flush({ message: 'Task updated successfully', taskId: 1000 });
    expect(navigate).toHaveBeenCalledWith(['/tasks', '1000']);
  });
});
