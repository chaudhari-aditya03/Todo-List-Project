import { Component, input, output } from '@angular/core';
import { Task } from '../../../features/tasks/models/task.model';

@Component({
  selector: 'app-delete-confirmation-dialog',
  standalone: true,
  template: `
    @if (task(); as currentTask) {
      <div class="backdrop" (click)="cancelled.emit()">
        <section
          class="dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-title"
          aria-describedby="delete-description"
          (click)="$event.stopPropagation()"
        >
          <div class="warning-icon" aria-hidden="true">!</div>
          <h2 id="delete-title">Delete this task?</h2>
          <p id="delete-description">
            The task assigned to <strong>{{ currentTask.assignedTo }}</strong>
            will be permanently removed. This cannot be undone.
          </p>
          <div class="buttons">
            <button
              type="button"
              class="cancel"
              [disabled]="busy()"
              (click)="cancelled.emit()"
            >
              Cancel
            </button>
            <button
              type="button"
              class="confirm"
              [disabled]="busy()"
              (click)="confirmed.emit()"
            >
              {{ busy() ? 'Deleting...' : 'Delete task' }}
            </button>
          </div>
        </section>
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed;
      z-index: 20;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 20px;
      background: rgb(16 24 40 / 48%);
    }

    .dialog {
      width: min(100%, 430px);
      padding: 28px;
      border: 1px solid #eaecf0;
      border-radius: 15px;
      background: #fff;
      box-shadow: 0 24px 70px rgb(16 24 40 / 22%);
    }

    .warning-icon {
      display: grid;
      width: 42px;
      height: 42px;
      place-items: center;
      border-radius: 50%;
      background: #fff1f0;
      color: #d92d20;
      font-size: 21px;
      font-weight: 700;
    }

    h2 {
      margin: 19px 0 8px;
      color: #172b4d;
      font-size: 19px;
    }

    p {
      margin: 0;
      color: #667085;
      font-size: 14px;
      line-height: 1.65;
    }

    strong { color: #344054; }

    .buttons {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 26px;
    }

    button {
      min-height: 40px;
      padding: 0 15px;
      border: 1px solid #d0d5dd;
      border-radius: 8px;
      background: #fff;
      color: #344054;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
    }

    button:disabled { opacity: 0.65; cursor: wait; }

    .confirm {
      border-color: #d92d20;
      background: #d92d20;
      color: #fff;
    }

    .confirm:hover { background: #b42318; }
  `,
})
export class DeleteConfirmationDialogComponent {
  readonly task = input<Task | null>(null);
  readonly busy = input(false);
  readonly cancelled = output<void>();
  readonly confirmed = output<void>();
}
