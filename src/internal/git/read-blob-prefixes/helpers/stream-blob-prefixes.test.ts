import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { GitCommandError } from '../../../../errors/git-command.error.js';
import { buildRepo } from '../../../../../tests/helpers/build-repo.js';
import { streamBlobPrefixes } from './stream-blob-prefixes.js';

const blobSha = (dir: string, path: string): string =>
  spawnSync('git', ['rev-parse', `HEAD:${path}`], { cwd: dir, encoding: 'utf8' }).stdout.trim();

describe('streamBlobPrefixes', () => {
  const created: string[] = [];
  afterEach(() => {
    for (const dir of created.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('emits prefixes in request order across chunk boundaries', async () => {
    const dir = buildRepo([
      {
        author: 'Alice <a@x>',
        date: '2024-01-01T00:00:00Z',
        files: { 'big.txt': 'x'.repeat(300_000), 'small.txt': 'tail\n' },
      },
    ]);
    created.push(dir);
    const shas = ['big.txt', 'small.txt', 'big.txt'].map((p) => blobSha(dir, p));

    const seen: [number, string][] = [];
    await streamBlobPrefixes(dir, shas, 4, (i, prefix) => seen.push([i, prefix.toString()]));

    expect(seen).toEqual([
      [0, 'xxxx'],
      [1, 'tail'],
      [2, 'xxxx'],
    ]);
  });

  it('does nothing for an empty request', async () => {
    const seen: number[] = [];
    await streamBlobPrefixes('/nonexistent', [], 10, (i) => seen.push(i));
    expect(seen).toEqual([]);
  });

  it('rejects with GitCommandError on an unexpected header', async () => {
    const dir = buildRepo([
      { author: 'Alice <a@x>', date: '2024-01-01T00:00:00Z', files: { 'a.txt': 'a\n' } },
    ]);
    created.push(dir);
    const sha = blobSha(dir, 'a.txt');
    const shas = ['0'.repeat(40), ...Array.from({ length: 20_000 }, () => sha)];

    await expect(streamBlobPrefixes(dir, shas, 10, () => undefined)).rejects.toBeInstanceOf(
      GitCommandError,
    );
  });

  it('rejects with GitCommandError when git fails', async () => {
    const dir = buildRepo([]);
    created.push(dir);
    rmSync(`${dir}/.git`, { recursive: true, force: true });

    await expect(streamBlobPrefixes(dir, ['abc'], 10, () => undefined)).rejects.toBeInstanceOf(
      GitCommandError,
    );
  });
});
