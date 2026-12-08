import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/config/api.config';
import { Task, TaskListResponse } from '../models/task.model';
import { TaskService } from './task.service';

describe('TaskService', () => {
  let service: TaskService;
  let httpTesting: HttpTestingController;

  const task: Task = {
    _id: 'task-id',
    assignedTo: 'Alex Smith',
    status: 'Not Started',
    dueDate: '2026-12-31T00:00:00.000Z',
    priority: 'Normal',
    description: 'Prepare the project report',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://localhost:5000/api/' },
      ],
    });
    service = TestBed.inject(TaskService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('requests a paginated, searchable task list using the backend query contract', () => {
    const response: TaskListResponse = {
      items: [task],
      pagination: { page: 2, limit: 10, total: 11, totalPages: 2 },
    };

    service.getTasks({ page: 2, limit: 10, search: 'Alex' }).subscribe((result) => {
      expect(result).toEqual(response);
    });

    const request = httpTesting.expectOne(
      (candidate) =>
        candidate.url === 'http://localhost:5000/api/tasks' &&
        candidate.params.get('page') === '2' &&
        candidate.params.get('limit') === '10' &&
        candidate.params.get('search') === 'Alex',
    );
    expect(request.request.method).toBe('GET');
    request.flush(response);
  });

  it('uses the task item endpoint and request methods for CRUD operations', () => {
    service.getTask(task._id).subscribe((response) => {
      expect(response.item).toEqual(task);
    });
    const getRequest = httpTesting.expectOne(
      'http://localhost:5000/api/tasks/task-id',
    );
    expect(getRequest.request.method).toBe('GET');
    getRequest.flush({ item: task });

    const payload = {
      assignedTo: task.assignedTo,
      status: task.status,
      dueDate: '2026-12-31',
      priority: task.priority,
      description: task.description,
    };

    service.createTask(payload).subscribe();
    const createRequest = httpTesting.expectOne('http://localhost:5000/api/tasks');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(payload);
    createRequest.flush({ item: task });

    service.updateTask(task._id, payload).subscribe();
    const updateRequest = httpTesting.expectOne(
      'http://localhost:5000/api/tasks/task-id',
    );
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(payload);
    updateRequest.flush({ item: task });

    service.deleteTask(task._id).subscribe();
    const deleteRequest = httpTesting.expectOne(
      'http://localhost:5000/api/tasks/task-id',
    );
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
