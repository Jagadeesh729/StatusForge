import { test, expect, Page } from '@playwright/test';

test.describe('Public Status Page E2E & Accessibility Tests', () => {
  test('should load public status page and verify elements', async ({ page }: { page: Page }) => {
    await page.goto('/org/acme');

    // 1. Verify header organization branding
    const header = page.locator('h1');
    await expect(header).toBeVisible();
    await expect(header).toContainText('Acme Corporation Status');

    // 2. Verify global status indicator banner
    const banner = page.locator('[role="status"]').filter({ hasText: 'Uptime verified' });
    await expect(banner).toBeVisible();
    await expect(banner).toContainText(/Operational|Degraded|Outage/);

    // 3. Verify uptime grid history bars are rendered
    const historyBars = page.locator('button[aria-label^="Date:"]');
    const barCount = await historyBars.count();
    expect(barCount).toBeGreaterThan(0);
  });

  test('should toggle dark/light theme classes on client click', async ({ page }: { page: Page }) => {
    await page.goto('/org/acme');

    // Locate theme toggle button
    const toggleButton = page.locator('button[aria-label^="Switch to"]');
    await expect(toggleButton).toBeVisible();

    // Toggle theme to light/dark
    await toggleButton.click();
    
    // Check local storage setting updates
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    const storedTheme = await page.evaluate(() => localStorage.getItem('theme'));
    expect(['light', 'dark']).toContain(storedTheme);
  });

  test('should navigate via tab and display keyboard-focused tooltips', async ({ page }: { page: Page }) => {
    await page.goto('/org/acme');

    // Focus on first uptime day bar via keyboard tab
    const firstBar = page.locator('button[aria-label^="Date:"]').first();
    await firstBar.focus();

    // Tooltip role should be visible on focus
    const tooltip = page.locator('[role="tooltip"]');
    await expect(tooltip).toBeVisible();
  });

  test('should verify SEO metadata tags and JSON-LD schemas', async ({ page }: { page: Page }) => {
    await page.goto('/org/acme');

    // Check document title
    const title = await page.title();
    expect(title).toContain('Acme Corporation System Status');

    // Verify OpenGraph tags
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toContain('Acme Corporation System Status');

    // Verify dynamic JSON-LD application schema script
    const jsonLdScript = page.locator('script[type="application/ld+json"]');
    await expect(jsonLdScript.first()).toBeAttached();
    const scriptContent = await jsonLdScript.first().textContent();
    expect(scriptContent).toContain('Acme Corporation');
    expect(scriptContent).toContain('StatusForge');
  });

  test('should render properly under mobile layout viewports', async ({ page }: { page: Page }) => {
    // Set typical iPhone dimensions
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/org/acme');

    const header = page.locator('h1');
    await expect(header).toBeVisible();

    const banner = page.locator('[role="status"]').first();
    await expect(banner).toBeVisible();
  });
});
