import { HttpErrorResponse } from '@angular/common/http';

interface ApiErrorBody {
  message?: unknown;
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return value !== null && typeof value === 'object' && 'message' in value;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (isApiErrorBody(error.error)) {
    const message = error.error.message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  if (error.status === 0) {
    return 'Cannot reach the task service. Check that the backend is running.';
  }

  return fallback;
}
