import { describe, it, expect } from 'vitest';
import { passwordScore, scoreLabel, relativeTime, primaryUrl, domainFromUrl, groupByLetter } from '../utils';

describe('passwordScore', () => {
  it('returns 0 for empty string', () => {
    expect(passwordScore('')).toBe(0);
  });

  it('returns low score for short simple password', () => {
    expect(passwordScore('abc')).toBeLessThan(40);
  });

  it('returns high score for complex password', () => {
    expect(passwordScore('Tr0ub4dor&3!XkP#9')).toBeGreaterThan(70);
  });

  it('caps at 100', () => {
    expect(passwordScore('A'.repeat(128))).toBeLessThanOrEqual(100);
  });
});

describe('scoreLabel', () => {
  it('labels 0-39 as Weak', () => {
    expect(scoreLabel(20).label).toBe('Weak');
  });

  it('labels 60+ as Strong', () => {
    expect(scoreLabel(65).label).toBe('Strong');
  });

  it('labels 80+ as Very Strong', () => {
    expect(scoreLabel(85).label).toBe('Very Strong');
  });
});

describe('relativeTime', () => {
  it('returns "just now" for <1 min ago', () => {
    const now = new Date().toISOString();
    expect(relativeTime(now)).toBe('just now');
  });

  it('returns minutes ago', () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    expect(relativeTime(fiveMinAgo)).toBe('5m ago');
  });

  it('returns hours ago', () => {
    const twoHrsAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    expect(relativeTime(twoHrsAgo)).toBe('2h ago');
  });
});

describe('primaryUrl', () => {
  it('returns null for null input', () => {
    expect(primaryUrl(null)).toBe('');
  });

  it('returns first pipe-delimited URL', () => {
    expect(primaryUrl('https://a.com|https://b.com')).toBe('https://a.com');
  });

  it('returns single URL unchanged', () => {
    expect(primaryUrl('https://github.com')).toBe('https://github.com');
  });
});

describe('domainFromUrl', () => {
  it('strips www prefix', () => {
    expect(domainFromUrl('https://www.github.com/login')).toBe('github.com');
  });

  it('returns raw string on invalid URL', () => {
    expect(domainFromUrl('not-a-url')).toBe('not-a-url');
  });
});

describe('groupByLetter', () => {
  it('groups items by first letter', () => {
    const items = [{ title: 'Apple' }, { title: 'Amazon' }, { title: 'Bitbucket' }];
    const groups = groupByLetter(items);
    expect(groups.get('A')).toHaveLength(2);
    expect(groups.get('B')).toHaveLength(1);
  });

  it('uses # for empty title', () => {
    const items = [{ title: '' }];
    const groups = groupByLetter(items);
    expect(groups.has('#')).toBe(true);
  });
});
