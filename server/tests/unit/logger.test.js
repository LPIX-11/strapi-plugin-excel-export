import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { createLogger, newCorrelationId } from '../../src/utils/logger.js';

describe('createLogger', () => {
  let strapi;

  beforeEach(() => {
    strapi = {
      log: {
        debug: jest.fn(),
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn(),
      },
    };
  });

  afterEach(() => jest.clearAllMocks());

  it('emits a single readable string with plugin + event name', () => {
    const log = createLogger(strapi, { module: 'test', correlationId: 'abc' });
    log.info('an.event', { foo: 'bar' });
    const message = strapi.log.info.mock.calls[0][0];
    expect(message).toContain('[strapi-plugin-excel-export]');
    expect(message).toContain('an.event');
    expect(message).toContain('module=test');
    expect(message).toContain('correlationId=abc');
    expect(message).toContain('foo=bar');
  });

  it('extracts message + name from Error payloads', () => {
    const log = createLogger(strapi);
    log.error('boom', new Error('kaboom'));
    const message = strapi.log.error.mock.calls[0][0];
    expect(message).toContain('errorName=Error');
    expect(message).toContain('errorMessage=kaboom');
  });

  it('skips functions and undefineds in payloads', () => {
    const log = createLogger(strapi);
    log.warn('event', { keep: 1, drop: undefined, fn: () => {} });
    const message = strapi.log.warn.mock.calls[0][0];
    expect(message).toContain('keep=1');
    expect(message).not.toContain('drop=');
    expect(message).not.toContain('fn=');
  });

  it('child loggers merge context', () => {
    const root = createLogger(strapi, { module: 'root' });
    root.child({ correlationId: 'cid-1' }).info('x');
    const message = strapi.log.info.mock.calls[0][0];
    expect(message).toContain('module=root');
    expect(message).toContain('correlationId=cid-1');
  });

  it('routes by level', () => {
    const log = createLogger(strapi);
    log.debug('a');
    log.info('b');
    log.warn('c');
    log.error('d');
    expect(strapi.log.debug).toHaveBeenCalledTimes(1);
    expect(strapi.log.info).toHaveBeenCalledTimes(1);
    expect(strapi.log.warn).toHaveBeenCalledTimes(1);
    expect(strapi.log.error).toHaveBeenCalledTimes(1);
  });
});

describe('newCorrelationId', () => {
  it('returns a non-empty prefixed string', () => {
    const id = newCorrelationId();
    expect(typeof id).toBe('string');
    expect(id.startsWith('eep-')).toBe(true);
  });

  it('returns different values on repeated calls', () => {
    const ids = new Set();
    for (let i = 0; i < 5; i += 1) ids.add(newCorrelationId());
    expect(ids.size).toBeGreaterThan(1);
  });
});
