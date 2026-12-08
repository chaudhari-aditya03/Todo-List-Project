import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { getApiErrorMessage } from '../../../core/utils/api-error.util';
import { LoadingStateComponent } from '../../../shared/components/loading-state/loading-state.component';
import { nonBlankValidator } from '../../../shared/utils/form.validators';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  Task,
  TaskPayload,
} from '../models/task.model';
import { TaskService } from '../services/task.service';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LoadingStateComponent],
  template: `
    <main class="form-page">
      <header class="form-topbar">
        <a class="back-link" routerLink="/">
          <span aria-hidden="true">←</span>
          Back to tasks
        </a>
        <span class="brand-name">IIEST Task Manager</span>
      </header>

      <section class="form-card">
        @if (loading()) {
          <app-loading-state label="Loading task..." />
        } @else {
          <p class="eyebrow">{{ isEditMode() ? 'UPDATE TASK' : 'NEW TASK' }}</p>
          <h1>{{ isEditMode() ? 'Edit task' : 'Create a task' }}</h1>
          <p class="intro">
            {{ isEditMode()
              ? 'Update the details below and save your changes.'
              : 'Add the task details to your federation workspace.' }}
          </p>

          @if (errorMessage()) {
            <div class="error-banner" role="alert">{{ errorMessage() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="save()" novalidate>
            <div class="field">
              <label for="assignedTo">Assigned To <span>*</span></label>
              <input
                id="assignedTo"
                type="text"
                formControlName="assignedTo"
                maxlength="120"
                autocomplete="name"
                placeholder="Enter assignee name"
                [attr.aria-invalid]="showError('assignedTo')"
                aria-describedby="assignedTo-error"
              />
              @if (showError('assignedTo')) {
                <small id="assignedTo-error" class="field-error">
                  Enter an assignee (maximum 120 characters).
                </small>
              }
            </div>

            <div class="two-column">
              <div class="field">
                <label for="status">Status</label>
                <select id="status" formControlName="status">
                  @for (status of statuses; track status) {
                    <option [value]="status">{{ status }}</option>
                  }
                </select>
              </div>
              <div class="field">
                <label for="priority">Priority</label>
                <select id="priority" formControlName="priority">
                  @for (priority of priorities; track priority) {
                    <option [value]="priority">{{ priority }}</option>
                  }
                </select>
              </div>
            </div>

            <div class="field">
              <label for="dueDate">Due Date <span>*</span></label>
              <input
                id="dueDate"
                type="date"
                formControlName="dueDate"
                [attr.aria-invalid]="showError('dueDate')"
                aria-describedby="dueDate-error"
              />
              @if (showError('dueDate')) {
                <small id="dueDate-error" class="field-error">
                  Choose a due date.
                </small>
              }
            </div>

            <div class="field">
              <label for="description">Comments / Description <span>*</span></label>
              <textarea
                id="description"
                rows="5"
                maxlength="2000"
                formControlName="description"
                placeholder="Describe the task..."
                [attr.aria-invalid]="showError('description')"
                aria-describedby="description-help description-error"
              ></textarea>
              <small id="description-help" class="field-help">
                Keep the description under 2000 characters.
              </small>
              @if (showError('description')) {
                <small id="description-error" class="field-error">
                  Enter a description.
                </small>
              }
            </div>

            <div class="form-actions">
              <a class="cancel-button" routerLink="/">Cancel</a>
              <button class="save-button" type="submit" [disabled]="saving()">
                {{ saving() ? 'Saving...' : isEditMode() ? 'Save changes' : 'Create task' }}
              </button>
            </div>
          </form>
        }
      </section>
      <p class="footer-note">IIEST Federation task workspace</p>
    </main>
  `,
  styles: `
    :host { display: block; min-height: 100vh; }

    .form-page { min-height: 100vh; padding-bottom: 36px; }

    .form-topbar {
      display: flex;
      height: 66px;
      align-items: center;
      justify-content: space-between;
      padding: 0 max(22px, calc((100% - 960px) / 2));
      border-bottom: 1px solid #e8edf4;
      background: #fff;
    }

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: #475467;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
    }

    .back-link:hover { color: #1d4ed8; }
    .back-link span { font-size: 19px; }
    .brand-name { color: #172b4d; font-size: 13px; font-weight: 700; }

    .form-card {
      width: min(620px, calc(100% - 32px));
      margin: 42px auto 0;
      padding: clamp(24px, 5vw, 42px);
      border: 1px solid #e7ebf2;
      border-radius: 14px;
      background: #fff;
      box-shadow: 0 3px 12px rgb(16 24 40 / 5%);
    }

    .eyebrow {
      margin: 0 0 9px;
      color: #2563eb;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.12em;
    }

    h1 { margin: 0; color: #172b4d; font-size: 28px; letter-spacing: -0.03em; }
    .intro { margin: 9px 0 26px; color: #667085; font-size: 13px; line-height: 1.6; }

    .field { display: grid; gap: 7px; margin-bottom: 19px; }
    label { color: #344054; font-size: 12px; font-weight: 600; }
    label span { color: #d92d20; }

    input, select, textarea {
      width: 100%;
      min-height: 42px;
      padding: 10px 12px;
      border: 1px solid #d0d5dd;
      border-radius: 8px;
      background: #fff;
      color: #344054;
      font-size: 13px;
    }

    textarea { min-height: 120px; resize: vertical; }
    input::placeholder, textarea::placeholder { color: #98a2b3; }
    input[aria-invalid="true"], textarea[aria-invalid="true"] { border-color: #f04438; }
    .two-column { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .field-help, .field-error { font-size: 11px; }
    .field-help { color: #667085; }
    .field-error { color: #b42318; }

    .error-banner {
      margin: 0 0 19px;
      padding: 11px 13px;
      border: 1px solid #fecdca;
      border-radius: 8px;
      background: #fff5f4;
      color: #b42318;
      font-size: 12px;
      line-height: 1.5;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 28px;
    }

    .cancel-button, .save-button {
      display: inline-flex;
      min-height: 42px;
      align-items: center;
      justify-content: center;
      padding: 0 15px;
      border: 1px solid #d0d5dd;
      border-radius: 8px;
      background: #fff;
      color: #344054;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
    }

    .save-button { border-color: #1d4ed8; background: #1d4ed8; color: #fff; }
    .save-button:hover { background: #1e40af; }
    .save-button:disabled { opacity: 0.65; cursor: wait; }
    .footer-note { margin: 22px 0 0; color: #98a2b3; font-size: 11px; text-align: center; }

    @media (max-width: 520px) {
      .form-topbar { height: 58px; padding: 0 16px; }
      .form-card { margin-top: 22px; }
      .two-column { grid-template-columns: 1fr; gap: 0; }
    }

  `,
})
export class TaskFormComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder).nonNullable;
  private readonly taskService = inject(TaskService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly statuses = TASK_STATUSES;
  readonly priorities = TASK_PRIORITIES;
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly isEditMode = signal(false);

  readonly form = this.formBuilder.group({
    assignedTo: [
      '',
      [
        nonBlankValidator(),
        Validators.maxLength(120),
      ],
    ],
    status: ['Not Started' as Task['status']],
    dueDate: ['', Validators.required],
    priority: ['Normal' as Task['priority']],
    description: [
      '',
      [
        nonBlankValidator(),
        Validators.maxLength(2000),
      ],
    ],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode.set(true);
      this.loadTask(id);
    }
  }

  showError(field: 'assignedTo' | 'dueDate' | 'description'): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || control.dirty);
  }

  save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }

    const payload: TaskPayload = {
      ...this.form.getRawValue(),
      assignedTo: this.form.controls.assignedTo.value.trim(),
      description: this.form.controls.description.value.trim(),
    };
    const id = this.route.snapshot.paramMap.get('id');

    this.saving.set(true);
    this.errorMessage.set('');
    const request = id
      ? this.taskService.updateTask(id, payload)
      : this.taskService.createTask(payload);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        void this.router.navigateByUrl('/');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(getApiErrorMessage(error));
      },
    });
  }

  private loadTask(id: string): void {
    this.loading.set(true);
    this.taskService
      .getTask(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ item }) => {
          this.populateForm(item);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.errorMessage.set(getApiErrorMessage(error));
          this.loading.set(false);
        },
      });
  }

  private populateForm(task: Task): void {
    this.form.setValue({
      assignedTo: task.assignedTo,
      status: task.status,
      dueDate: new Date(task.dueDate).toISOString().slice(0, 10),
      priority: task.priority,
      description: task.description,
    });
  }
}
