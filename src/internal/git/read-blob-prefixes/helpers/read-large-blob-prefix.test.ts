import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { GitCommandError } from '../../../../errors/git-command.error.js';
import { buildRepo } from '../../../../../tests/helpers/build-repo.js';
import { readLargeBlobPrefix } from './read-large-blob-prefix.js';

describe('readLargeBlobPrefix', () => {
  const created: string[] = [];
  afterEach(() => {
    for (const dir of created.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  const repoWith = (content: string): { dir: string; sha: string } => {
    const dir = buildRepo([
      { author: 'Alice <a@x>', date: '2024-01-01T00:00:00Z', files: { 'f.txt': content } },
    ]);
    created.push(dir);
    const sha = spawnSync('git', ['rev-parse', 'HEAD:f.txt'], { cwd: dir, encoding: 'utf8' });
    return { dir, sha: sha.stdout.trim() };
  };

  it('returns only the first maxBytes of a large blob', async () => {
    const { dir, sha } = repoWith('ab'.repeat(2_000_000));
    const prefix = await readLargeBlobPrefix(dir, sha, 65536);
    expect(prefix.length).toBe(65536);
    expect(prefix.subarray(0, 4).toString()).toBe('abab');
  });

  it('returns the whole blob when it is shorter than maxBytes', async () => {
    const { dir, sha } = repoWith('short\n');
    expect((await readLargeBlobPrefix(dir, sha, 65536)).toString()).toBe('short\n');
  });

  it('rejects with GitCommandError for a missing object', async () => {
    const { dir } = repoWith('x\n');
    await expect(readLargeBlobPrefix(dir, '0'.repeat(40), 10)).rejects.toBeInstanceOf(
      GitCommandError,
    );
  });
});
