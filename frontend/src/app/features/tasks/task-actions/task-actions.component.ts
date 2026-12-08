import { Component, HostListener, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-task-actions',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="action-menu">
      <button
        class="menu-trigger"
        type="button"
        aria-haspopup="menu"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="'Actions for task assigned to ' + assignedTo()"
        (click)="toggleMenu()"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="4" cy="10" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="16" cy="10" r="1.5" />
        </svg>
        <span class="trigger-label">Actions</span>
        <svg class="chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
      </button>
      @if (open()) {
        <div class="menu" role="menu" [attr.aria-label]="'Task actions for ' + assignedTo()">
          <a
            role="menuitem"
            [routerLink]="['/tasks', taskId(), 'edit']"
            (click)="closeMenu()"
          >
            Edit task
          </a>
          <button
            type="button"
            class="delete-action"
            role="menuitem"
            (click)="deleteRequested.emit(taskId()); closeMenu()"
          >
            Delete task
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: inline-block; }
    .action-menu { position: relative; }

    .menu-trigger {
      display: inline-flex;
      min-height: 34px;
      align-items: center;
      gap: 7px;
      padding: 0 9px;
      border: 1px solid #e1e6ef;
      border-radius: 7px;
      background: #fff;
      color: #475467;
      cursor: pointer;
      font-size: 11px;
      font-weight: 600;
      transition: border-color 140ms ease, background 140ms ease;
    }

    .menu-trigger:hover,
    .menu-trigger[aria-expanded="true"] {
      border-color: #b7c4d6;
      background: #f8fafc;
    }

    .menu-trigger > svg:first-child { width: 15px; height: 15px; }
    .menu-trigger .chevron { width: 12px; height: 12px; }

    .menu {
      position: absolute;
      z-index: 4;
      top: calc(100% + 7px);
      right: 0;
      width: 150px;
      padding: 5px;
      border: 1px solid #e4e9f1;
      border-radius: 9px;
      background: #fff;
      box-shadow: 0 12px 30px rgb(16 24 40 / 12%);
    }

    .menu a, .menu button {
      display: block;
      width: 100%;
      padding: 9px 10px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: #344054;
      cursor: pointer;
      font-size: 12px;
      text-align: left;
      text-decoration: none;
    }

    .menu a:hover, .menu button:hover { background: #f4f6f9; }
    .menu .delete-action { color: #b42318; }
    .menu .delete-action:hover { background: #fff5f4; }

    .menu-trigger {
      border-color: #d8e0ea;
      background: #fff;
      color: #52647c;
    }

    .menu-trigger:hover,
    .menu-trigger[aria-expanded="true"] {
      border-color: #aab8c9;
      background: #f7f9fc;
    }
  `,
})
export class TaskActionsComponent {
  readonly taskId = input.required<string>();
  readonly assignedTo = input.required<string>();
  readonly deleteRequested = output<string>();
  readonly open = signal(false);

  toggleMenu(): void {
    this.open.update((isOpen) => !isOpen);
  }

  closeMenu(): void {
    this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenu();
  }
}
