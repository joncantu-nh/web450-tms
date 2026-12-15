import { RouterLink } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Project } from '../project';
import { ProjectService } from '../project.service';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './project-list.component.html'
})
export class ProjectListComponent implements OnInit {
  projects?: Project[];
  failed = false;

  constructor(private projectService: ProjectService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.failed = false;
    this.projectService.listProjects().subscribe({
      next: projects => this.projects = projects,
      error: () => this.failed = true
    });
  }
}
