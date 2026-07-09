export class BusinessValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BusinessValidationError';
  }
}

export class ConcurrencyConflictError extends Error {
  constructor(message: string = 'Conflict: The record was modified by another editor.') {
    super(message);
    this.name = 'ConcurrencyConflictError';
  }
}
