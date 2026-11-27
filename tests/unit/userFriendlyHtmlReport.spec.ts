import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  buildUserFriendlyHtml,
  explainFailure,
  formatDuration,
  writeUserFriendlyHtmlReport,
  type UserFriendlyReportInput,
} from '../../src/utils/userFriendlyHtmlReport.js';

test.describe('User-Friendly Single HTML Report Tests', () => {
  test('formats durations and translates technical errors into plain English', () => {
    expect(formatDuration(420)).toBe('420ms');
    expect(formatDuration(12400)).toBe('12.4s');
    expect(formatDuration(125000)).toBe('2m 5s');

    const locatorFailure = explainFailure(
      'Timeout 15000ms waiting for locator("#submitBtn")',
    );
    expect(locatorFailure.category).toBe('Page Element Not Found or Not Ready');

    const authFailure = explainFailure('401 Unauthorized login failed');
    expect(authFailure.category).toBe('Login / Access Permission Issue');
  });

  test('renders all test cases in one self-contained HTML report with escaped content and embedded screenshots', () => {
    const tempRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), 'pw-friendly-report-'),
    );
    try {
      const fakePngBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

      const reportInput: UserFriendlyReportInput = {
        serverKey: 'qa',
        serverName: 'QA Primary Server',
        environment: 'QA',
        baseUrl: 'https://qa.taxilla.com',
        startedAt: new Date(2026, 10, 27, 19, 25, 0),
        totalDurationMs: 42300,
        tests: [
          {
            id: 'tc-1',
            index: 1,
            title: 'TC-EWB-01: Create Transformation <script>alert(1)</script>',
            suite: 'AppTesting1 Manual End-to-End Suite',
            file: 'tests/e2e/AppTesting1.spec.ts',
            projectName: 'chromium',
            tags: ['@ewb'],
            status: 'passed',
            rawStatus: 'passed',
            durationMs: 12300,
            retries: 0,
            steps: [
              {
                title: '1. Open AppTesting1 app',
                status: 'passed',
                durationMs: 4200,
                depth: 0,
              },
            ],
            screenshots: [],
          },
          {
            id: 'tc-2',
            index: 2,
            title: 'TC-EWB-02: Submit Record',
            suite: 'AppTesting1 Manual End-to-End Suite',
            file: 'tests/e2e/AppTesting1.spec.ts',
            projectName: 'chromium',
            tags: ['@ewb'],
            status: 'failed',
            rawStatus: 'failed',
            durationMs: 30000,
            retries: 1,
            steps: [
              {
                title: 'Click Save button',
                status: 'failed',
                durationMs: 15000,
                error: 'Timeout waiting for locator("#save")',
                depth: 0,
              },
            ],
            failure: explainFailure('Timeout waiting for locator("#save")'),
            screenshots: [
              {
                name: 'Failure Screenshot',
                dataUri: `data:image/png;base64,${fakePngBase64}`,
              },
            ],
          },
        ],
      };

      const written = writeUserFriendlyHtmlReport({
        projectRoot: tempRoot,
        report: reportInput,
      });

      expect(written.reportFile).toBe(
        path.join(
          tempRoot,
          'playwright-reports',
          'QA_2026-11-27_19-25-00.html',
        ),
      );
      expect(fs.existsSync(written.reportFile)).toBe(true);
      expect(
        fs.existsSync(path.join(tempRoot, 'playwright-reports', 'data')),
      ).toBe(false);
      expect(
        fs.existsSync(path.join(tempRoot, 'playwright-report', 'index.html')),
      ).toBe(false);

      const html = buildUserFriendlyHtml(reportInput);
      expect(html).toContain('Test Execution Summary Report');
      expect(html).toContain('Server: QA (QA)');
      expect(html).toContain('50%');
      expect(html).toContain(
        'TC-EWB-01: Create Transformation &lt;script&gt;alert(1)&lt;/script&gt;',
      );
      expect(html).not.toContain('Create Transformation <script>');
      expect(html).toContain('TC-EWB-02: Submit Record');
      expect(html).toContain('Page Element Not Found or Not Ready');
      expect(html).toContain(`data:image/png;base64,${fakePngBase64}`);
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
