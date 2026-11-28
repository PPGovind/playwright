import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  SERVERS,
  resolveServerConfig,
  listRegisteredServers,
  isValidUrl,
} from '../../src/config/servers.config.js';
import {
  generateEnvFile,
  parseEnvContent,
} from '../../src/config/envGenerator.js';

test.describe('Dynamic Multi-Server Configuration Unit Suite', () => {
  test('all registered servers have valid URLs and environments', () => {
    for (const [key, profile] of Object.entries(SERVERS)) {
      expect(isValidUrl(profile.baseUrl)).toBe(true);
      expect(['QA', 'UAT', 'LIVE', 'DEV']).toContain(profile.environment);
      expect(profile.name.length).toBeGreaterThan(0);

      const resolved = resolveServerConfig(key);
      expect(resolved.serverKey).toBe(key.toLowerCase());
      expect(resolved.authFile).toBe(
        `.auth/user-${key.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`,
      );
      expect(resolved.testData.eWaybillTestData).toBeDefined();
    }
  });

  test('resolves QA servers correctly', () => {
    const qa = resolveServerConfig('qa');
    expect(qa.baseUrl).toBe('https://qa.taxilla.com');
    expect(qa.environment).toBe('QA');
    expect(qa.testData.eWaybillTestData).toBe('EWB_QA.xlsx');

    const frQa = resolveServerConfig('fr.qa');
    expect(frQa.baseUrl).toBe('https://fr.qa.taxilla.com');
    expect(frQa.environment).toBe('QA');

    const saQa = resolveServerConfig('sa.qa');
    expect(saQa.baseUrl).toBe('https://sa.qa.taxilla.com');
    expect(saQa.environment).toBe('QA');

    const emgQa = resolveServerConfig('emg-qa');
    expect(emgQa.baseUrl).toBe('https://emg-qa.taxilla.com');
    expect(emgQa.environment).toBe('QA');
    expect(emgQa.testData.eWaybillTestData).toBe('EWB_Emg_input.xlsx');
    expect(emgQa.testData.panIndiaTestData).toBe('PanIndiaEmg.xlsx');
  });

  test('resolves UAT and Live servers correctly', () => {
    const uat = resolveServerConfig('uat');
    expect(uat.baseUrl).toBe('https://stage.taxilla.com');
    expect(uat.environment).toBe('UAT');

    const live = resolveServerConfig('live');
    expect(live.baseUrl).toBe('https://live.taxilla.com');
    expect(live.environment).toBe('LIVE');
    expect(live.testData.panIndiaTestData).toBe('PanIndiaLive.xlsx');
  });

  test('normalizes casing and whitespace in server keys', () => {
    const resolved = resolveServerConfig('  FR.QA  ');
    expect(resolved.serverKey).toBe('fr.qa');
    expect(resolved.baseUrl).toBe('https://fr.qa.taxilla.com');
  });

  test('dynamically resolves unregistered servers matching *.qa and *.uat patterns', () => {
    const customQa = resolveServerConfig('finance.qa');
    expect(customQa.baseUrl).toBe('https://finance.qa.taxilla.com');
    expect(customQa.environment).toBe('QA');

    const customUat = resolveServerConfig('billing.uat');
    expect(customUat.baseUrl).toBe('https://billing.uat.taxilla.com');
    expect(customUat.environment).toBe('UAT');
  });

  test('accepts direct HTTP/HTTPS URLs as server argument', () => {
    const customUrl = resolveServerConfig('https://custom-erp.mycorp.internal');
    expect(customUrl.baseUrl).toBe('https://custom-erp.mycorp.internal');
  });

  test('throws descriptive error on unknown invalid server keys', () => {
    expect(() => resolveServerConfig('invalid_unknown_target_999')).toThrow(
      /\[Server Configuration Error\] Unknown server/i,
    );
  });

  test('listRegisteredServers includes all primary servers', () => {
    const list = listRegisteredServers();
    const keys = list.map((s) => s.key);
    expect(keys).toContain('qa');
    expect(keys).toContain('fr.qa');
    expect(keys).toContain('sa.qa');
    expect(keys).toContain('emg-qa');
    expect(keys).toContain('uat');
    expect(keys).toContain('live');
  });

  test('parseEnvContent extracts key-value pairs and strips quotes', () => {
    const content = `
      # Comment line
      BASE_URL="https://qa.taxilla.com"
      APP_USERNAME='Demotest'
      DEFAULT_TIMEOUT=15000
    `;
    const parsed = parseEnvContent(content);
    expect(parsed.BASE_URL).toBe('https://qa.taxilla.com');
    expect(parsed.APP_USERNAME).toBe('Demotest');
    expect(parsed.DEFAULT_TIMEOUT).toBe('15000');
  });

  test('generateEnvFile produces valid .env content while preserving secrets', () => {
    const tempEnvPath = path.resolve(process.cwd(), '.env.test-tmp');
    try {
      // First create a temp file with credentials
      fs.writeFileSync(
        tempEnvPath,
        'APP_PASSWORD=OriginalSecretPassword123\nSECURITY_ANSWER_1=MyAnswer\n',
      );

      const result = generateEnvFile('fr.qa', {
        envFilePath: '.env.test-tmp',
        silent: true,
      });

      expect(result.success).toBe(true);
      expect(result.config.serverKey).toBe('fr.qa');

      const generatedContent = fs.readFileSync(tempEnvPath, 'utf-8');
      const parsed = parseEnvContent(generatedContent);

      expect(parsed.TARGET_SERVER).toBe('fr.qa');
      expect(parsed.BASE_URL).toBe('https://fr.qa.taxilla.com');
      expect(parsed.ENVIRONMENT).toBe('QA');
      expect(parsed.APP_PASSWORD).toBe('OriginalSecretPassword123');
      expect(parsed.SECURITY_ANSWER_1).toBe('MyAnswer');
    } finally {
      fs.rmSync(tempEnvPath, { force: true });
    }
  });

  test('dynamically resolves server-specific credentials and preserves all server keys on switch', () => {
    const tempEnvPath = path.resolve(process.cwd(), '.env.test-multi-creds');
    try {
      // Setup a .env containing distinct credentials for different servers
      const initialEnv = [
        'APP_USERNAME=default_user',
        'APP_PASSWORD=default_pass',
        'SECURITY_ANSWER_1=test',
        'SECURITY_ANSWER_2=test',
        'EMG_QA_APP_USERNAME=prodtest',
        'EMG_QA_APP_PASSWORD=Test@123',
        'EMG_QA_SECURITY_ANSWER_1=test',
        'EMG_QA_SECURITY_ANSWER_2=test',
        'QA_APP_USERNAME=qa_special_user',
        'QA_APP_PASSWORD=QaSecret@456',
        'UAT_APP_USERNAME=uat_special_user',
        'UAT_APP_PASSWORD=UatSecret@789',
      ].join('\n');

      fs.writeFileSync(tempEnvPath, initialEnv, 'utf-8');

      // 1. Switch to emg-qa
      generateEnvFile('emg-qa', {
        envFilePath: '.env.test-multi-creds',
        silent: true,
      });

      let content = fs.readFileSync(tempEnvPath, 'utf-8');
      let parsed = parseEnvContent(content);

      // Verify active credentials synced to emg-qa credentials
      expect(parsed.TARGET_SERVER).toBe('emg-qa');
      expect(parsed.APP_USERNAME).toBe('prodtest');
      expect(parsed.APP_PASSWORD).toBe('Test@123');
      expect(parsed.SECURITY_ANSWER_1).toBe('test');
      expect(parsed.SECURITY_ANSWER_2).toBe('test');

      // Verify other server keys were NOT deleted
      expect(parsed.QA_APP_USERNAME).toBe('qa_special_user');
      expect(parsed.QA_APP_PASSWORD).toBe('QaSecret@456');
      expect(parsed.UAT_APP_USERNAME).toBe('uat_special_user');
      expect(parsed.UAT_APP_PASSWORD).toBe('UatSecret@789');

      // 2. Switch to qa
      generateEnvFile('qa', {
        envFilePath: '.env.test-multi-creds',
        silent: true,
      });

      content = fs.readFileSync(tempEnvPath, 'utf-8');
      parsed = parseEnvContent(content);

      // Verify active credentials synced to qa credentials
      expect(parsed.TARGET_SERVER).toBe('qa');
      expect(parsed.APP_USERNAME).toBe('qa_special_user');
      expect(parsed.APP_PASSWORD).toBe('QaSecret@456');

      // Verify emg-qa credentials were STILL preserved!
      expect(parsed.EMG_QA_APP_USERNAME).toBe('prodtest');
      expect(parsed.EMG_QA_APP_PASSWORD).toBe('Test@123');
      expect(parsed.UAT_APP_USERNAME).toBe('uat_special_user');

      // 3. Switch to uat
      generateEnvFile('uat', {
        envFilePath: '.env.test-multi-creds',
        silent: true,
      });

      content = fs.readFileSync(tempEnvPath, 'utf-8');
      parsed = parseEnvContent(content);

      expect(parsed.TARGET_SERVER).toBe('uat');
      expect(parsed.APP_USERNAME).toBe('uat_special_user');
      expect(parsed.APP_PASSWORD).toBe('UatSecret@789');
      expect(parsed.EMG_QA_APP_USERNAME).toBe('prodtest');
      expect(parsed.QA_APP_USERNAME).toBe('qa_special_user');
    } finally {
      fs.rmSync(tempEnvPath, { force: true });
    }
  });

  test('dynamically resolves server-specific organization and tenant on server switch', () => {
    const tempEnvPath = path.resolve(process.cwd(), '.env.test-dynamic-org');
    try {
      const initialEnv = [
        'APP_USERNAME=default_user',
        'APP_PASSWORD=default_pass',
        'EWB_ORG_NAME=DefaultOrg',
        'EWB_TENANT=DefaultTenant',
        'QA_EWB_ORG_NAME=QA_Organization',
        'QA_EWB_TENANT=QA_Tenant_Alpha',
        'EMG_QA_EWB_ORG_NAME=EaseMyGST_Org',
        'EMG_QA_EWB_TENANT=EaseMyGST_Tenant',
        'SA_QA_EWB_ORG_NAME=Saudi_Custom_Org',
        'SA_QA_EWB_TENANT=Saudi_Custom_Tenant',
      ].join('\n');

      fs.writeFileSync(tempEnvPath, initialEnv, 'utf-8');

      // 1. Switch to emg-qa
      generateEnvFile('emg-qa', {
        envFilePath: '.env.test-dynamic-org',
        silent: true,
      });

      let content = fs.readFileSync(tempEnvPath, 'utf-8');
      let parsed = parseEnvContent(content);

      expect(parsed.TARGET_SERVER).toBe('emg-qa');
      expect(parsed.EWB_ORG_NAME).toBe('EaseMyGST_Org');
      expect(parsed.EWB_TENANT).toBe('EaseMyGST_Tenant');

      // 2. Switch to sa.qa
      generateEnvFile('sa.qa', {
        envFilePath: '.env.test-dynamic-org',
        silent: true,
      });

      content = fs.readFileSync(tempEnvPath, 'utf-8');
      parsed = parseEnvContent(content);

      expect(parsed.TARGET_SERVER).toBe('sa.qa');
      expect(parsed.EWB_ORG_NAME).toBe('Saudi_Custom_Org');
      expect(parsed.EWB_TENANT).toBe('Saudi_Custom_Tenant');

      // 3. Switch to qa
      generateEnvFile('qa', {
        envFilePath: '.env.test-dynamic-org',
        silent: true,
      });

      content = fs.readFileSync(tempEnvPath, 'utf-8');
      parsed = parseEnvContent(content);

      expect(parsed.TARGET_SERVER).toBe('qa');
      expect(parsed.EWB_ORG_NAME).toBe('QA_Organization');
      expect(parsed.EWB_TENANT).toBe('QA_Tenant_Alpha');

      // Verify all registry entries are preserved!
      expect(parsed.EMG_QA_EWB_ORG_NAME).toBe('EaseMyGST_Org');
      expect(parsed.EMG_QA_EWB_TENANT).toBe('EaseMyGST_Tenant');
      expect(parsed.SA_QA_EWB_ORG_NAME).toBe('Saudi_Custom_Org');
      expect(parsed.SA_QA_EWB_TENANT).toBe('Saudi_Custom_Tenant');
    } finally {
      fs.rmSync(tempEnvPath, { force: true });
    }
  });
});
