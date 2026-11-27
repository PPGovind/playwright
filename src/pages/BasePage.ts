import { type Page, type Locator, expect } from '@playwright/test';
import { env } from '../config/env.js';

/**
 * Shared behaviour for all page objects.
 * Keeps navigation and common assertions in one place so concrete
 * pages stay focused on their own elements and actions.
 */
export abstract class BasePage {
  protected constructor(protected readonly page: Page) {}

  /** Path relative to the configured baseURL (e.g. '/todomvc'). */
  abstract readonly path: string;

  /**
   * Ensures the application default language matches the configured target (default: 'en').
   * Intercepts /ui-config response to override defaultLanguage for regional servers like sa.qa.
   */
  async enforceApplicationLanguage(
    targetLang: string = env.appLanguage || 'en',
  ): Promise<void> {
    await this.page.route('**/ui-config', async (route) => {
      try {
        const response = await route.fetch();
        const json = await response.json();
        if (json.defaultLanguage && json.defaultLanguage !== targetLang) {
          json.defaultLanguage = targetLang;
        }
        await route.fulfill({ response, json });
      } catch {
        await route.continue().catch(() => {});
      }
    });
  }

  async goto(): Promise<void> {
    await this.enforceApplicationLanguage();
    await this.page.goto(this.path);
  }

  async expectTitleContains(text: string | RegExp): Promise<void> {
    await expect(this.page).toHaveTitle(text);
  }

  protected async fillAndEnter(locator: Locator, value: string): Promise<void> {
    await locator.fill(value);
    await locator.press('Enter');
  }

  /**
   * Dynamically maximizes the browser viewport to match the host display resolution.
   */
  async maximizeToScreen(): Promise<void> {
    try {
      const screen = await this.page.evaluate(() => ({
        width: window.screen.availWidth || window.screen.width || 1920,
        height: window.screen.availHeight || window.screen.height || 1080,
      }));
      if (screen.width > 0 && screen.height > 0) {
        await this.page.setViewportSize(screen).catch(() => {});
      }
    } catch {
      // Fallback if evaluate is unavailable
    }
  }
}
