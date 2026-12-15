import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ProjectListComponent } from './project-list.component';

describe('ProjectListComponent', () => {
  let fixture: ComponentFixture<ProjectListComponent>;
  let http: HttpTestingController;
  const endpoint = environment.apiBaseUrl + '/api/projects';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ProjectListComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProjectListComponent);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('displays the fields for each returned project', () => {
    const request = http.expectOne(endpoint);
    expect(request.request.method).toBe('GET');
    request.flush([
      { projectId: 1000, name: 'Alpha', description: 'First phase', startDate: '2026-12-01', endDate: '2026-12-15' },
      { projectId: 1001, name: 'Beta', startDate: '2026-12-03' }
    ]);
    fixture.detectChanges();
    const rows: NodeListOf<HTMLTableRowElement> = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(Array.from(rows, row => Array.from(row.cells, cell => cell.textContent?.trim()))).toEqual([
      ['Alpha', 'First phase', 'Dec 1, 2026', 'Dec 15, 2026'],
      ['Beta', 'No description', 'Dec 3, 2026', 'No end date']
    ]);
  });

  it('shows an empty-list message', () => {
    http.expectOne(endpoint).flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No projects yet.');
  });

  it('shows an alert when the request fails', () => {
    http.expectOne(endpoint).flush({}, { status: 500, statusText: 'Server error' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Unable to load projects');
  });
});
