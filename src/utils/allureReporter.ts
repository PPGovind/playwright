import * as allure from 'allure-js-commons';
import { ContentType, Severity } from 'allure-js-commons';
import type { Page } from '@playwright/test';

/**
 * Metadata options for setting up test level metadata in Allure.
 */
export interface AllureTestMetadata {
  parentSuite?: string;
  epic?: string;
  feature?: string;
  story?: string;
  owner?: string;
  severity?: Severity;
  tags?: string[];
  description?: string;
  issue?: string;
  tmsLink?: string;
}

/**
 * Metric row for executive summary cards.
 */
export interface SummaryCardRow {
  label: string;
  value: string | number;
}

/**
 * Enterprise Allure Reporter Utility
 *
 * Provides dynamic, human-readable reporting capabilities including:
 * - Declarative test metadata configuration
 * - High-visibility Pass / Failure Markdown diagnostic cards
 * - Plain-English defect summaries and root-cause explanations
 * - Inline milestone and failure screenshots
 * - Diagnostic JSON and Markdown attachments
 */
export class AllureReporter {
  /**
   * Sets structured metadata on the currently executing Allure test.
   */
  static async setMetadata(meta: AllureTestMetadata): Promise<void> {
    try {
      if (meta.parentSuite) await allure.parentSuite(meta.parentSuite);
      if (meta.epic) await allure.epic(meta.epic);
      if (meta.feature) await allure.feature(meta.feature);
      if (meta.story) await allure.story(meta.story);
      if (meta.owner) await allure.owner(meta.owner);
      if (meta.severity) await allure.severity(meta.severity);
      if (meta.description) await allure.description(meta.description);
      if (meta.issue) await allure.issue(meta.issue, meta.issue);
      if (meta.tmsLink) await allure.link(meta.tmsLink, 'TMS');
      if (meta.tags && meta.tags.length > 0) {
        for (const t of meta.tags) {
          await allure.tag(t);
        }
      }
    } catch {
      // Gracefully handle environments without active Allure listener
    }
  }

  /**
   * Attaches a formatted, human-readable Pass Summary Card to the test.
   */
  static async attachPassCard(
    title: string,
    rows: SummaryCardRow[],
    verdictMessage = 'passed: All stability & functional verifications passed cleanly.',
  ): Promise<void> {
    const tableRows = rows
      .map((r) => `| **${r.label}** | ${r.value} |`)
      .join('\n');

    const markdown = [
      `### 🟢 ${title}`,
      ``,
      `> **Verdict**: ${verdictMessage}`,
      ``,
      `| Field / Metric | Recorded Value |`,
      `|:---|:---|`,
      tableRows,
      ``,
      `*Generated at: ${new Date().toLocaleString()}*`,
    ].join('\n');

    await this.attachMarkdown(`${title} - Pass Card`, markdown);
  }

  /**
   * Attaches a high-visibility Failure Diagnostics Card explaining what went wrong in plain English.
   */
  static async attachFailureCard(
    testTitle: string,
    error: Error | string,
    context?: {
      stepName?: string;
      url?: string;
      durationMs?: number;
      retry?: number;
      diagnostics?: string;
    },
  ): Promise<void> {
    const rawMessage =
      typeof error === 'string' ? error : error?.message || 'Unknown error';
    const cleanError = this.sanitizeErrorMessage(rawMessage);
    const classification = this.classifyFailure(rawMessage);

    const markdown = [
      `# 🔴 Test Execution Failed - Diagnostics Summary`,
      ``,
      `> **Status**: FAILED`,
      `> **Classification**: ${classification.badge} **${classification.category}**`,
      ``,
      `## 📋 Incident Overview`,
      `| Parameter | Value |`,
      `|:---|:---|`,
      `| **Test Case** | ${testTitle} |`,
      `| **Failed Step** | ${context?.stepName || 'Test Execution / Assertion'} |`,
      `| **Active Page URL** | \`${context?.url || 'N/A'}\` |`,
      `| **Duration** | ${context?.durationMs ? `${(context.durationMs / 1000).toFixed(1)}s` : 'N/A'} |`,
      `| **Retry Count** | ${context?.retry ?? 0} |`,
      ``,
      `## 🔍 Plain-English Defect Summary`,
      `${classification.plainEnglishSummary}`,
      ``,
      `## ⚠️ Exact Error Message`,
      '```text',
      cleanError,
      '```',
      ``,
      context?.diagnostics
        ? `## 📊 Watchdog Stability Diagnostics\n\`\`\`text\n${context.diagnostics}\n\`\`\`\n`
        : '',
      `## 🛠️ Recommended Next Steps`,
      `${classification.recommendedAction}`,
      ``,
      `*Incident logged at: ${new Date().toISOString()}*`,
    ].join('\n');

    await this.attachMarkdown('🔴 Failure Diagnostics Card', markdown);
  }

  /**
   * Attaches an executive summary card with arbitrary KPI rows and optional verdict.
   */
  static async attachSummaryCard(
    title: string,
    rows: SummaryCardRow[],
    verdict?: { pass: boolean; message: string },
  ): Promise<void> {
    const icon = verdict ? (verdict.pass ? '🟢' : '🔴') : '📊';
    const tableRows = rows
      .map((r) => `| **${r.label}** | ${r.value} |`)
      .join('\n');

    const markdown = [
      `### ${icon} ${title}`,
      ``,
      verdict ? `> **Verdict**: ${verdict.message}\n` : '',
      `| Key Metric | Measurement |`,
      `|:---|:---|`,
      tableRows,
      ``,
      `*Recorded at: ${new Date().toLocaleString()}*`,
    ].join('\n');

    await this.attachMarkdown(`${title}`, markdown);
  }

  /**
   * Attaches arbitrary Markdown text as an Allure attachment.
   */
  static async attachMarkdown(name: string, content: string): Promise<void> {
    try {
      await allure.attachment(name, content, 'text/markdown');
    } catch {
      // Fallback
    }
  }

  /**
   * Attaches a JSON object with indentation as an Allure attachment.
   */
  static async attachJson(name: string, data: unknown): Promise<void> {
    try {
      const formatted = JSON.stringify(data, null, 2);
      await allure.attachment(name, formatted, ContentType.JSON);
    } catch {
      // Fallback
    }
  }

  /**
   * Attaches a full-page screenshot of the active page to Allure.
   */
  static async attachScreenshot(
    page: Page,
    name = 'Screenshot',
  ): Promise<void> {
    try {
      const buffer = await page.screenshot({ fullPage: true });
      await allure.attachment(name, buffer, ContentType.PNG);
    } catch {
      // Ignore if page is already closed or destroyed
    }
  }

  /**
   * Attaches an existing screenshot image buffer to Allure.
   */
  static async attachScreenshotBuffer(
    name: string,
    buffer: Buffer,
  ): Promise<void> {
    try {
      await allure.attachment(name, buffer, ContentType.PNG);
    } catch {
      // Ignore
    }
  }

  /**
   * Wraps a function in an Allure step and Playwright test step.
   */
  static async step<T>(title: string, stepFn: () => Promise<T>): Promise<T> {
    return await allure.step(title, async () => {
      return await stepFn();
    });
  }

  /**
   * Cleans technical error stack noise to present readable assertions to stakeholders.
   */
  private static sanitizeErrorMessage(errorText: string): string {
    const lines = errorText.split('\n');
    // Retain first 15 lines before generic framework internal trace
    return lines
      .slice(0, 15)
      .join('\n')
      .replace(/at\s+.*node_modules.*/g, '')
      .trim();
  }

  /**
   * Classifies error messages into user-understandable failure categories.
   */
  private static classifyFailure(message: string): {
    badge: string;
    category: string;
    plainEnglishSummary: string;
    recommendedAction: string;
  } {
    const lower = message.toLowerCase();

    if (
      lower.includes('infinite loading') ||
      lower.includes('spinner') ||
      lower.includes('loader')
    ) {
      return {
        badge: '⏳',
        category: 'Product Defect: Infinite Loading State',
        plainEnglishSummary:
          'The application UI remained in an ongoing loading/spinner state and failed to dismiss within the allowed SLA timeout.',
        recommendedAction:
          'Inspect the application network requests (e.g. backend transaction query API) to check if the request stalled, returned an empty payload, or hung.',
      };
    }

    if (lower.includes('blinking') || lower.includes('micro-blinking')) {
      return {
        badge: '🔴',
        category: 'Product Defect: Micro-Blinking / DOM Churn',
        plainEnglishSummary:
          'High-frequency layout oscillating / micro-blinking (every 300–400ms) or rapid DOM subtree replacements were detected on table headers.',
        recommendedAction:
          'Investigate Angular change-detection loops or continuous background polling triggers causing table re-renders.',
      };
    }

    if (lower.includes('reload') || lower.includes('auto-refresh')) {
      return {
        badge: '🔄',
        category: 'Product Defect: Unexpected Page Reload Loop',
        plainEnglishSummary:
          'The application unexpectedly triggered a real browser full-page reload or URL refresh during user interaction.',
        recommendedAction:
          'Check SPA routing logic and form submission triggers to prevent unhandled browser form submissions or URL resets.',
      };
    }

    if (lower.includes('timeout') && lower.includes('waiting for locator')) {
      return {
        badge: '⚠️',
        category: 'Test / Locator Mismatch',
        plainEnglishSummary:
          'A targeted UI element could not be found or did not become visible within the expected timeout.',
        recommendedAction:
          'Review the application DOM structure to verify if the element selector, label, or accessibility attribute changed.',
      };
    }

    if (
      lower.includes('502') ||
      lower.includes('504') ||
      lower.includes('net::err')
    ) {
      return {
        badge: '🌐',
        category: 'Infrastructure / Network Error',
        plainEnglishSummary:
          'The server or network proxy failed to respond (Bad Gateway / Gateway Timeout / Connection Reset).',
        recommendedAction:
          'Verify that the target server and backend gateway services are operational and accessible.',
      };
    }

    if (
      lower.includes('401') ||
      lower.includes('403') ||
      lower.includes('auth')
    ) {
      return {
        badge: '🔐',
        category: 'Authentication / Authorization Issue',
        plainEnglishSummary:
          'Authentication failed or user session expired during test execution.',
        recommendedAction:
          'Check user credentials in .env and verify that the authentication setup (auth.setup.ts) succeeded.',
      };
    }

    return {
      badge: '❌',
      category: 'Functional / Assertion Failure',
      plainEnglishSummary:
        'A functional expectation or validation assertion did not match the actual application response.',
      recommendedAction:
        'Compare the expected business outcome against the actual state shown in the failure screenshot.',
    };
  }
}
