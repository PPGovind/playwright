import { test, expect } from '@playwright/test';
import { AllureReporter, Severity } from '../../src/fixtures/fixtures.js';
import * as fs from 'node:fs';
import * as path from 'node:path';

test.describe('AllureReporter Utility Unit Tests', () => {
  test('sets metadata without throwing errors', async () => {
    await expect(
      AllureReporter.setMetadata({
        parentSuite: 'End-to-End Stability',
        epic: 'Taxilla ERP Invoice Processing',
        feature: 'Page Lifecycle Stability & Infinite Loading Prevention',
        story: 'Issue 1: Continuous Page Blinking',
        owner: 'Quality Engineering',
        severity: Severity.CRITICAL,
        tags: ['stability', 'smoke'],
        description: 'Test description verification',
        issue: 'STAB-101',
      }),
    ).resolves.toBeUndefined();
  });

  test('attaches pass card with structured metrics table', async () => {
    await expect(
      AllureReporter.attachPassCard(
        'Stability Verification Summary',
        [
          { label: 'Test Scenario', value: 'TC-STAB-01' },
          { label: 'Full Page Reloads', value: 0 },
          { label: 'Blinking Oscillations', value: 0 },
          { label: 'Duration', value: '60s' },
        ],
        'passed: Invoice Processing Stability - Zero Reload & Zero Blinking',
      ),
    ).resolves.toBeUndefined();
  });

  test('attaches failure card with plain-English defect classifications', async () => {
    // 1. Infinite loader classification
    await expect(
      AllureReporter.attachFailureCard(
        'TC-STAB-02: Invoice Processing',
        new Error(
          'Application is stuck in an infinite loading state with visible spinners!',
        ),
        {
          url: 'https://qa.taxilla.com/processes/371010920450',
          stepName: 'Wait for loader',
          durationMs: 25000,
        },
      ),
    ).resolves.toBeUndefined();

    // 2. Micro-blinking classification
    await expect(
      AllureReporter.attachFailureCard(
        'TC-STAB-01: Search & View',
        new Error(
          'failed: continuous micro-blinking detected on table headers',
        ),
        {
          url: 'https://qa.taxilla.com/invoices',
          stepName: '5. Wait 1 min and check micro-blinking',
          durationMs: 60000,
        },
      ),
    ).resolves.toBeUndefined();

    // 3. Network 502/504 classification
    await expect(
      AllureReporter.attachFailureCard(
        'TC-AUTH: Login',
        new Error('net::ERR_CONNECTION_RESET 502 Bad Gateway'),
        {
          url: 'https://qa.taxilla.com/auth/login',
          durationMs: 5000,
        },
      ),
    ).resolves.toBeUndefined();
  });

  test('verifies allureManager scripts exist and can enrich environment', () => {
    const managerPath = path.resolve(process.cwd(), 'scripts/allureManager.js');
    expect(fs.existsSync(managerPath)).toBe(true);

    const envPropsPath = path.resolve(
      process.cwd(),
      'allure-results/environment.properties',
    );
    expect(fs.existsSync(envPropsPath)).toBe(true);

    const envContent = fs.readFileSync(envPropsPath, 'utf-8');
    expect(envContent).toMatch(/Project=Enterprise ERP/);
    expect(envContent).toContain('Server=');
    expect(envContent).toMatch(/(Base_URL|BaseURL)=/);
  });
});
