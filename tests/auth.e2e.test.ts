import { test, expect, Page } from '@playwright/test';

test.describe('Authentication and RBAC Navigation E2E Checks', () => {
  test('should redirect anonymous users to login page', async ({ page }: { page: Page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('should display visual validation errors on invalid inputs', async ({ page }: { page: Page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'bad-email-format');
    await page.fill('input[type="password"]', '123');
    await page.click('button[type="submit"]');

    const emailError = page.locator('#email-error');
    await expect(emailError).toBeVisible();
    await expect(emailError).toContainText('Please enter a valid email address');
  });

  test('should display authentication failure on incorrect credentials', async ({ page }: { page: Page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'admin@acme.com');
    await page.fill('input[type="password"]', 'incorrectpassword');
    await page.click('button[type="submit"]');

    const errorAlert = page.locator('div[role="alert"]').first();
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText('Invalid email or password');
  });
});
