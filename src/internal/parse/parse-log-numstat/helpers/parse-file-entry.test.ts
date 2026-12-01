import { describe, expect, it } from 'vitest';
import { parseFileEntry } from './parse-file-entry.js';

const tokens = (...values: string[]): (() => string | undefined) => {
  const queue = [...values];
  return () => queue.shift();
};

describe('parseFileEntry', () => {
  it('parses added, deleted and path', () => {
    expect(parseFileEntry('10\t2\ta.txt', tokens())).toEqual({
      path: 'a.txt',
      added: 10,
      deleted: 2,
    });
  });

  it('treats dash counts as zero for binary files', () => {
    expect(parseFileEntry('-\t-\tlogo.png', tokens())).toEqual({
      path: 'logo.png',
      added: 0,
      deleted: 0,
    });
  });

  it('keeps tabs, newlines and arrows in the path verbatim', () => {
    expect(parseFileEntry('1\t0\ta\tb\nc => d.txt', tokens()).path).toBe('a\tb\nc => d.txt');
  });

  it('takes the new path of a rename from the following fields', () => {
    const next = tokens('docs/a.txt', 'src/a.txt', 'rest');
    expect(parseFileEntry('1\t0\t', next)).toEqual({ path: 'src/a.txt', added: 1, deleted: 0 });
    expect(next()).toBe('rest');
  });

  it('throws on a truncated rename', () => {
    expect(() => parseFileEntry('1\t0\t', tokens('only-old'))).toThrow(/truncated rename/);
  });

  it('throws on an unrecognised entry', () => {
    expect(() => parseFileEntry('not an entry', tokens())).toThrow(/unrecognised file entry/);
  });
});
