import { describe, expect, it } from 'vitest';
import { filterCommit } from './filter-commit.js';

const commit = {
  sha: 'a'.repeat(40),
  authorName: 'Alice',
  authorMail: 'a@x',
  authorTime: 1,
  files: [
    { path: 'src/a.ts', added: 2, deleted: 1 },
    { path: 'docs/a.md', added: 5, deleted: 0 },
  ],
};

describe('filterCommit', () => {
  it('keeps only files whose path passes the predicate', () => {
    expect(filterCommit(commit, (p) => p.startsWith('src/'))?.files).toEqual([
      { path: 'src/a.ts', added: 2, deleted: 1 },
    ]);
  });

  it('returns undefined when no file passes', () => {
    expect(filterCommit(commit, () => false)).toBeUndefined();
  });

  it('returns undefined for a commit without files', () => {
    expect(filterCommit({ ...commit, files: [] }, () => true)).toBeUndefined();
  });

  it('does not mutate the input commit', () => {
    filterCommit(commit, () => false);
    expect(commit.files).toHaveLength(2);
  });
});
