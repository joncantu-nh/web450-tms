import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Project } from '../project';
import { ProjectService } from '../project.service';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './project-list.component.html',
  styles: [`
    :host { display: block; margin: 2rem auto; max-width: 60rem; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th, td { padding: .65rem; border-bottom: 1px solid #ccc; }
  `]
})
export class ProjectListComponent implements OnInit {
  projects?: Project[];
  failed = false;

  constructor(private projectService: ProjectService) {}

  ngOnInit() {
    this.projectService.listProjects().subscribe({
      next: projects => this.projects = projects,
      error: () => this.failed = true
    });
  }
}
