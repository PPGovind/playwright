#!/usr/bin/env node

/**
 * Dynamic Regression Execution Plan Resolver
 *
 * Reads `src/config/servers.json`, evaluates configured credential availability
 * without exposing secret values, and emits a fault-resilient execution matrix
 * for GitHub Actions scheduled and on-demand runs.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_SERVERS_PATH = path.resolve(
  __dirname,
  '../src/config/servers.json',
);

/**
 * Loads the server registry from `src/config/servers.json`.
 * @param {string} [serversJsonPath]
 * @returns {Record<string, { name: string, baseUrl: string, environment: string }>}
 */
export function loadRegisteredServers(serversJsonPath = DEFAULT_SERVERS_PATH) {
  const raw = fs.readFileSync(serversJsonPath, 'utf-8');
  return JSON.parse(raw);
}

/**
 * Normalizes a server key to its uppercase env var prefix (e.g. `emg-qa` -> `EMG_QA`).
 * Mirrors `src/config/env.ts` prefix normalization.
 * @param {string} serverKey
 * @returns {string}
 */
export function toServerEnvPrefix(serverKey) {
  return serverKey
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_');
}

/**
 * Determines which registered servers have explicit credentials configured
 * based on non-sensitive boolean flags (`HAS_<PREFIX>_CREDS=true`) or populated
 * `<PREFIX>_APP_USERNAME` + `<PREFIX>_APP_PASSWORD` env vars.
 *
 * @param {Record<string, string | undefined>} envMap
 * @param {string[]} registeredKeys
 * @returns {{ configuredServerKeys: Set<string>, hasFallbackCreds: boolean }}
 */
export function detectConfiguredCredentials(envMap, registeredKeys) {
  const configuredServerKeys = new Set();

  const jsonCreds = {};
  const rawJson = envMap.SERVER_CREDENTIALS_JSON?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          jsonCreds[k.trim().toLowerCase()] = v;
        }
      }
    } catch {
      // Ignore malformed JSON here so fallback checks still execute safely
    }
  }

  for (const key of registeredKeys) {
    const prefix = toServerEnvPrefix(key);
    const hasFlag = envMap[`HAS_${prefix}_CREDS`] === 'true';
    const hasPair =
      Boolean(envMap[`${prefix}_APP_USERNAME`]?.trim()) &&
      Boolean(envMap[`${prefix}_APP_PASSWORD`]?.trim());
    const jsonEntry = jsonCreds[key.trim().toLowerCase()];
    const hasJsonPair =
      Boolean(jsonEntry?.username?.trim()) &&
      Boolean(jsonEntry?.password?.trim());

    if (hasFlag || hasPair || hasJsonPair) {
      configuredServerKeys.add(key);
    }
  }

  const hasFallbackCreds =
    envMap.HAS_FALLBACK_CREDS === 'true' ||
    (Boolean(envMap.APP_USERNAME?.trim()) &&
      Boolean(envMap.APP_PASSWORD?.trim()));

  return { configuredServerKeys, hasFallbackCreds };
}

/**
 * Expands a server selector string (`auto`, `all-qa`, `all-uat`, `all`, JSON array,
 * or comma-separated list) into normalized server keys.
 *
 * @param {string} rawSpec
 * @param {Record<string, { environment: string }>} registeredServers
 * @param {{ includeLive?: boolean }} [options]
 * @returns {string[]}
 */
export function expandServerSpec(rawSpec, registeredServers, options = {}) {
  const includeLive = options.includeLive === true;
  const spec = (rawSpec || 'auto').trim();
  const entries = Object.entries(registeredServers);

  if (!spec || spec === 'auto') {
    return entries
      .filter(([, cfg]) => includeLive || cfg.environment !== 'LIVE')
      .map(([key]) => key);
  }

  if (spec === 'all-qa') {
    return entries
      .filter(([, cfg]) => cfg.environment === 'QA')
      .map(([key]) => key);
  }

  if (spec === 'all-uat') {
    return entries
      .filter(([, cfg]) => cfg.environment === 'UAT')
      .map(([key]) => key);
  }

  if (spec === 'all') {
    return entries
      .filter(([, cfg]) => includeLive || cfg.environment !== 'LIVE')
      .map(([key]) => key);
  }

  if (spec === 'all-with-live') {
    return entries.map(([key]) => key);
  }

  let parsed;
  if (spec.startsWith('[')) {
    parsed = JSON.parse(spec);
  } else {
    parsed = spec.split(',');
  }

  const normalized = parsed
    .map((item) => String(item).trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set(normalized));
}

/**
 * Resolves the complete Playwright regression execution plan.
 *
 * @param {object} params
 * @param {Record<string, { environment: string }>} params.registeredServers
 * @param {Record<string, string | undefined>} params.envMap
 * @returns {{
 *   serversMatrix: string[],
 *   skippedServers: string[],
 *   hasServers: boolean,
 *   executionMode: 'e2e' | 'non-e2e-fallback',
 *   grep: string,
 *   project: string,
 *   workers: string,
 *   retries: string,
 *   browser: string,
 *   softFail: boolean
 * }}
 */
export function resolveRegressionPlan({ registeredServers, envMap }) {
  const eventName = (envMap.EVENT_NAME || 'schedule').trim();
  const rawCustom = (envMap.INPUT_CUSTOM_SERVER || '').trim();
  const rawInputServer = (envMap.INPUT_SERVER || '').trim();
  const rawVarServers = (envMap.VAR_SERVERS || '').trim();
  const includeLive = envMap.INCLUDE_LIVE === 'true';

  const registeredKeys = Object.keys(registeredServers);
  const { configuredServerKeys, hasFallbackCreds } =
    detectConfiguredCredentials(envMap, registeredKeys);

  const requestedSpec = rawCustom || rawInputServer || rawVarServers || 'auto';
  const isAutoMode = requestedSpec === 'auto';

  let candidates = expandServerSpec(requestedSpec, registeredServers, {
    includeLive,
  });

  // In auto mode, prefer servers that have explicit credentials configured;
  // if only fallback credentials exist, default to the standard qa + uat pair.
  const skippedServers = [];
  let selectedServers = [];

  if (isAutoMode) {
    if (configuredServerKeys.size > 0) {
      selectedServers = candidates.filter((key) =>
        configuredServerKeys.has(key),
      );
      for (const key of candidates) {
        if (!configuredServerKeys.has(key)) {
          skippedServers.push(`${key} (no server-specific secret configured)`);
        }
      }
    } else if (hasFallbackCreds) {
      selectedServers = ['qa', 'uat'].filter((key) =>
        Boolean(registeredServers[key]),
      );
    }
  } else if (hasFallbackCreds) {
    selectedServers = candidates;
  } else {
    for (const key of candidates) {
      const isKnownRegistered = Boolean(registeredServers[key]);
      if (!isKnownRegistered || configuredServerKeys.has(key)) {
        selectedServers.push(key);
      } else {
        skippedServers.push(`${key} (missing credentials)`);
      }
    }
  }

  let executionMode = 'e2e';
  if (selectedServers.length === 0) {
    // Never crash the scheduled pipeline when E2E credentials are absent:
    // fall back to credential-free unit suite so daily checks & reports still run.
    executionMode = 'non-e2e-fallback';
    selectedServers = ['unit-fallback'];
  }

  const grep =
    executionMode === 'non-e2e-fallback'
      ? ''
      : eventName === 'workflow_dispatch'
        ? (envMap.INPUT_GREP ?? '').trim()
        : (envMap.VAR_GREP || '@regression').trim();

  const project =
    executionMode === 'non-e2e-fallback'
      ? 'unit'
      : (envMap.INPUT_PROJECT || envMap.VAR_PROJECT || 'chromium').trim();

  const workers = (envMap.INPUT_WORKERS || envMap.VAR_WORKERS || '1').trim();
  const retries = (envMap.INPUT_RETRIES || envMap.VAR_RETRIES || '2').trim();
  const browser = project === 'all' ? 'all' : 'chromium';
  const softFail = (envMap.VAR_SOFT_FAIL || '').trim().toLowerCase() === 'true';

  return {
    serversMatrix: selectedServers,
    skippedServers,
    hasServers: selectedServers.length > 0,
    executionMode,
    grep,
    project,
    workers,
    retries,
    browser,
    softFail,
  };
}

function printHelp() {
  console.log(`Usage: node scripts/resolveRegressionPlan.js [--help]

Environment Variables:
  VAR_SERVERS          Server spec: auto, all-qa, all-uat, all, or comma-separated keys
  VAR_GREP             Playwright grep filter (default: @regression)
  VAR_PROJECT          Playwright project (default: chromium)
  VAR_WORKERS          Playwright workers (default: 1)
  VAR_RETRIES          Playwright retries (default: 2)
  VAR_SOFT_FAIL        Set 'true' to mark workflow green even on product test failures
  HAS_<PREFIX>_CREDS   Set 'true' when <PREFIX>_APP_USERNAME & <PREFIX>_APP_PASSWORD exist
  HAS_FALLBACK_CREDS   Set 'true' when APP_USERNAME & APP_PASSWORD exist
  GITHUB_OUTPUT        Optional path to GitHub Actions output file
`);
}

function main() {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    printHelp();
    return;
  }

  const registeredServers = loadRegisteredServers();
  const plan = resolveRegressionPlan({
    registeredServers,
    envMap: process.env,
  });

  const outputLines = [
    `servers_matrix=${JSON.stringify(plan.serversMatrix)}`,
    `has_servers=${plan.hasServers}`,
    `execution_mode=${plan.executionMode}`,
    `skipped_servers=${plan.skippedServers.join(', ')}`,
    `grep=${plan.grep}`,
    `project=${plan.project}`,
    `workers=${plan.workers}`,
    `retries=${plan.retries}`,
    `browser=${plan.browser}`,
    `soft_fail=${plan.softFail}`,
  ];

  const githubOutput = process.env.GITHUB_OUTPUT;
  if (githubOutput) {
    fs.appendFileSync(githubOutput, outputLines.join('\n') + '\n', 'utf-8');
  }

  console.log('Resolved Regression Plan:');
  for (const line of outputLines) {
    console.log(`  ${line}`);
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  main();
}
