import type { TestCase, TestResult, TestStep } from '@playwright/test/reporter';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  buildServerReportName,
  resolveUniqueReportFile,
  sanitizeServerTag,
  type ArchivedPlaywrightReport,
} from './playwrightReportArchiver.js';

export type FriendlyTestStatus = 'passed' | 'failed' | 'skipped';

export interface ReportStepEntry {
  title: string;
  status: 'passed' | 'failed';
  durationMs: number;
  error?: string;
  depth: number;
}

export interface ReportScreenshot {
  name: string;
  dataUri: string;
}

export interface FailureExplanation {
  category: string;
  summary: string;
  suggestion: string;
  technicalDetails: string;
}

export interface ReportTestCaseEntry {
  id: string;
  index: number;
  title: string;
  suite: string;
  file: string;
  projectName: string;
  tags: string[];
  status: FriendlyTestStatus;
  rawStatus: string;
  durationMs: number;
  retries: number;
  steps: ReportStepEntry[];
  failure?: FailureExplanation;
  screenshots: ReportScreenshot[];
}

export interface UserFriendlyReportInput {
  serverKey: string;
  serverName: string;
  environment: string;
  baseUrl: string;
  startedAt: Date;
  totalDurationMs: number;
  tests: ReportTestCaseEntry[];
}

export interface WriteUserFriendlyHtmlReportOptions {
  projectRoot?: string;
  archiveRootDir?: string;
  date?: Date;
  report: UserFriendlyReportInput;
}

const ANSI_PATTERN = new RegExp(
  `${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`,
  'g',
);

export function stripAnsi(text: string): string {
  return text.replace(ANSI_PATTERN, '');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDuration(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs < 0) return '0ms';
  if (durationMs < 1000) return `${Math.round(durationMs)}ms`;
  const totalSeconds = durationMs / 1000;
  if (totalSeconds < 60) return `${totalSeconds.toFixed(1)}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  return `${minutes}m ${seconds}s`;
}

export function normalizeStatus(rawStatus: string): FriendlyTestStatus {
  if (rawStatus === 'passed') return 'passed';
  if (rawStatus === 'skipped') return 'skipped';
  return 'failed';
}

export function explainFailure(rawError: string): FailureExplanation {
  const clean = stripAnsi(rawError).trim();
  const lower = clean.toLowerCase();

  if (
    lower.includes('blinking') ||
    lower.includes('automatic reload') ||
    lower.includes('full page reload')
  ) {
    return {
      category: 'UI Instability / Micro-Blinking',
      summary:
        'The page unexpectedly reloaded or flickered repeatedly while the test was interacting with it.',
      suggestion:
        'Check recent UI state updates, polling calls, or auto-refresh handlers on this screen.',
      technicalDetails: clean,
    };
  }

  if (
    lower.includes('infinite loading') ||
    lower.includes('spinner') ||
    lower.includes('loader')
  ) {
    return {
      category: 'Screen Stuck Loading',
      summary:
        'A loading spinner or overlay stayed visible too long and blocked the page from becoming ready.',
      suggestion:
        'Verify backend API response times and ensure loading indicators close on both success and error.',
      technicalDetails: clean,
    };
  }

  if (
    lower.includes('502') ||
    lower.includes('504') ||
    lower.includes('net::err_') ||
    lower.includes('connection reset') ||
    lower.includes('econnrefused')
  ) {
    return {
      category: 'Network / Server Unavailable',
      summary:
        'The application server could not be reached or returned a gateway/network error during the test.',
      suggestion:
        'Check if the target server environment is running and reachable from this machine.',
      technicalDetails: clean,
    };
  }

  if (
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('unauthorized') ||
    lower.includes('forbidden') ||
    lower.includes('login failed')
  ) {
    return {
      category: 'Login / Access Permission Issue',
      summary:
        'Authentication failed or the active user does not have permission to view or perform this action.',
      suggestion:
        'Confirm the server credentials in .env and user role permissions on the target server.',
      technicalDetails: clean,
    };
  }

  if (
    lower.includes('waiting for locator') ||
    lower.includes('waiting for getby') ||
    lower.includes('locator.click') ||
    lower.includes('strict mode violation')
  ) {
    return {
      category: 'Page Element Not Found or Not Ready',
      summary:
        'The expected button, input, or label did not appear or become clickable in time.',
      suggestion:
        'Review the attached screenshot to verify whether the page navigated as expected or if the UI changed.',
      technicalDetails: clean,
    };
  }

  if (lower.includes('timed out') || lower.includes('timeout')) {
    return {
      category: 'Step Timed Out',
      summary:
        'An action or page load took longer than the configured timeout window.',
      suggestion:
        'Inspect the last completed step and screenshot to identify which screen or API call slowed down.',
      technicalDetails: clean,
    };
  }

  const firstLine =
    clean.split(/\r?\n/).find((line) => line.trim().length > 0) ||
    'The test did not match the expected outcome.';

  return {
    category: 'Assertion / Functional Check Failed',
    summary: firstLine,
    suggestion:
      'Compare the expected behavior against the actual screen state in the failure details or screenshot.',
    technicalDetails: clean,
  };
}

function collectFriendlySteps(
  steps: readonly TestStep[],
  depth = 0,
  out: ReportStepEntry[] = [],
): ReportStepEntry[] {
  for (const step of steps) {
    const isUserStep = step.category === 'test.step';
    const isFailedNonHook = step.error && step.category !== 'hook';

    if (isUserStep || isFailedNonHook) {
      out.push({
        title: step.title,
        status: step.error ? 'failed' : 'passed',
        durationMs: step.duration,
        error: step.error?.message ? stripAnsi(step.error.message) : undefined,
        depth: isUserStep ? depth : Math.max(depth, 0),
      });

      if (step.steps?.length && isUserStep) {
        collectFriendlySteps(step.steps, depth + 1, out);
      }
    } else if (step.steps?.length) {
      collectFriendlySteps(step.steps, depth, out);
    }
  }
  return out;
}

function extractInlineScreenshots(
  attachments: TestResult['attachments'],
): ReportScreenshot[] {
  const screenshots: ReportScreenshot[] = [];

  for (const attachment of attachments) {
    if (!attachment.contentType.startsWith('image/')) continue;

    let buffer: Buffer | undefined;
    if (attachment.body) {
      buffer = attachment.body;
    } else if (attachment.path && fs.existsSync(attachment.path)) {
      try {
        buffer = fs.readFileSync(attachment.path);
      } catch {
        buffer = undefined;
      }
    }

    if (buffer && buffer.length > 0) {
      screenshots.push({
        name: attachment.name || 'Screenshot',
        dataUri: `data:${attachment.contentType};base64,${buffer.toString('base64')}`,
      });
    }
  }

  return screenshots;
}

export function toReportTestCaseEntry(
  test: TestCase,
  result: TestResult,
  index: number,
  projectRoot: string,
): ReportTestCaseEntry {
  const titleSegments = test.titlePath().filter((s) => s.trim().length > 0);
  const projectName = titleSegments[0] || 'chromium';
  const suiteParts = titleSegments.slice(1, -1);
  const relativeFile = path
    .relative(projectRoot, test.location.file)
    .replace(/\\/g, '/');
  const suite =
    suiteParts.filter((part) => part !== relativeFile).join(' > ') ||
    relativeFile;

  const rawError =
    result.errors?.map((e) => e.message || e.stack || '').join('\n\n') ||
    result.error?.message ||
    result.error?.stack ||
    '';

  const status = normalizeStatus(result.status);

  return {
    id: test.id,
    index,
    title: test.title,
    suite,
    file: relativeFile,
    projectName,
    tags: [...test.tags],
    status,
    rawStatus: result.status,
    durationMs: result.duration,
    retries: result.retry,
    steps: collectFriendlySteps(result.steps),
    failure:
      status === 'failed' && rawError ? explainFailure(rawError) : undefined,
    screenshots: extractInlineScreenshots(result.attachments),
  };
}

function renderStatusBadge(status: FriendlyTestStatus): string {
  const labels: Record<FriendlyTestStatus, string> = {
    passed: 'PASSED',
    failed: 'FAILED',
    skipped: 'SKIPPED',
  };
  return `<span class="badge badge-${status}">${labels[status]}</span>`;
}

function renderTestCaseCard(tc: ReportTestCaseEntry): string {
  const openAttr = tc.status === 'failed' ? ' open' : '';
  const tagsHtml = tc.tags
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join('');
  const retryHtml =
    tc.retries > 0
      ? `<span class="retry-pill">Retried ${tc.retries}x</span>`
      : '';

  const stepsHtml =
    tc.steps.length > 0
      ? `<div class="section">
          <div class="section-title">Execution Steps (${tc.steps.length})</div>
          <ol class="steps-list">
            ${tc.steps
              .map(
                (
                  step,
                ) => `<li class="step-item step-${step.status}" style="margin-left:${Math.min(step.depth, 3) * 16}px">
                  <span class="step-icon">${step.status === 'passed' ? '✓' : '✕'}</span>
                  <span class="step-name">${escapeHtml(step.title)}</span>
                  <span class="step-time">${escapeHtml(formatDuration(step.durationMs))}</span>
                </li>`,
              )
              .join('')}
          </ol>
        </div>`
      : `<div class="section empty-note">Completed directly without sub-steps.</div>`;

  const failureHtml = tc.failure
    ? `<div class="section failure-box">
        <div class="failure-header">What Went Wrong — ${escapeHtml(tc.failure.category)}</div>
        <p class="failure-summary">${escapeHtml(tc.failure.summary)}</p>
        <p class="failure-tip"><strong>Suggested Check:</strong> ${escapeHtml(tc.failure.suggestion)}</p>
        <details class="tech-details">
          <summary>View technical error details</summary>
          <pre>${escapeHtml(tc.failure.technicalDetails)}</pre>
        </details>
      </div>`
    : '';

  const screenshotsHtml =
    tc.screenshots.length > 0
      ? `<div class="section">
          <div class="section-title">Screenshots (${tc.screenshots.length})</div>
          <div class="screenshots-grid">
            ${tc.screenshots
              .map(
                (shot) => `<figure class="screenshot-card">
                  <img src="${shot.dataUri}" alt="${escapeHtml(shot.name)}" class="zoomable-shot" loading="lazy" />
                  <figcaption>${escapeHtml(shot.name)}</figcaption>
                </figure>`,
              )
              .join('')}
          </div>
        </div>`
      : '';

  const searchText = escapeHtml(
    `${tc.title} ${tc.suite} ${tc.file} ${tc.tags.join(' ')} ${tc.failure?.summary ?? ''}`.toLowerCase(),
  );

  return `<details class="test-card status-${tc.status}" data-status="${tc.status}" data-search="${searchText}"${openAttr}>
    <summary class="test-summary">
      <div class="test-left">
        <span class="test-index">#${tc.index}</span>
        <div class="test-meta">
          <div class="test-title">${escapeHtml(tc.title)}</div>
          <div class="test-sub">
            <span>${escapeHtml(tc.suite)}</span>
            <span class="dot">•</span>
            <span>${escapeHtml(tc.file)}</span>
            <span class="dot">•</span>
            <span>${escapeHtml(tc.projectName)}</span>
            ${tagsHtml}
            ${retryHtml}
          </div>
        </div>
      </div>
      <div class="test-right">
        <span class="duration">${escapeHtml(formatDuration(tc.durationMs))}</span>
        ${renderStatusBadge(tc.status)}
        <span class="chevron" aria-hidden="true">▾</span>
      </div>
    </summary>
    <div class="test-body">
      ${failureHtml}
      ${stepsHtml}
      ${screenshotsHtml}
    </div>
  </details>`;
}

/**
 * Generates a single self-contained, user-friendly HTML report string containing
 * all executed test cases, plain-English failure explanations, and inline screenshots.
 */
export function buildUserFriendlyHtml(input: UserFriendlyReportInput): string {
  const serverTag = sanitizeServerTag(input.serverKey);
  const total = input.tests.length;
  const passed = input.tests.filter((t) => t.status === 'passed').length;
  const failed = input.tests.filter((t) => t.status === 'failed').length;
  const skipped = input.tests.filter((t) => t.status === 'skipped').length;
  const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;

  const passedPct = total > 0 ? (passed / total) * 100 : 0;
  const failedPct = total > 0 ? (failed / total) * 100 : 0;
  const skippedPct = total > 0 ? (skipped / total) * 100 : 0;

  const overallBannerClass =
    failed > 0
      ? 'banner-failed'
      : total === 0
        ? 'banner-neutral'
        : 'banner-passed';
  const overallBannerText =
    failed > 0
      ? `Attention Required: ${failed} of ${total} test case${failed === 1 ? '' : 's'} failed on ${serverTag}`
      : total === 0
        ? `No test cases were executed on ${serverTag}`
        : `All ${passed} of ${total} test case${total === 1 ? '' : 's'} passed cleanly on ${serverTag}`;

  const runDateDisplay = input.startedAt.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });

  const testCardsHtml =
    input.tests.length > 0
      ? input.tests.map(renderTestCaseCard).join('\n')
      : '<div class="empty-state">No test cases matched this run.</div>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(serverTag)} Test Execution Report</title>
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-alt: #f1f5f9;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #64748b;
      --pass: #15803d;
      --pass-bg: #dcfce7;
      --fail: #b91c1c;
      --fail-bg: #fee2e2;
      --skip: #b45309;
      --skip-bg: #fef3c7;
      --accent: #2563eb;
      --accent-soft: #eff6ff;
      --shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    .container {
      max-width: 1180px;
      margin: 0 auto;
      padding: 24px 20px 48px;
    }
    .header {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 22px 24px;
      box-shadow: var(--shadow);
      margin-bottom: 16px;
    }
    .header-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }
    h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
    }
    .server-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--accent-soft);
      color: var(--accent);
      border: 1px solid #bfdbfe;
      padding: 6px 14px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 13px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 10px 18px;
      font-size: 13px;
      color: var(--muted);
    }
    .meta-grid strong { color: var(--text); font-weight: 600; }
    .banner {
      border-radius: 12px;
      padding: 14px 18px;
      font-weight: 600;
      font-size: 15px;
      margin-bottom: 16px;
      border: 1px solid transparent;
    }
    .banner-passed { background: var(--pass-bg); color: var(--pass); border-color: #bbf7d0; }
    .banner-failed { background: var(--fail-bg); color: var(--fail); border-color: #fecaca; }
    .banner-neutral { background: var(--surface-alt); color: var(--muted); border-color: var(--border); }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }
    .kpi {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      box-shadow: var(--shadow);
    }
    .kpi-label { font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); font-weight: 600; }
    .kpi-value { font-size: 28px; font-weight: 700; margin-top: 4px; }
    .kpi-pass .kpi-value { color: var(--pass); }
    .kpi-fail .kpi-value { color: var(--fail); }
    .kpi-skip .kpi-value { color: var(--skip); }
    .progress-bar {
      height: 10px;
      background: var(--surface-alt);
      border-radius: 999px;
      overflow: hidden;
      display: flex;
      margin-bottom: 18px;
      border: 1px solid var(--border);
    }
    .seg-pass { background: #22c55e; }
    .seg-fail { background: #ef4444; }
    .seg-skip { background: #f59e0b; }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px 14px;
      margin-bottom: 14px;
      box-shadow: var(--shadow);
    }
    .filter-group, .action-group { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .btn {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      padding: 7px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn:hover { background: var(--surface-alt); }
    .btn.active { background: var(--accent); color: #ffffff; border-color: var(--accent); }
    .search-input {
      min-width: 240px;
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 13px;
      outline: none;
    }
    .search-input:focus { border-color: var(--accent); }
    .test-list { display: flex; flex-direction: column; gap: 10px; }
    .test-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-left: 4px solid var(--border);
      border-radius: 10px;
      box-shadow: var(--shadow);
      overflow: hidden;
    }
    .test-card.status-passed { border-left-color: #22c55e; }
    .test-card.status-failed { border-left-color: #ef4444; }
    .test-card.status-skipped { border-left-color: #f59e0b; }
    .test-summary {
      list-style: none;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      padding: 14px 16px;
      cursor: pointer;
    }
    .test-summary::-webkit-details-marker { display: none; }
    .test-summary:hover { background: #f8fafc; }
    .test-left { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
    .test-index {
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
      background: var(--surface-alt);
      border-radius: 6px;
      padding: 3px 8px;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .test-meta { min-width: 0; }
    .test-title { font-weight: 600; font-size: 15px; color: var(--text); word-break: break-word; }
    .test-sub {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: 4px;
      font-size: 12px;
      color: var(--muted);
    }
    .dot { opacity: 0.5; }
    .tag {
      background: #eef2ff;
      color: #4338ca;
      padding: 1px 7px;
      border-radius: 999px;
      font-weight: 600;
      font-size: 11px;
    }
    .retry-pill {
      background: #fef3c7;
      color: #92400e;
      padding: 1px 7px;
      border-radius: 999px;
      font-weight: 600;
      font-size: 11px;
    }
    .test-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
    .duration { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
    .badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.03em;
    }
    .badge-passed { background: var(--pass-bg); color: var(--pass); }
    .badge-failed { background: var(--fail-bg); color: var(--fail); }
    .badge-skipped { background: var(--skip-bg); color: var(--skip); }
    .chevron { color: var(--muted); transition: transform 0.15s ease; }
    details[open] > summary .chevron { transform: rotate(180deg); }
    .test-body {
      border-top: 1px solid var(--border);
      padding: 14px 18px 18px;
      background: #fcfdff;
    }
    .section { margin-top: 12px; }
    .section:first-child { margin-top: 0; }
    .section-title { font-size: 13px; font-weight: 700; color: var(--text); margin-bottom: 8px; }
    .empty-note { font-size: 13px; color: var(--muted); }
    .steps-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; }
    .step-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      padding: 6px 10px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
    }
    .step-passed .step-icon { color: var(--pass); font-weight: 700; }
    .step-failed .step-icon { color: var(--fail); font-weight: 700; }
    .step-failed { border-color: #fecaca; background: #fff5f5; }
    .step-name { flex: 1; }
    .step-time { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
    .failure-box {
      background: #fff5f5;
      border: 1px solid #fecaca;
      border-radius: 10px;
      padding: 12px 14px;
    }
    .failure-header { font-weight: 700; color: var(--fail); font-size: 14px; margin-bottom: 6px; }
    .failure-summary { margin: 0 0 6px; font-size: 14px; color: var(--text); }
    .failure-tip { margin: 0 0 8px; font-size: 13px; color: #7f1d1d; }
    .tech-details summary { cursor: pointer; font-size: 12px; font-weight: 600; color: var(--muted); }
    .tech-details pre {
      margin: 8px 0 0;
      padding: 10px;
      background: #0f172a;
      color: #e2e8f0;
      border-radius: 8px;
      font-size: 12px;
      overflow-x: auto;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .screenshots-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 12px;
    }
    .screenshot-card {
      margin: 0;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px;
      background: var(--surface);
    }
    .screenshot-card img {
      width: 100%;
      height: auto;
      border-radius: 6px;
      cursor: zoom-in;
      display: block;
    }
    .screenshot-card figcaption {
      margin-top: 6px;
      font-size: 12px;
      color: var(--muted);
      text-align: center;
    }
    .modal {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.85);
      align-items: center;
      justify-content: center;
      z-index: 9999;
      padding: 24px;
    }
    .modal.open { display: flex; }
    .modal img { max-width: 95vw; max-height: 92vh; border-radius: 8px; }
    .empty-state {
      text-align: center;
      padding: 32px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      color: var(--muted);
    }
    .no-results { display: none; }
    @media print {
      .toolbar { display: none; }
      body { background: #ffffff; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <div class="header-top">
        <h1>Test Execution Summary Report</h1>
        <span class="server-pill">Server: ${escapeHtml(serverTag)} (${escapeHtml(input.environment)})</span>
      </div>
      <div class="meta-grid">
        <div><strong>Server Name:</strong> ${escapeHtml(input.serverName)}</div>
        <div><strong>Target URL:</strong> ${escapeHtml(input.baseUrl)}</div>
        <div><strong>Executed On:</strong> ${escapeHtml(runDateDisplay)}</div>
        <div><strong>Total Duration:</strong> ${escapeHtml(formatDuration(input.totalDurationMs))}</div>
      </div>
    </header>

    <div class="banner ${overallBannerClass}">${escapeHtml(overallBannerText)}</div>

    <section class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Total Test Cases</div><div class="kpi-value">${total}</div></div>
      <div class="kpi kpi-pass"><div class="kpi-label">Passed</div><div class="kpi-value">${passed}</div></div>
      <div class="kpi kpi-fail"><div class="kpi-label">Failed</div><div class="kpi-value">${failed}</div></div>
      <div class="kpi kpi-skip"><div class="kpi-label">Skipped</div><div class="kpi-value">${skipped}</div></div>
      <div class="kpi"><div class="kpi-label">Pass Rate</div><div class="kpi-value">${passRate}%</div></div>
    </section>

    <div class="progress-bar" aria-label="Pass rate breakdown">
      <div class="seg-pass" style="width:${passedPct.toFixed(2)}%"></div>
      <div class="seg-fail" style="width:${failedPct.toFixed(2)}%"></div>
      <div class="seg-skip" style="width:${skippedPct.toFixed(2)}%"></div>
    </div>

    <div class="toolbar">
      <div class="filter-group">
        <button class="btn active" data-filter="all">All (${total})</button>
        <button class="btn" data-filter="passed">Passed (${passed})</button>
        <button class="btn" data-filter="failed">Failed (${failed})</button>
        <button class="btn" data-filter="skipped">Skipped (${skipped})</button>
      </div>
      <div class="action-group">
        <input id="searchBox" class="search-input" type="search" placeholder="Search test case or suite..." />
        <button id="expandAllBtn" class="btn" type="button">Expand All</button>
        <button id="collapseAllBtn" class="btn" type="button">Collapse All</button>
        <button class="btn" type="button" onclick="window.print()">Print / PDF</button>
      </div>
    </div>

    <main id="testList" class="test-list">
      ${testCardsHtml}
    </main>
    <div id="noResults" class="empty-state no-results">No test cases match your search or status filter.</div>
  </div>

  <div id="shotModal" class="modal" role="dialog" aria-modal="true">
    <img id="shotModalImg" alt="Zoomed screenshot" />
  </div>

  <script>
    (function () {
      var activeFilter = 'all';
      var searchBox = document.getElementById('searchBox');
      var cards = Array.prototype.slice.call(document.querySelectorAll('.test-card'));
      var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
      var noResults = document.getElementById('noResults');

      function applyFilters() {
        var query = (searchBox.value || '').trim().toLowerCase();
        var visibleCount = 0;

        cards.forEach(function (card) {
          var status = card.getAttribute('data-status');
          var haystack = card.getAttribute('data-search') || '';
          var matchesFilter = activeFilter === 'all' || status === activeFilter;
          var matchesQuery = !query || haystack.indexOf(query) !== -1;
          var show = matchesFilter && matchesQuery;
          card.style.display = show ? '' : 'none';
          if (show) visibleCount++;
        });

        if (noResults) {
          noResults.style.display = cards.length > 0 && visibleCount === 0 ? 'block' : 'none';
        }
      }

      filterButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeFilter = btn.getAttribute('data-filter') || 'all';
          filterButtons.forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          applyFilters();
        });
      });

      searchBox.addEventListener('input', applyFilters);

      document.getElementById('expandAllBtn').addEventListener('click', function () {
        cards.forEach(function (c) { c.open = true; });
      });

      document.getElementById('collapseAllBtn').addEventListener('click', function () {
        cards.forEach(function (c) { c.open = false; });
      });

      var modal = document.getElementById('shotModal');
      var modalImg = document.getElementById('shotModalImg');
      document.addEventListener('click', function (ev) {
        var target = ev.target;
        if (target && target.classList && target.classList.contains('zoomable-shot')) {
          modalImg.src = target.src;
          modal.classList.add('open');
        } else if (target === modal || target === modalImg) {
          modal.classList.remove('open');
        }
      });
    })();
  </script>
</body>
</html>
`;
}

/**
 * Writes a single self-contained user-friendly HTML report to
 * `playwright-reports/<SERVER>_<YYYY-MM-DD_HH-mm-ss>.html`.
 */
export function writeUserFriendlyHtmlReport(
  options: WriteUserFriendlyHtmlReportOptions,
): ArchivedPlaywrightReport {
  const projectRoot = options.projectRoot ?? process.cwd();
  const archiveRootDir =
    options.archiveRootDir ?? path.resolve(projectRoot, 'playwright-reports');
  fs.mkdirSync(archiveRootDir, { recursive: true });

  const baseName = buildServerReportName(
    options.report.serverKey,
    options.date ?? options.report.startedAt,
  );
  const { reportName, reportFile } = resolveUniqueReportFile(
    archiveRootDir,
    baseName,
  );

  const html = buildUserFriendlyHtml(options.report);
  fs.writeFileSync(reportFile, html, 'utf-8');

  return {
    reportName,
    reportDir: archiveRootDir,
    reportFile,
  };
}
