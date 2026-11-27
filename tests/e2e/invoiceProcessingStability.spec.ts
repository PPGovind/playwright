import {
  test,
  expect,
  AllureReporter,
  Severity,
} from '../../src/fixtures/fixtures.js';
import * as allure from 'allure-js-commons';
import { InvoiceStabilityPage } from '../../src/pages/saucedemo/InvoiceStabilityPage.js';
import { LoginPage } from '../../src/pages/saucedemo/LoginPage.js';
import { OutwardEWayBills } from '../../src/pages/saucedemo/OutwardEWayBills.js';
import { VALID_USER } from '../../src/data/users.js';
import { EWB_DATA } from '../../src/data/ewbData.js';
import { env } from '../../src/config/env.js';

test.describe(
  'Invoice Processing Stability Suite - Zero Reload & Zero Blinking',
  { tag: '@stability' },
  () => {
    test.beforeEach(async ({ page }) => {
      test.setTimeout(120_000);
      await AllureReporter.setMetadata({
        parentSuite: 'End-to-End Stability',
        epic: 'Taxilla ERP Invoice Processing',
        feature: 'Page Lifecycle Stability & Infinite Loading Prevention',
        owner: 'Quality Engineering',
        severity: Severity.CRITICAL,
      });

      // Authenticate if session is not active
      const login = new LoginPage(page);
      await login.goto();
      const isLoginNeeded = await page
        .locator('input#userId')
        .isVisible({ timeout: 4000 })
        .catch(() => false);

      if (isLoginNeeded) {
        await login.login(VALID_USER.username, VALID_USER.password);
        await login.completeTwoFactorAuthentication(
          env.securityAnswer1 ?? 'test',
          env.securityAnswer2 ?? 'test',
        );
      }
    });

    test(
      'TC-STAB-01: Issue 1 - Invoice Search and View executes without page blinking or continuous reload and Assets search and view execute without blinking or automatic reload.',
      { tag: ['@smoke', '@stability', '@regression'] },
      async ({ page }) => {
        // Dynamic timeout allowing 1-minute stability soak duration + navigation buffer
        const observationTimeMs =
          Number(process.env.STABILITY_OBSERVATION_TIME_MS) || 1 * 60 * 1000; // 1 min (60,000ms)
        test.setTimeout(Math.max(180_000, observationTimeMs + 60_000));

        await AllureReporter.setMetadata({
          story:
            'Issue 1: Continuous Page Blinking While Viewing/Search Invoices and Assets',
          severity: Severity.BLOCKER,
          description:
            'Verifies that invoice and asset search and view operations execute stably without high-frequency (300-400ms) micro-blinking, table header loaders, or unexpected automatic page reloads over a 1-minute observation window.',
        });
        const stability = new InvoiceStabilityPage(page);
        const ewb = new OutwardEWayBills(page);

        await test.step('1. Navigate to Organization, Tenant, and Invoices workspace', async () => {
          await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
          await ewb.openAppWithProcessNow(
            EWB_DATA.appName,
            EWB_DATA.appCategory,
          );
        });

        await test.step('2. Initialize Real-Time Page Stability Watchdog', async () => {
          stability.startStabilityMonitoring();
          await stability.waitForLoader();
          stability.resetStabilityBaseline();
        });

        await test.step('3. Search and View invoice with real-time stability evaluation', async () => {
          const testInvoiceQuery = 'InvUOapWGO8Kx';
          await stability.searchAndViewInvoice(testInvoiceQuery);
        });

        await test.step('4. Search and View assets with real-time stability evaluation', async () => {
          const testAssetQuery = 'InvxMbxqRW75R';
          await stability.searchAndViewAssets(testAssetQuery);
        });

        await test.step('5. Wait 1 min and check micro-blinking occurs every 300-400ms; verify not loading', async () => {
          // Micro-blinking occurs every 300–400ms with infinite loading dots above table headers.
          // Sample every 350ms across the observation window: if it is not loading, scenario is passed.
          const stabilityResult =
            await stability.monitorMicroBlinkingAndTableLoader({
              durationMs: observationTimeMs,
              sampleIntervalMs: 350,
            });

          // Assert Pass / Fail contract matching exact requirements:
          expect(
            !stabilityResult.isLoading &&
              !stabilityResult.hasMicroBlinking &&
              !stabilityResult.hasAutoReload,
            `failed:  search and view execute with blinking or automatic reload. Test case is failed.\n\n` +
              `${stabilityResult.diagnostics}\n` +
              `- Full Page Reloads: ${stabilityResult.reloadCount}\n` +
              `- Reload Events:\n  ${stability.getReloadLog().join('\n  ')}`,
          ).toBe(true);

          // On successful assertion, print and record passing confirmation card
          const passMessage =
            'passed: Invoice Processing Stability  - Zero Reload & Zero Blinking. Test case is passed.';
          console.log(passMessage);
          await allure.description(passMessage);

          await AllureReporter.attachPassCard(
            'TC-STAB-01 Stability Verification Summary',
            [
              {
                label: 'Test Case',
                value: 'TC-STAB-01: Search & View Stability',
              },
              {
                label: 'Target Server',
                value: `${env.serverName} (${env.baseUrl})`,
              },
              {
                label: 'Soak Duration',
                value: `${Math.round(observationTimeMs / 1000)}s (${stabilityResult.totalSamples} samples @ 350ms)`,
              },
              {
                label: 'Full Page Reloads',
                value: stabilityResult.reloadCount,
              },
              {
                label: 'Blinking Oscillations',
                value: stabilityResult.blinkingOscillations,
              },
              {
                label: 'Infinite Spinner Detected',
                value: `${stabilityResult.isLoading}`,
              },
              {
                label: 'Verdict',
                value:
                  'passed: Invoice Processing Stability - Zero Reload & Zero Blinking',
              },
            ],
            passMessage,
          );
        });
      },
    );

    test(
      'TC-STAB-02: Issue 2 - Invoice Processing completes without infinite loading or auto-refresh',
      { tag: ['@stability', '@regression'] },
      async ({ page }) => {
        const observationTimeMs =
          Number(process.env.STABILITY_OBSERVATION_TIME_MS) || 1 * 60 * 1000; // 1 min (60,000ms)
        test.setTimeout(Math.max(180_000, observationTimeMs + 120_000));

        await AllureReporter.setMetadata({
          story: 'Issue 2: Infinite Loading During Invoice Processing',
          severity: Severity.BLOCKER,
          description:
            'Verifies that triggering invoice processing executes cleanly, loaders dismiss within allowed SLA, and no unexpected reloads or micro-blinking occurs over a 1-minute observation duration.',
        });
        const stability = new InvoiceStabilityPage(page);
        const ewb = new OutwardEWayBills(page);

        await test.step('1. Navigate to Organization and Invoice Processing screen', async () => {
          await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
          await ewb.openAppWithProcessNow(
            EWB_DATA.appName,
            EWB_DATA.appCategory,
          );
        });

        await test.step('2. Start Stability Watchdog and select invoice record', async () => {
          stability.startStabilityMonitoring();
          await stability.waitForLoader();
          stability.resetStabilityBaseline();
          if (
            await stability.firstRecordRow
              .isVisible({ timeout: 4000 })
              .catch(() => false)
          ) {
            await stability.firstRecordRow
              .click({ force: true })
              .catch(() => {});
            await stability.waitForLoader();
          }
        });

        await test.step('3. Trigger invoice processing and verify loader dismisses cleanly', async () => {
          const processed =
            await stability.processInvoiceAndVerifyCompletion(25_000);
          expect(processed).toBe(true);
        });

        await test.step('4. Assert zero automatic page reloads occurred during processing', async () => {
          await stability.assertPageRemainsStable({
            maxAllowedNavigations: 0,
            requestThreshold: 25,
          });
        });

        await test.step('5. Wait 1 min and check micro-blinking occurs every 300-400ms; verify not loading', async () => {
          const stabilityResult =
            await stability.monitorMicroBlinkingAndTableLoader({
              durationMs: observationTimeMs,
              sampleIntervalMs: 350,
            });

          expect(
            !stabilityResult.isLoading &&
              !stabilityResult.hasMicroBlinking &&
              !stabilityResult.hasAutoReload,
            `failed:  invoice processing executed with blinking or automatic reload. Test case is failed.\n\n` +
              `${stabilityResult.diagnostics}\n` +
              `- Full Page Reloads: ${stabilityResult.reloadCount}\n` +
              `- Reload Events:\n  ${stability.getReloadLog().join('\n  ')}`,
          ).toBe(true);

          const passMessage =
            'passed: Invoice Processing Stability  - Zero Reload & Zero Blinking. Test case is passed.';
          console.log(passMessage);
          await allure.description(passMessage);

          await AllureReporter.attachPassCard(
            'TC-STAB-02 Processing Stability Summary',
            [
              {
                label: 'Test Case',
                value: 'TC-STAB-02: Invoice Processing Stability',
              },
              {
                label: 'Target Server',
                value: `${env.serverName} (${env.baseUrl})`,
              },
              {
                label: 'Soak Duration',
                value: `${Math.round(observationTimeMs / 1000)}s (${stabilityResult.totalSamples} samples @ 350ms)`,
              },
              {
                label: 'Full Page Reloads',
                value: stabilityResult.reloadCount,
              },
              {
                label: 'Blinking Oscillations',
                value: stabilityResult.blinkingOscillations,
              },
              { label: 'Processing Loader Status', value: 'Cleanly Dismissed' },
              {
                label: 'Verdict',
                value:
                  'passed: Invoice Processing Stability - Zero Reload & Zero Blinking',
              },
            ],
            passMessage,
          );
        });
      },
    );

    test(
      'TC-STAB-03: Issue 3 - Clearing Error Invoices (Work Actions -> Validate & Action -> Get Status) executes without endless reload loop',
      { tag: ['@stability', '@regression'] },
      async ({ page }) => {
        await AllureReporter.setMetadata({
          story: 'Issue 3: Continuous Reloading While Clearing Error Invoices',
          severity: Severity.CRITICAL,
          description:
            'Verifies that executing clearing actions (Work Actions -> Validate, Action -> Get Status) on error invoices completes without triggering an endless page reload loop or runaway retry storms.',
        });
        const stability = new InvoiceStabilityPage(page);
        const ewb = new OutwardEWayBills(page);

        await test.step('1. Navigate to Invoice Workspace', async () => {
          await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
          await ewb.openAppWithProcessNow(
            EWB_DATA.appName,
            EWB_DATA.appCategory,
          );
        });

        await test.step('2. Initialize Stability Watchdog', async () => {
          stability.startStabilityMonitoring();
          await stability.waitForLoader();
          stability.resetStabilityBaseline();
        });

        await test.step('3. Execute Work Actions -> Validate and Action -> Get Status workflow', async () => {
          const workflowSuccess = await stability.clearErrorInvoiceWorkflow();
          expect(workflowSuccess).toBe(true);
        });

        await test.step('4. Assert page remains stable: zero runaway reloads and zero endless retry storms', async () => {
          await stability.assertPageRemainsStable({
            maxAllowedNavigations: 0,
            requestThreshold: 20,
          });

          const passMessage =
            'passed: Clearing Error Invoices executed without endless reload loop.';
          console.log(passMessage);
          await allure.description(passMessage);

          await AllureReporter.attachPassCard(
            'TC-STAB-03 Error Clearing Stability Summary',
            [
              {
                label: 'Test Case',
                value: 'TC-STAB-03: Clearing Error Invoices',
              },
              {
                label: 'Target Server',
                value: `${env.serverName} (${env.baseUrl})`,
              },
              {
                label: 'Work Actions / Validate',
                value: 'Completed without page loop',
              },
              {
                label: 'Full Page Reloads',
                value: stability.getFullPageReloadCount(),
              },
              {
                label: 'Runaway Polling Loops',
                value: '0 endpoints exceeded threshold',
              },
              {
                label: 'Verdict',
                value: 'passed: Zero Reload Loop & Zero Endless Retries',
              },
            ],
            passMessage,
          );
        });
      },
    );
  },
);
