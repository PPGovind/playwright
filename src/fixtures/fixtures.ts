import { test as base } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { OutwardEWayBills } from '../pages/saucedemo/OutwardEWayBills.js';
import { InvoiceStabilityPage } from '../pages/saucedemo/InvoiceStabilityPage.js';
import { AllureReporter } from '../utils/allureReporter.js';
import { env } from '../config/env.js';

/**
 * Custom fixtures expose ready-to-use building blocks to the tests,
 * so specs stay declarative and free of setup boilerplate.
 */
type Fixtures = {
  outwardEWayBillsPage: OutwardEWayBills;
  invoiceStabilityPage: InvoiceStabilityPage;
  allureReporter: typeof AllureReporter;
  /**
   * A pre-configured axe-core builder scoped to WCAG 2.0/2.1 A & AA.
   * One shared factory keeps accessibility config in a single place.
   */
  makeAxeBuilder: () => AxeBuilder;
};

export const test = base.extend<Fixtures>({
  page: async ({ page }, use, testInfo) => {
    // Automatically normalize ui-config defaultLanguage to target language (e.g. for sa.qa)
    await page.route('**/ui-config', async (route) => {
      try {
        const response = await route.fetch();
        const json = await response.json();
        const targetLang = env.appLanguage || 'en';
        if (json.defaultLanguage && json.defaultLanguage !== targetLang) {
          json.defaultLanguage = targetLang;
        }
        await route.fulfill({ response, json });
      } catch {
        await route.continue().catch(() => {});
      }
    });

    // Dynamically maximize browser viewport to match the host screen dimensions
    const currentViewport = page.viewportSize();
    if (
      currentViewport !== null &&
      (currentViewport.width < 1920 || currentViewport.height < 1080)
    ) {
      try {
        const screen = await page
          .evaluate(() => ({
            width: window.screen.availWidth || window.screen.width || 1920,
            height: window.screen.availHeight || window.screen.height || 1080,
          }))
          .catch(() => ({ width: 1920, height: 1080 }));

        if (screen && screen.width > 0 && screen.height > 0) {
          await page.setViewportSize(screen).catch(() => {});
        }
      } catch {
        // Fallback default
        await page
          .setViewportSize({ width: 1920, height: 1080 })
          .catch(() => {});
      }
    }

    await use(page);

    // Dynamic Failure Diagnostics Hook:
    // If the test failed, automatically attach user-understandable failure diagnostics and screenshot
    if (testInfo.status !== testInfo.expectedStatus) {
      const errorMsg =
        testInfo.error?.message || 'Test assertion or lifecycle failure';
      await AllureReporter.attachFailureCard(testInfo.title, errorMsg, {
        url: page.url(),
        durationMs: testInfo.duration,
        retry: testInfo.retry,
      });

      await AllureReporter.attachScreenshot(
        page,
        'Failure Screenshot - Active Viewport',
      );
    }
  },

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  allureReporter: async ({ page: _page }, use) => {
    await use(AllureReporter);
  },

  outwardEWayBillsPage: async ({ page }, use) => {
    const ewb = new OutwardEWayBills(page);
    await use(ewb);
  },

  invoiceStabilityPage: async ({ page }, use) => {
    const stability = new InvoiceStabilityPage(page);
    await use(stability);
  },

  makeAxeBuilder: async ({ page }, use) => {
    const make = () =>
      new AxeBuilder({ page }).withTags([
        'wcag2a',
        'wcag2aa',
        'wcag21a',
        'wcag21aa',
      ]);
    await use(make);
  },
});

export { expect } from '@playwright/test';
export { AllureReporter } from '../utils/allureReporter.js';
export { Severity } from 'allure-js-commons';
