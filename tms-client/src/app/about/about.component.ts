import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  standalone: true,
  template: `
    <h2>About</h2>
    <section class="panel prose">
    <p>The Task Management System (TMS) helps individuals and teams organize
      projects and track their tasks, priorities, and progress.</p>
    <p>We built TMS for Bellevue University's
      WEB450 course using MongoDB, Express, Angular, and Node.js.</p>
    <p>Developed by Jonathan Cantu and Maxine Casillas.</p>
    </section>
  `
})
export class AboutComponent {}
