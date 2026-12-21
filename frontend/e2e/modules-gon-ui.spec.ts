import { test, expect } from '@playwright/test';

async function stubPortalAndModulesApi(page: any) {
  await page.route(/\/api\/v1\//, async (route: any) => {
    const url = route.request().url();
    if (url.includes('/settings/public') || url.includes('/tenants')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          palikaNameNp: 'पाँचपोखरी थाङपाल गाउँपालिका',
          subdomain: 'panchpokhari',
          activeFiscalYear: '२०८३/०८४',
          wardsCount: 8,
        }),
      });
    }
    if (url.includes('/auth/profile')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'e2e-admin',
          email: 'admin@palika.gov.np',
          fullName: 'प्रणाली प्रशासक',
          role: 'admin',
          isActive: true,
          tenantId: 'panchpokhari',
        }),
      });
    }
    if (url.includes('/recruitment/summary')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          total_vacancies: 1,
          total_applications: 0,
          paid_applications: 0,
          total_revenue: 0,
          approved_applications: 0,
        }),
      });
    }
    if (url.includes('/recruitment/vacancies')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'vac-1',
            vacancyNo: '०१/२०८३-८४',
            title: 'सव-इन्जिनियर (पाँचौँ तह)',
            serviceGroup: 'इन्जिनियरिङ सेवा',
            level: 'पाँचौँ तह',
            employmentType: 'करार सेवा',
            openingsCount: 2,
            applicationFee: 500,
            deadlineDateBs: '2090-12-30',
            minQualification: 'डिप्लोमा इन सिभिल इन्जिनियरिङ',
            status: 'खुला (Active)',
          },
        ]),
      });
    }
    if (url.includes('/it-branch/summary')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          assets: { total: 12, active: 10 },
          tickets: { open: 1, critical: 0 },
          network: { online: 8, offline: 0 },
          digital_services: { active: 6, avg_uptime_percent: 99.8 },
          cybersecurity: { total_incidents: 0, unresolved: 0 },
          budget: { total_allocated: 1000000, total_spent: 400000, utilization_percent: 40 },
        }),
      });
    }
    if (url.includes('/gis/boundary') || url.includes('/demographics/municipality-boundary')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          type: 'FeatureCollection',
          tenant_id: 'panchpokhari',
          features: [
            {
              type: 'Feature',
              properties: { tenant_id: 'panchpokhari', includes_national_park: true },
              geometry: {
                type: 'Polygon',
                coordinates: [[[85.5245, 27.8475], [85.7347, 27.8475], [85.7347, 28.1687], [85.5245, 28.1687], [85.5245, 27.8475]]],
              },
            },
          ],
        }),
      });
    }
    if (url.includes('/gis/ward-boundaries') || url.includes('/demographics/ward-boundaries')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          type: 'FeatureCollection',
          tenant_id: 'panchpokhari',
          features: [
            {
              type: 'Feature',
              properties: {
                ward_no: 2,
                ward_name: 'वडा नं. २ (बरुवा)',
                area_sqkm: 136.84,
                settled_area_sqkm: 46.09,
                national_park_area_sqkm: 90.75,
                includes_national_park: true,
                center: [28.05, 85.58],
              },
              geometry: {
                type: 'Polygon',
                coordinates: [[[85.5245, 27.91], [85.62, 27.91], [85.62, 28.1687], [85.5245, 28.1687], [85.5245, 27.91]]],
              },
            },
            {
              type: 'Feature',
              properties: {
                ward_no: 3,
                ward_name: 'वडा नं. ३ (भोताङ)',
                area_sqkm: 187.22,
                settled_area_sqkm: 28.62,
                national_park_area_sqkm: 158.60,
                includes_national_park: true,
                center: [28.05, 85.68],
              },
              geometry: {
                type: 'Polygon',
                coordinates: [[[85.62, 27.94], [85.7347, 27.94], [85.7347, 28.1687], [85.62, 28.1687], [85.62, 27.94]]],
              },
            },
          ],
        }),
      });
    }
    if (url.includes('/gis/location-overrides')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });
}

test.describe('Official GoN UI & Module Tabs Verification', () => {
  test.beforeEach(async ({ page }) => {
    await stubPortalAndModulesApi(page);
  });

  test('public /recruitment renders GoN navy hero and 4 balanced .gov-tab-dock tabs', async ({ page }) => {
    await page.goto('/recruitment', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.gov-hero-banner--navy')).toBeVisible({ timeout: 15000 });

    const tabs = page.locator('.gov-tab-dock .gov-tab-btn');
    await expect(tabs).toHaveCount(4);

    await tabs.nth(2).click();
    await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);
  });

  test('authenticated /app/recruitment renders 6 balanced GoN tabs without purple glow or duplicate create buttons', async ({
    page,
  }) => {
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
      localStorage.setItem('p5_last_activity', String(Date.now()));
    });

    await page.goto('/app/recruitment', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.gov-hero-banner--navy')).toBeVisible({ timeout: 15000 });

    const tabs = page.locator('.gov-tab-dock--3 .gov-tab-btn');
    await expect(tabs).toHaveCount(6);

    // Click Audit tab and verify GoN active state has no purple border (rgb(124, 58, 237))
    const auditTab = tabs.nth(5);
    await auditTab.click();
    await expect(auditTab).toHaveAttribute('aria-selected', 'true');
    const borderColor = await auditTab.evaluate((el) => getComputedStyle(el).borderColor);
    expect(borderColor).not.toContain('124, 58, 237');

    // Return to Vacancies tab and ensure single create vacancy button exists (no duplicate toolbar button)
    await tabs.nth(0).click();
    await expect(page.getByRole('button', { name: /नयाँ विज्ञापन/ })).toHaveCount(1);
  });

  test('authenticated /app/it-branch and /app/library render symmetric .gov-tab-dock tabs cleanly', async ({
    page,
  }) => {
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
      localStorage.setItem('p5_last_activity', String(Date.now()));
    });

    await page.goto('/app/it-branch', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.gov-tab-dock--3 .gov-tab-btn')).toHaveCount(9, { timeout: 15000 });

    await page.goto('/app/library', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.gov-tab-dock--3 .gov-tab-btn')).toHaveCount(3, { timeout: 15000 });
  });

  test('/gis-map renders 2D ward boundaries and 3D Terrain with Ward 2-3 National Park boundary toggle', async ({
    page,
  }) => {
    await page.goto('/gis-map', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.leaflet-container')).toBeVisible({ timeout: 15000 });

    const btn3d = page.getByRole('button', { name: /३D डिजिटल ट्विन भू-धरातल/ });
    await expect(btn3d).toBeVisible({ timeout: 10000 });
    await btn3d.click();

    await expect(page.locator('canvas')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /सिमाना \(निकुञ्ज वडा २–३ सहित\)/ })).toBeVisible();
  });
});
