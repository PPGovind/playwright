export interface RegisteredServerInfo {
  name: string;
  baseUrl: string;
  environment: string;
}

export interface ResolvedRegressionPlan {
  serversMatrix: string[];
  skippedServers: string[];
  hasServers: boolean;
  executionMode: 'e2e' | 'non-e2e-fallback';
  grep: string;
  project: string;
  workers: string;
  retries: string;
  browser: string;
  softFail: boolean;
}

export function loadRegisteredServers(
  serversJsonPath?: string,
): Record<string, RegisteredServerInfo>;

export function toServerEnvPrefix(serverKey: string): string;

export function detectConfiguredCredentials(
  envMap: Record<string, string | undefined>,
  registeredKeys: string[],
): { configuredServerKeys: Set<string>; hasFallbackCreds: boolean };

export function expandServerSpec(
  rawSpec: string,
  registeredServers: Record<string, { environment: string }>,
  options?: { includeLive?: boolean },
): string[];

export function resolveRegressionPlan(params: {
  registeredServers: Record<string, { environment: string }>;
  envMap: Record<string, string | undefined>;
}): ResolvedRegressionPlan;
