#!/usr/bin/env node

/**
 * Enterprise Allure Lifecycle Manager
 *
 * Provides dynamic orchestration for Allure reporting:
 * - Automatically preserves test execution history (trends, retries, duration charts)
 * - Dynamically generates environment.properties with active server, viewport, and runtime metadata
 * - Writes categorized defect definitions (categories.json) for business-level defect dashboards
 * - Generates and opens interactive HTML reports with a single command
 *
 * Usage:
 *   node scripts/allureManager.js generate
 *   node scripts/allureManager.js open
 *   node scripts/allureManager.js serve
 *   node scripts/allureManager.js report
 *   node scripts/allureManager.js clean
 */

import { execSync, spawn } from 'node:child_process';
import * as http from 'node:http';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let playwrightOpen;
try {
  playwrightOpen = require('playwright-core/lib/utilsBundle').open;
} catch {
  playwrightOpen = null;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const allureResultsDir = path.resolve(projectRoot, 'allure-results');
const allureReportDir = path.resolve(projectRoot, 'allure-report');
const resultsHistoryDir = path.resolve(allureResultsDir, 'history');
const reportHistoryDir = path.resolve(allureReportDir, 'history');

/**
 * Parses the active .env file into key-value pairs without requiring external packages.
 */
function parseEnvFile() {
  const envPath = path.resolve(projectRoot, '.env');
  const envMap = {};
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const idx = line.indexOf('=');
      if (idx !== -1) {
        const key = line.substring(0, idx).trim();
        const value = line.substring(idx + 1).trim();
        envMap[key] = value;
      }
    }
  }
  return envMap;
}

/**
 * Recursively copies a directory from source to destination.
 */
function copyDirSync(src, dest) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Step 1: Preserves historical trend data across runs by copying
 * previous allure-report/history into allure-results/history.
 */
function prepareHistory() {
  console.log(
    '\x1b[36m[AllureManager]\x1b[0m Preserving test execution history...',
  );
  if (!fs.existsSync(allureResultsDir)) {
    fs.mkdirSync(allureResultsDir, { recursive: true });
  }

  if (fs.existsSync(reportHistoryDir)) {
    copyDirSync(reportHistoryDir, resultsHistoryDir);
    console.log(
      `\x1b[32m✔\x1b[0m Successfully merged historical trends from ${reportHistoryDir} to ${resultsHistoryDir}`,
    );
  } else {
    console.log(
      '\x1b[90mℹ No prior history found in allure-report/history. Starting a new trend baseline.\x1b[0m',
    );
  }
}

/**
 * Step 2: Dynamically writes environment.properties and executor.json into allure-results.
 */
function enrichEnvironment() {
  console.log(
    '\x1b[36m[AllureManager]\x1b[0m Dynamically generating execution environment metadata...',
  );
  const env = parseEnvFile();

  const serverKey =
    process.env.SERVER ||
    process.env.TARGET_SERVER ||
    env.TARGET_SERVER ||
    'qa';
  const baseUrl =
    process.env.BASE_URL || env.BASE_URL || 'https://qa.taxilla.com';
  const environment = process.env.ENVIRONMENT || env.ENVIRONMENT || 'QA';
  const runId = process.env.RUN_ID || env.RUN_ID || `RUN-${Date.now()}`;
  const orgName = process.env.EWB_ORG_NAME || env.EWB_ORG_NAME || 'Autotest';
  const tenant = process.env.EWB_TENANT || env.EWB_TENANT || 'Autotest';
  const timestamp = new Date().toLocaleString('en-US', {
    timeZoneName: 'short',
  });

  // 1. environment.properties
  const envProperties = [
    `Project=Enterprise ERP Automation Framework`,
    `Server=${serverKey}`,
    `Target_Environment=${environment}`,
    `Base_URL=${baseUrl}`,
    `Organization=${orgName}`,
    `Tenant=${tenant}`,
    `Run_ID=${runId}`,
    `Execution_Time=${timestamp}`,
    `Browser=Chromium (Desktop Chrome)`,
    `Window_Size=1920x1080 (Dynamically Maximized)`,
    `Node_Version=${process.version}`,
    `Operating_System=${process.platform} ${process.arch}`,
    `Playwright_Version=^1.49.0`,
  ].join('\n');

  const envPropertiesPath = path.join(
    allureResultsDir,
    'environment.properties',
  );
  fs.writeFileSync(envPropertiesPath, envProperties, 'utf-8');
  console.log(
    `\x1b[32m✔\x1b[0m Wrote dynamic environment properties to ${envPropertiesPath}`,
  );

  // 2. categories.json (Defect Buckets for clear business-level diagnostics)
  const categories = [
    {
      name: '🔴 Product Defect: Micro-Blinking / Auto-Reload',
      matchedStatuses: ['failed'],
      messageRegex:
        '.*(blinking|micro-blinking|automatic reload|full page reload).*',
    },
    {
      name: '⏳ Product Defect: Infinite Loader / UI Freeze',
      matchedStatuses: ['failed', 'broken'],
      messageRegex:
        '.*(infinite loading|spinner|loader|loading state|timed out waiting for loader).*',
    },
    {
      name: '🌐 Infrastructure / Network Issue',
      matchedStatuses: ['failed', 'broken'],
      messageRegex: '.*(502|504|net::ERR_|connection reset|ECONNREFUSED).*',
    },
    {
      name: '🔐 Authentication / Authorization Defect',
      matchedStatuses: ['failed', 'broken'],
      messageRegex: '.*(401|403|unauthorized|forbidden|login failed).*',
    },
    {
      name: '⚠️ Element / Locator Mismatch',
      matchedStatuses: ['failed', 'broken'],
      messageRegex:
        '.*(Timeout .* waiting for locator|waiting for getBy|locator\\.click).*',
    },
    {
      name: '🔄 Flaky / Broken Execution',
      matchedStatuses: ['broken'],
    },
  ];

  const categoriesPath = path.join(allureResultsDir, 'categories.json');
  fs.writeFileSync(
    categoriesPath,
    JSON.stringify(categories, null, 2),
    'utf-8',
  );
  console.log(`\x1b[32m✔\x1b[0m Wrote defect categories to ${categoriesPath}`);

  // 3. executor.json (Information about runner and build)
  const executor = {
    name: 'Enterprise Playwright Test Runner',
    type: 'playwright',
    reportName: `Allure Report - [${serverKey.toUpperCase()}] ${environment}`,
    buildName: `${runId}`,
    buildUrl: baseUrl,
  };

  const executorPath = path.join(allureResultsDir, 'executor.json');
  fs.writeFileSync(executorPath, JSON.stringify(executor, null, 2), 'utf-8');
  console.log(`\x1b[32m✔\x1b[0m Wrote executor information to ${executorPath}`);
}

/**
 * Step 3: Invokes allure command-line to generate report from results.
 */
function generateReport() {
  prepareHistory();
  enrichEnvironment();

  console.log(
    '\n\x1b[36m[AllureManager]\x1b[0m Generating Allure HTML report...',
  );
  try {
    execSync('npx allure generate allure-results --clean -o allure-report', {
      cwd: projectRoot,
      stdio: 'inherit',
      shell: true,
    });
    console.log(
      `\x1b[32m✔ Allure report generated successfully to ${allureReportDir}\x1b[0m\n`,
    );

    // Inject CORS warning guard into index.html so if opened via file:// or IDE preview (port 63342),
    // a helpful instruction is visible instead of an unhelpful silent crash / 500 error.
    injectCorsGuard();
  } catch (err) {
    console.error(
      '\x1b[31m[AllureManager Error]\x1b[0m Failed to generate Allure report:',
      err.message,
    );
    process.exit(1);
  }
}

/**
 * Injects a helpful guide banner into index.html for direct file:// or IDE preview opens.
 */
function injectCorsGuard() {
  const indexPath = path.join(allureReportDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    let html = fs.readFileSync(indexPath, 'utf-8');
    if (!html.includes('id="allure-cors-guard"')) {
      const guardHtml = `
  <div id="allure-cors-guard" style="display:none;position:fixed;top:0;left:0;right:0;z-index:999999;background:#e11d48;color:#ffffff;padding:12px 20px;font-family:Segoe UI,sans-serif;font-size:13px;font-weight:600;box-shadow:0 4px 12px rgba(0,0,0,0.3);text-align:center;">
    ⚠️ Direct file:// or IDE preview detected. Browsers block local data fetches. To view this report, run: <code style="background:rgba(0,0,0,0.3);padding:2px 8px;border-radius:4px;font-size:14px;">npm run allure:open</code>
  </div>
  <script>
    if (window.location.protocol === 'file:' || window.location.port === '63342') {
      window.addEventListener('DOMContentLoaded', function() {
        var g = document.getElementById('allure-cors-guard');
        if (g) g.style.display = 'block';
      });
    }
  </script>`;
      html = html.replace('<body>', '<body>\n' + guardHtml);
      fs.writeFileSync(indexPath, html, 'utf-8');
    }
  }
}

/**
 * MIME type mapping for Allure report static assets.
 */
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.properties': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

/**
 * Dynamically launches the user's default browser on their active desktop using
 * Playwright's native ShellExecute browser engine, with fallback to OS shell.
 */
async function launchBrowser(url) {
  if (typeof playwrightOpen === 'function') {
    try {
      await playwrightOpen(url);
      console.log(
        `\x1b[32m✔ Dynamically opened default browser at: ${url}\x1b[0m`,
      );
      return;
    } catch (openErr) {
      console.warn(
        `\x1b[33m[AllureManager]\x1b[0m Playwright browser launcher failed: ${openErr.message}, falling back to OS shell...`,
      );
    }
  }

  // Fallback to platform-native command with proper detached child process
  const platform = process.platform;
  let cp;
  if (platform === 'win32') {
    cp = spawn('cmd.exe', ['/c', 'start', '', url], {
      detached: true,
      stdio: 'ignore',
      windowsVerbatimArguments: true,
    });
  } else if (platform === 'darwin') {
    cp = spawn('open', [url], { detached: true, stdio: 'ignore' });
  } else {
    cp = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
  }
  cp.unref();
  console.log(`\x1b[32m✔ Dynamically opened default browser at: ${url}\x1b[0m`);
}

/**
 * Health probe to check if Allure HTTP server is already running on a given URL.
 */
function isServerRunning(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve(res.statusCode === 200 || res.statusCode === 304);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(800, () => {
      req.destroy();
      resolve(false);
    });
  });
}

/**
 * Pure Node.js high-performance static server with CORS and Range Request support.
 * Completely eliminates CORS, Java AWT, and 500 Failed to Fetch errors.
 */
function startNativeServer(reportDir, desiredPort = 5252, autoOpen = true) {
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }

  const server = http.createServer((req, res) => {
    // 1. Permissive CORS & cache bypass headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // 2. Decode URL path
    let reqPath;
    try {
      reqPath = decodeURIComponent(
        new URL(req.url || '/', 'http://localhost').pathname,
      );
    } catch {
      reqPath = req.url || '/';
    }

    if (reqPath === '/' || !reqPath) {
      reqPath = '/index.html';
    }

    let filePath = path.join(reportDir, reqPath);

    // Prevent directory traversal
    if (!filePath.startsWith(reportDir)) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Forbidden');
      return;
    }

    // If directory, resolve to inner index.html
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    // SPA fallback
    if (!fs.existsSync(filePath)) {
      const fallback = path.join(reportDir, 'index.html');
      if (fs.existsSync(fallback)) {
        filePath = fallback;
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
        return;
      }
    }

    const stat = fs.statSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    // Video media range requests (.webm, .mp4)
    const range = req.headers.range;
    if (range && (ext === '.webm' || ext === '.mp4')) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      const chunksize = end - start + 1;
      const file = fs.createReadStream(filePath, { start, end });
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': contentType,
      });
      file.pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(filePath).pipe(res);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(
        `Port ${desiredPort} in use, trying port ${desiredPort + 1}...`,
      );
      startNativeServer(reportDir, desiredPort + 1, autoOpen);
    } else {
      console.error(`\x1b[31m[Server Error]\x1b[0m ${err.message}`);
    }
  });

  server.listen(desiredPort, '127.0.0.1', () => {
    const activePort = server.address().port;
    const url = `http://localhost:${activePort}`;
    console.log(
      `\n\x1b[32m✔ Allure Live HTTP Server is running at:\x1b[0m \x1b[1;36m${url}\x1b[0m`,
    );
    console.log(`\x1b[90mServing directory : ${reportDir}\x1b[0m`);
    console.log(
      `\x1b[90mCORS Status       : Enabled (Access-Control-Allow-Origin: *)\x1b[0m`,
    );
    console.log(
      `\x1b[33mPress Ctrl+C in this terminal when finished to exit.\x1b[0m\n`,
    );

    if (autoOpen) {
      launchBrowser(url);
    }
  });

  return server;
}

/**
 * Step 3b: Generates a self-contained single-file Allure HTML report.
 * Embeds all assets into index.html so it can be opened directly in any browser
 * without requiring an HTTP server or running into CORS / 500 errors.
 */
function generateSingleReport() {
  prepareHistory();
  enrichEnvironment();

  console.log(
    '\n\x1b[36m[AllureManager]\x1b[0m Generating standalone single-file Allure HTML report...',
  );
  try {
    execSync(
      'npx allure generate allure-results --clean --single-file -o allure-report',
      {
        cwd: projectRoot,
        stdio: 'inherit',
        shell: true,
      },
    );
    console.log(
      `\x1b[32m✔ Standalone Allure report generated to ${path.join(allureReportDir, 'index.html')}\x1b[0m`,
    );
    console.log(
      `\x1b[36mℹ This file is self-contained and can be opened directly without a web server.\x1b[0m\n`,
    );
  } catch (err) {
    console.error(
      '\x1b[31m[AllureManager Error]\x1b[0m Failed to generate single-file report:',
      err.message,
    );
    process.exit(1);
  }
}

/**
 * Step 4: Opens the generated Allure report dynamically in default browser.
 */
async function openReport() {
  if (!fs.existsSync(path.join(allureReportDir, 'index.html'))) {
    console.log(
      '\x1b[33m[AllureManager]\x1b[0m No report found. Generating report first...',
    );
    generateReport();
  }

  const port = Number(process.env.ALLURE_PORT) || 5252;
  const targetUrl = `http://localhost:${port}`;

  const running = await isServerRunning(`${targetUrl}/widgets/summary.json`);
  if (running) {
    console.log(
      `\x1b[32m✔ Allure server is already active at ${targetUrl}\x1b[0m`,
    );
    await launchBrowser(targetUrl);
    return;
  }

  console.log(
    '\x1b[36m[AllureManager]\x1b[0m Starting dynamic server and launching browser...',
  );
  startNativeServer(allureReportDir, port, true);
}

/**
 * Step 5: Serves live report using native HTTP server.
 */
function serveReport() {
  prepareHistory();
  enrichEnvironment();
  generateReport();

  const port = Number(process.env.ALLURE_PORT) || 5252;
  console.log('\x1b[36m[AllureManager]\x1b[0m Serving live Allure report...');
  startNativeServer(allureReportDir, port, true);
}

/**
 * Step 6: Executes Playwright tests and guarantees Allure report generation and launch on completion.
 */
function runTestsWithReport(testArgs) {
  console.log(
    '\x1b[36m[AllureManager]\x1b[0m Executing tests with automated Allure reporting...',
  );
  const playwrightCliPath = path.resolve(
    projectRoot,
    'node_modules/@playwright/test/cli.js',
  );

  let runnerExecutable;
  let finalArgs;

  if (fs.existsSync(playwrightCliPath)) {
    runnerExecutable = process.execPath;
    finalArgs = [playwrightCliPath, 'test', ...testArgs];
  } else {
    runnerExecutable = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    finalArgs = ['playwright', 'test', ...testArgs];
  }

  const child = spawn(runnerExecutable, finalArgs, {
    cwd: projectRoot,
    stdio: 'inherit',
    shell:
      runnerExecutable.endsWith('.cmd') || runnerExecutable.endsWith('.bat'),
  });

  child.on('error', (err) => {
    console.error('\x1b[31mFailed to start Playwright runner:\x1b[0m', err);
    process.exit(1);
  });

  child.on('close', (code) => {
    console.log(
      `\n\x1b[36m[AllureManager]\x1b[0m Test execution completed with exit code: ${code ?? 0}`,
    );
    try {
      generateReport();
      openReport();
    } catch (reportErr) {
      console.warn(
        `\x1b[33m[WARN]\x1b[0m Could not generate/open Allure report: ${reportErr.message}`,
      );
    }
    process.exit(code ?? 0);
  });
}

/**
 * Cleans results and report directories safely.
 */
function cleanResults() {
  console.log(
    '\x1b[36m[AllureManager]\x1b[0m Cleaning allure-results and allure-report...',
  );
  if (fs.existsSync(allureResultsDir)) {
    fs.rmSync(allureResultsDir, { recursive: true, force: true });
    console.log('\x1b[32m✔\x1b[0m Cleaned allure-results');
  }
  if (fs.existsSync(allureReportDir)) {
    fs.rmSync(allureReportDir, { recursive: true, force: true });
    console.log('\x1b[32m✔\x1b[0m Cleaned allure-report');
  }
}

// CLI Command Dispatcher
const rawArgs = process.argv.slice(2);
const command = (rawArgs[0] || 'generate').toLowerCase().trim();
const extraArgs = rawArgs.slice(1);

switch (command) {
  case 'test':
    runTestsWithReport(extraArgs);
    break;
  case 'generate':
    generateReport();
    break;
  case 'single':
  case 'generate-single':
    generateSingleReport();
    break;
  case 'open':
    await openReport();
    break;
  case 'serve':
    serveReport();
    break;
  case 'report':
    generateReport();
    await openReport();
    break;
  case 'clean':
    cleanResults();
    break;
  default:
    console.log(`
Usage:
  node scripts/allureManager.js test [args...] # Runs tests and automatically generates/opens report
  node scripts/allureManager.js generate       # Preserves history & generates allure-report
  node scripts/allureManager.js open           # Opens generated report in browser
  node scripts/allureManager.js serve          # Starts live server with allure-results
  node scripts/allureManager.js report         # Generates and opens report in one command
  node scripts/allureManager.js clean          # Cleans results and reports
`);
    break;
}
