import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { TaskSearchComponent } from './task-search.component';

describe('TaskSearchComponent', () => {
  let fixture: ComponentFixture<TaskSearchComponent>;
  let http: HttpTestingController;
  const url = environment.apiBaseUrl + '/api/tasks';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TaskSearchComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TaskSearchComponent);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function submit(taskTitle: string, taskDueDate = '') {
    fixture.componentInstance.form.setValue({ taskTitle, taskDueDate });
    fixture.nativeElement.querySelector('button').click();
  }

  it('searches by trimmed title and links to task details', () => {
    submit(' review ');
    http.expectOne(url + '?taskTitle=review').flush([{ taskId: 1000, title: 'Review notes' }]);
    fixture.detectChanges();
    const link = fixture.nativeElement.querySelector('td a');
    expect(link.textContent).toContain('Review notes');
    expect(link.getAttribute('href')).toBe('/tasks/1000');
  });

  it('shows an empty result message for a date-only search', () => {
    submit('', '2026-12-15');
    http.expectOne(url + '?taskDueDate=2026-12-15').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No tasks match');
  });

  it('allows retry when a combined search fails', () => {
    submit('review', '2026-12-15');
    http.expectOne(url + '?taskTitle=review&taskDueDate=2026-12-15')
      .flush({}, { status: 500, statusText: 'Server error' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('Unable to search');
    expect(fixture.nativeElement.querySelector('button').disabled).toBeFalse();
  });
});
