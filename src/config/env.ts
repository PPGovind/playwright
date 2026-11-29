import 'dotenv/config';
import {
  resolveServerConfig,
  type ResolvedServerConfig,
  type ServerTestDataConfig,
  type EnvironmentType,
} from './servers.config.js';

export interface AppConfig {
  serverKey: string;
  serverName: string;
  baseUrl: string;
  environment: string;
  authFile: string;
  username: string;
  password: string;
  securityAnswer1?: string;
  securityAnswer2?: string;
  orgName: string;
  tenant: string;
  testData: ServerTestDataConfig;
  runId: string;
  aiEnabled: boolean;
  logLevel: string;
  defaultTimeout: number;
  navigationTimeout: number;
  appLanguage: string;
}

/**
 * Extracts the target server identifier from command-line arguments,
 * npm config flags, or environment variables.
 */
function detectTargetServer(): string {
  // 1. Check CLI arguments (e.g. --server=fr.qa or -s fr.qa)
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--server=')) {
      return arg.split('=')[1].trim();
    }
    if (arg === '-s' && args[i + 1] && !args[i + 1].startsWith('-')) {
      return args[i + 1].trim();
    }
  }

  // 2. Check environment variables
  if (process.env.TARGET_SERVER?.trim()) {
    return process.env.TARGET_SERVER.trim();
  }
  if (process.env.SERVER?.trim()) {
    return process.env.SERVER.trim();
  }
  if (process.env.TARGET_ENV?.trim()) {
    return process.env.TARGET_ENV.trim();
  }

  // 3. Check npm config flag (e.g. npm test --server=qa)
  if (process.env.npm_config_server?.trim()) {
    return process.env.npm_config_server.trim();
  }

  // 4. Fallback to default server
  return 'qa';
}

const activeServerKey = detectTargetServer();

// Optional environment overrides passed explicitly to override server profile defaults
const envOverrides = {
  ...(process.env.BASE_URL ? { baseUrl: process.env.BASE_URL.trim() } : {}),
  ...(process.env.ENVIRONMENT
    ? { environment: process.env.ENVIRONMENT.trim() as EnvironmentType }
    : {}),
  ...(process.env.EWB_ORG_NAME
    ? { orgName: process.env.EWB_ORG_NAME.trim() }
    : {}),
  ...(process.env.EWB_TENANT ? { tenant: process.env.EWB_TENANT.trim() } : {}),
  testData: {
    ...(process.env.EWB_TEST_DATA
      ? { eWaybillTestData: process.env.EWB_TEST_DATA.trim() }
      : {}),
    ...(process.env.CONSOLIDATED_EWB_TEST_DATA
      ? {
          consolidatedEWBTestData:
            process.env.CONSOLIDATED_EWB_TEST_DATA.trim(),
        }
      : {}),
    ...(process.env.EWB_ERROR_REPORT_TEST_DATA
      ? {
          eWBErrorReportTestData: process.env.EWB_ERROR_REPORT_TEST_DATA.trim(),
        }
      : {}),
    ...(process.env.PAN_INDIA_TEST_DATA
      ? { panIndiaTestData: process.env.PAN_INDIA_TEST_DATA.trim() }
      : {}),
  },
};

interface ServerJsonCredentials {
  username?: string;
  password?: string;
  securityAnswer1?: string;
  securityAnswer2?: string;
  orgName?: string;
  tenant?: string;
}

function getJsonServerCredentials(
  serverKey: string,
): ServerJsonCredentials | undefined {
  const raw = process.env.SERVER_CREDENTIALS_JSON?.trim();
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as Record<string, ServerJsonCredentials>;
    const normalized = serverKey.trim().toLowerCase();
    return parsed[serverKey] ?? parsed[normalized];
  } catch {
    return undefined;
  }
}

const resolvedServer: ResolvedServerConfig = resolveServerConfig(
  activeServerKey,
  envOverrides,
);

// Resolve credentials: check server-specific env vars, then SERVER_CREDENTIALS_JSON, then default vars
const creds = resolvedServer.credentials;
const jsonCreds = getJsonServerCredentials(resolvedServer.serverKey);
const resolvedUsername = (
  (creds?.usernameEnv ? process.env[creds.usernameEnv] : undefined) ||
  jsonCreds?.username ||
  process.env.APP_USERNAME ||
  process.env.SAUCE_USERNAME ||
  ''
).trim();

const resolvedPassword = (
  (creds?.passwordEnv ? process.env[creds.passwordEnv] : undefined) ||
  jsonCreds?.password ||
  process.env.APP_PASSWORD ||
  process.env.SAUCE_PASSWORD ||
  ''
).trim();

const resolvedSecAnswer1 = (
  (creds?.securityAnswer1Env
    ? process.env[creds.securityAnswer1Env]
    : undefined) ||
  jsonCreds?.securityAnswer1 ||
  process.env.SECURITY_ANSWER_1 ||
  'test'
).trim();

const resolvedSecAnswer2 = (
  (creds?.securityAnswer2Env
    ? process.env[creds.securityAnswer2Env]
    : undefined) ||
  jsonCreds?.securityAnswer2 ||
  process.env.SECURITY_ANSWER_2 ||
  'test'
).trim();

const serverPrefix = resolvedServer.serverKey
  .toUpperCase()
  .replace(/[^A-Z0-9]/g, '_');

const resolvedOrgName = (
  (creds?.orgNameEnv ? process.env[creds.orgNameEnv] : undefined) ||
  process.env[`${serverPrefix}_EWB_ORG_NAME`] ||
  process.env[`${serverPrefix}_ORG_NAME`] ||
  jsonCreds?.orgName ||
  process.env.EWB_ORG_NAME ||
  resolvedServer.orgName ||
  'Autotest'
).trim();

const resolvedTenant = (
  (creds?.tenantEnv ? process.env[creds.tenantEnv] : undefined) ||
  process.env[`${serverPrefix}_EWB_TENANT`] ||
  process.env[`${serverPrefix}_TENANT`] ||
  jsonCreds?.tenant ||
  process.env.EWB_TENANT ||
  resolvedServer.tenant ||
  'Autotest'
).trim();

export const env: AppConfig = {
  serverKey: resolvedServer.serverKey,
  serverName: resolvedServer.name,
  baseUrl: resolvedServer.baseUrl,
  environment: resolvedServer.environment,
  authFile: resolvedServer.authFile,
  username: resolvedUsername,
  password: resolvedPassword,
  securityAnswer1: resolvedSecAnswer1,
  securityAnswer2: resolvedSecAnswer2,
  orgName: resolvedOrgName,
  tenant: resolvedTenant,
  testData: resolvedServer.testData,
  runId: (
    process.env.RUN_ID ??
    `RUN-2026-${resolvedServer.serverKey.toUpperCase().replace(/[^A-Z0-9]/g, '_')}-001`
  ).trim(),
  aiEnabled: process.env.AI_ENABLED === 'true',
  logLevel: (process.env.LOG_LEVEL ?? 'INFO').trim(),
  defaultTimeout: Number(process.env.DEFAULT_TIMEOUT) || 15000,
  navigationTimeout: Number(process.env.NAVIGATION_TIMEOUT) || 30000,
  appLanguage: (process.env.APP_LANGUAGE || 'en').trim(),
};

/**
 * Validates that mandatory credentials and URLs are set for the active server.
 * Throws a descriptive error without leaking credential values.
 */
export function validateAuthConfig(): void {
  const missing: string[] = [];
  if (!env.baseUrl) missing.push('BASE_URL');
  if (!env.username) missing.push('APP_USERNAME');
  if (!env.password) missing.push('APP_PASSWORD');

  if (missing.length > 0) {
    throw new Error(
      `[Configuration Error] Missing required variable(s) for server "${env.serverKey}": ${missing.join(', ')}.\n` +
        `Target Base URL: ${env.baseUrl}\n` +
        `Please ensure APP_USERNAME and APP_PASSWORD (or server-specific credentials) are defined in your .env file or environment.`,
    );
  }
}
