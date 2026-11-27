#!/usr/bin/env node

/**
 * Enterprise Automation CLI Runner
 *
 * Provides dynamic server configuration and execution for Playwright test suites.
 *
 * Usage:
 *   automation --server=qa
 *   automation --server=fr.qa
 *   automation --server=sa.qa
 *   automation --server=emg-qa
 *   automation --server=uat
 *   automation --server=live
 *
 * Or via npm:
 *   npm run automation -- --server=fr.qa
 */

import { spawn, execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// Load servers registry directly from servers.json for fast execution without transpilation
const serversJsonPath = path.resolve(projectRoot, 'src/config/servers.json');
const serversRegistry = JSON.parse(fs.readFileSync(serversJsonPath, 'utf-8'));

const DEFAULT_SERVER_TEST_DATA = {
  eWaybillTestData: 'EWB_QA.xlsx',
  consolidatedEWBTestData: 'EWB_QA.xlsx',
  eWBErrorReportTestData: 'ErrorReport.xlsx',
  panIndiaTestData: 'PanIndiaQa.xlsx',
};

function isValidUrl(candidate) {
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function resolveServer(rawServerKey) {
  const key = (rawServerKey || 'qa').trim().toLowerCase();

  let baseProfile;
  if (serversRegistry[key]) {
    baseProfile = { ...serversRegistry[key] };
  } else if (isValidUrl(key)) {
    const urlObj = new URL(key);
    const inferredEnv = key.includes('uat')
      ? 'UAT'
      : key.includes('live') || key.includes('prod')
        ? 'LIVE'
        : 'QA';

    baseProfile = {
      name: `Custom Server (${urlObj.hostname})`,
      baseUrl: key,
      environment: inferredEnv,
      orgName: 'Autotest',
      tenant: 'Autotest',
    };
  } else if (key.endsWith('qa') || key.includes('.qa') || key.includes('-qa')) {
    baseProfile = {
      name: `Dynamic QA Server (${key})`,
      baseUrl: `https://${key}.taxilla.com`,
      environment: 'QA',
      orgName: 'Autotest',
      tenant: 'Autotest',
    };
  } else if (
    key.endsWith('uat') ||
    key.includes('.uat') ||
    key.includes('-uat')
  ) {
    baseProfile = {
      name: `Dynamic UAT Server (${key})`,
      baseUrl: `https://${key}.taxilla.com`,
      environment: 'UAT',
      orgName: 'Autotest',
      tenant: 'Autotest',
    };
  } else {
    const registeredList = Object.keys(serversRegistry).join(', ');
    throw new Error(
      `Unknown server "${rawServerKey}".\n` +
        `Available registered servers: ${registeredList}.\n` +
        `Or specify a valid QA/UAT convention (e.g. <name>.qa, <name>.uat) or a full HTTP(S) URL.`,
    );
  }

  const merged = {
    ...baseProfile,
    testData: {
      ...DEFAULT_SERVER_TEST_DATA,
      ...(baseProfile.testData || {}),
    },
  };

  if (!isValidUrl(merged.baseUrl)) {
    throw new Error(
      `Invalid Base URL "${merged.baseUrl}" for server "${key}".`,
    );
  }

  const sanitizedKey = key.replace(/[^a-zA-Z0-9_-]/g, '_');
  const authFile = `.auth/user-${sanitizedKey}.json`;

  return {
    ...merged,
    serverKey: key,
    authFile,
  };
}

function parseEnvContent(content) {
  const result = {};
  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const equalsIdx = trimmed.indexOf('=');
    if (equalsIdx > 0) {
      const key = trimmed.slice(0, equalsIdx).trim();
      let value = trimmed.slice(equalsIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      result[key] = value;
    }
  }
  return result;
}

function syncEnvFile(resolved) {
  const targetEnvPath = path.resolve(projectRoot, '.env');
  const templatePath = path.resolve(projectRoot, '.env.example');

  let existing = {};
  if (fs.existsSync(targetEnvPath)) {
    existing = parseEnvContent(fs.readFileSync(targetEnvPath, 'utf-8'));
  } else if (fs.existsSync(templatePath)) {
    existing = parseEnvContent(fs.readFileSync(templatePath, 'utf-8'));
  }

  const creds = resolved.credentials;
  const username =
    (creds?.usernameEnv ? existing[creds.usernameEnv]?.trim() : undefined) ||
    existing.APP_USERNAME?.trim() ||
    'autotest';
  const password =
    (creds?.passwordEnv ? existing[creds.passwordEnv]?.trim() : undefined) ||
    existing.APP_PASSWORD?.trim() ||
    '';
  const sec1 =
    (creds?.securityAnswer1Env
      ? existing[creds.securityAnswer1Env]?.trim()
      : undefined) ||
    existing.SECURITY_ANSWER_1?.trim() ||
    'test';
  const sec2 =
    (creds?.securityAnswer2Env
      ? existing[creds.securityAnswer2Env]?.trim()
      : undefined) ||
    existing.SECURITY_ANSWER_2?.trim() ||
    'test';

  const serverPrefix = resolved.serverKey
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_');

  const orgName =
    (creds?.orgNameEnv ? existing[creds.orgNameEnv]?.trim() : undefined) ||
    existing[`${serverPrefix}_EWB_ORG_NAME`]?.trim() ||
    existing[`${serverPrefix}_ORG_NAME`]?.trim() ||
    resolved.orgName ||
    existing.EWB_ORG_NAME?.trim() ||
    'Autotest';

  const tenant =
    (creds?.tenantEnv ? existing[creds.tenantEnv]?.trim() : undefined) ||
    existing[`${serverPrefix}_EWB_TENANT`]?.trim() ||
    existing[`${serverPrefix}_TENANT`]?.trim() ||
    resolved.tenant ||
    existing.EWB_TENANT?.trim() ||
    'Autotest';

  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const runId = `RUN-${dateTag}-${resolved.serverKey.toUpperCase().replace(/[^A-Z0-9]/g, '_')}-001`;

  const activeManagedKeys = new Set([
    'TARGET_SERVER',
    'BASE_URL',
    'ENVIRONMENT',
    'RUN_ID',
    'APP_USERNAME',
    'APP_PASSWORD',
    'SECURITY_ANSWER_1',
    'SECURITY_ANSWER_2',
    'EWB_ORG_NAME',
    'EWB_TENANT',
    'EWB_TEST_DATA',
    'CONSOLIDATED_EWB_TEST_DATA',
    'EWB_ERROR_REPORT_TEST_DATA',
    'PAN_INDIA_TEST_DATA',
    'AI_ENABLED',
    'LOG_LEVEL',
    'DEFAULT_TIMEOUT',
    'NAVIGATION_TIMEOUT',
  ]);

  const lines = [
    `# ==============================================================================`,
    `# ACTIVE SERVER CONFIGURATION`,
    `# Auto-generated for Server: ${resolved.serverKey} (${resolved.name})`,
    `# Generated at: ${new Date().toISOString()}`,
    `# ==============================================================================`,
    ``,
    `# Target Server Identifier & Base Endpoint`,
    `TARGET_SERVER=${resolved.serverKey}`,
    `BASE_URL=${resolved.baseUrl}`,
    `ENVIRONMENT=${resolved.environment}`,
    `RUN_ID=${runId}`,
    ``,
    `# Active Authentication Credentials (synced from ${creds?.usernameEnv || 'APP_USERNAME'})`,
    `APP_USERNAME=${username}`,
    `APP_PASSWORD=${password}`,
    ``,
    `# Active Two-Factor Authentication Security Answers`,
    `SECURITY_ANSWER_1=${sec1}`,
    `SECURITY_ANSWER_2=${sec2}`,
    ``,
    `# Active Server-Specific Organization & Tenant (synced from ${creds?.orgNameEnv || `${serverPrefix}_EWB_ORG_NAME`})`,
    `EWB_ORG_NAME=${orgName}`,
    `EWB_TENANT=${tenant}`,
    ``,
    `# Active Server-Specific Test Data Payloads`,
    `EWB_TEST_DATA=${resolved.testData.eWaybillTestData}`,
    `CONSOLIDATED_EWB_TEST_DATA=${resolved.testData.consolidatedEWBTestData}`,
    `EWB_ERROR_REPORT_TEST_DATA=${resolved.testData.eWBErrorReportTestData}`,
    `PAN_INDIA_TEST_DATA=${resolved.testData.panIndiaTestData}`,
    ``,
    `# Automation Settings & Timeouts`,
    `AI_ENABLED=${existing.AI_ENABLED ?? 'false'}`,
    `LOG_LEVEL=${existing.LOG_LEVEL ?? 'INFO'}`,
    `DEFAULT_TIMEOUT=${existing.DEFAULT_TIMEOUT ?? '15000'}`,
    `NAVIGATION_TIMEOUT=${existing.NAVIGATION_TIMEOUT ?? '30000'}`,
    ``,
  ];

  // Preserve all multi-server and custom environment variables
  const extraKeys = Object.keys(existing).filter(
    (k) => !activeManagedKeys.has(k),
  );

  if (extraKeys.length > 0) {
    lines.push(
      `# ==============================================================================`,
      `# MULTI-SERVER CREDENTIALS REGISTRY & CUSTOM OVERRIDES`,
      `# Preserved automatically across server switches`,
      `# ==============================================================================`,
    );
    for (const key of extraKeys) {
      lines.push(`${key}=${existing[key]}`);
    }
    lines.push(``);
  }

  fs.writeFileSync(targetEnvPath, lines.join('\n'), 'utf-8');

  return { username, password, sec1, sec2 };
}

const rawArgs = process.argv.slice(2);

// Handle help
if (rawArgs.includes('--help') || rawArgs.includes('-h')) {
  printHelp();
  process.exit(0);
}

// Handle --list-servers
if (rawArgs.includes('--list-servers') || rawArgs.includes('--servers')) {
  printServers();
  process.exit(0);
}

// Parse --server=<name> or -s <name> and --report, separating them from Playwright arguments
let selectedServer = '';
let shouldGenerateReport = false;
const playwrightArgs = [];

for (let i = 0; i < rawArgs.length; i++) {
  const arg = rawArgs[i];
  if (arg.startsWith('--server=')) {
    selectedServer = arg.split('=')[1].trim();
  } else if (
    arg === '-s' &&
    rawArgs[i + 1] &&
    !rawArgs[i + 1].startsWith('-')
  ) {
    selectedServer = rawArgs[i + 1].trim();
    i++;
  } else if (arg === '--report' || arg === '-r') {
    shouldGenerateReport = true;
  } else {
    playwrightArgs.push(arg);
  }
}

// Fallback to environment variables if not passed in CLI
if (!selectedServer) {
  selectedServer =
    process.env.TARGET_SERVER?.trim() ||
    process.env.SERVER?.trim() ||
    process.env.npm_config_server?.trim() ||
    'qa';
}

let serverConfig;
try {
  serverConfig = resolveServer(selectedServer);
} catch (err) {
  console.error(`\x1b[31m[Configuration Error]\x1b[0m ${err.message}`);
  console.error(
    `\nUse \x1b[36mautomation --list-servers\x1b[0m to view all available servers.\n`,
  );
  process.exit(1);
}

// Display execution banner
console.log(
  `\x1b[36m=================================================================\x1b[0m`,
);
console.log(`\x1b[1m🚀 Enterprise ERP Automation Runner\x1b[0m`);
console.log(
  `   Target Server : \x1b[32m${serverConfig.serverKey}\x1b[0m (${serverConfig.name})`,
);
console.log(`   Environment   : \x1b[33m${serverConfig.environment}\x1b[0m`);
console.log(`   Base URL      : \x1b[34m${serverConfig.baseUrl}\x1b[0m`);
console.log(`   Session State : \x1b[90m${serverConfig.authFile}\x1b[0m`);
console.log(
  `   Test Data     : \x1b[90m${serverConfig.testData.eWaybillTestData}\x1b[0m`,
);
// Dynamically synchronize the local .env file
let syncedCreds = { username: '', password: '', sec1: 'test', sec2: 'test' };
try {
  syncedCreds = syncEnvFile(serverConfig);
} catch (envErr) {
  console.warn(
    `\x1b[33m[WARN]\x1b[0m Could not update .env file: ${envErr.message}. Proceeding with process.env in-memory config.`,
  );
}

console.log(
  `   Active User   : \x1b[35m${syncedCreds.username || 'default'}\x1b[0m`,
);
console.log(
  `\x1b[36m=================================================================\x1b[0m\n`,
);

// Set in-process environment variables for Playwright
const executionEnv = {
  ...process.env,
  TARGET_SERVER: serverConfig.serverKey,
  SERVER: serverConfig.serverKey,
  BASE_URL: serverConfig.baseUrl,
  ENVIRONMENT: serverConfig.environment,
  APP_USERNAME: syncedCreds.username || process.env.APP_USERNAME || 'autotest',
  APP_PASSWORD: syncedCreds.password || process.env.APP_PASSWORD || '',
  SECURITY_ANSWER_1:
    syncedCreds.sec1 || process.env.SECURITY_ANSWER_1 || 'test',
  SECURITY_ANSWER_2:
    syncedCreds.sec2 || process.env.SECURITY_ANSWER_2 || 'test',
  EWB_ORG_NAME: serverConfig.orgName || 'Autotest',
  EWB_TENANT: serverConfig.tenant || 'Autotest',
  EWB_TEST_DATA: serverConfig.testData.eWaybillTestData,
  CONSOLIDATED_EWB_TEST_DATA: serverConfig.testData.consolidatedEWBTestData,
  EWB_ERROR_REPORT_TEST_DATA: serverConfig.testData.eWBErrorReportTestData,
  PAN_INDIA_TEST_DATA: serverConfig.testData.panIndiaTestData,
};

const playwrightCliPath = path.resolve(
  projectRoot,
  'node_modules/@playwright/test/cli.js',
);

let runnerExecutable;
let finalArgs;

if (fs.existsSync(playwrightCliPath)) {
  runnerExecutable = process.execPath;
  finalArgs = [playwrightCliPath, 'test', ...playwrightArgs];
} else {
  runnerExecutable = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  finalArgs = ['playwright', 'test', ...playwrightArgs];
}

const child = spawn(runnerExecutable, finalArgs, {
  cwd: projectRoot,
  stdio: 'inherit',
  env: executionEnv,
  shell: runnerExecutable.endsWith('.cmd') || runnerExecutable.endsWith('.bat'),
});

child.on('error', (err) => {
  console.error(`\x1b[31mFailed to start Playwright runner:\x1b[0m`, err);
  process.exit(1);
});

child.on('close', (code) => {
  if (shouldGenerateReport) {
    try {
      console.log(
        '\n\x1b[36m[Automation CLI]\x1b[0m Opening Allure report as requested via --report...',
      );
      const allureScript = path.resolve(
        projectRoot,
        'scripts/allureManager.js',
      );
      execSync(`node "${allureScript}" open`, {
        cwd: projectRoot,
        stdio: 'inherit',
        shell: true,
      });
    } catch (reportErr) {
      console.warn(
        `\x1b[33m[WARN]\x1b[0m Failed to open Allure report: ${reportErr.message}`,
      );
    }
  }
  process.exit(code ?? 0);
});

function printHelp() {
  console.log(`
\x1b[1mEnterprise ERP Automation Framework CLI\x1b[0m

Usage:
  automation --server=<server-key> [playwright-options]
  node bin/automation.js --server=<server-key> [playwright-options]
  npm run automation -- --server=<server-key> [playwright-options]

Options:
  --server=<name>, -s <name>    Target server key (e.g. qa, fr.qa, sa.qa, emg-qa, uat, live)
  --report, -r                  Automatically generate and open Allure report after test run
  --list-servers                Show table of all predefined and registered servers
  --help, -h                    Show this help dialog

Examples:
  automation --server=qa
  automation --server=fr.qa
  automation --server=sa.qa
  automation --server=emg-qa
  automation --server=uat
  automation --server=live

  # Filter specific tests or pass Playwright flags
  automation --server=fr.qa --grep=@smoke
  automation --server=qa tests/e2e/login.spec.ts --headed
  automation --server=emg-qa --project=chromium
`);
}

function printServers() {
  console.log(`\n\x1b[1mAvailable Predefined Servers:\x1b[0m\n`);
  console.log(
    '  ' +
      'SERVER KEY'.padEnd(14) +
      'ENVIRONMENT'.padEnd(14) +
      'NAME'.padEnd(35) +
      'BASE URL',
  );
  console.log('  ' + '-'.repeat(85));

  for (const [key, s] of Object.entries(serversRegistry)) {
    console.log(
      '  ' +
        `\x1b[32m${key.padEnd(14)}\x1b[0m` +
        `\x1b[33m${s.environment.padEnd(14)}\x1b[0m` +
        s.name.padEnd(35) +
        `\x1b[34m${s.baseUrl}\x1b[0m`,
    );
  }
  console.log(`
\x1b[90mTip: Dynamic servers ending with .qa or .uat (e.g. --server=billing.qa)
are automatically resolved to https://<key>.taxilla.com.\x1b[0m\n`);
}
