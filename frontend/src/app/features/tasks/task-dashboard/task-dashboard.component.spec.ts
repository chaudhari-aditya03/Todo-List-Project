import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Task, TaskListQuery, TaskListResponse } from '../models/task.model';
import { TaskService } from '../services/task.service';
import { TaskDashboardComponent } from './task-dashboard.component';

describe('TaskDashboardComponent', () => {
  const task: Task = {
    _id: 'task-1',
    assignedTo: 'Ananya Sharma',
    status: 'In Progress',
    dueDate: '2026-12-10T00:00:00.000Z',
    priority: 'High',
    description: 'Coordinate the federation orientation.',
    createdAt: '2026-12-01T08:30:00.000Z',
    updatedAt: '2026-12-04T11:20:00.000Z',
  };

  let taskService: {
    getTasks: ReturnType<typeof vi.fn>;
    deleteTask: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    taskService = {
      getTasks: vi.fn((query: TaskListQuery) => {
        const response: TaskListResponse = {
          items: [task],
          pagination: {
            page: query.page,
            limit: query.limit,
            total: 1,
            totalPages: 1,
          },
        };
        return of(response);
      }),
      deleteTask: vi.fn(() => of(void 0)),
    };

    TestBed.configureTestingModule({
      imports: [TaskDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: TaskService, useValue: taskService },
      ],
    });
  });

  it('loads the API response and renders the task dashboard', async () => {
    const fixture = TestBed.createComponent(TaskDashboardComponent);
    fixture.detectChanges();

    await new Promise((resolve) => setTimeout(resolve, 275));
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(taskService.getTasks).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Tasks');
    expect(element.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(element.querySelector('tbody')?.textContent).toContain('Ananya Sharma');
    expect(element.querySelector('.total-count')?.textContent).toBe('1');
    expect(element.querySelector('.new-task-button')?.getAttribute('href')).toBe(
      '/tasks/new',
    );
  });

  it('sends the search term to the API instead of filtering local data', async () => {
    const fixture = TestBed.createComponent(TaskDashboardComponent);
    fixture.detectChanges();

    await new Promise((resolve) => setTimeout(resolve, 275));
    const search = fixture.nativeElement.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;
    search.value = 'Ananya';
    search.dispatchEvent(new Event('input'));

    await new Promise((resolve) => setTimeout(resolve, 275));
    fixture.detectChanges();

    expect(taskService.getTasks).toHaveBeenLastCalledWith({
      page: 1,
      limit: 10,
      search: 'Ananya',
    });
    expect(fixture.nativeElement.querySelectorAll('tbody tr')).toHaveLength(1);
  });
});
