export type ActionResponse<T> =
  | { success: true; data: T }
  | {
      success: false;
      error: string;
      code:
        'UNAUTHORIZED' | 'FORBIDDEN' | 'VALIDATION_FAILED' | 'CONCURRENCY_ERROR' | 'SYSTEM_ERROR';
    };
