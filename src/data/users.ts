import { env } from '../config/env.js';

/**
 * Authentication credentials read dynamically from the .env configuration.
 * Falls back to documented test credentials if unconfigured.
 */
export const VALID_USER = {
  username: env.username || process.env.SAUCE_USERNAME || 'standard_user',
  password: env.password || process.env.SAUCE_PASSWORD || 'secret_sauce',
};

/** Negative login scenarios, used to drive parametrized tests. */
export const LOGIN_SCENARIOS = [
  {
    name: 'wrong password',
    username: env.username || 'standard_user',
    password: 'wrong_password_test',
    error: /invalid|incorrect|credentials|denied|failed/i,
  },
  {
    name: 'missing password',
    username: env.username || 'standard_user',
    password: '',
    error: /required|empty|enter/i,
  },
  {
    name: 'missing username',
    username: '',
    password: env.password || 'secret_sauce',
    error: /required|empty|enter/i,
  },
] as const;
