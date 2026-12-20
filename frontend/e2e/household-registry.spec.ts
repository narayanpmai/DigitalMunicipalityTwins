import { test, expect } from '@playwright/test';

async function stubTenantAndPortalDefaults(
  page: any,
  overrides: {
    mapPointsStatus?: number;
    mapPointsBody?: string;
    onHouseholdsRequest?: () => void;
  } = {},
) {
  await page.route(/\/api\/v1\//, async (route: any) => {
    const url = route.request().url();

    if (url.includes('/demographics/households/map-points')) {
      return route.fulfill({
        status: overrides.mapPointsStatus ?? 200,
        contentType: 'application/json',
        body:
          overrides.mapPointsBody ??
          JSON.stringify([
            {
              id: 'hh-1',
              householdName: 'घरधुरी #W1',
              wardNumber: 1,
              gpsLat: 27.915,
              gpsLon: 85.615,
              riskLevel: 'low',
              verificationStatus: 'approved',
              tole: 'थाङपाल',
            },
            {
              id: 'hh-2',
              householdName: 'घरधुरी #W2',
              wardNumber: 2,
              gpsLat: 27.918,
              gpsLon: 85.619,
              riskLevel: 'high',
              verificationStatus: 'approved',
              tole: 'भोताङ',
            },
          ]),
      });
    }

    if (url.includes('/demographics/households/lg-stats')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalHouseholds: 5914,
          totalPopulation: 24500,
          seniorCitizensCount: 1200,
          disabilityCount: 310,
          socialSecurityCount: 1850,
          atRiskHouseholds: 420,
          standardizedCount: 5914,
          membersPopulatedCount: 5800,
        }),
      });
    }

    if (url.includes('/demographics/households/matrix-summary')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalHouseholds: 5914,
          wardSummary: [
            { wardNo: 1, households: 740, members: 3100, verifiedCount: 740, atRiskCount: 40, sampleToles: 'थाङपाल' },
            { wardNo: 2, households: 680, members: 2800, verifiedCount: 680, atRiskCount: 55, sampleToles: 'भोताङ' },
          ],
        }),
      });
    }

    if (url.includes('/demographics/ward-boundaries') || url.includes('/demographics/municipality-boundary')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ type: 'FeatureCollection', features: [] }),
      });
    }

    if (/\/demographics\/households(\?|$)/.test(url)) {
      overrides.onHouseholdsRequest?.();
      return route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Staff login required' }),
      });
    }

    const body = url.includes('/settings/') || url.includes('/demographics/') ? '{}' : '[]';
    return route.fulfill({ status: 200, contentType: 'application/json', body });
  });
}

test.use({ serviceWorkers: 'block' });

test.describe('Household Matrix Hub & GIS Map States', () => {
  test('public mode renders GIS points, skips wasted 401 fetch, and shows login prompt', async ({ page }) => {
    let householdsFetchCount = 0;
    await stubTenantAndPortalDefaults(page, {
      onHouseholdsRequest: () => {
        householdsFetchCount += 1;
      },
    });

    await page.goto('/citizen-portal?view=households', { waitUntil: 'domcontentloaded' });

    await expect(
      page.getByText('आधिकारिक घरधुरी म्याट्रिक्स लगत तथा GIS नक्साङ्कन'),
    ).toBeVisible();
    await expect(page.getByText('वडा छनोट')).toBeVisible();
    await expect(page.getByRole('tab', { name: /वडा नं/ }).first()).toBeVisible();
    await expect(page.getByText(/२ बिन्दु|2 बिन्दु/)).toBeVisible();
    await expect(page.getByText('व्यक्तिगत घरधुरी तालिका हेर्न कर्मचारी लगइन आवश्यक छ')).toBeVisible();
    await expect(page.getByRole('link', { name: 'कर्मचारी लगइन गर्नुहोस्' })).toBeVisible();
    expect(householdsFetchCount).toBe(0);
  });

  test('shows informative notice when map-points returns empty array', async ({ page }) => {
    await stubTenantAndPortalDefaults(page, {
      mapPointsStatus: 200,
      mapPointsBody: '[]',
    });

    await page.goto('/citizen-portal?view=households', { waitUntil: 'domcontentloaded' });

    await expect(
      page.getByText('हालको छनोटमा GPS निर्देशाङ्क (gps_lat/gps_lon) सहितको प्रमाणित घरधुरी बिन्दु उपलब्ध छैन।'),
    ).toBeVisible({ timeout: 12000 });
  });

  test('shows explicit GIS server error banner when map-points returns 500', async ({ page }) => {
    await stubTenantAndPortalDefaults(page, {
      mapPointsStatus: 500,
      mapPointsBody: JSON.stringify({ detail: 'Database offline' }),
    });

    await page.goto('/citizen-portal?view=households', { waitUntil: 'domcontentloaded' });

    await expect(
      page.getByText('⚠️ GIS नक्सा बिन्दु सर्भरबाट लोड हुन सकेन। ब्याकएन्ड सर्भर वा नेटवर्क जडान जाँच गर्नुहोस्।'),
    ).toBeVisible({ timeout: 12000 });
  });
});
