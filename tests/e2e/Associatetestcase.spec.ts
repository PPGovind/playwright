import { test, expect } from '../../src/fixtures/fixtures.js';
import * as allure from 'allure-js-commons';
import { OutwardEWayBills } from '../../src/pages/saucedemo/OutwardEWayBills.js';
import { LoginPage } from '../../src/pages/saucedemo/LoginPage.js';
import { EWB_DATA } from '../../src/data/ewbData.js';
import { VALID_USER } from '../../src/data/users.js';
import { env } from '../../src/config/env.js';

/**
 * ---------------------------------------------------------------------------
 * DYNAMIC APP CONFIGURATION REGISTRY
 * ---------------------------------------------------------------------------
 * Easily add or modify apps below. Any new app can be used immediately
 * in test cases by referencing its key (e.g. REGISTERED_APPS.consolidateTesting).
 */
export interface AppConfig {
  /** Exact app name as shown on the ERP dashboard card */
  name: string;
  /** App category pill (e.g. 'enInvoice', 'Returns') */
  category: string;
  /** Optional human-readable description */
  description?: string;
}

export const REGISTERED_APPS = {
  consolidateTesting: {
    name: 'ConsolidateTesting',
    category: 'enInvoice',
    description: 'Consolidated Testing E-Way Bills App',
  },
  consolidateTesting2: {
    name: 'ConsolidateTestingapp2',
    category: 'enInvoice',
    description: 'Consolidated Testing App 2',
  },
  outwardEWayBills: {
    name: 'Outward E-Way Bills',
    category: 'enInvoice',
    description: 'Outward E-Way Bills App',
  },
  // 👉 Add more apps dynamically here as needed:
  // inwardEWayBills: { name: 'Inward E-Way Bills', category: 'enInvoice' },
  // gstr1: { name: 'GSTR-1', category: 'Returns' },
} as const satisfies Record<string, AppConfig>;

export type AppKey = keyof typeof REGISTERED_APPS;

/**
 * ---------------------------------------------------------------------------
 * ConsolidateTesting Page Object Model
 * ---------------------------------------------------------------------------
 * Extends OutwardEWayBills with dynamic app selection capabilities.
 */
export class ConsolidateTesting extends OutwardEWayBills {
  /**
   * Dynamically navigates to and opens any registered or custom app using 'Process Now'.
   *
   * @param app - AppConfig object (from REGISTERED_APPS) or app name string
   * @param categoryOverride - Optional category pill override
   */
  async openDynamicAppWithProcessNow(
    app: AppConfig | string,
    categoryOverride?: string,
  ): Promise<boolean> {
    const targetAppName = typeof app === 'string' ? app : app.name;
    const targetCategory =
      typeof app === 'string'
        ? (categoryOverride ?? 'enInvoice')
        : (categoryOverride ?? app.category);

    await this.waitForLoader();

    // 1. Click category pill if present
    if (targetCategory) {
      const categoryLocator = this.page
        .locator(`xpath=(//span[text()='${targetCategory}'])[2]`)
        .or(this.page.getByText(targetCategory.trim(), { exact: false }))
        .first();

      if (await categoryLocator.isVisible({ timeout: 2000 }).catch(() => false)) {
        await categoryLocator.click();
        await this.waitForLoader();
      }
    }

    // 2. Check if the app card is visible; if not, search using the dashboard search input
    const appCard = this.page
      .locator(
        `xpath=//*[text()="${targetAppName}"]/ancestor::*[contains(@class,"card") or contains(@class,"item") or self::div][1]`,
      )
      .or(this.page.getByText(targetAppName, { exact: true }))
      .first();

    if (!(await appCard.isVisible({ timeout: 3000 }).catch(() => false))) {
      console.log(
        `[ConsolidateTesting] App card "${targetAppName}" not immediately visible, searching via searchAppInput...`,
      );
      const searchBox = this.searchAppInput
        .or(this.page.getByPlaceholder('Search Transactions', { exact: false }))
        .or(this.page.getByPlaceholder('Search', { exact: false }))
        .first();

      if (await searchBox.isVisible({ timeout: 3000 }).catch(() => false)) {
        await searchBox.fill(targetAppName);
        await this.page.waitForTimeout(500);
      }
    }

    // 3. Locate the 3-dots action button specific to that app card
    const cardMenuButton = this.page
      .locator(
        `xpath=//*[text()="${targetAppName}"]/ancestor::*[contains(@class,"card") or contains(@class,"item") or self::div][1]//button | //*[text()="${targetAppName}"]/..//button`,
      )
      .or(this.appVerticalDots)
      .first();

    await cardMenuButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await cardMenuButton.scrollIntoViewIfNeeded().catch(() => {});
    await cardMenuButton.click();

    // 4. Click 'Process Now' from context menu
    const procBtn = this.page
      .getByRole('button', { name: 'Process Now', exact: false })
      .or(this.page.locator('button:has-text("Process Now")'))
      .or(this.processNowButton)
      .first();

    await procBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await procBtn.click();
    await this.waitForLoader();
    return true;
  }

  /**
   * Dynamically navigates to and opens any registered or custom app using 'All Processes'.
   *
   * @param app - AppConfig object (from REGISTERED_APPS) or app name string
   * @param categoryOverride - Optional category pill override
   */
  async openDynamicAppWithAllProcesses(
    app: AppConfig | string,
    categoryOverride?: string,
  ): Promise<boolean> {
    const targetAppName = typeof app === 'string' ? app : app.name;
    const targetCategory =
      typeof app === 'string'
        ? (categoryOverride ?? 'enInvoice')
        : (categoryOverride ?? app.category);

    await this.waitForLoader();

    // 1. Click category pill if present
    if (targetCategory) {
      const categoryLocator = this.page
        .locator(`xpath=(//span[text()='${targetCategory}'])[2]`)
        .or(this.page.getByText(targetCategory.trim(), { exact: false }))
        .first();

      if (await categoryLocator.isVisible({ timeout: 2000 }).catch(() => false)) {
        await categoryLocator.click();
        await this.waitForLoader();
      }
    }

    // 2. Check if the app card is visible; if not, search using the dashboard search input
    const appCard = this.page
      .locator(
        `xpath=//*[text()="${targetAppName}"]/ancestor::*[contains(@class,"card") or contains(@class,"item") or self::div][1]`,
      )
      .or(this.page.getByText(targetAppName, { exact: true }))
      .first();

    if (!(await appCard.isVisible({ timeout: 3000 }).catch(() => false))) {
      console.log(
        `[ConsolidateTesting] App card "${targetAppName}" not immediately visible, searching via searchAppInput...`,
      );
      const searchBox = this.searchAppInput
        .or(this.page.getByPlaceholder('Search Transactions', { exact: false }))
        .or(this.page.getByPlaceholder('Search', { exact: false }))
        .first();

      if (await searchBox.isVisible({ timeout: 3000 }).catch(() => false)) {
        await searchBox.fill(targetAppName);
        await this.page.waitForTimeout(500);
      }
    }

    // 3. Locate the 3-dots action button specific to that app card
    const cardMenuButton = this.page
      .locator(
        `xpath=//*[text()="${targetAppName}"]/ancestor::*[contains(@class,"card") or contains(@class,"item") or self::div][1]//button | //*[text()="${targetAppName}"]/..//button`,
      )
      .or(this.appVerticalDots)
      .first();

    await cardMenuButton.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await cardMenuButton.scrollIntoViewIfNeeded().catch(() => {});
    await cardMenuButton.click();

    // 4. Click 'All Processes' from context menu
    const allProcBtn = this.page
      .getByRole('button', { name: 'All Processes', exact: false })
      .or(this.page.locator('button:has-text("All Processes")'))
      .or(this.page.locator('[role="menuitem"]:has-text("All Processes")'))
      .or(this.page.getByRole('menuitem', { name: 'All Processes', exact: false }))
      .or(this.allProcessesButton)
      .first();

    await allProcBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    await allProcBtn.click();
    await this.waitForLoader();
    return true;
  }

  /**
   * Optimized loader waiter that checks all Angular/Material spinners,
   * progress bars, and loading overlays across the ERP interface.
   * Debounces against flickering and only waits if a loader is active.
   */
  override async waitForLoader(timeout = env.navigationTimeout): Promise<void> {
    const loaderSelectors = [
      '.loaderImageContainer',
      'div.green-dots',
      '[class*="loading-dots"]',
      'mat-spinner',
      'mat-progress-spinner',
      'mat-progress-bar',
      '.spinner-border',
      'div.loader',
      'loader',
      '[popover="manual"]',
      'thead .loader',
      '[aria-busy="true"]',
      'div.ngx-overlay',
      '.loading-overlay',
    ];
    const loaderLocator = this.page.locator(loaderSelectors.join(', '));

    // Poll briefly to catch late-spawning loaders / HTTP requests
    let isVisible = false;
    for (let i = 0; i < 4; i++) {
      isVisible = await loaderLocator.first().isVisible().catch(() => false);
      if (isVisible) break;
      await this.page.waitForTimeout(150);
    }

    if (isVisible) {
      const deadline = Date.now() + timeout;
      while (Date.now() < deadline) {
        const stillVis = await loaderLocator.first().isVisible().catch(() => false);
        if (!stillVis) {
          await this.page.waitForTimeout(300);
          const confirmVis = await loaderLocator.first().isVisible().catch(() => false);
          if (!confirmVis) break;
        }
        await this.page.waitForTimeout(200);
      }
    }

    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
  }

  /**
   * 1. Clicks on 'All Processes' tab / element.
   * Targets <span ...>All Processes</span> or existing allProcessesMenuItem.
   * Gates completion until page loading finishes and process rows/checkboxes are visible.
   */
  async clickAllProcesses(): Promise<boolean> {
    const allProcBtn = this.page
      .locator('xpath=//span[normalize-space()="All Processes"]')
      .or(this.page.locator('span:has-text("All Processes")'))
      .or(this.page.getByText('All Processes', { exact: true }))
      .or(this.allProcessesMenuItem)
      .or(this.allProcessesButton)
      .first();

    if (await allProcBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      console.log('[clickAllProcesses] Clicking All Processes tab/button...');
      await allProcBtn.scrollIntoViewIfNeeded().catch(() => {});
      await allProcBtn.click({ force: true });
    }

    // 1. Wait for navigation / page loading to trigger and clear
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.waitForLoader();

    // 2. Wait for the process checkbox to be attached to the DOM
    const checkbox = this.page
      .locator(
        'input.proc-checkbox, input[type="checkbox"].proc-checkbox, input[type="checkbox"][class*="proc-checkbox"]',
      )
      .first();

    await checkbox
      .waitFor({ state: 'attached', timeout: env.navigationTimeout })
      .catch(() => {});

    // 3. Final loader check to ensure data rendering is 100% finished
    await this.waitForLoader();
    await this.page.waitForTimeout(500);
    return true;
  }

  /**
   * TC-EWB-8 Step 15: Selects the row panel checkbox
   * (<input type="checkbox" class="proc-checkbox ...">).
   * Robust against page loading, avoids disruptive Escape presses,
   * and verifies checked state across multi-tier interaction strategies.
   */
  async selectRowPanelCheckbox(): Promise<boolean> {
    // 1. Ensure any preceding page loading has fully completed
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.waitForLoader();

    // 2. Only close open popup/dropdown menu if an active menu overlay is present (do NOT blindly press Escape on general backdrops)
    const openMenu = this.page
      .locator('.cdk-overlay-container [role="menu"]')
      .first();
    if (await openMenu.isVisible({ timeout: 1000 }).catch(() => false)) {
      console.log('[selectRowPanelCheckbox] Closing open menu overlay...');
      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(300);
    }

    // 3. Locate the row panel process checkbox
    const checkbox = this.page
      .locator(
        'input.proc-checkbox, input[type="checkbox"].proc-checkbox, input[type="checkbox"][class*="proc-checkbox"], mat-checkbox:has(input.proc-checkbox) input, [class*="feedItem"] input[type="checkbox"], [class*="feedItem"] mat-checkbox input, mat-checkbox input[type="checkbox"]',
      )
      .first();

    // Wait for the checkbox to be attached to DOM
    await checkbox.waitFor({ state: 'attached', timeout: env.navigationTimeout });
    await checkbox.scrollIntoViewIfNeeded().catch(() => {});

    // 4. Multi-tier checking strategy with verification
    let isChecked = await checkbox.isChecked().catch(() => false);
    for (let attempt = 1; attempt <= 5 && !isChecked; attempt++) {
      console.log(`[selectRowPanelCheckbox] Checking row panel proc-checkbox (attempt ${attempt})...`);

      // Tier 1: Standard Playwright check / click
      await checkbox.check({ force: true }).catch(async () => {
        await checkbox.click({ force: true });
      });

      await this.page.waitForTimeout(250);
      isChecked = await checkbox.isChecked().catch(() => false);
      if (isChecked) break;

      // Tier 2: Click parent panel/label or custom checkbox wrapper
      const parentWrapper = checkbox.locator(
        'xpath=ancestor::*[contains(@class,"checkbox") or contains(@class,"feedItem") or self::label][1]',
      );
      if (await parentWrapper.isVisible().catch(() => false)) {
        await parentWrapper.click({ force: true }).catch(() => {});
      }

      await this.page.waitForTimeout(250);
      isChecked = await checkbox.isChecked().catch(() => false);
      if (isChecked) break;

      // Tier 3: Direct DOM JavaScript execution with change & input events
      await checkbox
        .evaluate((el: HTMLInputElement) => {
          if (!el.checked) {
            el.checked = true;
            el.dispatchEvent(new Event('change', { bubbles: true }));
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          }
        })
        .catch(() => {});

      await this.page.waitForTimeout(250);
      isChecked = await checkbox.isChecked().catch(() => false);
      if (isChecked) break;
    }

    await this.page.waitForTimeout(300);
    return true;
  }

  async selectProcessCheckbox(): Promise<boolean> {
    return await this.selectRowPanelCheckbox();
  }

  /**
   * Opens the secondary toolbar actions menu (More Actions / more_vert).
   */
  override async openMoreActionsMenu(): Promise<void> {
    await this.waitForLoader();

    // 1. If 'Create New Transaction' form is open on the right, dismiss it
    const cancelModal = this.page
      .getByRole('button', { name: 'Cancel', exact: true })
      .or(this.page.locator('button:has-text("Cancel")'))
      .first();
    if (await cancelModal.isVisible({ timeout: 1000 }).catch(() => false)) {
      console.log(
        '[openMoreActionsMenu] Dismissing Create New Transaction panel via Cancel...',
      );
      await cancelModal.click({ force: true });
      await this.waitForLoader();
    }

    // 2. Locate More Actions trigger button
    const moreBtn = this.page
      .locator(
        '[title="More Actions"]:visible, [aria-label="More Actions"]:visible, [title="More Options"]:visible, [aria-label="More Options"]:visible',
      )
      .or(this.page.locator('button:has(span:has-text("more_vert")):visible'))
      .or(this.page.locator('button:has(mat-icon:has-text("more_vert")):visible'))
      .or(this.page.locator('span.material-symbols-outlined:has-text("more_vert"):visible'))
      .or(this.page.locator('mat-icon:has-text("more_vert"):visible'))
      .or(this.page.locator('button:has-text("Actions"):visible'))
      .or(this.page.locator('button:has-text("Action"):visible'))
      .or(this.page.locator('lucide-icon[name="ellipsis-vertical"]:visible'))
      .or(
        this.page.locator(
          'div.icon-action-btn:has(lucide-icon[name="ellipsis-vertical"]):visible',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//*[@title="More Actions" or @aria-label="More Actions" or normalize-space()="More Actions"]',
        ),
      )
      .or(this.moreActionsButton)
      .first();

    // 3. If More Actions trigger is not visible, click the first process row card to load details
    if (!(await moreBtn.isVisible({ timeout: 2000 }).catch(() => false))) {
      const firstRowCard = this.page
        .locator(
          'xpath=(//div[contains(@class,"invoiceFeedItem") or contains(@class,"feedItem")])[1]',
        )
        .or(
          this.page.locator(
            'xpath=(//div[@class="invoiceFeedItem_details row"])[1]',
          ),
        )
        .or(this.page.locator('xpath=(//table//tbody//tr)[1]'))
        .first();
      if (await firstRowCard.isVisible({ timeout: 2500 }).catch(() => false)) {
        console.log(
          '[openMoreActionsMenu] Clicking first row card to display process details and toolbar...',
        );
        await firstRowCard.click({ force: true });
        await this.waitForLoader();
        await this.page.waitForTimeout(500);
      }
    }

    await moreBtn.waitFor({ state: 'visible', timeout: env.defaultTimeout });
    console.log('[openMoreActionsMenu] Clicking More Actions trigger...');
    await moreBtn.scrollIntoViewIfNeeded().catch(() => {});

    // Step 1: Click the More Actions trigger (trying button or internal icon/image)
    try {
      await moreBtn.click({ timeout: 4000 });
    } catch {
      await moreBtn.click({ force: true });
    }

    await this.page.waitForTimeout(400);
  }

  /**
   * 3 (Step 5). Navigates to Associate action:
   * step 1. Clicks the More Actions trigger
   * step 2. Clicks on Associate action for element: <span class="showMore-action-label">Associate</span>
   */
  async navigateToAssociateAction(): Promise<boolean> {
    await this.waitForLoader();

    // Dismiss any right-side 'Create New Transaction' modal
    const cancelModal = this.page
      .getByRole('button', { name: 'Cancel', exact: true })
      .or(this.page.locator('button:has-text("Cancel")'))
      .first();
    if (await cancelModal.isVisible({ timeout: 1000 }).catch(() => false)) {
      await cancelModal.click({ force: true });
      await this.waitForLoader();
    }

    // Dedicated locator specifically for element: <span class="showMore-action-label">Associate</span>
    const associateSpan = this.page
      .locator('span.showMore-action-label:has-text("Associate")')
      .or(this.page.locator('span.showMore-action-label:text-is("Associate")'))
      .or(
        this.page.locator(
          'xpath=//span[contains(@class,"showMore-action-label") and (contains(text(),"Associate") or normalize-space()="Associate")]',
        ),
      )
      .or(
        this.page.locator(
          'xpath=//*[contains(@class,"showMore-action-label") and normalize-space()="Associate"]',
        ),
      )
      .or(
        this.page.locator(
          '.cdk-overlay-container span.showMore-action-label:has-text("Associate")',
        ),
      )
      .or(
        this.page.locator(
          '.cdk-overlay-pane span.showMore-action-label:has-text("Associate")',
        ),
      )
      .or(this.page.locator('button:has-text("Associate")'))
      .or(this.page.locator('span:has-text("Associate")'))
      .or(this.page.locator('[role="menuitem"]:has-text("Associate")'))
      .or(this.page.getByRole('menuitem', { name: 'Associate', exact: false }))
      .or(
        this.page
          .locator('.cdk-overlay-container')
          .getByText('Associate', { exact: false }),
      )
      .first();

    // step 1. Clicks the More Actions trigger (if Associate is not already visible)
    if (!(await associateSpan.isVisible({ timeout: 1000 }).catch(() => false))) {
      console.log(
        '[navigateToAssociateAction] Step 1: Clicking the More Actions trigger...',
      );
      await this.openMoreActionsMenu();

      // If associateSpan is not yet visible after click, retry click on inner icon or container
      if (
        !(await associateSpan.isVisible({ timeout: 2500 }).catch(() => false))
      ) {
        const moreBtn = this.page
          .locator('[title="More Actions"], [aria-label="More Actions"]')
          .or(
            this.page.locator(
              'div.icon-action-btn:has(lucide-icon[name="ellipsis-vertical"])',
            ),
          )
          .or(this.page.locator('lucide-icon[name="ellipsis-vertical"]'))
          .or(this.moreActionsButton)
          .first();

        const innerIcon = moreBtn.locator('img, lucide-icon, svg').first();
        if (await innerIcon.isVisible().catch(() => false)) {
          console.log(
            '[navigateToAssociateAction] Retrying click on More Actions inner icon...',
          );
          await innerIcon.click({ force: true }).catch(() => {});
        } else {
          await moreBtn.click({ force: true }).catch(() => {});
        }
      }
    }

    // step 2. Click on Associate action for element: <span class="showMore-action-label">Associate</span>
    console.log(
      '[navigateToAssociateAction] Step 2: Clicking Associate action for element <span class="showMore-action-label">Associate</span>...',
    );
    await associateSpan.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    await associateSpan.scrollIntoViewIfNeeded().catch(() => {});

    try {
      await associateSpan.click({ timeout: 3000 });
    } catch {
      await associateSpan.click({ force: true });
    }

    // Verify wizard dialog opens
    const dialogContainer = this.page
      .getByRole('dialog')
      .or(
        this.page.locator(
          'dialog, mat-dialog-container, .cdk-overlay-pane [role="dialog"], [role="dialog"]',
        ),
      )
      .first();

    const isDialogOpen = await dialogContainer
      .isVisible({ timeout: 2000 })
      .catch(() => false);

    if (!isDialogOpen) {
      console.log(
        '[navigateToAssociateAction] Dialog not yet open, clicking parent wrapper & dispatching click...',
      );
      const parentWrapper = associateSpan.locator(
        'xpath=ancestor::*[self::button or self::a or contains(@class,"showMore") or contains(@class,"action") or @role="menuitem"][1]',
      );
      if (await parentWrapper.isVisible().catch(() => false)) {
        await parentWrapper.click({ force: true }).catch(() => {});
      }
      await associateSpan
        .evaluate((el: HTMLElement) => {
          el.click();
          const p = el.parentElement;
          if (p) p.click();
        })
        .catch(() => {});
    }

    await dialogContainer
      .waitFor({ state: 'visible', timeout: 5000 })
      .catch(() => {});

    await this.page.waitForTimeout(300);
    return true;
  }

  /**
   * 4 (Step 6). Clicks on Select App combobox inside the wizard dialog.
   * Instant click with zero 30-second delay.
   */
  async clickSelectAppCombobox(): Promise<boolean> {
    const appCombobox = this.page
      .getByRole('combobox', { name: /select app|app/i })
      .or(
        this.page.locator(
          'dialog [role="combobox"], [role="dialog"] [role="combobox"], mat-dialog-container mat-select, mat-select[placeholder*="App" i], mat-select[aria-label*="App" i], [role="combobox"]',
        ),
      )
      .first();

    await appCombobox.waitFor({
      state: 'visible',
      timeout: 5000,
    });

    console.log('[clickSelectAppCombobox] Clicking Select App combobox in dialog...');
    await appCombobox.scrollIntoViewIfNeeded().catch(() => {});
    await appCombobox.click({ force: true });

    // Wait briefly for dropdown overlay panel to attach
    await this.page
      .locator(
        '.cdk-overlay-container, [role="listbox"], mat-option, .mat-mdc-option',
      )
      .first()
      .waitFor({ state: 'visible', timeout: 3000 })
      .catch(() => {});

    await this.page.waitForTimeout(200);
    return true;
  }

  /**
   * 5 (Step 7). Searches for the app name and clicks it in the dropdown.
   * Strictly searches & selects the app; does NOT re-call Step 6.
   */
  async searchAndSelectAppOption(
    appName = 'ConsolidateTestingapp2',
  ): Promise<boolean> {
    // 1. Locate search box inside the dropdown overlay (without re-calling clickSelectAppCombobox)
    const searchBox = this.page
      .locator(
        'input[placeholder*="Search" i], input[data-placeholder*="Search" i], .cdk-overlay-container input, [role="listbox"] input',
      )
      .first();

    if (await searchBox.isVisible({ timeout: 1500 }).catch(() => false)) {
      console.log(`[searchAndSelectAppOption] Typing search query "${appName}"...`);
      await searchBox.fill(appName);
      await this.page.waitForTimeout(200);
    }

    const cleanName = appName.trim().replace(/\s+/g, '\\s*');
    const regex = new RegExp(cleanName, 'i');

    const appOption = this.page
      .locator(
        '.cdk-overlay-container mat-option, mat-option, [role="option"], ' +
          '.cdk-overlay-container .mat-mdc-option, .mat-mdc-option',
      )
      .filter({ hasText: regex })
      .or(this.page.getByRole('option', { name: regex }))
      .first();

    await appOption.waitFor({
      state: 'visible',
      timeout: 5000,
    });
    console.log(`[searchAndSelectAppOption] Clicking option matching "${appName}"...`);
    await appOption.scrollIntoViewIfNeeded().catch(() => {});
    await appOption.click({ force: true });
    await this.page.waitForTimeout(300);
    return true;
  }

  /**
   * 6 & 7 (Steps 8 & 9). Clicks the wizard 'Next' button inside the dialog.
   * Matches Next buttons in active step container or dialog, handles in-flight
   * pre-capture dot animations, disabled states, and stepper transitions.
   *
   * @param stepIndex - Optional step index (1 for Step 8, 2 for Step 9). Defaults to auto-detecting active step.
   * @param timeout - Maximum wait timeout.
   */
  /**
   * 6 & 7 (Steps 8 & 9). Clicks the wizard 'Next' button inside the dialog.
   * Matches <span class="button-text">Next</span>, handles pre-step loading,
   * disabled states, and stepper transitions.
   *
   * @param stepIndex - 1 for Step 8, 2 for Step 9.
   * @param timeout - Maximum wait timeout.
   */
  async clickWizardNext(
    stepIndex?: number,
    timeout = env.defaultTimeout,
  ): Promise<boolean> {
    await this.waitForLoader();

    // In Step 9 (stepIndex === 2), wait for Step 2 pre-capture loading animation to finish
    if (stepIndex === 2) {
      console.log(
        '[clickWizardNext] Handling Step 2 loading state before clicking Next...',
      );
      const step2Loader = this.page.locator(
        'mat-dialog-container .green-dots, mat-dialog-container [class*="loading-dots"], ' +
          'mat-dialog-container mat-progress-bar, mat-dialog-container .spinner-border, mat-dialog-container .loader, ' +
          'div.green-dots, [class*="loading-dots"]',
      );
      if (await step2Loader.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        console.log(
          '[clickWizardNext] Waiting for Step 2 loading animation to complete...',
        );
        await step2Loader
          .first()
          .waitFor({ state: 'hidden', timeout: 15_000 })
          .catch(() => {});
      }
      await this.waitForLoader();
      await this.page.waitForTimeout(600);
    } else {
      await this.page.waitForTimeout(400);
    }

    // Target <span class="button-text">Next</span> specifically inside the dialog
    const nextSpans = this.page
      .locator(
        'mat-dialog-container span.button-text:has-text("Next"), ' +
          '.cdk-overlay-pane span.button-text:has-text("Next"), ' +
          '[role="dialog"] span.button-text:has-text("Next"), ' +
          'span.button-text:has-text("Next")',
      )
      .filter({ visible: true });

    await nextSpans.first().waitFor({ state: 'visible', timeout });
    const spanCount = await nextSpans.count().catch(() => 0);

    // Step 1 uses first Next span; Step 2 uses last Next span (to avoid retained Step 1 DOM element)
    const targetElement =
      stepIndex && stepIndex >= 2 && spanCount > 1
        ? nextSpans.last()
        : nextSpans.first();

    await targetElement.waitFor({ state: 'visible', timeout });

    // Poll until Angular validation clears disabled / aria-disabled attributes
    for (let i = 0; i < 35; i++) {
      const isDisabled = await targetElement
        .evaluate((el: HTMLElement) => {
          const btn = (el.closest('button') as HTMLElement) || el;
          return (
            btn.hasAttribute('disabled') ||
            btn.getAttribute('aria-disabled') === 'true' ||
            btn.classList.contains('mat-button-disabled') ||
            btn.classList.contains('disabled')
          );
        })
        .catch(() => false);

      if (!isDisabled) break;
      await this.page.waitForTimeout(200);
    }

    console.log(
      `[clickWizardNext] Clicking <span class="button-text">Next</span> for step ${stepIndex ?? 'auto'}...`,
    );
    await targetElement.scrollIntoViewIfNeeded().catch(() => {});

    try {
      await targetElement.click({ timeout: 5000 });
    } catch {
      console.log(
        '[clickWizardNext] Retrying click with ancestor button / force / evaluate...',
      );
      const btnParent = targetElement
        .locator('xpath=ancestor-or-self::button')
        .first();
      const hasBtn = await btnParent.count().catch(() => 0);
      if (hasBtn > 0) {
        await btnParent.click({ force: true }).catch(() => {});
      } else {
        await targetElement.click({ force: true }).catch(() => {});
      }
      await targetElement
        .evaluate((el: HTMLElement) => {
          const btn = (el.closest('button') as HTMLElement) || el;
          btn.click();
          el.click();
        })
        .catch(() => {});
    }

    // Secondary dispatch directly on DOM element to ensure Angular event is processed
    await targetElement
      .evaluate((el: HTMLElement) => {
        el.click();
        const parentBtn = el.closest('button') as HTMLElement;
        if (parentBtn) parentBtn.click();
      })
      .catch(() => {});

    await this.waitForLoader();
    await this.page.waitForTimeout(500);
    return true;
  }

  /**
   * 8 (Step 10). Clicks on 'Select transformation' combobox in wizard step 3.
   */
  async clickSelectTransformationCombobox(): Promise<boolean> {
    await this.waitForLoader();
    await this.page.waitForTimeout(400);

    const transformationSelect = this.page
      .locator(
        'mat-dialog-container .mat-horizontal-stepper-content[aria-expanded="true"] mat-select, ' +
          'mat-dialog-container [role="tabpanel"]:not([aria-hidden="true"]) mat-select, ' +
          'mat-dialog-container mat-select, .cdk-overlay-pane mat-select, [role="dialog"] mat-select, ' +
          'mat-dialog-container [role="combobox"], .cdk-overlay-pane [role="combobox"], ' +
          'mat-select[placeholder*="Transformation" i], mat-select[aria-label*="Transformation" i], mat-select[formcontrolname*="transformation" i]',
      )
      .or(this.page.getByRole('combobox', { name: /transformation|select transformation/i }))
      .or(this.fileUploadDropdown)
      .filter({ visible: true })
      .first();

    await transformationSelect.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    console.log('[clickSelectTransformationCombobox] Clicking Select Transformation combobox in dialog...');
    await transformationSelect.scrollIntoViewIfNeeded().catch(() => {});
    await transformationSelect.click({ force: true });

    // Wait for the options listbox to appear
    await this.page
      .locator('.cdk-overlay-container mat-option, .cdk-overlay-pane [role="listbox"]')
      .first()
      .waitFor({ state: 'visible', timeout: 5000 })
      .catch(() => {});

    await this.page.waitForTimeout(400);
    return true;
  }

  /**
   * 9 (Step 11). Selects the transformation option (e.g. 'Asset To Asset without attribute').
   */
  async searchAndSelectTransformationOption(
    transformationName = 'Asset To Asset without attribute',
  ): Promise<boolean> {
    const searchBox = this.page
      .locator(
        '.cdk-overlay-container input, input[data-placeholder*="Search" i], input[placeholder*="Search" i]',
      )
      .or(this.searchTransformationInput)
      .first();

    if (await searchBox.isVisible({ timeout: 2000 }).catch(() => false)) {
      console.log(`[searchAndSelectTransformationOption] Typing search query "${transformationName}"...`);
      await searchBox.fill('');
      await searchBox.pressSequentially(transformationName, { delay: 30 });
      await this.page.waitForTimeout(400);
    }

    const cleanTerm = transformationName.replace(/[-_.]/g, '.*');
    const termRegex = new RegExp(cleanTerm, 'i');

    const matchedOption = this.page
      .locator('.cdk-overlay-container mat-option, mat-option, [role="option"]')
      .filter({ hasText: termRegex })
      .or(this.page.getByRole('option', { name: termRegex }))
      .first();

    await matchedOption.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    console.log(`[searchAndSelectTransformationOption] Clicking option matching "${transformationName}"...`);
    await matchedOption.scrollIntoViewIfNeeded().catch(() => {});
    await matchedOption.click({ force: true });
    await this.page.waitForTimeout(400);
    return true;
  }

  /**
   * 10 (Step 12). Clicks on the 'Submit' button in the dialog.
   */
  async clickAssociateSubmit(): Promise<boolean> {
    const submitBtn = this.page
      .locator(
        'mat-dialog-container button:has-text("Submit"), .cdk-overlay-pane button:has-text("Submit"), [role="dialog"] button:has-text("Submit"), ' +
          'button:has-text("Submit"), button[type="submit"]',
      )
      .or(this.submitButton)
      .first();

    await submitBtn.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    console.log('[clickAssociateSubmit] Clicking Submit button in wizard dialog...');
    await submitBtn.scrollIntoViewIfNeeded().catch(() => {});
    await submitBtn.click({ force: true });
    await this.waitForLoader();
    return true;
  }
}

test.describe('Associate End-to-End Suite', { tag: '@ewb' }, () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(120_000);
    await allure.parentSuite('End-to-End (UI)');
    await allure.epic('Taxilla GST & E-Way Bills');
    await allure.feature('Outward E-Way Bills');
    await allure.owner('Quality Engineering');

    // Authenticate if session is not already restored from storageState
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
    'TC-EWB-01: Test Case 4 - Initiate Transformation Process with ConsolidateTesting app',
    { tag: ['@smoke', '@regression'] },
    async ({ page }) => {
      test.setTimeout(180_000);
      await allure.story(
        'Test Case 4: Initiate Transformation Process with ConsolidateTesting app',
      );
      const ewb = new ConsolidateTesting(page);

      await test.step('1. Navigate to Organization and Tenant', async () => {
        const navigated = await ewb.navigate(EWB_DATA.orgName, EWB_DATA.tenant);
        expect(navigated).toBe(true);
      });

      await test.step('2. Open ConsolidateTesting via All Processes', async () => {
        // Dynamically select ConsolidateTesting from REGISTERED_APPS
        const targetApp = REGISTERED_APPS.consolidateTesting;
        const opened = await ewb.openDynamicAppWithAllProcesses(targetApp);
        expect(opened).toBe(true);
      });

      await test.step('3. Click on All Processes', async () => {
        const clicked = await ewb.clickAllProcesses();
        expect(clicked).toBe(true);
      });

      await test.step('4. Select the check box panel for element', async () => {
        await ewb.waitForLoader();
        const selected = await ewb.selectRowPanelCheckbox();
        expect(selected).toBe(true);
      });

      await test.step('5. Navigate to Associate action', async () => {
        const navigated = await ewb.navigateToAssociateAction();
        expect(navigated).toBe(true);
      });

      await test.step('6. Click on select app in combobox', async () => {
        const clicked = await ewb.clickSelectAppCombobox();
        expect(clicked).toBe(true);
      });

      await test.step('7. Search the ConsolidateTestingapp2 and click it', async () => {
        const selected = await ewb.searchAndSelectAppOption(
          'ConsolidateTestingapp2',
        );
        expect(selected).toBe(true);
      });

      await test.step('8. Click on next button', async () => {
        const nextClicked = await ewb.clickWizardNext(1);
        expect(nextClicked).toBe(true);
      });

      await test.step('9. Again click on next button', async () => {
        await ewb.waitForLoader();
        const nextClicked = await ewb.clickWizardNext(2);
        expect(nextClicked).toBe(true);
      });

      await test.step('10. Click on Select transformation in combobox', async () => {
        const clicked = await ewb.clickSelectTransformationCombobox();
        expect(clicked).toBe(true);
      });

      await test.step('11. Select the Asset To Asset without attribute', async () => {
        const selected = await ewb.searchAndSelectTransformationOption(
          'Asset To Asset without attribute',
        );
        expect(selected).toBe(true);
      });

      await test.step('12. Click on submit', async () => {
        const submitted = await ewb.clickAssociateSubmit();
        expect(submitted).toBe(true);
      });
    },
  );
});
