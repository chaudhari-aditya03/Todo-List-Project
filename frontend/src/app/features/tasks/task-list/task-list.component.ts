import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { Task, TaskStatus } from '../models/task.model';
import { TaskActionsComponent } from '../task-actions/task-actions.component';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [DatePipe, EmptyStateComponent, TaskActionsComponent],
  template: `
    @if (tasks().length === 0) {
      <app-empty-state
        [title]="hasSearch() ? 'No matching tasks' : 'No tasks yet'"
        [description]="
          hasSearch()
            ? 'Try another search term or clear your search.'
            : 'Task examples will appear here.'
        "
      />
    } @else {
      <div class="table-scroll" role="region" aria-label="Tasks table" tabindex="0">
        <table>
          <thead>
            <tr>
              <th scope="col" class="checkbox-column">
                <input
                  type="checkbox"
                  aria-label="Select all tasks on this page"
                  [checked]="allSelected()"
                  [indeterminate]="someSelected()"
                  (change)="onSelectPageChange($event)"
                />
              </th>
              <th scope="col">Assigned To</th>
              <th scope="col">Status</th>
              <th scope="col">Due Date</th>
              <th scope="col">Priority</th>
              <th scope="col" class="description-column">Comments / Description</th>
              <th scope="col" class="actions-column">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (task of tasks(); track task._id) {
              <tr>
                <td class="checkbox-column">
                  <input
                    type="checkbox"
                    [attr.aria-label]="'Select task assigned to ' + task.assignedTo"
                    [checked]="selectedIds().has(task._id)"
                    (change)="onTaskSelectionChange(task._id, $event)"
                  />
                </td>
                <td class="assignee-cell">
                  <span class="assignee-avatar" [attr.data-initials]="initials(task.assignedTo)">
                    {{ initials(task.assignedTo) }}
                  </span>
                  <span class="assignee-name">{{ task.assignedTo }}</span>
                </td>
                <td>
                  <span class="status-badge" [class]="statusClass(task.status)">
                    <span class="status-dot" aria-hidden="true"></span>
                    {{ task.status }}
                  </span>
                </td>
                <td class="date-cell">
                  <span>{{ task.dueDate | date: 'MMM d, y' : 'UTC' }}</span>
                </td>
                <td>
                  <span class="priority-badge" [class]="priorityClass(task.priority)">
                    <span class="priority-indicator" aria-hidden="true"></span>
                    {{ task.priority }}
                  </span>
                </td>
                <td class="description-cell" [title]="task.description">
                  {{ task.description }}
                </td>
                <td class="actions-cell">
                  <app-task-actions
                    [taskId]="task._id"
                    [assignedTo]="task.assignedTo"
                    (deleteRequested)="deleteRequested.emit(task)"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    :host { display: block; min-width: 0; }

    .table-scroll {
      width: 100%;
      overflow-x: auto;
      overscroll-behavior-inline: contain;
      scrollbar-color: #cbd4e1 #f7f9fc;
      scrollbar-width: thin;
    }

    table {
      width: 100%;
      min-width: 1020px;
      border-collapse: separate;
      border-spacing: 0;
      text-align: left;
    }

    thead { background: #f8f9fc; }

    th {
      height: 45px;
      padding: 0 13px;
      border-bottom: 1px solid #e9edf3;
      color: #657187;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.045em;
      text-transform: uppercase;
      white-space: nowrap;
    }

    th:first-child { padding-left: 20px; }
    td {
      height: 66px;
      padding: 11px 13px;
      border-bottom: 1px solid #edf0f4;
      color: #3e4b60;
      font-size: 12px;
      vertical-align: middle;
      transition: background 130ms ease;
    }

    td:first-child { padding-left: 20px; }
    tbody tr:last-child td { border-bottom: 0; }
    tbody tr:hover td { background: #fafbfd; }
    tbody tr:has(input:checked) td { background: #f5f8ff; }
    .checkbox-column { width: 42px; }

    input[type="checkbox"] {
      width: 15px;
      height: 15px;
      margin: 0;
      accent-color: #244b80;
      cursor: pointer;
      vertical-align: middle;
    }

    .assignee-cell {
      display: table-cell;
      min-width: 175px;
      color: #25364f;
      font-weight: 600;
      white-space: nowrap;
    }

    .assignee-avatar {
      display: inline-grid;
      width: 29px;
      height: 29px;
      margin-right: 9px;
      place-items: center;
      border: 1px solid #dfe6ef;
      border-radius: 50%;
      background: #f2f5f9;
      color: #435b7a;
      font-size: 9px;
      font-weight: 700;
      vertical-align: middle;
    }

    .assignee-name { vertical-align: middle; }
    .status-badge, .priority-badge {
      display: inline-flex;
      min-height: 24px;
      align-items: center;
      gap: 6px;
      padding: 0 9px;
      border: 1px solid transparent;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 600;
      white-space: nowrap;
    }

    .status-dot, .priority-indicator {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }

    .status-not-started { border-color: #e4e7ec; background: #f8f9fb; color: #596579; }
    .status-in-progress { border-color: #d7e7fa; background: #f0f6fd; color: #285d91; }
    .status-completed { border-color: #d4eadb; background: #f0f8f2; color: #317348; }
    .priority-low { border-color: #e4e7ec; background: #f8f9fb; color: #596579; }
    .priority-normal { border-color: #f0e2bd; background: #fffaf0; color: #8a641c; }
    .priority-high { border-color: #f2d4d2; background: #fff6f5; color: #a44c48; }

    .date-cell { color: #4c596e; white-space: nowrap; }
    .description-column { min-width: 275px; }
    .description-cell {
      max-width: 340px;
      color: #677389;
      line-height: 1.55;
    }

    .actions-column { width: 106px; text-align: right; }
    .actions-cell { width: 106px; text-align: right; }

    @media (max-width: 760px) {
      table { min-width: 960px; }
    }

    .table-scroll { scrollbar-color: #c5cfdb #f2f5f9; }
  `,
})
export class TaskListComponent {
  readonly tasks = input.required<Task[]>();
  readonly selectedIds = input.required<ReadonlySet<string>>();
  readonly hasSearch = input(false);
  readonly selectionChanged = output<{ id: string; selected: boolean }>();
  readonly selectPage = output<boolean>();
  readonly deleteRequested = output<Task>();

  onSelectPageChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.selectPage.emit(target.checked);
    }
  }

  onTaskSelectionChange(id: string, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.selectionChanged.emit({ id, selected: target.checked });
    }
  }

  allSelected(): boolean {
    const tasks = this.tasks();
    return tasks.length > 0 && tasks.every((task) => this.selectedIds().has(task._id));
  }

  someSelected(): boolean {
    const selectedCount = this.tasks().filter((task) =>
      this.selectedIds().has(task._id),
    ).length;
    return selectedCount > 0 && !this.allSelected();
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();
  }

  statusClass(status: TaskStatus): string {
    switch (status) {
      case 'In Progress':
        return 'status-badge status-in-progress';
      case 'Completed':
        return 'status-badge status-completed';
      default:
        return 'status-badge status-not-started';
    }
  }

  priorityClass(priority: Task['priority']): string {
    switch (priority) {
      case 'Low':
        return 'priority-badge priority-low';
      case 'High':
        return 'priority-badge priority-high';
      default:
        return 'priority-badge priority-normal';
    }
  }
}
