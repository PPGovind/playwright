import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  archivePlaywrightReport,
  buildServerReportName,
  formatReportTimestamp,
  sanitizeServerTag,
} from '../../src/utils/playwrightReportArchiver.js';

test.describe('Playwright Report Archiver Unit Tests', () => {
  test('sanitizes server keys and URLs into uppercase filename-safe tags', () => {
    expect(sanitizeServerTag('qa')).toBe('QA');
    expect(sanitizeServerTag('fr.qa')).toBe('FR_QA');
    expect(sanitizeServerTag('sa.qa')).toBe('SA_QA');
    expect(sanitizeServerTag('emg-qa')).toBe('EMG_QA');
    expect(sanitizeServerTag('uat')).toBe('UAT');
    expect(sanitizeServerTag('live')).toBe('LIVE');
    expect(sanitizeServerTag('https://custom-erp.mycorp.internal')).toBe(
      'CUSTOM_ERP_MYCORP_INTERNAL',
    );
    expect(sanitizeServerTag('   ')).toBe('QA');
  });

  test('formats date timestamp and combines with server tag', () => {
    const fixedDate = new Date(2026, 10, 27, 9, 5, 3);
    expect(formatReportTimestamp(fixedDate)).toBe('2026-11-27_09-05-03');
    expect(buildServerReportName('qa', fixedDate)).toBe(
      'QA_2026-11-27_09-05-03',
    );
    expect(buildServerReportName('fr.qa', fixedDate)).toBe(
      'FR_QA_2026-11-27_09-05-03',
    );
  });

  test('archives report directly as playwright-reports/<Server>_<Timestamp>.html while keeping index.html intact', () => {
    const tempRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), 'pw-report-archiver-'),
    );
    try {
      const sourceDir = path.join(tempRoot, 'playwright-report');
      const dataDir = path.join(sourceDir, 'data');
      const traceDir = path.join(sourceDir, 'trace');
      fs.mkdirSync(dataDir, { recursive: true });
      fs.mkdirSync(traceDir, { recursive: true });

      fs.writeFileSync(
        path.join(sourceDir, 'index.html'),
        '<html><body>Mock Playwright Report</body></html>',
        'utf-8',
      );
      fs.writeFileSync(path.join(dataDir, 'asset.dat'), 'mock-data', 'utf-8');
      fs.writeFileSync(
        path.join(traceDir, 'index.html'),
        '<html>Trace</html>',
        'utf-8',
      );

      const fixedDate = new Date(2026, 10, 27, 18, 45, 30);
      const firstResult = archivePlaywrightReport({
        projectRoot: tempRoot,
        serverKey: 'qa',
        date: fixedDate,
      });

      expect(firstResult).not.toBeNull();
      expect(firstResult!.reportName).toBe('QA_2026-11-27_18-45-30');
      expect(firstResult!.reportDir).toBe(
        path.join(tempRoot, 'playwright-reports'),
      );
      expect(firstResult!.reportFile).toBe(
        path.join(
          tempRoot,
          'playwright-reports',
          'QA_2026-11-27_18-45-30.html',
        ),
      );

      expect(fs.existsSync(firstResult!.reportFile)).toBe(true);
      expect(
        fs.existsSync(path.join(firstResult!.reportDir, 'index.html')),
      ).toBe(false);
      expect(
        fs.existsSync(path.join(firstResult!.reportDir, 'data', 'asset.dat')),
      ).toBe(true);
      expect(
        fs.existsSync(path.join(firstResult!.reportDir, 'trace', 'index.html')),
      ).toBe(true);

      // Original playwright-report/index.html remains untouched
      expect(fs.existsSync(path.join(sourceDir, 'index.html'))).toBe(true);

      // Same-second collision produces _1 suffix without overwriting
      const secondResult = archivePlaywrightReport({
        projectRoot: tempRoot,
        serverKey: 'qa',
        date: fixedDate,
      });
      expect(secondResult).not.toBeNull();
      expect(secondResult!.reportName).toBe('QA_2026-11-27_18-45-30_1');
      expect(secondResult!.reportFile).toBe(
        path.join(
          tempRoot,
          'playwright-reports',
          'QA_2026-11-27_18-45-30_1.html',
        ),
      );
      expect(fs.existsSync(secondResult!.reportFile)).toBe(true);
      expect(fs.existsSync(firstResult!.reportFile)).toBe(true);
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  test('returns null when source playwright-report/index.html does not exist', () => {
    const tempRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), 'pw-report-missing-'),
    );
    try {
      const result = archivePlaywrightReport({
        projectRoot: tempRoot,
        serverKey: 'qa',
      });
      expect(result).toBeNull();
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
