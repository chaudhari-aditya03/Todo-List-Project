export const TASK_STATUSES = [
  'Not Started',
  'In Progress',
  'Completed',
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['Low', 'Normal', 'High'] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export interface Task {
  _id: string;
  assignedTo: string;
  status: TaskStatus;
  dueDate: string;
  priority: TaskPriority;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskPayload {
  assignedTo: string;
  status: TaskStatus;
  dueDate: string;
  priority: TaskPriority;
  description: string;
}

export interface TaskPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TaskListResponse {
  items: Task[];
  pagination: TaskPagination;
}

export interface TaskResponse {
  item: Task;
}

export interface TaskListQuery {
  page: number;
  limit: number;
  search?: string;
}
