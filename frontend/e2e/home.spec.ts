import { test, expect } from '@playwright/test';

test.describe('Home & Login Smoke Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/v1/**', async (route) => {
      const url = route.request().url();
      const body = url.includes('/settings/') || url.includes('/demographics/') ? '{}' : '[]';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body,
      });
    });
  });

  test('has title', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/पाँचपोखरी|Municipal Digital Twins|डिजिटल पालिका/i);
  });

  test('login page renders', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });
});
