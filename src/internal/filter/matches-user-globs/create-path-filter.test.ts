import { describe, expect, it } from 'vitest';
import { createPathFilter } from './create-path-filter.js';

describe('createPathFilter', () => {
  it('returns undefined when no globs are given', () => {
    expect(createPathFilter([], [])).toBeUndefined();
  });

  it('keeps only paths matching an include glob', () => {
    const filter = createPathFilter(['src/**'], []);
    expect(filter?.('src/a.ts')).toBe(true);
    expect(filter?.('docs/a.md')).toBe(false);
  });

  it('drops paths matching an exclude glob, including non-ASCII names', () => {
    const filter = createPathFilter([], ['*.md']);
    expect(filter?.('docs/файл.md')).toBe(false);
    expect(filter?.('src/фото.ts')).toBe(true);
  });
});
