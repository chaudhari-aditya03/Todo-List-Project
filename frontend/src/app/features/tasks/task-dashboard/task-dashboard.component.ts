import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  EMPTY,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { getApiErrorMessage } from '../../../core/utils/api-error.util';
import { DeleteConfirmationDialogComponent } from '../../../shared/components/delete-confirmation-dialog/delete-confirmation-dialog.component';
import { LoadingStateComponent } from '../../../shared/components/loading-state/loading-state.component';
import {
  Task,
  TaskListQuery,
  TaskPagination,
} from '../models/task.model';
import { TaskService } from '../services/task.service';
import { TaskListComponent } from '../task-list/task-list.component';

const PAGE_SIZES = [5, 10, 20] as const;

@Component({
  selector: 'app-task-dashboard',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TaskListComponent,
    LoadingStateComponent,
    DeleteConfirmationDialogComponent,
  ],
  template: `
    <div class="dashboard">
      <header class="topbar">
        <a class="brand" routerLink="/" aria-label="IIEST Federation Tasks home">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M8 5.5h11.5M8 12h11.5M8 18.5h11.5" />
              <path d="m3.5 5.5 1.3 1.3 2-2.1M3.5 12l1.3 1.3 2-2.1M3.5 18.5l1.3 1.3 2-2.1" />
            </svg>
          </span>
          <span class="brand-title">IIEST <strong>Federation</strong></span>
        </a>
        <span class="preview-tag">
          <span class="preview-dot" aria-hidden="true"></span>
          Task workspace
        </span>
      </header>

      <main class="content">
        <section class="page-heading" aria-labelledby="page-title">
          <div class="heading-copy">
            <span class="heading-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M8 5.5h11.5M8 12h11.5M8 18.5h11.5" />
                <path d="m3.5 5.5 1.3 1.3 2-2.1M3.5 12l1.3 1.3 2-2.1M3.5 18.5l1.3 1.3 2-2.1" />
              </svg>
            </span>
            <div>
              <div class="title-line">
                <h1 id="page-title">Tasks</h1>
                <span class="total-count">{{ pagination().total }}</span>
              </div>
              <p>All Tasks <span class="subtitle-divider">·</span> Manage and track federation work</p>
            </div>
          </div>
          <a class="new-task-button" routerLink="/tasks/new">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 4v12M4 10h12" />
            </svg>
            New Task
          </a>
        </section>

        <section class="task-card" aria-label="All tasks">
          <div class="toolbar">
            <div class="toolbar-left">
              <label class="search-field">
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="8.8" cy="8.8" r="5.8" />
                  <path d="m13.2 13.2 4 4" />
                </svg>
                <span class="visually-hidden">Search tasks by assignee or description</span>
                <input
                  type="search"
                  [formControl]="searchControl"
                  placeholder="Search tasks..."
                  autocomplete="off"
                />
                @if (searchControl.value) {
                  <button
                    class="clear-search"
                    type="button"
                    aria-label="Clear search"
                    (click)="searchControl.setValue('')"
                  >
                    ×
                  </button>
                }
              </label>
            </div>
            <div class="toolbar-right">
              @if (selectedIds().size > 0) {
                <span class="selection-count" aria-live="polite">
                  {{ selectedIds().size }} selected
                </span>
              }
              <button
                class="refresh-button"
                type="button"
                aria-label="Refresh tasks"
                [disabled]="loading()"
                (click)="refresh()"
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M16.2 8A6.4 6.4 0 0 0 5 5.2L3.7 6.5" />
                  <path d="M3.7 3.8v2.7h2.7M3.8 12a6.4 6.4 0 0 0 11.2 2.8l1.3-1.3" />
                  <path d="M16.3 16.2v-2.7h-2.7" />
                </svg>
                Refresh
              </button>
            </div>
          </div>

          @if (errorMessage()) {
            <div class="error-banner" role="alert">
              <span>{{ errorMessage() }}</span>
              <button type="button" (click)="refresh()">Try again</button>
            </div>
          }

          @if (loading()) {
            <app-loading-state label="Loading tasks..." />
          } @else if (errorMessage()) {
            <div class="load-error">
              <p>Tasks could not be loaded.</p>
              <button type="button" class="retry-button" (click)="refresh()">
                Retry request
              </button>
            </div>
          } @else {
            <app-task-list
              [tasks]="tasks()"
              [selectedIds]="selectedIds()"
              [hasSearch]="searchControl.value.trim().length > 0"
              (selectionChanged)="toggleSelection($event)"
              (selectPage)="selectVisible($event)"
              (deleteRequested)="requestDelete($event)"
            />
          }

          @if (!loading() && !errorMessage() && pagination().total > 0) {
            <footer class="table-footer">
              <div class="footer-left">
                <label class="page-size-label" for="page-size">Rows per page</label>
                <select
                  id="page-size"
                  class="page-size-select"
                  [value]="pageSize()"
                  (change)="changePageSize($event)"
                  aria-label="Rows per page"
                >
                  @for (size of pageSizes; track size) {
                    <option [value]="size">{{ size }}</option>
                  }
                </select>
                <span class="range-label">
                  {{ firstItem() }}–{{ lastItem() }} of {{ pagination().total }}
                </span>
              </div>

              <nav class="pagination" aria-label="Task list pagination">
                <button
                  class="page-control"
                  type="button"
                  [disabled]="currentPage() <= 1"
                  aria-label="First page"
                  title="First page"
                  (click)="goToPage(1)"
                >
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M11 3 6 8l5 5M3 3v10" />
                  </svg>
                </button>
                <button
                  class="page-control"
                  type="button"
                  [disabled]="currentPage() <= 1"
                  aria-label="Previous page"
                  title="Previous page"
                  (click)="goToPage(currentPage() - 1)"
                >
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="m10 3-5 5 5 5" />
                  </svg>
                </button>
                <span class="current-page" aria-current="page">
                  {{ currentPage() }} <span>of {{ pagination().totalPages }}</span>
                </span>
                <button
                  class="page-control"
                  type="button"
                  [disabled]="currentPage() >= pagination().totalPages"
                  aria-label="Next page"
                  title="Next page"
                  (click)="goToPage(currentPage() + 1)"
                >
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="m6 3 5 5-5 5" />
                  </svg>
                </button>
                <button
                  class="page-control"
                  type="button"
                  [disabled]="currentPage() >= pagination().totalPages"
                  aria-label="Last page"
                  title="Last page"
                  (click)="goToPage(pagination().totalPages)"
                >
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="m5 3 5 5-5 5M13 3v10" />
                  </svg>
                </button>
              </nav>
            </footer>
          }
        </section>

        <footer class="page-footer">
          <span>IIEST Federation</span>
          <span>Task management workspace</span>
        </footer>
      </main>
    </div>

    <app-delete-confirmation-dialog
      [task]="taskToDelete()"
      [busy]="deleting()"
      (cancelled)="taskToDelete.set(null)"
      (confirmed)="confirmDelete()"
    />
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      color: #172b4d;
      background:
        radial-gradient(ellipse at 50% -18%, rgb(224 233 245 / 65%), transparent 48%),
        #f3f6fa;
    }

    .dashboard { min-height: 100vh; }

    .topbar {
      display: flex;
      height: 62px;
      align-items: center;
      justify-content: space-between;
      padding: 0 max(28px, calc((100% - 1240px) / 2));
      border-bottom: 1px solid #e3e8ef;
      background: #fff;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: #172b4d;
      text-decoration: none;
    }

    .brand-mark {
      display: grid;
      width: 31px;
      height: 31px;
      place-items: center;
      border-radius: 8px;
      background: #193b63;
      color: #fff;
    }

    .brand-mark svg { width: 17px; height: 17px; }
    .brand-mark path { stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.5; }
    .brand-title { font-size: 12px; letter-spacing: 0.01em; }
    .brand-title strong { font-weight: 700; }

    .preview-tag {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 6px 9px;
      border: 1px solid #e2e8f0;
      border-radius: 999px;
      background: #f7f9fc;
      color: #53647b;
      font-size: 10px;
      font-weight: 600;
    }

    .preview-dot { width: 6px; height: 6px; border-radius: 50%; background: #52749b; }

    .content {
      width: min(1200px, calc(100% - 56px));
      margin: 0 auto;
      padding: 42px 0 30px;
    }

    .page-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 26px;
    }

    .heading-copy { display: flex; align-items: center; gap: 15px; }

    .heading-icon {
      display: grid;
      width: 47px;
      height: 47px;
      flex: 0 0 auto;
      place-items: center;
      border: 1px solid #e1e7ef;
      border-radius: 12px;
      background: #fff;
      color: #24466f;
      box-shadow: 0 2px 7px rgb(27 48 77 / 6%);
    }

    .heading-icon svg { width: 23px; height: 23px; }
    .heading-icon path { stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.6; }

    .title-line { display: flex; align-items: center; gap: 11px; }

    h1 {
      margin: 0;
      color: #172b4d;
      font-size: 25px;
      font-weight: 650;
      letter-spacing: -0.035em;
      line-height: 1.2;
    }

    .total-count {
      display: inline-grid;
      min-width: 25px;
      height: 22px;
      place-items: center;
      padding: 0 7px;
      border: 1px solid #dfe6ef;
      border-radius: 999px;
      background: #f5f8fc;
      color: #29496e;
      font-size: 10px;
      font-weight: 650;
    }

    .heading-copy p { margin: 5px 0 0; color: #68778c; font-size: 12px; }
    .subtitle-divider { padding: 0 4px; color: #a5b0bf; }

    .new-task-button {
      display: inline-flex;
      min-height: 39px;
      align-items: center;
      gap: 8px;
      padding: 0 14px;
      border: 1px solid #193b63;
      border-radius: 7px;
      background: #193b63;
      color: #fff;
      box-shadow: 0 2px 5px rgb(25 59 99 / 18%);
      cursor: pointer;
      font-size: 11px;
      font-weight: 650;
      text-decoration: none;
      transition: background 140ms ease, box-shadow 140ms ease;
    }

    .new-task-button:hover { background: #102f52; box-shadow: 0 4px 9px rgb(25 59 99 / 22%); }
    .new-task-button svg { width: 15px; height: 15px; }
    .new-task-button path { stroke: currentColor; stroke-linecap: round; stroke-width: 1.7; }

    .task-card {
      overflow: visible;
      border: 1px solid #e1e7ef;
      border-radius: 11px;
      background: #fff;
      box-shadow: 0 4px 16px rgb(27 48 77 / 6%);
    }

    .toolbar {
      display: flex;
      min-height: 70px;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 13px 18px;
      border-bottom: 1px solid #edf0f4;
    }

    .toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 11px; }

    .search-field {
      display: flex;
      width: min(300px, 42vw);
      min-height: 36px;
      align-items: center;
      gap: 9px;
      padding: 0 10px;
      border: 1px solid #d8e0ea;
      border-radius: 7px;
      background: #fff;
      color: #66758a;
      transition: border-color 130ms ease, box-shadow 130ms ease;
    }

    .search-field:focus-within {
      border-color: #6b8eb8;
      box-shadow: 0 0 0 3px rgb(49 91 143 / 12%);
    }

    .search-field > svg { width: 16px; height: 16px; flex: 0 0 auto; }
    .search-field > svg circle, .search-field > svg path { stroke: currentColor; stroke-width: 1.5; }

    .search-field input {
      width: 100%;
      min-width: 0;
      padding: 0;
      border: 0;
      outline: 0;
      background: transparent;
      color: #25364e;
      font-size: 11px;
    }

    .search-field input::placeholder { color: #8794a6; }
    .search-field input::-webkit-search-cancel-button { display: none; }

    .clear-search {
      display: grid;
      width: 20px;
      height: 20px;
      flex: 0 0 auto;
      place-items: center;
      border: 0;
      border-radius: 50%;
      background: #eef2f7;
      color: #52647c;
      cursor: pointer;
      font-size: 16px;
      line-height: 1;
    }

    .refresh-button {
      display: inline-flex;
      min-height: 35px;
      align-items: center;
      gap: 7px;
      padding: 0 11px;
      border: 1px solid #d8e0ea;
      border-radius: 7px;
      background: #fff;
      color: #344a67;
      cursor: pointer;
      font-size: 10px;
      font-weight: 600;
      transition: background 130ms ease, border-color 130ms ease;
    }

    .refresh-button:hover:not(:disabled) { border-color: #aab8c9; background: #f7f9fc; }
    .refresh-button:disabled { opacity: 0.6; cursor: wait; }
    .refresh-button svg { width: 14px; height: 14px; }
    .refresh-button svg path { stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.5; }

    .selection-count { color: #365578; font-size: 10px; font-weight: 600; }

    .error-banner {
      display: flex;
      min-height: 40px;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 9px 18px;
      border-bottom: 1px solid #f3d0cd;
      background: #fff8f7;
      color: #a13e39;
      font-size: 11px;
    }

    .error-banner button, .retry-button {
      border: 0;
      background: transparent;
      color: #8f3733;
      cursor: pointer;
      font-size: 11px;
      font-weight: 650;
      text-decoration: underline;
      text-underline-offset: 2px;
    }

    .load-error {
      display: grid;
      min-height: 190px;
      align-content: center;
      justify-items: center;
      gap: 8px;
      color: #667389;
      font-size: 12px;
    }

    .load-error p { margin: 0; }
    .retry-button { padding: 6px; }

    .table-footer {
      display: flex;
      min-height: 57px;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 9px 18px;
      border-top: 1px solid #edf0f4;
    }

    .footer-left { display: flex; align-items: center; gap: 9px; }
    .page-size-label, .range-label { color: #68778c; font-size: 10px; white-space: nowrap; }

    .page-size-select {
      min-width: 52px;
      height: 29px;
      padding: 0 20px 0 8px;
      border: 1px solid #d8e0ea;
      border-radius: 6px;
      background-color: #fff;
      color: #344a67;
      cursor: pointer;
      font-size: 10px;
    }

    .range-label { margin-left: 5px; }
    .pagination { display: flex; align-items: center; gap: 4px; }

    .page-control {
      display: grid;
      width: 29px;
      height: 29px;
      place-items: center;
      border: 1px solid transparent;
      border-radius: 6px;
      background: #fff;
      color: #52647c;
      cursor: pointer;
      transition: border-color 120ms ease, background 120ms ease, color 120ms ease;
    }

    .page-control:hover:not(:disabled) { border-color: #dce4ee; background: #f5f8fc; color: #193b63; }
    .page-control:disabled { color: #aeb8c5; cursor: not-allowed; }
    .page-control svg { width: 14px; height: 14px; }
    .page-control path { stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; stroke-width: 1.5; }

    .current-page {
      min-width: 68px;
      padding: 0 8px;
      color: #25364e;
      font-size: 10px;
      font-weight: 650;
      text-align: center;
    }

    .current-page span { color: #7d8999; font-weight: 450; }

    .page-footer {
      display: flex;
      justify-content: space-between;
      padding: 17px 2px 0;
      color: #8793a3;
      font-size: 9px;
    }

    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    @media (max-width: 760px) {
      .topbar { height: 58px; padding: 0 20px; }
      .content { width: calc(100% - 36px); padding-top: 30px; }
      .page-heading { align-items: flex-start; }
      .heading-icon { width: 42px; height: 42px; }
      h1 { font-size: 23px; }
      .task-card { overflow: hidden; }
      .table-footer { align-items: flex-start; flex-direction: column; padding: 12px 14px; }
      .footer-left { flex-wrap: wrap; }
      .pagination { align-self: flex-end; }
    }

    @media (max-width: 520px) {
      .topbar { padding: 0 16px; }
      .content { width: calc(100% - 24px); padding-top: 24px; }
      .page-heading { gap: 12px; margin-bottom: 18px; }
      .heading-copy { align-items: flex-start; gap: 10px; }
      .heading-icon { width: 38px; height: 38px; border-radius: 10px; }
      .heading-icon svg { width: 20px; height: 20px; }
      h1 { font-size: 21px; }
      .heading-copy p { max-width: 210px; font-size: 10px; line-height: 1.45; }
      .subtitle-divider { display: none; }
      .new-task-button { min-height: 35px; gap: 5px; padding: 0 9px; font-size: 10px; }
      .toolbar { min-height: 62px; padding: 11px; }
      .search-field { width: min(230px, calc(100vw - 150px)); }
      .refresh-button { width: 36px; justify-content: center; padding: 0; font-size: 0; }
      .refresh-button svg { width: 16px; height: 16px; }
      .page-footer { padding-right: 3px; padding-left: 3px; }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { scroll-behavior: auto !important; transition-duration: 0.01ms !important; }
    }

  `,
})
export class TaskDashboardComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly queryChanges = new Subject<TaskListQuery>();
  private currentSearch = '';

  readonly pageSizes = PAGE_SIZES;
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly currentPage = signal(1);
  readonly pageSize = signal<number>(10);
  readonly tasks = signal<Task[]>([]);
  readonly selectedIds = signal<ReadonlySet<string>>(new Set());
  readonly pagination = signal<TaskPagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  readonly loading = signal(true);
  readonly deleting = signal(false);
  readonly errorMessage = signal('');
  readonly taskToDelete = signal<Task | null>(null);

  readonly firstItem = computed(() => {
    const total = this.pagination().total;
    return total === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  });

  readonly lastItem = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.pagination().total),
  );

  ngOnInit(): void {
    this.queryChanges
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.errorMessage.set('');
          this.selectedIds.set(new Set());
        }),
        switchMap((query) =>
          this.taskService.getTasks(query).pipe(
            catchError((error: unknown) => {
              this.errorMessage.set(getApiErrorMessage(error));
              this.tasks.set([]);
              this.pagination.set({
                page: query.page,
                limit: query.limit,
                total: 0,
                totalPages: 0,
              });
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.tasks.set(response.items);
        this.pagination.set(response.pagination);
        this.currentPage.set(response.pagination.page);
        this.loading.set(false);
        this.selectedIds.set(new Set());
      });

    this.searchControl.valueChanges
      .pipe(
        startWith(this.searchControl.value),
        debounceTime(250),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((search) => {
        this.currentSearch = search.trim();
        this.currentPage.set(1);
        this.loadTasks();
      });
  }

  refresh(): void {
    this.loadTasks();
  }

  goToPage(page: number): void {
    if (
      page < 1 ||
      page > this.pagination().totalPages ||
      page === this.currentPage()
    ) {
      return;
    }

    this.currentPage.set(page);
    this.loadTasks();
  }

  changePageSize(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) {
      return;
    }

    const size = Number(target.value);
    if (!(PAGE_SIZES as readonly number[]).includes(size)) {
      return;
    }

    this.pageSize.set(size);
    this.currentPage.set(1);
    this.loadTasks();
  }

  toggleSelection(change: { id: string; selected: boolean }): void {
    const selected = new Set(this.selectedIds());
    if (change.selected) {
      selected.add(change.id);
    } else {
      selected.delete(change.id);
    }
    this.selectedIds.set(selected);
  }

  selectVisible(select: boolean): void {
    const selected = new Set(this.selectedIds());
    for (const task of this.tasks()) {
      if (select) {
        selected.add(task._id);
      } else {
        selected.delete(task._id);
      }
    }
    this.selectedIds.set(selected);
  }

  requestDelete(task: Task): void {
    this.taskToDelete.set(task);
  }

  confirmDelete(): void {
    const task = this.taskToDelete();
    if (!task || this.deleting()) {
      return;
    }

    this.deleting.set(true);
    this.errorMessage.set('');
    this.taskService
      .deleteTask(task._id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deleting.set(false);
          this.taskToDelete.set(null);
          const remaining = this.pagination().total - 1;
          const lastPage = Math.max(1, Math.ceil(remaining / this.pageSize()));
          if (this.currentPage() > lastPage) {
            this.currentPage.set(lastPage);
          }
          this.loadTasks();
        },
        error: (error: unknown) => {
          this.deleting.set(false);
          this.errorMessage.set(getApiErrorMessage(error));
        },
      });
  }

  private loadTasks(): void {
    this.queryChanges.next(this.currentQuery());
  }

  private currentQuery(): TaskListQuery {
    const query: TaskListQuery = {
      page: this.currentPage(),
      limit: this.pageSize(),
    };
    if (this.currentSearch) {
      query.search = this.currentSearch;
    }
    return query;
  }
}
