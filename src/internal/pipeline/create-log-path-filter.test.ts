import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { createLogPathFilter } from './create-log-path-filter.js';

describe('createLogPathFilter', () => {
  const created: string[] = [];
  afterEach(() => {
    for (const dir of created.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  const makeDir = (gitattributes?: string): string => {
    const dir = mkdtempSync(join(tmpdir(), `node-fame-log-filter-${randomUUID()}-`));
    created.push(dir);
    if (gitattributes !== undefined) {
      writeFileSync(join(dir, '.gitattributes'), gitattributes, 'utf8');
    }
    return dir;
  };

  const none = { includeGlobs: [], excludeGlobs: [] };

  it('returns undefined when generated files and all paths are included', () => {
    expect(createLogPathFilter(makeDir(), { ...none, includeGenerated: true })).toBeUndefined();
  });

  it('drops built-in generated paths by default', () => {
    const filter = createLogPathFilter(makeDir(), { ...none, includeGenerated: false });
    expect(filter?.('package-lock.json')).toBe(false);
    expect(filter?.('src/a.ts')).toBe(true);
  });

  it('honours linguist-generated rules from .gitattributes', () => {
    const dir = makeDir('gen/** linguist-generated\npackage-lock.json linguist-generated=false\n');
    const filter = createLogPathFilter(dir, { ...none, includeGenerated: false });
    expect(filter?.('gen/out.ts')).toBe(false);
    expect(filter?.('package-lock.json')).toBe(true);
  });

  it('combines globs with the generated rules', () => {
    const filter = createLogPathFilter(makeDir(), {
      includeGlobs: ['**/*.json'],
      excludeGlobs: [],
      includeGenerated: false,
    });
    expect(filter?.('package-lock.json')).toBe(false);
    expect(filter?.('config.json')).toBe(true);
    expect(filter?.('src/a.ts')).toBe(false);
  });

  it('applies only globs when generated files are included', () => {
    const filter = createLogPathFilter(makeDir(), {
      includeGlobs: [],
      excludeGlobs: ['*.md'],
      includeGenerated: true,
    });
    expect(filter?.('package-lock.json')).toBe(true);
    expect(filter?.('README.md')).toBe(false);
  });
});
