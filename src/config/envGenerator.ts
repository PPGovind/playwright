import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  resolveServerConfig,
  type ResolvedServerConfig,
} from './servers.config.js';

export interface EnvGeneratorOptions {
  envFilePath?: string;
  sourceTemplatePath?: string;
  silent?: boolean;
}

/**
 * Parses simple KEY=VALUE pairs from an environment file content string.
 * Ignores empty lines and comments (#).
 */
export function parseEnvContent(content: string): Record<string, string> {
  const result: Record<string, string> = {};
  const lines = content.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const equalsIdx = trimmed.indexOf('=');
    if (equalsIdx > 0) {
      const key = trimmed.slice(0, equalsIdx).trim();
      let value = trimmed.slice(equalsIdx + 1).trim();

      // Strip optional surrounding single/double quotes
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

/**
 * Generates or synchronizes the `.env` file dynamically for a given target server.
 *
 * Preserves user credentials (APP_USERNAME, APP_PASSWORD, SECURITY_ANSWER_1, etc.)
 * while dynamically updating server base URLs, environments, run IDs, and data mappings.
 */
export function generateEnvFile(
  serverKey: string,
  options: EnvGeneratorOptions = {},
): { success: boolean; path: string; config: ResolvedServerConfig } {
  const rootDir = process.cwd();
  const targetEnvPath = options.envFilePath
    ? path.resolve(rootDir, options.envFilePath)
    : path.resolve(rootDir, '.env');
  const templatePath = options.sourceTemplatePath
    ? path.resolve(rootDir, options.sourceTemplatePath)
    : path.resolve(rootDir, '.env.example');

  const resolved = resolveServerConfig(serverKey);

  // Read existing .env if present; fallback to .env.example
  let existingValues: Record<string, string> = {};
  if (fs.existsSync(targetEnvPath)) {
    existingValues = parseEnvContent(
      fs.readFileSync(targetEnvPath, { encoding: 'utf-8' }),
    );
  } else if (fs.existsSync(templatePath)) {
    existingValues = parseEnvContent(
      fs.readFileSync(templatePath, { encoding: 'utf-8' }),
    );
  }

  // Check for server-specific credential overrides in existingValues first, with fallback to active defaults
  const creds = resolved.credentials;
  const username =
    (creds?.usernameEnv
      ? existingValues[creds.usernameEnv]?.trim()
      : undefined) ||
    existingValues.APP_USERNAME?.trim() ||
    'autotest';
  const password =
    (creds?.passwordEnv
      ? existingValues[creds.passwordEnv]?.trim()
      : undefined) ||
    existingValues.APP_PASSWORD?.trim() ||
    '';
  const sec1 =
    (creds?.securityAnswer1Env
      ? existingValues[creds.securityAnswer1Env]?.trim()
      : undefined) ||
    existingValues.SECURITY_ANSWER_1?.trim() ||
    'test';
  const sec2 =
    (creds?.securityAnswer2Env
      ? existingValues[creds.securityAnswer2Env]?.trim()
      : undefined) ||
    existingValues.SECURITY_ANSWER_2?.trim() ||
    'test';

  const serverPrefix = resolved.serverKey
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_');

  const orgName =
    (creds?.orgNameEnv
      ? existingValues[creds.orgNameEnv]?.trim()
      : undefined) ||
    existingValues[`${serverPrefix}_EWB_ORG_NAME`]?.trim() ||
    existingValues[`${serverPrefix}_ORG_NAME`]?.trim() ||
    resolved.orgName ||
    existingValues.EWB_ORG_NAME?.trim() ||
    'Autotest';

  const tenant =
    (creds?.tenantEnv ? existingValues[creds.tenantEnv]?.trim() : undefined) ||
    existingValues[`${serverPrefix}_EWB_TENANT`]?.trim() ||
    existingValues[`${serverPrefix}_TENANT`]?.trim() ||
    resolved.tenant ||
    existingValues.EWB_TENANT?.trim() ||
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
    `AI_ENABLED=${existingValues.AI_ENABLED ?? 'false'}`,
    `LOG_LEVEL=${existingValues.LOG_LEVEL ?? 'INFO'}`,
    `DEFAULT_TIMEOUT=${existingValues.DEFAULT_TIMEOUT ?? '15000'}`,
    `NAVIGATION_TIMEOUT=${existingValues.NAVIGATION_TIMEOUT ?? '30000'}`,
    ``,
  ];

  // Preserve all multi-server and custom environment variables
  const extraKeys = Object.keys(existingValues).filter(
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
      lines.push(`${key}=${existingValues[key]}`);
    }
    lines.push(``);
  }

  const newEnvContent = lines.join('\n');

  fs.writeFileSync(targetEnvPath, newEnvContent, { encoding: 'utf-8' });

  if (!options.silent) {
    console.log(
      `[EnvGenerator] Synchronized .env for server "${resolved.serverKey}" (${resolved.baseUrl}) -> ${targetEnvPath}`,
    );
  }

  return {
    success: true,
    path: targetEnvPath,
    config: resolved,
  };
}

/**
 * CLI Entrypoint to generate/sync .env from command line:
 * e.g., node -e "import('./src/config/envGenerator.js').then(m => m.generateEnvFileCLI())" -- --server=fr.qa
 */
export function generateEnvFileCLI(): void {
  const args = process.argv.slice(2);
  let serverArg = 'qa';

  for (const arg of args) {
    if (arg.startsWith('--server=')) {
      serverArg = arg.split('=')[1];
    } else if (arg === '-s' && args[args.indexOf(arg) + 1]) {
      serverArg = args[args.indexOf(arg) + 1];
    }
  }

  const result = generateEnvFile(serverArg);
  console.log(`[EnvGenerator] Configured server: ${result.config.name}`);
}
