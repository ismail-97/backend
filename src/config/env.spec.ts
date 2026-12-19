import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.js';

const base = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/db',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
  FRONTEND_URL: 'http://localhost:3001',
};

describe('validateEnv', () => {
  it('requires NODE_ENV to be set explicitly', () => {
    expect(() => validateEnv(base)).toThrow(/NODE_ENV must be set/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => validateEnv({ ...base, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });

  it('accepts a valid NODE_ENV', () => {
    expect(validateEnv({ ...base, NODE_ENV: 'development' }).NODE_ENV).toBe('development');
  });
});
