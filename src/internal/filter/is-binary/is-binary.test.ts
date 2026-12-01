import { describe, expect, it } from 'vitest';
import { isBinary } from './is-binary.js';

describe('isBinary', () => {
  it('returns false for a plain UTF-8 text file', () => {
    const content = Buffer.from('hello world\nline two\n');
    expect(isBinary(content)).toBe(false);
  });

  it('returns true for a file containing a NUL byte within the first 8 KB', () => {
    const content = Buffer.from(Buffer.from([0x48, 0x69, 0x00, 0x00, 0x01, 0x02]));
    expect(isBinary(content)).toBe(true);
  });

  it('returns false for an empty file', () => {
    const content = Buffer.from('');
    expect(isBinary(content)).toBe(false);
  });

  it('returns false for non-ASCII UTF-8 content', () => {
    const content = Buffer.from('строка с юникодом\n');
    expect(isBinary(content)).toBe(false);
  });

  it('returns true when the NUL byte is at the very start', () => {
    const content = Buffer.from(Buffer.from([0x00, 0x48, 0x69]));
    expect(isBinary(content)).toBe(true);
  });
  it('ignores a NUL byte beyond the first 8 KB', () => {
    const content = Buffer.concat([Buffer.alloc(8192, 0x61), Buffer.from([0x00])]);
    expect(isBinary(content)).toBe(false);
  });
});
