import { test, expect, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

async function mockOfflineApi(page: Page) {
  await page.route('**/api/v1/**', async (route) => {
    const url = route.request().url();
    const isObjectEndpoint =
      url.includes('/settings/') ||
      url.includes('/demographics/dashboard') ||
      url.includes('/municipality/profile') ||
      url.includes('/municipality/stats') ||
      url.includes('/auth/preferences');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: isObjectEndpoint ? '{}' : '[]',
    });
  });
}

test.describe('Responsive Public Shell & Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await mockOfflineApi(page);
  });

  test('public home page loads without horizontal overflow', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('header, nav').first()).toBeVisible({ timeout: 15000 });

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasOverflow).toBe(false);

    const viewport = page.viewportSize();
    if (viewport && viewport.width <= 640) {
      await expect(page.locator('.dt-pub-bottom-nav')).toBeVisible();
      const chatFab = page.locator('.dt-chat-fab');
      if (await chatFab.isVisible()) {
        const box = await chatFab.boundingBox();
        if (box) {
          expect(box.width).toBeLessThanOrEqual(52);
          expect(box.height).toBeLessThanOrEqual(52);
        }
      }
    } else {
      await expect(page.locator('.dt-pub-bottom-nav')).toBeHidden();
    }
  });

  test('public home maintains zero overflow at 768px tablet width', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('header, nav').first()).toBeVisible({ timeout: 15000 });

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasOverflow).toBe(false);

    const viewport = page.viewportSize();
    if (viewport && viewport.width <= 640) {
      await expect(page.locator('.dt-pub-bottom-nav')).toBeVisible();
      const chatFab = page.locator('.dt-chat-fab');
      if (await chatFab.isVisible()) {
        const box = await chatFab.boundingBox();
        if (box) {
          expect(box.width).toBeLessThanOrEqual(52);
          expect(box.height).toBeLessThanOrEqual(52);
        }
      }
    } else {
      await expect(page.locator('.dt-pub-bottom-nav')).toBeHidden();
    }
  });

  test('citizen portal badapatra and e-sifarish routes render without horizontal overflow', async ({ page }) => {
    for (const routePath of ['/badapatra', '/citizen-services']) {
      await page.goto(routePath, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('main, header').first()).toBeVisible({ timeout: 15000 });
      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(hasOverflow).toBe(false);
    }
  });

  test('login page renders without horizontal overflow', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('input[type="email"], input[name="email"]').first()).toBeVisible({ timeout: 15000 });

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasOverflow).toBe(false);
  });

  test('navigation drawer or mega menu opens and closes cleanly via Escape', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const viewport = page.viewportSize();

    if (viewport && viewport.width <= 960) {
      const mobileToggle = page.locator('.gov-mobile-toggle');
      await expect(mobileToggle).toBeVisible();
      await mobileToggle.click();

      const drawer = page.locator('#gov-public-mobile-drawer');
      await expect(drawer).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
    } else {
      const megaBtn = page.getByRole('button', { name: /सबै डिजिटल सेवाहरू/i });
      await expect(megaBtn).toBeVisible();
      await megaBtn.click();

      const megaMenu = page.locator('#gov-public-mega-menu');
      await expect(megaMenu).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(megaMenu).toBeHidden();
    }
  });
});

test.describe('Authenticated Staff Workspace Shell (/app)', () => {
  test.beforeEach(async ({ page }) => {
    await mockOfflineApi(page);
    await page.addInitScript(() => {
      localStorage.setItem('p5_token', 'e2e-mock-token');
      localStorage.setItem(
        'p5_user',
        JSON.stringify({
          id: 'e2e-admin',
          email: 'admin@palika.gov.np',
          fullName: 'प्रणाली प्रशासक',
          role: 'admin',
          isActive: true,
          tenantId: 'panchpokhari',
        })
      );
      localStorage.setItem('p5_role', 'admin');
      localStorage.setItem('tenant_id', 'panchpokhari');
    });
  });

  test('staff shell renders without horizontal overflow and supports mobile sidebar Escape dismissal', async ({ page }) => {
    await page.goto('/app', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.dt-staff-navbar')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('main.page-body')).toBeVisible({ timeout: 15000 });

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasOverflow).toBe(false);

    const viewport = page.viewportSize();
    if (viewport && viewport.width <= 991) {
      const toggleBtn = page.locator('.dt-staff-mobile-menu-btn');
      await expect(toggleBtn).toBeVisible();
      await toggleBtn.click();
      await expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

      await page.keyboard.press('Escape');
      await expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    } else {
      await expect(page.locator('.dt-sidebar-desktop')).toBeVisible();
    }
  });

  test('e-office page renders Design System v2 flat shell with zero horizontal overflow', async ({ page }) => {
    await page.goto('/app/e-office', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.eoffice-page-head')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.eoffice-kpi-strip')).toBeVisible({ timeout: 15000 });

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    expect(hasOverflow).toBe(false);
  });

  test('expires staff session after 30 minutes of inactivity and redirects to login', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('p5_last_activity', String(Date.now() - 31 * 60 * 1000));
    });
    await page.goto('/app', { waitUntil: 'domcontentloaded' });
    await page.waitForURL('**/login**', { timeout: 10000 });
    const hasToken = await page.evaluate(() => localStorage.getItem('p5_token'));
    expect(hasToken).toBeNull();
  });
});
