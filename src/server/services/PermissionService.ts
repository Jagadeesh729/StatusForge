import { Role, hasPermission, PermissionDeniedError } from '../../features/auth/types/auth.types';

export class PermissionService {
  canCreateService(role: Role): boolean {
    return hasPermission(role, 'CREATE_SERVICE');
  }

  canUpdateService(role: Role): boolean {
    return hasPermission(role, 'UPDATE_SERVICE');
  }

  canDeleteService(role: Role): boolean {
    return hasPermission(role, 'DELETE_SERVICE');
  }

  canCreateIncident(role: Role): boolean {
    return hasPermission(role, 'CREATE_INCIDENT');
  }

  canResolveIncident(role: Role): boolean {
    return hasPermission(role, 'UPDATE_INCIDENT');
  }

  canCreateMaintenance(role: Role): boolean {
    // Maintenance creation maps to administrative privileges (OWNER or ADMIN)
    return role === 'OWNER' || role === 'ADMIN';
  }

  canViewAuditLogs(role: Role): boolean {
    return role === 'OWNER' || role === 'ADMIN';
  }

  /**
   * Enforces that the actor has the required permissions for an action.
   * Throws PermissionDeniedError if not authorized.
   */
  enforce(
    role: Role,
    action:
      | 'CREATE_SERVICE'
      | 'UPDATE_SERVICE'
      | 'DELETE_SERVICE'
      | 'CREATE_INCIDENT'
      | 'UPDATE_INCIDENT'
      | 'RESOLVE_INCIDENT'
      | 'CREATE_MAINTENANCE'
      | 'VIEW_AUDIT_LOGS'
  ): void {
    let allowed = false;

    switch (action) {
      case 'CREATE_SERVICE':
        allowed = this.canCreateService(role);
        break;
      case 'UPDATE_SERVICE':
        allowed = this.canUpdateService(role);
        break;
      case 'DELETE_SERVICE':
        allowed = this.canDeleteService(role);
        break;
      case 'CREATE_INCIDENT':
        allowed = this.canCreateIncident(role);
        break;
      case 'UPDATE_INCIDENT':
        allowed = this.canResolveIncident(role);
        break;
      case 'RESOLVE_INCIDENT':
        allowed = this.canResolveIncident(role);
        break;
      case 'CREATE_MAINTENANCE':
        allowed = this.canCreateMaintenance(role);
        break;
      case 'VIEW_AUDIT_LOGS':
        allowed = this.canViewAuditLogs(role);
        break;
    }

    if (!allowed) {
      throw new PermissionDeniedError(`Insufficient permissions for action: ${action}`);
    }
  }
}
export const permissionService = new PermissionService();
