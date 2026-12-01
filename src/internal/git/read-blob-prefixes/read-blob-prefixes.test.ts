import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { GitCommandError } from '../../../errors/git-command.error.js';
import { buildRepo } from '../../../../tests/helpers/build-repo.js';
import { LARGE_BLOB_BYTES, readBlobPrefixes } from './read-blob-prefixes.js';

const blobSha = (dir: string, path: string): string =>
  spawnSync('git', ['rev-parse', `HEAD:${path}`], { cwd: dir, encoding: 'utf8' }).stdout.trim();

describe('readBlobPrefixes', () => {
  const created: string[] = [];
  afterEach(() => {
    for (const dir of created.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports each blob prefix under its request index', async () => {
    const dir = buildRepo([
      {
        author: 'Alice <a@x>',
        date: '2024-01-01T00:00:00Z',
        files: { 'a.txt': 'alpha\n', 'b.txt': 'beta\n', 'empty.txt': '' },
      },
    ]);
    created.push(dir);
    const shas = ['b.txt', 'empty.txt', 'a.txt'].map((p) => blobSha(dir, p));

    const seen = new Map<number, string>();
    await readBlobPrefixes(dir, shas, 1024, (i, prefix) => seen.set(i, prefix.toString()));

    expect(Object.fromEntries(seen)).toEqual({ 0: 'beta\n', 1: '', 2: 'alpha\n' });
  });

  it('cuts both small and large blobs to maxBytes', async () => {
    const dir = buildRepo([
      {
        author: 'Alice <a@x>',
        date: '2024-01-01T00:00:00Z',
        files: {
          'huge.txt': 'h'.repeat(LARGE_BLOB_BYTES * 2),
          'mid.txt': 'm'.repeat(300_000),
          'small.txt': 'tail\n',
        },
      },
    ]);
    created.push(dir);
    const shas = ['huge.txt', 'mid.txt', 'small.txt'].map((p) => blobSha(dir, p));

    const seen = new Map<number, string>();
    await readBlobPrefixes(dir, shas, 4, (i, prefix) => seen.set(i, prefix.toString()));

    expect(Object.fromEntries(seen)).toEqual({ 0: 'hhhh', 1: 'mmmm', 2: 'tail' });
  });

  it('does nothing for an empty request', async () => {
    const seen: number[] = [];
    await readBlobPrefixes('/nonexistent', [], 10, (i) => seen.push(i));
    expect(seen).toEqual([]);
  });

  it('rejects with GitCommandError when one of many objects is missing', async () => {
    const dir = buildRepo([
      { author: 'Alice <a@x>', date: '2024-01-01T00:00:00Z', files: { 'a.txt': 'a\n' } },
    ]);
    created.push(dir);
    const sha = blobSha(dir, 'a.txt');
    const shas = ['0'.repeat(40), ...Array.from({ length: 20_000 }, () => sha)];

    await expect(readBlobPrefixes(dir, shas, 10, () => undefined)).rejects.toBeInstanceOf(
      GitCommandError,
    );
  });
});
