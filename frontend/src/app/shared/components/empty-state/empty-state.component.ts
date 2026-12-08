import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <section class="empty-state" aria-live="polite">
      <div class="empty-icon" aria-hidden="true">✓</div>
      <h2>{{ title() }}</h2>
      <p>{{ description() }}</p>
    </section>
  `,
  styles: `
    .empty-state {
      display: grid;
      justify-items: center;
      padding: 64px 24px;
      text-align: center;
    }

    .empty-icon {
      display: grid;
      width: 48px;
      height: 48px;
      place-items: center;
      border-radius: 15px;
      background: #eff6ff;
      color: #2563eb;
      font-size: 22px;
      font-weight: 700;
    }

    h2 {
      margin: 18px 0 7px;
      color: #172b4d;
      font-size: 17px;
    }

    p {
      max-width: 400px;
      margin: 0;
      color: #667085;
      font-size: 14px;
      line-height: 1.6;
    }

  `,
})
export class EmptyStateComponent {
  readonly title = input('No tasks yet');
  readonly description = input('Create a task to start organizing your work.');
}
