import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';
import { env } from '../../config/env.js';
import locatorsData from '../../data/locators.json' with { type: 'json' };

/**
 * Multi-strategy locators loaded from src/data/locators.json.
 */
export const LOGIN_LOCATORS = locatorsData.locators;

/**
 * Enterprise Application Login Page Object.
 * Implements multi-strategy locators (ARIA, CSS, XPath, Text) for Taxilla/enComply ERP.
 */
export class LoginPage extends BasePage {
  readonly path = '/';

  // Locators defined from shared JSON repository
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly securityAnswer1Input: Locator;
  readonly securityAnswer2Input: Locator;
  readonly submit2FAButton: Locator;
  readonly errorContainer: Locator;
  readonly loadingIndicator: Locator;

  constructor(page: Page) {
    super(page);

    const l = LOGIN_LOCATORS;

    // Login Username strategies: css, xpath, aria
    this.usernameInput = page
      .locator(l['Login Username'].strategies.css)
      .or(page.locator(`xpath=${l['Login Username'].strategies.xpath}`))
      .or(
        page.getByRole('textbox', {
          name: l['Login Username'].strategies.aria.name,
        }),
      )
      .first();

    // Login Password strategies: css, xpath, aria
    this.passwordInput = page
      .locator(l['Login Password'].strategies.css)
      .or(page.locator(`xpath=${l['Login Password'].strategies.xpath}`))
      .or(
        page.getByRole('textbox', {
          name: l['Login Password'].strategies.aria.name,
        }),
      )
      .first();

    // Login Submit strategies: css, xpath, aria
    this.submitButton = page
      .locator(l['Login Submit'].strategies.css)
      .or(page.locator(`xpath=${l['Login Submit'].strategies.xpath}`))
      .or(
        page.getByRole('button', {
          name: l['Login Submit'].strategies.aria.name,
        }),
      )
      .first();

    // Security Answer 1 strategies + dynamic Taxilla question fallback
    this.securityAnswer1Input = page
      .locator(l['Security Answer 1'].strategies.css)
      .or(page.locator(`xpath=${l['Security Answer 1'].strategies.xpath}`))
      .or(page.locator('input[id*="born"], input[id*="city"]'))
      .first();

    // Security Answer 2 strategies + dynamic Taxilla question fallback
    this.securityAnswer2Input = page
      .locator(l['Security Answer 2'].strategies.css)
      .or(page.locator(`xpath=${l['Security Answer 2'].strategies.xpath}`))
      .or(page.locator('input[id*="landmark"]'))
      .first();

    // Login Submit1 (2FA submit action)
    this.submit2FAButton = page
      .locator(l['Login Submit1'].strategies.css)
      .or(page.locator(`xpath=${l['Login Submit1'].strategies.xpath}`))
      .or(
        page.getByRole('button', {
          name: l['Login Submit1'].strategies.aria.name,
        }),
      )
      .last();

    // Login Error Message strategies: css, xpath, alert containers
    this.errorContainer = page.locator(
      `${l['Login Error Message'].strategies.css}, ${l['Login Error Message'].strategies.xpath}, .error, .alert, mat-error, [data-test="error"], .text-danger, mat-snack-bar-container, simple-snack-bar, span:has-text("Required"), span:has-text("required")`,
    );

    // Login Loading Indicator strategies
    this.loadingIndicator = page.locator(
      `${l['Login Loading Indicator'].strategies.css}, ${l['Login Loading Indicator'].strategies.xpath}`,
    );
  }

  override async goto(customPath?: string): Promise<void> {
    await this.enforceApplicationLanguage();
    await this.page.goto(customPath ?? this.path, {
      waitUntil: 'domcontentloaded',
      timeout: env.navigationTimeout,
    });
  }

  /**
   * Step 2: Enter login credentials and click Submit.
   */
  async login(user: string, pass: string): Promise<void> {
    await this.usernameInput.waitFor({
      state: 'visible',
      timeout: env.defaultTimeout,
    });
    if (user) {
      await this.usernameInput.fill(user);
    } else {
      await this.usernameInput.clear();
    }
    if (pass) {
      await this.passwordInput.fill(pass);
    } else {
      await this.passwordInput.clear();
    }
    await this.submitButton.click();
  }

  /**
   * Step 3: Complete Two-Factor Authentication (2FA).
   * Enters Security Answer 1 & 2 and clicks Submit.
   */
  async completeTwoFactorAuthentication(
    answer1: string = env.securityAnswer1 ?? 'test',
    answer2: string = env.securityAnswer2 ?? 'test',
  ): Promise<void> {
    const tfaHeading = this.page.locator('text=Two-factor Authentication');
    const is2FA = await tfaHeading
      .waitFor({ state: 'visible', timeout: 15000 })
      .then(() => true)
      .catch(() => false);

    if (is2FA) {
      // Inputs and submit button appear strictly after the Two-factor Authentication heading
      const tfaInputs = this.page.locator(
        'xpath=//*[contains(text(),"Two-factor Authentication")]/following::input[not(@type="hidden") and not(@type="submit")]',
      );
      await tfaInputs.first().waitFor({ state: 'visible', timeout: 10000 });

      const inputCount = await tfaInputs.count();
      const answers = [answer1, answer2];

      for (let i = 0; i < inputCount; i++) {
        await tfaInputs.nth(i).fill(answers[i] ?? answers[0]);
      }

      const submit2FABtn = this.page
        .locator(
          'xpath=//*[contains(text(),"Two-factor Authentication")]/following::button[contains(.,"Submit") or @title="Submit"]',
        )
        .first();

      await submit2FABtn.click();

      // Step 4: Verify navigation away from auth/login
      await this.page
        .waitForURL((url) => !url.pathname.includes('/auth/login'), {
          timeout: env.navigationTimeout,
        })
        .catch(() => {});
      return;
    }

    // Generic fallback for single security questions
    const sec1 = this.page
      .locator(
        'input[name*="answer" i], input[placeholder*="Security Answer" i]',
      )
      .first();
    if (await sec1.isVisible({ timeout: 2000 }).catch(() => false)) {
      if (env.securityAnswer1) {
        await sec1.fill(env.securityAnswer1);
      }
      await this.submitButton.click();
    }
  }

  /** Backwards compatibility alias for auth.setup and existing tests. */
  async handleSecurityQuestionsIfPresent(): Promise<void> {
    await this.completeTwoFactorAuthentication();
  }

  /**
   * Step 5: Verify the landing page.
   * Confirms that the Taxilla application Home page is displayed successfully,
   * showing the user access badges and ERP workspace.
   */
  async expectHomePageVisible(expectedUsername?: string): Promise<void> {
    // 1. Verify URL is on organizations / category workspace
    await expect(this.page).toHaveURL(
      /organizations|category|dashboard|transactions/i,
      {
        timeout: env.navigationTimeout,
      },
    );

    // 2. Verify page title is enComply
    await expect(this.page).toHaveTitle(/enComply/i);

    // 3. Confirm logged-in username is visible in the application header
    if (expectedUsername) {
      const userBadge = this.page
        .getByText(expectedUsername, { exact: true })
        .first();
      await expect(userBadge).toBeVisible({ timeout: env.navigationTimeout });
    }

    // 4. Confirm ERP workspace navigation/heading is displayed
    const workspaceHeader = this.page
      .getByRole('heading', { name: 'Transactions' })
      .or(this.page.getByText('Transactions').first())
      .or(this.page.getByText('Dashboard').first());
    await expect(workspaceHeader.first()).toBeVisible({
      timeout: env.navigationTimeout,
    });
  }

  async expectError(message: string | RegExp): Promise<void> {
    const matched = this.errorContainer
      .locator(':visible')
      .filter({ hasText: message })
      .first();
    if (await matched.isVisible({ timeout: 4000 }).catch(() => false)) {
      await expect(matched).toBeVisible({ timeout: env.defaultTimeout });
      return;
    }

    const pageMatch = this.page
      .locator(':visible')
      .filter({ hasText: message })
      .first();
    await expect(pageMatch).toBeVisible({
      timeout: env.defaultTimeout,
    });
  }
}
