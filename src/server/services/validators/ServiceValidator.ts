import { IServiceRepository } from '../../repositories/IServiceRepository';
import { IIncidentRepository } from '../../repositories/IIncidentRepository';
import { BusinessValidationError } from './exceptions';

export class ServiceValidator {
  private serviceRepo: IServiceRepository;
  private incidentRepo: IIncidentRepository;

  constructor(serviceRepo: IServiceRepository, incidentRepo: IIncidentRepository) {
    this.serviceRepo = serviceRepo;
    this.incidentRepo = incidentRepo;
  }

  /**
   * Validate service creation/update parameters
   */
  async validateNameUnique(name: string, orgId: string, currentServiceId?: string): Promise<void> {
    const existing = await this.serviceRepo.findByNameAndOrgId(name, orgId);
    if (existing && existing.id !== currentServiceId) {
      throw new BusinessValidationError(
        `A service named "${name}" already exists in your organization.`
      );
    }
  }

  /**
   * Validate that a service can be safely deleted (must not have unresolved incidents)
   */
  async validateDeletionAllowed(serviceId: string): Promise<void> {
    const activeIncidentCount = await this.incidentRepo.countActiveByServiceId(serviceId);
    if (activeIncidentCount > 0) {
      throw new BusinessValidationError(
        'Cannot delete this service because it is currently associated with an active incident.'
      );
    }
  }
}
