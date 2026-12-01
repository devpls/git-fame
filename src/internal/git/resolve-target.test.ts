import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { InvalidRevError } from '../../errors/invalid-rev.error.js';
import { NotAGitRepoError } from '../../errors/not-a-git-repo.error.js';
import { buildRepo } from '../../../tests/helpers/build-repo.js';
import { resolveTarget } from './resolve-target.js';

describe('resolveTarget', () => {
  const created: string[] = [];
  afterEach(() => {
    for (const dir of created.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  const twoCommitRepo = (): { dir: string; first: string; second: string } => {
    const dir = buildRepo([
      { author: 'Alice <a@x>', date: '2024-01-01T00:00:00Z', files: { 'a.txt': 'first\n' } },
      { author: 'Alice <a@x>', date: '2024-01-02T00:00:00Z', files: { 'a.txt': 'second\n' } },
    ]);
    created.push(dir);
    const log = spawnSync('git', ['log', '--format=%H', '--reverse'], {
      cwd: dir,
      encoding: 'utf8',
    });
    const [first = '', second = ''] = log.stdout.trim().split('\n');
    spawnSync('git', ['tag', 'v1', first], { cwd: dir });
    return { dir, first, second };
  };

  it('resolves the implicit HEAD', async () => {
    const { dir, second } = twoCommitRepo();
    expect(await resolveTarget(dir, {})).toEqual({ headSha: second, headRef: 'HEAD' });
  });

  it('resolves a tag passed as rev', async () => {
    const { dir, first } = twoCommitRepo();
    expect(await resolveTarget(dir, { rev: 'v1' })).toEqual({ headSha: first, headRef: 'v1' });
  });

  it('resolves both ends of a range', async () => {
    const { dir, first, second } = twoCommitRepo();
    expect(await resolveTarget(dir, { range: { from: 'v1', to: 'HEAD' } })).toEqual({
      headSha: second,
      headRef: 'HEAD',
      range: { fromSha: first, toSha: second, fromRef: 'v1', toRef: 'HEAD' },
    });
  });

  it('returns an empty sha for the unborn HEAD of an empty repo', async () => {
    const dir = buildRepo([]);
    created.push(dir);
    expect(await resolveTarget(dir, {})).toEqual({ headSha: '', headRef: 'HEAD' });
  });

  it('throws InvalidRevError for an unknown rev', async () => {
    const { dir } = twoCommitRepo();
    await expect(resolveTarget(dir, { rev: 'nope' })).rejects.toBeInstanceOf(InvalidRevError);
  });

  it('throws InvalidRevError for an unknown range end', async () => {
    const { dir } = twoCommitRepo();
    await expect(resolveTarget(dir, { range: { from: 'v1', to: 'nope' } })).rejects.toBeInstanceOf(
      InvalidRevError,
    );
  });

  it('throws NotAGitRepoError outside a repository', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'node-fame-not-git-'));
    created.push(dir);
    await expect(resolveTarget(dir, {})).rejects.toBeInstanceOf(NotAGitRepoError);
  });
});
