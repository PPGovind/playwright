/**
 * Centralized Server Registry & Configuration Management
 *
 * Defines configuration profiles for QA, UAT, and Live environments.
 * Supports dynamic server resolution by pattern (*.qa, *.uat) and URL validation.
 * Sensitive credentials (passwords, tokens) are NEVER stored in this registry;
 * only environment variable reference names are configured.
 */

import serversData from './servers.json' with { type: 'json' };

export type EnvironmentType = 'QA' | 'UAT' | 'LIVE' | 'DEV';

export interface ServerTestDataConfig {
  eWaybillTestData: string;
  consolidatedEWBTestData: string;
  eWBErrorReportTestData: string;
  panIndiaTestData: string;
}

export interface ServerCredentialRefs {
  usernameEnv?: string;
  passwordEnv?: string;
  securityAnswer1Env?: string;
  securityAnswer2Env?: string;
  orgNameEnv?: string;
  tenantEnv?: string;
}

export interface ServerProfile {
  name: string;
  baseUrl: string;
  environment: EnvironmentType;
  orgName?: string;
  tenant?: string;
  testData?: Partial<ServerTestDataConfig>;
  credentials?: ServerCredentialRefs;
  customProperties?: Record<string, string>;
}

export interface ResolvedServerConfig extends ServerProfile {
  serverKey: string;
  authFile: string;
  testData: ServerTestDataConfig;
}

/** Default test data assigned when a server profile does not explicitly override */
export const DEFAULT_SERVER_TEST_DATA: ServerTestDataConfig = {
  eWaybillTestData: 'EWB_QA.xlsx',
  consolidatedEWBTestData: 'EWB_QA.xlsx',
  eWBErrorReportTestData: 'ErrorReport.xlsx',
  panIndiaTestData: 'PanIndiaQa.xlsx',
};

/**
 * Predefined server registry imported from servers.json.
 */
export const SERVERS: Record<string, ServerProfile> =
  serversData as unknown as Record<string, ServerProfile>;

/**
 * Validates whether a given URL is a syntactically valid HTTP/HTTPS endpoint.
 */
export function isValidUrl(urlCandidate: string): boolean {
  try {
    const parsed = new URL(urlCandidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Normalizes a server key to lowercase and removes leading/trailing spaces.
 */
export function normalizeServerKey(serverKey: string): string {
  return serverKey.trim().toLowerCase();
}

/**
 * Resolves configuration for a given server name.
 *
 * Lookup order:
 * 1. Exact match in predefined `SERVERS` registry.
 * 2. If not found in registry, attempts convention-based dynamic resolution:
 *    - If ends with `qa` or `.qa` (e.g. `billing.qa`), builds `https://${serverKey}.taxilla.com` (Environment: QA).
 *    - If ends with `uat` or `.uat` (e.g. `billing.uat`), builds `https://${serverKey}.taxilla.com` (Environment: UAT).
 *    - If serverKey is already an HTTP/HTTPS URL, uses it directly.
 * 3. Applies customOverrides (e.g. from environment variables).
 * 4. Ensures baseUrl is valid; otherwise throws a descriptive ConfigurationError.
 */
export function resolveServerConfig(
  rawServerKey?: string,
  customOverrides?: Partial<ServerProfile>,
): ResolvedServerConfig {
  const key = normalizeServerKey(rawServerKey || 'qa');

  let baseProfile: ServerProfile;

  if (SERVERS[key]) {
    baseProfile = { ...SERVERS[key] };
  } else if (isValidUrl(key)) {
    // Direct URL supplied as server argument
    const urlObj = new URL(key);
    const inferredEnv: EnvironmentType = key.includes('uat')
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
    // Dynamic QA server pattern (e.g. custom.qa, emg2-qa)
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
    // Dynamic UAT server pattern (e.g. custom.uat)
    baseProfile = {
      name: `Dynamic UAT Server (${key})`,
      baseUrl: `https://${key}.taxilla.com`,
      environment: 'UAT',
      orgName: 'Autotest',
      tenant: 'Autotest',
    };
  } else {
    const registeredList = Object.keys(SERVERS).join(', ');
    throw new Error(
      `[Server Configuration Error] Unknown server "${rawServerKey}".\n` +
        `Available registered servers: ${registeredList}.\n` +
        `Or specify a valid QA/UAT convention (e.g. <name>.qa, <name>.uat) or a full HTTP(S) URL.`,
    );
  }

  // Merge overrides
  const merged: ServerProfile = {
    ...baseProfile,
    ...customOverrides,
    testData: {
      ...DEFAULT_SERVER_TEST_DATA,
      ...(baseProfile.testData ?? {}),
      ...(customOverrides?.testData ?? {}),
    },
    credentials: {
      ...(baseProfile.credentials ?? {}),
      ...(customOverrides?.credentials ?? {}),
    },
  };

  if (!isValidUrl(merged.baseUrl)) {
    throw new Error(
      `[Server Configuration Error] Invalid Base URL "${merged.baseUrl}" for server "${key}".`,
    );
  }

  // File-safe identifier for isolated authentication state
  const sanitizedKey = key.replace(/[^a-zA-Z0-9_-]/g, '_');
  const authFile = `.auth/user-${sanitizedKey}.json`;

  return {
    ...merged,
    serverKey: key,
    authFile,
    testData: merged.testData as ServerTestDataConfig,
  };
}

/**
 * Returns a list of all registered servers formatted for display.
 */
export function listRegisteredServers(): Array<{
  key: string;
  name: string;
  environment: string;
  baseUrl: string;
}> {
  return Object.entries(SERVERS).map(([key, config]) => ({
    key,
    name: config.name,
    environment: config.environment,
    baseUrl: config.baseUrl,
  }));
}
