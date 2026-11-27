import { test as setup } from '@playwright/test';
import { LoginPage } from '../../src/pages/saucedemo/LoginPage.js';
import { VALID_USER } from '../../src/data/users.js';
import { env } from '../../src/config/env.js';

/**
 * Authentication setup: logs in once and persists the session to disk.
 * Uses an isolated authFile per target server so environments don't cross-contaminate.
 */
const authFile = env.authFile;

setup('authenticate configured user', async ({ page }) => {
  setup.setTimeout(60_000);
  const login = new LoginPage(page);
  await login.goto();
  await login.login(VALID_USER.username, VALID_USER.password);
  await login.handleSecurityQuestionsIfPresent();
  await page.waitForLoadState('domcontentloaded');
  await page
    .waitForURL((url) => !url.pathname.includes('/auth/login'), {
      timeout: 15000,
    })
    .catch(() => {});
  await page.context().storageState({ path: authFile });
});
