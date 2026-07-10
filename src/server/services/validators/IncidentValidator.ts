import { IIncidentRepository } from '../../repositories/IIncidentRepository';
import { BusinessValidationError } from './exceptions';

export class IncidentValidator {
  private incidentRepo: IIncidentRepository;

  constructor(incidentRepo: IIncidentRepository) {
    this.incidentRepo = incidentRepo;
  }

  /**
   * Enforces that an incident must specify at least one affected service.
   */
  validateAffectedServices(affectedServiceIds: string[]): void {
    if (!affectedServiceIds || affectedServiceIds.length === 0) {
      throw new BusinessValidationError(
        'An incident must affect at least one system component or service.'
      );
    }
  }

  /**
   * Enforces that an already resolved incident cannot be closed again or modified.
   */
  async validateNotAlreadyResolved(incidentId: string): Promise<void> {
    const incident = await this.incidentRepo.findById(incidentId);
    if (!incident) {
      throw new BusinessValidationError('Incident not found.');
    }
    if (incident.status === 'RESOLVED') {
      throw new BusinessValidationError(
        'This incident has already been resolved and cannot be modified.'
      );
    }
  }
}
