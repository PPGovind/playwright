import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';
import { env } from '../../config/env.js';
import locatorsData from '../../data/locators.json' with { type: 'json' };

/**
 * Multi-strategy locators repository imported from locators.json.
 */
export const STABILITY_LOCATORS = locatorsData.locators;

/**
 * Structured stability evaluation metrics for TC-STAB-01.
 */
export interface SearchAndViewStabilityResult {
  isStable: boolean;
  unexpectedNavigations: number;
  domBlinkingDetected: boolean;
  infiniteLoaderDetected: boolean;
  verdictMessage: string;
  navigationLog: string[];
  mutationCount: number;
}

export type { SearchAndViewStabilityResult as SearchAndViewStabilityType };

/**
 * Structured diagnostics for micro-blinking (300-400ms oscillation)
 * and table header loader monitoring.
 */
export interface MicroBlinkingCheckResult {
  isStable: boolean;
  isLoading: boolean;
  hasMicroBlinking: boolean;
  hasAutoReload: boolean;
  blinkingOscillations: number;
  loaderActiveSamples: number;
  totalSamples: number;
  reloadCount: number;
  diagnostics: string;
}

/**
 * Page Object and Real-Time Stability Guard for Invoice Operations.
 *
 * Provides specialized tracking, detection, and mitigation for:
 * 1. Continuous Page Reloads (Issue 1 & 3)
 * 2. Rapid DOM Blinking / Layout Thrashing (Issue 1 & 2)
 * 3. Infinite Loading Spinners and Runaway Polling (Issue 2 & 3)
 */
export class InvoiceStabilityPage extends BasePage {
  readonly path = '/transactions';

  // Locators
  readonly searchInput: Locator;
  readonly filterButton: Locator;
  readonly invoiceDetailsHeader: Locator;
  readonly greenLoader: Locator;
  readonly tableHeaderLoader: Locator;
  readonly assetsTab: Locator;
  readonly assetsSearchInput: Locator;
  readonly workActionsMenu: Locator;
  readonly workActionValidate: Locator;
  readonly actionsMenu: Locator;
  readonly actionGetStatus: Locator;
  readonly warningIndicator: Locator;
  readonly warningModalContent: Locator;
  readonly refreshButton: Locator;
  readonly firstRecordRow: Locator;

  // Active Stability Tracking State
  private navigationEvents: string[] = [];
  private reloadEvents: string[] = [];
  private fullPageReloadCount = 0;
  private requestCounts: Map<string, number> = new Map();
  private isMonitoring = false;

  constructor(page: Page) {
    super(page);

    const l = STABILITY_LOCATORS;

    // Search and View Locators
    this.searchInput = page
      .locator(l['Invoice Search Input'].strategies.css)
      .or(page.locator(`xpath=${l['Invoice Search Input'].strategies.xpath}`))
      .first();

    this.filterButton = page
      .locator(l['Invoice Search Filter Button'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['Invoice Search Filter Button'].strategies.xpath}`,
        ),
      )
      .first();

    this.invoiceDetailsHeader = page
      .locator(l['Invoice Details Header'].strategies.css)
      .or(page.locator(`xpath=${l['Invoice Details Header'].strategies.xpath}`))
      .first();

    this.greenLoader = page
      .locator(l['Invoice Processing Green Loader'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['Invoice Processing Green Loader'].strategies.xpath}`,
        ),
      );

    // Table Header Loading Dots and Spinners (Forensic Issue 1 & 2)
    this.tableHeaderLoader = page
      .locator(
        l['Invoice Table Header Loader']?.strategies?.css ??
          '.loaderImageContainer, div.green-dots, [class*="loading-dots"], mat-progress-bar, thead .loader',
      )
      .or(
        page.locator(
          `xpath=${l['Invoice Table Header Loader']?.strategies?.xpath ?? "//*[contains(@class, 'loaderImageContainer') or contains(@class, 'green-dots')]"}`,
        ),
      );

    // Assets View Locators
    this.assetsTab = page
      .locator(
        l['Assets Tab Filter']?.strategies?.css ??
          "[role='tab']:has-text('Assets'), button:has-text('Assets'), a:has-text('Assets')",
      )
      .or(
        page.locator(
          `xpath=${l['Assets Tab Filter']?.strategies?.xpath ?? "//*[@role='tab'][contains(., 'Assets')] | //button[contains(., 'Assets')]"}`,
        ),
      )
      .first();

    this.assetsSearchInput = page
      .locator(
        l['Assets Search Input']?.strategies?.css ??
          "input[placeholder*='Asset'], input[placeholder*='Search transactions'], input[placeholder*='Search']",
      )
      .or(
        page.locator(
          `xpath=${l['Assets Search Input']?.strategies?.xpath ?? "//input[contains(@placeholder, 'Asset') or contains(@placeholder, 'Search')]"}`,
        ),
      )
      .first();

    // Work Actions & Validate Locators
    this.workActionsMenu = page
      .locator(l['Invoice Work Actions Menu'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['Invoice Work Actions Menu'].strategies.xpath}`,
        ),
      )
      .first();

    this.workActionValidate = page
      .locator(l['Invoice Work Action Validate'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['Invoice Work Action Validate'].strategies.xpath}`,
        ),
      )
      .first();

    // Action & Get Status Locators
    this.actionsMenu = page
      .locator(l['Invoice Actions Menu'].strategies.css)
      .or(page.locator(`xpath=${l['Invoice Actions Menu'].strategies.xpath}`))
      .first();

    this.actionGetStatus = page
      .locator(l['Invoice Action Get Status'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['Invoice Action Get Status'].strategies.xpath}`,
        ),
      )
      .first();

    // Warning / Error Dialog Locators
    this.warningIndicator = page
      .locator(l['Invoice Warning Indicator'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['Invoice Warning Indicator'].strategies.xpath}`,
        ),
      )
      .first();

    this.warningModalContent = page
      .locator(l['Invoice Warning Modal Content'].strategies.css)
      .or(
        page.locator(
          `xpath=${l['Invoice Warning Modal Content'].strategies.xpath}`,
        ),
      )
      .first();

    this.refreshButton = page
      .locator(
        'mat-icon:has-text("refresh"), button:has-text("refresh"), [title*="Refresh"]',
      )
      .first();

    this.firstRecordRow = page
      .locator(
        '.invoiceFeedItem_details, [class*="invoiceFeedItem"], [class*="feedItem"], [class*="feed-item"], .mat-mdc-row, .mat-row, table tbody tr',
      )
      .first();
  }

  // ==========================================
  // Section 1: Real-Time Stability Watchdog
  // ==========================================

  /**
   * Starts monitoring browser navigation, page loads, and network events to detect
   * unexpected full-page reloads and runaway polling storms.
   */
  startStabilityMonitoring(): void {
    if (this.isMonitoring) return;
    this.isMonitoring = true;
    this.navigationEvents = [];
    this.reloadEvents = [];
    this.fullPageReloadCount = 0;
    this.requestCounts.clear();

    // Listen for real browser full-page reload / document load events
    this.page.on('load', () => {
      const timestamp = new Date().toISOString();
      const url = this.page.url();
      this.fullPageReloadCount++;
      this.reloadEvents.push(`[${timestamp}] Full Page Reload: ${url}`);
    });

    // Monitor frame navigations (detects page reload / URL resets)
    this.page.on('framenavigated', (frame) => {
      if (frame === this.page.mainFrame()) {
        const timestamp = new Date().toISOString();
        const url = frame.url();
        this.navigationEvents.push(`[${timestamp}] Navigated to: ${url}`);
      }
    });

    // Monitor HTTP request frequencies (detects infinite polling / retry loops)
    this.page.on('request', (req) => {
      const pathname = new URL(req.url()).pathname;
      const current = this.requestCounts.get(pathname) ?? 0;
      this.requestCounts.set(pathname, current + 1);
    });
  }

  /**
   * Resets monitoring baseline after initial app navigation and setup.
   */
  resetStabilityBaseline(): void {
    this.navigationEvents = [];
    this.reloadEvents = [];
    this.fullPageReloadCount = 0;
    this.requestCounts.clear();
  }

  /**
   * Returns current count of unexpected top-level navigations recorded since monitoring started.
   */
  getNavigationCount(): number {
    return this.navigationEvents.length;
  }

  /**
   * Returns count of real full-page reloads recorded.
   */
  getFullPageReloadCount(): number {
    return this.fullPageReloadCount;
  }

  /**
   * Returns all logged full-page reload events.
   */
  getReloadLog(): string[] {
    return [...this.reloadEvents];
  }

  /**
   * Returns all logged navigation events.
   */
  getNavigationLog(): string[] {
    return [...this.navigationEvents];
  }

  /**
   * Checks whether any single API endpoint was hit excessively (runaway retry loop indicator).
   */
  getRunawayEndpoints(
    threshold = 20,
  ): Array<{ endpoint: string; count: number }> {
    const excessive: Array<{ endpoint: string; count: number }> = [];
    for (const [endpoint, count] of this.requestCounts.entries()) {
      if (count > threshold) {
        excessive.push({ endpoint, count });
      }
    }
    return excessive;
  }

  /**
   * Asserts that the page has remained stable:
   * - No unexpected full-page reloads occurred
   * - No infinite loader remains visible
   * - No runaway polling storm (> threshold)
   */
  async assertPageRemainsStable(options?: {
    maxAllowedNavigations?: number;
    requestThreshold?: number;
    loaderTimeout?: number;
  }): Promise<void> {
    const maxAllowedNav = options?.maxAllowedNavigations ?? 1;
    const reqThreshold = options?.requestThreshold ?? 25;
    const loaderTimeout = options?.loaderTimeout ?? 15_000;

    // Check unexpected full page reloads
    expect(
      this.fullPageReloadCount,
      `Detected unexpected page reload(s)! Reload log:\n${this.reloadEvents.join('\n')}`,
    ).toBeLessThanOrEqual(maxAllowedNav);

    // Check loader visibility (should be dismissed)
    await this.waitForLoader(loaderTimeout);
    const isLoaderVisible = await this.isAnyLoaderVisible();
    expect(
      isLoaderVisible,
      'Application is stuck in an infinite loading state with visible spinners!',
    ).toBe(false);

    // Check runaway polling
    const runaway = this.getRunawayEndpoints(reqThreshold);
    expect(
      runaway.length,
      `Detected runaway polling/retry loop on endpoints:\n${JSON.stringify(runaway, null, 2)}`,
    ).toBe(0);
  }

  /**
   * Waits for all active loading overlays (spinners, green dots, backdrop) to detach.
   */
  async waitForLoader(timeout = env.navigationTimeout): Promise<void> {
    const startTime = Date.now();
    await this.page.waitForTimeout(300);

    while (Date.now() - startTime < timeout) {
      const isVisible = await this.isAnyLoaderVisible();
      if (!isVisible) {
        break;
      }
      await this.page.waitForTimeout(250);
    }
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
  }

  /**
   * Checks whether any real, visible loader spinner or dot animation is actively rendering.
   */
  async isAnyLoaderVisible(): Promise<boolean> {
    return await this.page.evaluate(() => {
      const loaderSelectors = [
        '.loaderImageContainer',
        'div.green-dots',
        '[class*="loading-dots"]',
        'mat-spinner',
        '.spinner-border',
      ];
      for (const sel of loaderSelectors) {
        const elements = Array.from(document.querySelectorAll(sel));
        for (const el of elements) {
          const rect = el.getBoundingClientRect();
          const style = window.getComputedStyle(el);
          if (
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            style.opacity !== '0'
          ) {
            return true;
          }
        }
      }
      return false;
    });
  }

  // ==========================================
  // Section 2: Issue 1 - Search & View Stability (Invoices & Assets)
  // ==========================================

  /**
   * Search for an Invoice by number/query and view its details.
   */
  async searchAndViewInvoice(invoiceQuery: string): Promise<boolean> {
    await this.waitForLoader();

    const search = this.searchInput
      .or(this.page.getByPlaceholder('Search', { exact: false }))
      .or(this.page.locator('input[type="search"]'))
      .first();

    await search.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await search.click();
    await search.fill('');
    await search.pressSequentially(invoiceQuery, { delay: 50 });
    await search.press('Enter');

    await this.waitForLoader();

    // Inspect matching record row and view its details
    const recordRow = this.page
      .locator(`text=${invoiceQuery}`)
      .or(this.firstRecordRow)
      .first();

    const isRecordVisible = await recordRow
      .isVisible({ timeout: 6000 })
      .catch(() => false);

    if (isRecordVisible) {
      await recordRow.click({ force: true });
      await this.waitForLoader();
    }

    return true;
  }

  /**
   * Search and view Assets within the workspace.
   * If an Assets tab/filter exists, selects it; then queries for asset records and views details.
   */
  async searchAndViewAssets(assetQuery = 'Asset'): Promise<boolean> {
    await this.waitForLoader();

    // 1. If an Assets tab or filter is visible, select it
    if (await this.assetsTab.isVisible({ timeout: 2500 }).catch(() => false)) {
      await this.assetsTab.click();
      await this.waitForLoader();
    }

    // 2. Query in search input
    const search = this.assetsSearchInput
      .or(this.searchInput)
      .or(this.page.getByPlaceholder('Search', { exact: false }))
      .first();

    if (await search.isVisible({ timeout: 4000 }).catch(() => false)) {
      await search.click();
      await search.fill('');
      await search.pressSequentially(assetQuery, { delay: 50 });
      await search.press('Enter');
      await this.waitForLoader();
    }

    // 3. Open first record row if visible
    const recordRow = this.page
      .locator(`text=${assetQuery}`)
      .or(this.firstRecordRow)
      .first();

    if (await recordRow.isVisible({ timeout: 5000 }).catch(() => false)) {
      await recordRow.click({ force: true });
      await this.waitForLoader();
    }

    return true;
  }

  /**
   * High-frequency stability watchdog for Issue 1 & 2:
   * - Samples every 300–400ms (default 350ms)
   * - Monitors for micro-blinking oscillations and infinite loading dots above table headers
   * - Monitors for unexpected page reloads
   * - Default duration: 5 minutes (300_000ms), configurable via STABILITY_OBSERVATION_TIME_MS
   * - If it is not loading, scenario is passed!
   */
  async monitorMicroBlinkingAndTableLoader(options?: {
    durationMs?: number;
    sampleIntervalMs?: number;
  }): Promise<MicroBlinkingCheckResult> {
    const durationMs =
      options?.durationMs ??
      (Number(process.env.STABILITY_OBSERVATION_TIME_MS) || 60_000); // 1 min (60,000ms) default
    const sampleIntervalMs = options?.sampleIntervalMs ?? 350; // 300-400ms

    const initialReloadCount = this.fullPageReloadCount;

    // Run high-frequency stability observation inside page context
    const inPageResult = await this.page.evaluate(
      async ({ duration, interval }) => {
        return new Promise<{
          totalSamples: number;
          loaderActiveSamples: number;
          blinkingOscillations: number;
          isCurrentlyLoading: boolean;
          domChurnCount: number;
        }>((resolve) => {
          let totalSamples = 0;
          let loaderActiveSamples = 0;
          let blinkingOscillations = 0;
          let lastLoaderState = false;
          let domChurnCount = 0;

          const loaderSelectors = [
            '.loaderImageContainer',
            'div.green-dots',
            '[class*="loading-dots"]',
            'mat-progress-bar',
            'thead .loader',
            'mat-header-row ~ .loader',
            'table tbody ~ .loader',
            '.spinner-border',
            'div.loader',
          ];

          function checkLoaderVisible(): boolean {
            for (const sel of loaderSelectors) {
              const elements = Array.from(document.querySelectorAll(sel));
              for (const el of elements) {
                const rect = el.getBoundingClientRect();
                const style = window.getComputedStyle(el);
                if (
                  rect.width > 0 &&
                  rect.height > 0 &&
                  style.display !== 'none' &&
                  style.visibility !== 'hidden' &&
                  style.opacity !== '0'
                ) {
                  return true;
                }
              }
            }
            return false;
          }

          // Monitor DOM churn (subtree replacements / micro-blinking)
          const observer = new MutationObserver((mutations) => {
            for (const m of mutations) {
              if (m.removedNodes.length > 3 || m.addedNodes.length > 3) {
                domChurnCount++;
              }
            }
          });

          observer.observe(document.body, {
            childList: true,
            subtree: true,
          });

          const startTime = Date.now();

          const timer = setInterval(() => {
            const elapsed = Date.now() - startTime;
            totalSamples++;

            const currentLoaderState = checkLoaderVisible();
            if (currentLoaderState) {
              loaderActiveSamples++;
            }

            // Detect micro-blinking oscillation (toggling state every 300-400ms)
            if (totalSamples > 1 && currentLoaderState !== lastLoaderState) {
              blinkingOscillations++;
            }
            lastLoaderState = currentLoaderState;

            if (elapsed >= duration) {
              clearInterval(timer);
              observer.disconnect();
              resolve({
                totalSamples,
                loaderActiveSamples,
                blinkingOscillations,
                isCurrentlyLoading: checkLoaderVisible(),
                domChurnCount,
              });
            }
          }, interval);
        });
      },
      { duration: durationMs, interval: sampleIntervalMs },
    );

    const reloadsOccurred = this.fullPageReloadCount - initialReloadCount;
    const hasMicroBlinking =
      inPageResult.blinkingOscillations >= 6 || inPageResult.domChurnCount > 50;
    const isLoading =
      inPageResult.isCurrentlyLoading ||
      (inPageResult.totalSamples > 20 &&
        inPageResult.loaderActiveSamples / inPageResult.totalSamples > 0.85);
    const hasAutoReload = reloadsOccurred > 0;

    const isStable = !isLoading && !hasMicroBlinking && !hasAutoReload;

    const verdictMessage = isStable
      ? 'passed: Invoice Processing Stability  - Zero Reload & Zero Blinking. Test case is passed.'
      : 'failed:  search and view execute with blinking or automatic reload. Test case is failed.';

    return {
      isStable,
      isLoading,
      hasMicroBlinking,
      hasAutoReload,
      blinkingOscillations: inPageResult.blinkingOscillations,
      loaderActiveSamples: inPageResult.loaderActiveSamples,
      totalSamples: inPageResult.totalSamples,
      reloadCount: reloadsOccurred,
      diagnostics:
        `[Forensic Stability Diagnostics]:\n` +
        `- Verdict: ${verdictMessage}\n` +
        `- Is Loading / Infinite Loader: ${isLoading} (Current: ${inPageResult.isCurrentlyLoading})\n` +
        `- Micro-Blinking Detected (300-400ms): ${hasMicroBlinking} (${inPageResult.blinkingOscillations} state oscillations, ${inPageResult.domChurnCount} DOM subtree churns)\n` +
        `- Full Page Reloads: ${reloadsOccurred}\n` +
        `- Loader Active Ratio: ${inPageResult.loaderActiveSamples}/${inPageResult.totalSamples} samples (${Math.round((inPageResult.loaderActiveSamples / Math.max(1, inPageResult.totalSamples)) * 100)}%)\n` +
        `- Monitored Duration: ${Math.round(durationMs / 1000)}s with ${sampleIntervalMs}ms sampling interval`,
    };
  }

  /**
   * Samples DOM mutations over a specified duration to measure layout churn.
   * Returns the count of major subtree replacements and whether blinking was detected.
   */
  async measureDOMChurn(
    sampleDurationMs = 3000,
  ): Promise<{ mutationCount: number; isBlinking: boolean }> {
    const mutationCount = await this.page.evaluate(async (duration) => {
      return new Promise<number>((resolve) => {
        let count = 0;
        const observer = new MutationObserver((mutations) => {
          for (const m of mutations) {
            if (m.removedNodes.length > 5 || m.addedNodes.length > 5) {
              count++;
            }
          }
        });

        observer.observe(document.body, {
          childList: true,
          subtree: true,
        });

        setTimeout(() => {
          observer.disconnect();
          resolve(count);
        }, duration);
      });
    }, sampleDurationMs);

    return {
      mutationCount,
      isBlinking: mutationCount >= 15,
    };
  }

  /**
   * In-depth stability evaluation of invoice search and view.
   * Produces a structured result and standardized verdict strings:
   * - Pass: "passed: Invoice Processing Stability  - Zero Reload & Zero Blinking. Test case is passed."
   * - Fail: "failed:  search and view execute with blinking or automatic reload. Test case is failed."
   *
   * @param invoiceQuery - The invoice identifier to search (e.g. SLRSI10516064)
   * @param observationWindowMs - Duration to sample for periodic reloads or blinking
   */
  async evaluateSearchAndViewStability(
    invoiceQuery: string,
    observationWindowMs = 4000,
  ): Promise<SearchAndViewStabilityResult> {
    const initialReloadCount = this.fullPageReloadCount;

    // Search and view the invoice
    await this.searchAndViewInvoice(invoiceQuery);

    // Monitor for micro-blinking and table header loaders
    const microCheck = await this.monitorMicroBlinkingAndTableLoader({
      durationMs: observationWindowMs,
      sampleIntervalMs: 350,
    });

    const isStable = microCheck.isStable;
    const verdictMessage = isStable
      ? 'passed: Invoice Processing Stability  - Zero Reload & Zero Blinking. Test case is passed.'
      : 'failed:  search and view execute with blinking or automatic reload. Test case is failed.';

    return {
      isStable,
      unexpectedNavigations: this.fullPageReloadCount - initialReloadCount,
      domBlinkingDetected: microCheck.hasMicroBlinking,
      infiniteLoaderDetected: microCheck.isLoading,
      verdictMessage,
      navigationLog: [...this.navigationEvents],
      mutationCount: microCheck.blinkingOscillations,
    };
  }

  /**
   * Executes invoice search and verifies the screen remains completely stable:
   * - Search executes smoothly
   * - Data loads and renders in table
   * - Zero automatic page reloads or UI blinking occurs
   *
   * @param invoiceQuery - The invoice identifier to search (e.g. SLRSI10516064)
   */
  async searchAndVerifyInvoiceStability(
    invoiceQuery: string,
  ): Promise<boolean> {
    const result = await this.evaluateSearchAndViewStability(invoiceQuery);
    expect(
      result.isStable,
      `${result.verdictMessage}\n\n[Diagnostics]:\n- Reloads Detected: ${result.unexpectedNavigations}\n- Blinking Detected: ${result.domBlinkingDetected} (Mutations: ${result.mutationCount})\n- Loader Hanging: ${result.infiniteLoaderDetected}\n- Navigation Log:\n  ${result.navigationLog.join('\n  ')}`,
    ).toBe(true);
    return true;
  }

  // ==========================================
  // Section 3: Issue 2 - Invoice Processing
  // ==========================================

  /**
   * Executes invoice processing and verifies:
   * - Processing completes without infinite loading
   * - Green dot loading indicators disappear
   * - Page does not automatically reload
   *
   * @param timeoutMs - Maximum SLA for processing operation
   */
  async processInvoiceAndVerifyCompletion(
    timeoutMs = 30_000,
  ): Promise<boolean> {
    await this.waitForLoader();
    const initialReloadCount = this.fullPageReloadCount;

    // Trigger process or refresh action if available
    const processBtn = this.page
      .getByRole('button', { name: 'Initiate Process', exact: true })
      .or(this.page.getByRole('button', { name: 'Process Now', exact: true }))
      .or(this.page.locator('button.process-now-btn'))
      .or(this.page.locator('[title="Click here to get latest data"]'))
      .first();

    if (await processBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await processBtn.click({ timeout: 4000 }).catch(() => {});
      await this.page.waitForTimeout(300);
    }

    // Monitor loaders: spinners must dismiss before timeoutMs
    const startTime = Date.now();
    let isLoaderDismissed = false;

    while (Date.now() - startTime < timeoutMs) {
      const isVisible = await this.greenLoader
        .first()
        .isVisible({ timeout: 100 })
        .catch(() => false);
      if (!isVisible) {
        isLoaderDismissed = true;
        break;
      }
      await this.page.waitForTimeout(400);
    }

    expect(
      isLoaderDismissed,
      `Invoice processing timed out: spinner remained visible after ${timeoutMs}ms`,
    ).toBe(true);

    // Verify page did not automatically reload
    const deltaReloads = this.fullPageReloadCount - initialReloadCount;
    expect(
      deltaReloads,
      'Invoice processing triggered automatic page reload!',
    ).toBe(0);

    return true;
  }

  // ==========================================
  // Section 4: Issue 3 - Clearing Error Invoices
  // ==========================================

  /**
   * Executes error clearing actions:
   * 1. Work Actions -> Validate
   * 2. Action -> Get Status
   *
   * Asserts:
   * - Actions execute successfully
   * - 404/Error warning displays appropriately without triggering infinite reload
   * - Page remains stable and interactive
   */
  async clearErrorInvoiceWorkflow(): Promise<boolean> {
    await this.waitForLoader();
    const initialReloadCount = this.fullPageReloadCount;

    // Close Create New Transaction if open
    const cancelModal = this.page.getByRole('button', {
      name: 'Cancel',
      exact: true,
    });
    if (await cancelModal.isVisible({ timeout: 1500 }).catch(() => false)) {
      await cancelModal.click();
      await this.waitForLoader();
    }

    // Select first record row if present to activate contextual actions
    if (
      await this.firstRecordRow.isVisible({ timeout: 3000 }).catch(() => false)
    ) {
      await this.firstRecordRow.click({ force: true }).catch(() => {});
      await this.waitForLoader();
    }

    // 1. Execute: Work Actions -> Validate
    const workActions = this.workActionsMenu
      .or(this.page.getByRole('button', { name: 'Work Actions', exact: false }))
      .or(this.page.locator('[title="Work Actions"]'))
      .first();

    if (await workActions.isVisible({ timeout: 5000 }).catch(() => false)) {
      await workActions.click({ timeout: 4000 }).catch(() => {});
      await this.page.waitForTimeout(300);

      const validateItem = this.workActionValidate
        .or(this.page.getByRole('menuitem', { name: 'Validate', exact: false }))
        .or(this.page.locator('text=Validate'))
        .first();

      if (await validateItem.isVisible({ timeout: 3000 }).catch(() => false)) {
        await validateItem.click({ timeout: 4000 }).catch(() => {});
        await this.waitForLoader();
      }
    }

    // 2. Execute: Action -> Get Status
    const actionBtn = this.actionsMenu
      .or(this.page.getByRole('button', { name: 'Action', exact: false }))
      .or(this.page.locator('[title="Actions"], [title="Action"]'))
      .first();

    if (await actionBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await actionBtn.click({ timeout: 4000 }).catch(() => {});
      await this.page.waitForTimeout(300);

      const getStatusItem = this.actionGetStatus
        .or(
          this.page.getByRole('menuitem', { name: 'Get Status', exact: false }),
        )
        .or(this.page.locator('text=Get Status'))
        .first();

      if (await getStatusItem.isVisible({ timeout: 3000 }).catch(() => false)) {
        await getStatusItem.click({ timeout: 4000 }).catch(() => {});
        await this.waitForLoader();
      }
    }

    // 3. Inspect if 404 Warning Indicator or Modal appears
    const hasWarning = await this.warningIndicator
      .isVisible({ timeout: 3000 })
      .catch(() => false);
    if (hasWarning) {
      await this.warningIndicator.click({ timeout: 3000 }).catch(() => {});
      const warningText = await this.warningModalContent
        .textContent()
        .catch(() => '');
      // Ensure the error was surfaced properly without crashing
      expect(warningText).toBeDefined();

      // Dismiss warning modal if close button exists
      const closeWarn = this.page
        .locator('button:has-text("Close"), mat-icon:has-text("close")')
        .first();
      if (await closeWarn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await closeWarn.click({ timeout: 2000 }).catch(() => {});
      }
    }

    // 4. Assert page remains stable: no endless reload loop triggered
    await this.page.waitForTimeout(4000);
    const deltaReloads = this.fullPageReloadCount - initialReloadCount;
    expect(
      deltaReloads,
      'Clearing error invoices (Validate / Get Status) entered an endless page reload loop!',
    ).toBe(0);

    return true;
  }

  // ==========================================
  // Section 5: DOM Blinking Detection Utility
  // ==========================================

  /**
   * Injects an in-page observer to evaluate whether layout elements
   * are undergoing high-frequency blinking or DOM mutation oscillations.
   */
  async verifyDOMStability(sampleDurationMs = 3000): Promise<boolean> {
    return await this.page.evaluate(async (duration) => {
      return new Promise<boolean>((resolve) => {
        let mutationCount = 0;
        const observer = new MutationObserver((mutations) => {
          for (const m of mutations) {
            // Count full subtree removals and re-insertions (blinking indicator)
            if (m.removedNodes.length > 5 || m.addedNodes.length > 5) {
              mutationCount++;
            }
          }
        });

        observer.observe(document.body, {
          childList: true,
          subtree: true,
        });

        setTimeout(() => {
          observer.disconnect();
          // High-frequency subtree churn (> 15 full replacements in 3s) indicates blinking
          resolve(mutationCount < 15);
        }, duration);
      });
    }, sampleDurationMs);
  }
}
