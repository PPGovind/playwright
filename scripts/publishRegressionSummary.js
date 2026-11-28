#!/usr/bin/env node

/**
 * Consolidated Regression Report & Summary Publisher
 *
 * Aggregates Playwright JSON test results across all dynamically executed
 * server targets into a Markdown executive summary and webhook JSON payload.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);

/**
 * Recursively collects failed test entries from Playwright JSON suites.
 * @param {Array<any>} suites
 * @param {Array<{ title: string, message: string }>} [acc]
 * @returns {Array<{ title: string, message: string }>}
 */
export function collectSuiteFailures(suites = [], acc = []) {
  for (const suite of suites) {
    for (const spec of suite.specs || []) {
      for (const testEntry of spec.tests || []) {
        if (testEntry.status === 'unexpected') {
          const lastResult = (testEntry.results || []).slice(-1)[0];
          const message = String(lastResult?.error?.message || 'Test failed')
            .split('\n')[0]
            .slice(0, 200);
          acc.push({ title: spec.title || 'Unnamed test', message });
        }
      }
    }
    collectSuiteFailures(suite.suites || [], acc);
  }
  return acc;
}

/**
 * Recursively locates all `results.json` files under a root directory.
 * @param {string} rootDir
 * @returns {string[]}
 */
export function findResultJsonFiles(rootDir) {
  if (!fs.existsSync(rootDir)) return [];
  const discovered = [];

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name === 'results.json') {
        discovered.push(fullPath);
      }
    }
  };

  walk(rootDir);
  return discovered.sort();
}

/**
 * Infers a server label from a downloaded artifact path or directory name.
 * Matches `playwright-test-results-<server>-attempt-<n>/results.json` or falls back to parent dir.
 * @param {string} filePath
 * @returns {string}
 */
export function inferServerFromPath(filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  const match = normalized.match(
    /playwright-test-results-(.+?)-attempt-\d+\//i,
  );
  if (match && match[1]) {
    return match[1];
  }
  const parent = path.basename(path.dirname(filePath));
  return parent === 'test-results' ? 'default' : parent;
}

/**
 * Aggregates one or more Playwright JSON result files into per-server & overall metrics.
 *
 * @param {Array<{ server: string, data: any }>} entries
 */
export function aggregateServerResults(entries) {
  const servers = [];
  const totals = {
    total: 0,
    passed: 0,
    failed: 0,
    flaky: 0,
    skipped: 0,
    durationMs: 0,
  };

  for (const { server, data } of entries) {
    const stats = data?.stats || {};
    const passed = stats.expected || 0;
    const failed = stats.unexpected || 0;
    const flaky = stats.flaky || 0;
    const skipped = stats.skipped || 0;
    const total = passed + failed + flaky + skipped;
    const durationMs = stats.duration || 0;
    const passRate =
      total > 0 ? (((passed + flaky) / total) * 100).toFixed(1) : '0.0';
    const failures = collectSuiteFailures(data?.suites || []);

    servers.push({
      server,
      total,
      passed,
      failed,
      flaky,
      skipped,
      passRate,
      durationSec: (durationMs / 1000).toFixed(1),
      failures,
    });

    totals.total += total;
    totals.passed += passed;
    totals.failed += failed;
    totals.flaky += flaky;
    totals.skipped += skipped;
    totals.durationMs += durationMs;
  }

  const overallPassRate =
    totals.total > 0
      ? (((totals.passed + totals.flaky) / totals.total) * 100).toFixed(1)
      : '0.0';

  return {
    servers,
    totals: {
      ...totals,
      passRate: overallPassRate,
      durationSec: (totals.durationMs / 1000).toFixed(1),
    },
  };
}

/**
 * Formats a consolidated GitHub-Flavored Markdown summary report.
 */
export function formatMarkdownSummary(
  aggregated,
  {
    trigger = 'schedule',
    branch = 'master',
    runUrl = '',
    allureUrl = '',
    skippedServers = '',
  } = {},
) {
  const { servers, totals } = aggregated;
  const statusBadge =
    totals.failed > 0 ? 'FAILURES DETECTED' : 'ALL TESTS PASSED';

  const lines = [
    `## Daily Automated Regression Summary — ${statusBadge}`,
    '',
    `- **Trigger:** \`${trigger}\` | **Branch:** \`${branch}\``,
    `- **Overall Pass Rate:** \`${totals.passRate}%\` (${totals.passed} passed, ${totals.failed} failed, ${totals.flaky} flaky, ${totals.skipped} skipped)`,
  ];

  if (allureUrl) {
    lines.push(
      `- **Live Allure Dashboard:** [View Consolidated Report](${allureUrl})`,
    );
  }
  if (runUrl) {
    lines.push(
      `- **Workflow Run:** [View Execution Logs & Artifacts](${runUrl})`,
    );
  }
  if (skippedServers) {
    lines.push(`- **Skipped Servers (unconfigured):** \`${skippedServers}\``);
  }

  if (servers.length > 0) {
    lines.push(
      '',
      '| Server | Total | Passed | Failed | Flaky | Skipped | Pass % | Duration |',
      '| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |',
    );
    for (const s of servers) {
      lines.push(
        `| \`${s.server}\` | ${s.total} | ${s.passed} | ${s.failed} | ${s.flaky} | ${s.skipped} | ${s.passRate}% | ${s.durationSec}s |`,
      );
    }
    lines.push(
      `| **Total** | **${totals.total}** | **${totals.passed}** | **${totals.failed}** | **${totals.flaky}** | **${totals.skipped}** | **${totals.passRate}%** | **${totals.durationSec}s** |`,
    );
  } else {
    lines.push(
      '',
      '> No Playwright `results.json` files were found to aggregate.',
    );
  }

  const allFailures = [];
  for (const s of servers) {
    for (const f of s.failures) {
      allFailures.push(`- \`[${s.server}]\` **${f.title}**: \`${f.message}\``);
    }
  }
  if (allFailures.length > 0) {
    lines.push('', '### Failed Tests (Top 25)', ...allFailures.slice(0, 25));
  }

  return lines.join('\n') + '\n';
}

/**
 * Builds a concise Slack/Teams compatible webhook payload.
 */
export function formatWebhookPayload(
  aggregated,
  { branch = 'master', runUrl = '', allureUrl = '', trigger = 'schedule' } = {},
) {
  const { servers, totals } = aggregated;
  const serverBreakdown = servers
    .map(
      (s) => `${s.server}: ${s.passed}/${s.total} passed (${s.failed} failed)`,
    )
    .join(' | ');
  const statusLabel = totals.failed > 0 ? 'FAILED' : 'PASSED';

  const parts = [
    `[Playwright Regression ${statusLabel}] (${trigger} on ${branch})`,
    `Totals: ${totals.passed}/${totals.total} passed, ${totals.failed} failed, ${totals.flaky} flaky (${totals.passRate}%)`,
  ];
  if (serverBreakdown) parts.push(`Servers: ${serverBreakdown}`);
  if (allureUrl) parts.push(`Allure Report: ${allureUrl}`);
  if (runUrl) parts.push(`Run: ${runUrl}`);

  return { text: parts.join('\n') };
}

/**
 * Derives a valid GitHub Pages Allure report URL safely across all triggers
 * (including `schedule` events where `github.event.repository` is undefined).
 */
export function buildAllurePagesUrl({
  explicitUrl = '',
  repository = '',
  repositoryOwner = '',
} = {}) {
  const trimmed = explicitUrl.trim();
  if (trimmed && !trimmed.includes('//regression-report')) {
    return trimmed;
  }
  const [ownerFromRepo = '', repoName = ''] = repository.trim().split('/');
  const owner = repositoryOwner.trim() || ownerFromRepo;
  if (owner && repoName) {
    return `https://${owner}.github.io/${repoName}/regression-report/`;
  }
  return '';
}

function main() {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log(
      'Usage: node scripts/publishRegressionSummary.js [results-root-dir]',
    );
    return;
  }

  const rootDir = path.resolve(
    process.cwd(),
    process.argv[2] || 'downloaded-results',
  );
  const files = findResultJsonFiles(rootDir);
  const entries = files.map((file) => ({
    server: inferServerFromPath(file),
    data: JSON.parse(fs.readFileSync(file, 'utf-8')),
  }));

  const aggregated = aggregateServerResults(entries);
  const meta = {
    trigger: process.env.GITHUB_EVENT_NAME || 'schedule',
    branch: process.env.GITHUB_REF_NAME || 'master',
    runUrl:
      process.env.GITHUB_SERVER_URL &&
      process.env.GITHUB_REPOSITORY &&
      process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
        : '',
    allureUrl: buildAllurePagesUrl({
      explicitUrl: process.env.ALLURE_PAGES_URL || '',
      repository: process.env.GITHUB_REPOSITORY || '',
      repositoryOwner: process.env.GITHUB_REPOSITORY_OWNER || '',
    }),
    skippedServers: process.env.SKIPPED_SERVERS || '',
  };

  const markdown = formatMarkdownSummary(aggregated, meta);
  const webhookPayload = formatWebhookPayload(aggregated, meta);

  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (summaryFile) {
    fs.appendFileSync(summaryFile, markdown, 'utf-8');
  }

  const outDir = path.resolve(process.cwd(), 'consolidated-summary');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'summary.md'), markdown, 'utf-8');
  fs.writeFileSync(
    path.join(outDir, 'webhook-payload.json'),
    JSON.stringify(webhookPayload, null, 2),
    'utf-8',
  );

  console.log(markdown);
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  main();
}
