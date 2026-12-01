import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { GitCommandError } from '../../../../errors/git-command.error.js';
import { buildRepo } from '../../../../../tests/helpers/build-repo.js';
import { readBlobSizes } from './read-blob-sizes.js';

describe('readBlobSizes', () => {
  const created: string[] = [];
  afterEach(() => {
    for (const dir of created.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  const repoWithFile = (): { dir: string; sha: string } => {
    const dir = buildRepo([
      { author: 'Alice <a@x>', date: '2024-01-01T00:00:00Z', files: { 'a.txt': 'hello\n' } },
    ]);
    created.push(dir);
    const sha = spawnSync('git', ['rev-parse', 'HEAD:a.txt'], { cwd: dir, encoding: 'utf8' });
    return { dir, sha: sha.stdout.trim() };
  };

  it('returns the size of each blob in request order', async () => {
    const { dir, sha } = repoWithFile();
    expect(await readBlobSizes(dir, [sha, sha])).toEqual([6, 6]);
  });

  it('throws GitCommandError for a missing object', async () => {
    const { dir, sha } = repoWithFile();
    await expect(readBlobSizes(dir, [sha, '0'.repeat(40)])).rejects.toThrow(/missing/);
    await expect(readBlobSizes(dir, ['0'.repeat(40)])).rejects.toBeInstanceOf(GitCommandError);
  });
});
