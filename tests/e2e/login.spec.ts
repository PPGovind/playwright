import { test } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { LoginPage } from '../../src/pages/saucedemo/LoginPage.js';
import { VALID_USER, LOGIN_SCENARIOS } from '../../src/data/users.js';
import { env, validateAuthConfig } from '../../src/config/env.js';

/**
 * Authentication test suite configured dynamically from .env.
 * These tests run with a fresh (unauthenticated) context.
 */
test.use({
  baseURL: env.baseUrl,
  storageState: { cookies: [], origins: [] },
});

test.beforeAll(() => {
  validateAuthConfig();
});

test.beforeEach(async () => {
  await allure.parentSuite('End-to-End (UI)');
  await allure.epic('Quality Engineering');
  await allure.feature('Authentication');
  await allure.owner('Quality Team');
});

test.describe('Authentication login workflow', { tag: '@regression' }, () => {
  test(
    'Steps 1 to 5: Successful login and Home page access',
    { tag: '@smoke' },
    async ({ page }) => {
      const login = new LoginPage(page);

      // Step 1: Open the application
      await login.goto();

      // Step 2: Enter login credentials (Username, Password, Click Submit)
      await login.login(VALID_USER.username, VALID_USER.password);

      // Step 3: Complete Two-Factor Authentication (2FA)
      await login.completeTwoFactorAuthentication(
        env.securityAnswer1 ?? 'test',
        env.securityAnswer2 ?? 'test',
      );

      // Step 4 & 5: Verify successful login and Home landing page
      await login.expectHomePageVisible(VALID_USER.username);
    },
  );

  for (const scenario of LOGIN_SCENARIOS) {
    test(`handles scenario: ${scenario.name}`, async ({ page }) => {
      const login = new LoginPage(page);
      await login.goto();
      await login.login(scenario.username, scenario.password);
      await login.expectError(scenario.error);
    });
  }

  test('locks the account after repeated failed logins', async () => {
    // eslint-disable-next-line playwright/no-skipped-test -- intentional documented backlog
    test.skip(
      true,
      'Pending: brute-force lockout scenario planned for a future iteration',
    );
  });
});
