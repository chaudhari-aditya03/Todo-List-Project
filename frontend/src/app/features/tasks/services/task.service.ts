import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import {
  TaskListQuery,
  TaskListResponse,
  TaskPayload,
  TaskResponse,
} from '../models/task.model';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${inject(API_BASE_URL).replace(/\/+$/, '')}/tasks`;

  getTasks(query: TaskListQuery): Observable<TaskListResponse> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit);

    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }

    return this.http.get<TaskListResponse>(this.apiUrl, { params });
  }

  getTask(id: string): Observable<TaskResponse> {
    return this.http.get<TaskResponse>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  createTask(payload: TaskPayload): Observable<TaskResponse> {
    return this.http.post<TaskResponse>(this.apiUrl, payload);
  }

  updateTask(id: string, payload: TaskPayload): Observable<TaskResponse> {
    return this.http.put<TaskResponse>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
      payload,
    );
  }

  deleteTask(id: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${encodeURIComponent(id)}`,
    );
  }
}
