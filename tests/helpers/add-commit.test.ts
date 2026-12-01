import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { addCommit } from './add-commit.js';
import { buildRepo } from './build-repo.js';

describe('addCommit', () => {
  const created: string[] = [];
  afterEach(() => {
    for (const dir of created.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('commits the given files with the given author and date', () => {
    const dir = buildRepo([
      { author: 'Alice <a@x>', date: '2024-01-01T00:00:00Z', files: { 'a.txt': 'a\n' } },
    ]);
    created.push(dir);

    addCommit(dir, 'Bob <b@x>', '2024-01-02T00:00:00Z', { 'sub/b.txt': 'b\n' });

    const log = spawnSync('git', ['log', '-1', '--name-only', '--format=%an|%ae|%aI'], {
      cwd: dir,
      encoding: 'utf8',
    });
    expect(log.stdout.trim().split('\n')).toEqual([
      'Bob|b@x|2024-01-02T00:00:00Z',
      '',
      'sub/b.txt',
    ]);
  });

  it('throws on a malformed author', () => {
    expect(() => {
      addCommit('/nonexistent', 'nobody', '2024-01-01T00:00:00Z', {});
    }).toThrow('Invalid author format');
  });
});
