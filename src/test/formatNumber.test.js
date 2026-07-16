import { describe, it, expect } from 'vitest';
import { formatNumber } from '../utils/formatNumber';

describe('formatNumber', () => {
  it('formats a whole number with two decimal places', () => {
    expect(formatNumber(1000)).toBe('1,000.00');
  });

  it('formats a decimal number with two decimal places', () => {
    expect(formatNumber(1234.5)).toBe('1,234.50');
  });

  it('adds thousands separators', () => {
    expect(formatNumber(1000000)).toBe('1,000,000.00');
  });

  it('rounds to two decimal places', () => {
    expect(formatNumber(12.345)).toBe('12.35');
  });

  it('handles zero', () => {
    expect(formatNumber(0)).toBe('0.00');
  });

  it('handles small numbers', () => {
    expect(formatNumber(5.5)).toBe('5.50');
  });
});
