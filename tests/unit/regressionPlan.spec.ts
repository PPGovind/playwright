import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  loadRegisteredServers,
  toServerEnvPrefix,
  expandServerSpec,
  resolveRegressionPlan,
} from '../../scripts/resolveRegressionPlan.js';
import {
  inferServerFromPath,
  aggregateServerResults,
  formatMarkdownSummary,
  formatWebhookPayload,
  buildAllurePagesUrl,
} from '../../scripts/publishRegressionSummary.js';

test.describe('Dynamic Scheduled Regression Plan & Summary Unit Suite', () => {
  const registeredServers = loadRegisteredServers();

  test('normalizes server env prefixes matching src/config/env.ts', () => {
    expect(toServerEnvPrefix('qa')).toBe('QA');
    expect(toServerEnvPrefix('emg-qa')).toBe('EMG_QA');
    expect(toServerEnvPrefix('fr.uat')).toBe('FR_UAT');
  });

  test('expands all-qa, all-uat, and all dynamically from servers.json without LIVE', () => {
    const qaServers = expandServerSpec('all-qa', registeredServers);
    expect(qaServers).toEqual(
      expect.arrayContaining(['qa', 'fr.qa', 'sa.qa', 'emg-qa']),
    );
    expect(qaServers).not.toContain('uat');

    const uatServers = expandServerSpec('all-uat', registeredServers);
    expect(uatServers).toEqual(
      expect.arrayContaining(['uat', 'fr.uat', 'sa.uat', 'emg-uat']),
    );

    const allNonLive = expandServerSpec('all', registeredServers);
    expect(allNonLive).not.toContain('live');
    expect(allNonLive).toContain('qa');
    expect(allNonLive).toContain('uat');
  });

  test('auto mode selects only servers with configured credentials', () => {
    const plan = resolveRegressionPlan({
      registeredServers,
      envMap: {
        EVENT_NAME: 'schedule',
        HAS_QA_CREDS: 'true',
        HAS_UAT_CREDS: 'true',
      },
    });

    expect(plan.executionMode).toBe('e2e');
    expect(plan.serversMatrix).toEqual(['qa', 'uat']);
    expect(plan.grep).toBe('@regression');
    expect(plan.project).toBe('chromium');
    expect(plan.retries).toBe('2');
    expect(plan.skippedServers.length).toBeGreaterThan(0);
  });

  test('auto mode falls back to qa,uat when only shared fallback credentials exist', () => {
    const plan = resolveRegressionPlan({
      registeredServers,
      envMap: {
        EVENT_NAME: 'schedule',
        HAS_FALLBACK_CREDS: 'true',
      },
    });

    expect(plan.executionMode).toBe('e2e');
    expect(plan.serversMatrix).toEqual(['qa', 'uat']);
  });

  test('gracefully falls back to credential-free unit suite when no E2E secrets exist', () => {
    const plan = resolveRegressionPlan({
      registeredServers,
      envMap: {
        EVENT_NAME: 'schedule',
      },
    });

    expect(plan.executionMode).toBe('non-e2e-fallback');
    expect(plan.serversMatrix).toEqual(['unit-fallback']);
    expect(plan.project).toBe('unit');
    expect(plan.hasServers).toBe(true);
  });

  test('respects explicit VAR_SERVERS and VAR_SOFT_FAIL overrides', () => {
    const plan = resolveRegressionPlan({
      registeredServers,
      envMap: {
        EVENT_NAME: 'schedule',
        VAR_SERVERS: 'qa, emg-qa',
        VAR_SOFT_FAIL: 'true',
        HAS_QA_CREDS: 'true',
        HAS_EMG_QA_CREDS: 'true',
      },
    });

    expect(plan.serversMatrix).toEqual(['qa', 'emg-qa']);
    expect(plan.softFail).toBe(true);
  });

  test('dynamically resolves servers from SERVER_CREDENTIALS_JSON without hardcoded flags', () => {
    const plan = resolveRegressionPlan({
      registeredServers,
      envMap: {
        EVENT_NAME: 'schedule',
        SERVER_CREDENTIALS_JSON: JSON.stringify({
          'fr.qa': { username: 'u1', password: 'p1' },
          'emg-uat': { username: 'u2', password: 'p2' },
          'sa.qa': { username: '', password: 'p3' },
        }),
        VAR_SOFT_FAIL: 'true',
      },
    });

    expect(plan.executionMode).toBe('e2e');
    expect(plan.serversMatrix).toEqual(['fr.qa', 'emg-uat']);
    expect(plan.softFail).toBe(true);
    expect(plan.skippedServers).toContain(
      'sa.qa (no server-specific secret configured)',
    );
  });

  test('CLI writes GitHub Actions outputs cleanly', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reg-plan-'));
    const outFile = path.join(tmpDir, 'github_output.txt');
    try {
      execFileSync('node', ['scripts/resolveRegressionPlan.js'], {
        env: {
          PATH: process.env.PATH,
          SystemRoot: process.env.SystemRoot,
          GITHUB_OUTPUT: outFile,
          EVENT_NAME: 'schedule',
          HAS_QA_CREDS: 'true',
        },
      });
      const content = fs.readFileSync(outFile, 'utf-8');
      expect(content).toContain('servers_matrix=["qa"]');
      expect(content).toContain('execution_mode=e2e');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  test('aggregates multi-server results and formats Markdown & webhook summaries', () => {
    expect(
      inferServerFromPath(
        'downloaded-results/playwright-test-results-emg-qa-attempt-1/test-results/results.json',
      ),
    ).toBe('emg-qa');

    const aggregated = aggregateServerResults([
      {
        server: 'qa',
        data: {
          stats: {
            expected: 9,
            unexpected: 1,
            flaky: 0,
            skipped: 0,
            duration: 12500,
          },
          suites: [
            {
              specs: [
                {
                  title: 'creates outward EWB',
                  tests: [
                    {
                      status: 'unexpected',
                      results: [
                        { error: { message: 'Timeout 5000ms\nstack' } },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
      {
        server: 'uat',
        data: {
          stats: {
            expected: 10,
            unexpected: 0,
            flaky: 0,
            skipped: 0,
            duration: 8000,
          },
          suites: [],
        },
      },
    ]);

    expect(aggregated.totals.total).toBe(20);
    expect(aggregated.totals.passed).toBe(19);
    expect(aggregated.totals.failed).toBe(1);
    expect(aggregated.totals.passRate).toBe('95.0');

    const md = formatMarkdownSummary(aggregated, {
      allureUrl: 'https://example.github.io/playwright/regression-report/',
      runUrl: 'https://github.com/org/repo/actions/runs/123',
    });
    expect(md).toContain('| `qa` | 10 | 9 | 1 |');
    expect(md).toContain('| `uat` | 10 | 10 | 0 |');
    expect(md).toContain('creates outward EWB');
    expect(md).toContain('View Consolidated Report');

    const webhook = formatWebhookPayload(aggregated, {
      allureUrl: 'https://example.github.io/playwright/regression-report/',
    });
    expect(webhook.text).toContain('19/20 passed');
    expect(webhook.text).toContain('qa: 9/10 passed');
  });

  test('derives valid Allure Pages URL safely on schedule events', () => {
    expect(
      buildAllurePagesUrl({
        repository: 'PPGovind/playwright',
        repositoryOwner: 'PPGovind',
      }),
    ).toBe('https://PPGovind.github.io/playwright/regression-report/');

    expect(
      buildAllurePagesUrl({
        explicitUrl: 'https://PPGovind.github.io//regression-report/',
        repository: 'PPGovind/playwright',
        repositoryOwner: 'PPGovind',
      }),
    ).toBe('https://PPGovind.github.io/playwright/regression-report/');
  });
});
