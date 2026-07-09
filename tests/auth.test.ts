import { describe, it, expect, beforeAll } from 'vitest';
import * as bcrypt from 'bcryptjs';
import { hasPermission, ROLE_PERMISSIONS } from '../src/features/auth/types/auth.types';
import { PrismaUserRepository } from '../src/server/repositories/PrismaUserRepository';
import { AuthService } from '../src/server/services/AuthService';
import { db } from '../src/lib/db';

describe('Auth Security Unit Tests', () => {
  it('should correctly hash and verify password hashes using bcryptjs', async () => {
    const password = 'Password123!';
    const hash = await bcrypt.hash(password, 10);
    expect(hash).not.toBe(password);

    const isMatch = await bcrypt.compare(password, hash);
    expect(isMatch).toBe(true);

    const isMismatch = await bcrypt.compare('WrongPassword', hash);
    expect(isMismatch).toBe(false);
  });

  it('should validate RBAC permissions matching the matrix rules', () => {
    expect(hasPermission('OWNER', 'MANAGE_SETTINGS')).toBe(true);
    expect(hasPermission('ADMIN', 'MANAGE_SETTINGS')).toBe(false);
    expect(hasPermission('ADMIN', 'CREATE_SERVICE')).toBe(true);
    expect(hasPermission('EDITOR', 'CREATE_SERVICE')).toBe(false);
    expect(hasPermission('EDITOR', 'UPDATE_INCIDENT')).toBe(true);
    expect(hasPermission('VIEWER', 'UPDATE_INCIDENT')).toBe(false);
    expect(hasPermission('VIEWER', 'READ_STATUS')).toBe(true);
  });
});

describe('User Database Repository & Service Integration Tests', () => {
  const userRepo = new PrismaUserRepository();
  const authService = new AuthService();

  it('should find seeded admin user in repository by email', async () => {
    const adminUser = await userRepo.findByEmail('admin@acme.com');
    expect(adminUser).not.toBeNull();
    expect(adminUser?.email).toBe('admin@acme.com');
  });

  it('should successfully validate credentials for seeded admin account', async () => {
    const session = await authService.validateCredentials('admin@acme.com', 'demo1234');
    expect(session).not.toBeNull();
    expect(session.email).toBe('admin@acme.com');
    expect(session.role).toBe('ADMIN');
    expect(session.organizationId).not.toBeNull();
    expect(session.workspaceId).not.toBeNull();
  });

  it('should throw an error on invalid password validation attempt', async () => {
    await expect(
      authService.validateCredentials('admin@acme.com', 'IncorrectPassword')
    ).rejects.toThrow();
  });
});
