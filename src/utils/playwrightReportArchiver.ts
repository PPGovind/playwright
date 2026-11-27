import * as fs from 'node:fs';
import * as path from 'node:path';

export interface ArchivePlaywrightReportOptions {
  projectRoot?: string;
  serverKey?: string;
  sourceDir?: string;
  archiveRootDir?: string;
  date?: Date;
}

export interface ArchivedPlaywrightReport {
  reportName: string;
  reportDir: string;
  reportFile: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Normalizes a server key or URL into an uppercase filesystem-safe prefix.
 */
export function sanitizeServerTag(serverKey: string): string {
  const cleaned = serverKey
    .trim()
    .toUpperCase()
    .replace(/^HTTPS?:\/\//, '')
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return cleaned || 'QA';
}

/**
 * Formats a Date into a Windows-safe local timestamp: YYYY-MM-DD_HH-mm-ss.
 */
export function formatReportTimestamp(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());

  return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
}

/**
 * Builds the combined server-and-timestamp base name (without extension).
 */
export function buildServerReportName(
  serverKey: string,
  date: Date = new Date(),
): string {
  return `${sanitizeServerTag(serverKey)}_${formatReportTimestamp(date)}`;
}

export function resolveUniqueReportFile(
  archiveRootDir: string,
  baseName: string,
): { reportName: string; reportFile: string } {
  let candidateName = baseName;
  let candidateFile = path.join(archiveRootDir, `${candidateName}.html`);
  let suffix = 1;

  while (fs.existsSync(candidateFile)) {
    candidateName = `${baseName}_${suffix}`;
    candidateFile = path.join(archiveRootDir, `${candidateName}.html`);
    suffix++;
  }

  return { reportName: candidateName, reportFile: candidateFile };
}

/**
 * Copies the generated Playwright HTML report directly into
 * `playwright-reports/<Server>_<Timestamp>.html` along with supporting assets
 * (`data/`, `trace/`) while leaving `playwright-report/index.html` intact.
 */
export function archivePlaywrightReport(
  options: ArchivePlaywrightReportOptions = {},
): ArchivedPlaywrightReport | null {
  const projectRoot = options.projectRoot ?? process.cwd();
  const sourceDir =
    options.sourceDir ?? path.resolve(projectRoot, 'playwright-report');
  const sourceIndex = path.join(sourceDir, 'index.html');

  if (!fs.existsSync(sourceIndex)) {
    return null;
  }

  const archiveRootDir =
    options.archiveRootDir ?? path.resolve(projectRoot, 'playwright-reports');
  fs.mkdirSync(archiveRootDir, { recursive: true });

  const baseName = buildServerReportName(
    options.serverKey ?? 'qa',
    options.date ?? new Date(),
  );
  const { reportName, reportFile } = resolveUniqueReportFile(
    archiveRootDir,
    baseName,
  );

  fs.copyFileSync(sourceIndex, reportFile);

  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    if (entry.name === 'index.html') continue;
    fs.cpSync(
      path.join(sourceDir, entry.name),
      path.join(archiveRootDir, entry.name),
      { recursive: true },
    );
  }

  return {
    reportName,
    reportDir: archiveRootDir,
    reportFile,
  };
}
