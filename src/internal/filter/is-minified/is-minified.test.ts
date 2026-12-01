import { describe, expect, it } from 'vitest';
import { isMinified } from './is-minified.js';

describe('isMinified', () => {
  it('returns false for a normal source file', () => {
    const content = Buffer.from('const x = 1;\nconst y = 2;\nconst z = 3;\n');
    expect(isMinified(content)).toBe(false);
  });

  it('returns true for a single-line file with avg length > 500', () => {
    const longLine = 'a'.repeat(1000) + '\n';
    const content = Buffer.from(longLine);
    expect(isMinified(content)).toBe(true);
  });

  it('returns true when average line length exceeds threshold', () => {
    const lines = Array.from({ length: 10 }, () => 'x'.repeat(600)).join('\n') + '\n';
    const content = Buffer.from(lines);
    expect(isMinified(content)).toBe(true);
  });

  it('returns false for an empty file', () => {
    const content = Buffer.from('');
    expect(isMinified(content)).toBe(false);
  });

  it('returns false when lines are long but below threshold', () => {
    const lines = Array.from({ length: 5 }, () => 'y'.repeat(200)).join('\n') + '\n';
    const content = Buffer.from(lines);
    expect(isMinified(content)).toBe(false);
  });
  it('only inspects the first 64 KB', () => {
    const content = 'short\n'.repeat(11000) + 'z'.repeat(1_000_000);
    expect(isMinified(Buffer.from(content))).toBe(false);
  });
});
