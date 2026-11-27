import type {
  FullConfig,
  FullResult,
  Reporter,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';
import { execSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { env } from '../config/env.js';
import {
  toReportTestCaseEntry,
  writeUserFriendlyHtmlReport,
  type ReportTestCaseEntry,
} from '../utils/userFriendlyHtmlReport.js';

const require = createRequire(import.meta.url);

/**
 * Opens a local file or URL in the user's default browser without blocking Node exit.
 */
async function openInDefaultBrowser(targetPath: string): Promise<void> {
  try {
    const utilsBundle = require('playwright-core/lib/utilsBundle') as {
      open?: (url: string) => Promise<unknown>;
    };
    if (typeof utilsBundle?.open === 'function') {
      await utilsBundle.open(targetPath);
      return;
    }
  } catch {
    // Fall back to OS shell launcher below
  }

  if (process.platform === 'win32') {
    const cp = spawn('cmd.exe', ['/c', 'start', '', targetPath], {
      detached: true,
      stdio: 'ignore',
      windowsVerbatimArguments: true,
    });
    cp.unref();
  } else if (process.platform === 'darwin') {
    const cp = spawn('open', [targetPath], { detached: true, stdio: 'ignore' });
    cp.unref();
  } else {
    const cp = spawn('xdg-open', [targetPath], {
      detached: true,
      stdio: 'ignore',
    });
    cp.unref();
  }
}

/**
 * Custom Playwright Reporter that generates a single, user-friendly HTML report
 * containing all executed test cases at `playwright-reports/<SERVER>_<TIMESTAMP>.html`
 * and dynamically opens it in the user's default browser without duplicate reports.
 */
export default class AllureAutoReport implements Reporter {
  private readonly collectedTests = new Map<
    string,
    { test: TestCase; result: TestResult; order: number }
  >();
  private projectRoot = process.cwd();
  private nextOrder = 1;

  onBegin(config: FullConfig): void {
    this.projectRoot = config.rootDir
      ? path.resolve(config.rootDir, '..')
      : process.cwd();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const existing = this.collectedTests.get(test.id);
    const order = existing ? existing.order : this.nextOrder++;
    this.collectedTests.set(test.id, { test, result, order });
  }

  async onEnd(result: FullResult): Promise<void> {
    const projectRoot = process.cwd();

    // 1. Only generate duplicate Allure HTML dashboard if explicitly requested
    if (
      process.env.AUTO_ALLURE_GENERATE === 'true' &&
      process.env.SKIP_ALLURE_GENERATE !== 'true'
    ) {
      console.log(
        '\n\x1b[36m[AllureAutoReport]\x1b[0m Generating Allure report (AUTO_ALLURE_GENERATE=true)...',
      );

      const managerPath = path.resolve(projectRoot, 'scripts/allureManager.js');

      try {
        execSync(`node "${managerPath}" generate`, {
          cwd: projectRoot,
          stdio: 'inherit',
        });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn(
          `\x1b[33m[WARN]\x1b[0m Could not auto-generate Allure report: ${message}`,
        );
      }
    }

    // 2. Generate a single self-contained user-friendly HTML report with all test cases
    try {
      const serverKey =
        process.env.TARGET_SERVER?.trim() ||
        process.env.SERVER?.trim() ||
        env.serverKey ||
        'qa';

      const orderedEntries: ReportTestCaseEntry[] = Array.from(
        this.collectedTests.values(),
      )
        .sort((a, b) => a.order - b.order)
        .map((item, idx) =>
          toReportTestCaseEntry(
            item.test,
            item.result,
            idx + 1,
            this.projectRoot,
          ),
        );

      const generated = writeUserFriendlyHtmlReport({
        projectRoot,
        report: {
          serverKey,
          serverName: env.serverName,
          environment: env.environment,
          baseUrl: env.baseUrl,
          startedAt: result.startTime ?? new Date(),
          totalDurationMs: result.duration,
          tests: orderedEntries,
        },
      });

      console.log(
        `\n\x1b[32m✔ Generated user-friendly Playwright report (${orderedEntries.length} test case${orderedEntries.length === 1 ? '' : 's'}): ${generated.reportFile}\x1b[0m`,
      );

      const shouldAutoOpen =
        process.env.CI !== 'true' &&
        process.env.NO_AUTO_OPEN !== 'true' &&
        process.env.AUTO_OPEN !== 'false';

      if (shouldAutoOpen) {
        await openInDefaultBrowser(generated.reportFile);
        console.log(
          `\x1b[32m✔ Dynamically opened default browser for Playwright report: ${generated.reportFile}\x1b[0m\n`,
        );
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(
        `\x1b[33m[WARN]\x1b[0m Could not generate or open user-friendly Playwright report: ${message}`,
      );
    }
  }
}
