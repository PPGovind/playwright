export interface ServerAggregate {
  server: string;
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  passRate: string;
  durationSec: string;
  failures: Array<{ title: string; message: string }>;
}

export interface AggregatedRegressionResults {
  servers: ServerAggregate[];
  totals: {
    total: number;
    passed: number;
    failed: number;
    flaky: number;
    skipped: number;
    durationMs: number;
    passRate: string;
    durationSec: string;
  };
}

export function inferServerFromPath(filePath: string): string;

export function aggregateServerResults(
  entries: Array<{ server: string; data: unknown }>,
): AggregatedRegressionResults;

export function formatMarkdownSummary(
  aggregated: AggregatedRegressionResults,
  meta?: {
    trigger?: string;
    branch?: string;
    runUrl?: string;
    allureUrl?: string;
    skippedServers?: string;
  },
): string;

export function formatWebhookPayload(
  aggregated: AggregatedRegressionResults,
  meta?: {
    branch?: string;
    runUrl?: string;
    allureUrl?: string;
    trigger?: string;
  },
): { text: string };

export function buildAllurePagesUrl(options?: {
  explicitUrl?: string;
  repository?: string;
  repositoryOwner?: string;
}): string;
