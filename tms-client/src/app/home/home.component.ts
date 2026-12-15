import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <h2>Welcome!</h2>
    <section class="panel">
      <h3>Welcome to the MEAN Task Management System!</h3>
      <p>Keep track of project work from the first task to the final handoff.</p>
      <div class="shortcuts">
        <a routerLink="/tasks"><strong>Tasks <span aria-hidden="true">→</span></strong>Create, find, and update tasks.</a>
        <a routerLink="/projects"><strong>Projects <span aria-hidden="true">→</span></strong>View projects and their schedules.</a>
      </div>
      <div class="actions">
        <a class="button" routerLink="/projects/add">+ Add project</a>
        <a class="secondary" routerLink="/tasks/add">+ New task</a>
      </div>
    </section>
    <div class="connection">
      @if (failed) {
        <span role="alert">Unable to reach the server.</span>
        <button class="secondary" (click)="connect()">Retry</button>
      } @else {
        <span role="status">{{ serverMessage }}</span>
      }
      <a [href]="apiHelpUrl" target="_blank" rel="noopener">API Help ↗</a>
    </div>
  `
})
export class HomeComponent {
  readonly apiHelpUrl = `${environment.apiBaseUrl}/api-docs/`;
  serverMessage = '';
  failed = false;

  constructor(private http: HttpClient) {
    this.connect();
  }

  connect() {
    this.failed = false;
    this.serverMessage = 'Connecting to server…';
    this.http.get<{message: string}>(`${environment.apiBaseUrl}/api`).subscribe({
      next: result => this.serverMessage = result.message,
      error: () => this.failed = true
    });
  }
}
