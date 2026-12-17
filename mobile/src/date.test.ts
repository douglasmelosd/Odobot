import { describe, expect, it } from '@jest/globals';
import { formatDate } from './date';

describe('formatDate', () => {
  it('formats an ISO date for the dashboard', () => {
    expect(formatDate('2026-12-16T09:30:00.000Z')).toBe('16/12/2026');
  });

  it('keeps the input when it is not an ISO date', () => {
    expect(formatDate('data indisponível')).toBe('data indisponível');
  });
});
