export type Role = 'OWNER' | 'ADMIN' | 'EDITOR' | 'VIEWER';

export type Permission =
  | 'READ_STATUS'
  | 'CREATE_INCIDENT'
  | 'UPDATE_INCIDENT'
  | 'CREATE_SERVICE'
  | 'UPDATE_SERVICE'
  | 'DELETE_SERVICE'
  | 'MANAGE_SUBSCRIBERS'
  | 'MANAGE_SETTINGS';

// Centralized Role-to-Permission Matrix
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  OWNER: [
    'READ_STATUS',
    'CREATE_INCIDENT',
    'UPDATE_INCIDENT',
    'CREATE_SERVICE',
    'UPDATE_SERVICE',
    'DELETE_SERVICE',
    'MANAGE_SUBSCRIBERS',
    'MANAGE_SETTINGS',
  ],
  ADMIN: [
    'READ_STATUS',
    'CREATE_INCIDENT',
    'UPDATE_INCIDENT',
    'CREATE_SERVICE',
    'UPDATE_SERVICE',
    'MANAGE_SUBSCRIBERS',
  ],
  EDITOR: [
    'READ_STATUS',
    'UPDATE_INCIDENT',
  ],
  VIEWER: [
    'READ_STATUS',
  ],
};

// Check if a role possesses a specific permission
export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

// Domain Specific Error Definitions
export class AuthenticationError extends Error {
  constructor(message: string = 'Authentication failed') {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export class InvalidCredentialsError extends AuthenticationError {
  constructor(message: string = 'Invalid email or password') {
    super(message);
    this.name = 'InvalidCredentialsError';
  }
}

export class EmailNotVerifiedError extends AuthenticationError {
  constructor(message: string = 'Please verify your email address before logging in') {
    super(message);
    this.name = 'EmailNotVerifiedError';
  }
}

export class AccountDisabledError extends AuthenticationError {
  constructor(message: string = 'This account has been disabled') {
    super(message);
    this.name = 'AccountDisabledError';
  }
}

export class PermissionDeniedError extends Error {
  constructor(message: string = 'You do not have permission to perform this action') {
    super(message);
    this.name = 'PermissionDeniedError';
  }
}

export class SessionExpiredError extends AuthenticationError {
  constructor(message: string = 'Session has expired, please log in again') {
    super(message);
    this.name = 'SessionExpiredError';
  }
}
