import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { addCommit } from '../../../tests/helpers/add-commit.js';
import { buildRepo } from '../../../tests/helpers/build-repo.js';
import { listTrackedFiles } from './list-tracked-files.js';

describe('listTrackedFiles', () => {
  const created: string[] = [];
  afterEach(() => {
    while (created.length > 0) {
      const dir = created.pop();
      if (dir !== undefined) {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('lists files of the given rev rather than the working tree', async () => {
    const dir = buildRepo([
      { author: 'Alice <a@x>', date: '2024-01-01T00:00:00Z', files: { 'a.txt': 'a\n' } },
    ]);
    created.push(dir);
    addCommit(dir, 'Bob <b@x>', '2024-01-02T00:00:00Z', { 'b.txt': 'b\n' });

    const files = await listTrackedFiles(dir, 'HEAD~1');

    expect(files.map((f) => f.path)).toEqual(['a.txt']);
  });

  it('returns the blob sha of each file', async () => {
    const dir = buildRepo([
      { author: 'Alice <a@x>', date: '2024-01-01T00:00:00Z', files: { 'a.txt': 'a\n' } },
    ]);
    created.push(dir);
    const expected = spawnSync('git', ['rev-parse', 'HEAD:a.txt'], { cwd: dir, encoding: 'utf8' });

    const files = await listTrackedFiles(dir, 'HEAD');

    expect(files).toEqual([{ path: 'a.txt', blobSha: expected.stdout.trim() }]);
  });

  it('lists a single tracked file', async () => {
    const dir = buildRepo([
      {
        author: 'Alice <a@x>',
        date: '2024-01-01T00:00:00Z',
        files: { 'a.txt': 'hi\n' },
      },
    ]);
    created.push(dir);
    const files = await listTrackedFiles(dir, 'HEAD');
    expect(files.map((f) => f.path)).toEqual(['a.txt']);
  });

  it('lists multiple files including subdirectories', async () => {
    const dir = buildRepo([
      {
        author: 'Alice <a@x>',
        date: '2024-01-01T00:00:00Z',
        files: {
          'a.txt': 'x\n',
          'src/b.ts': 'export {};\n',
          'src/nested/c.ts': 'export {};\n',
        },
      },
    ]);
    created.push(dir);
    const files = (await listTrackedFiles(dir, 'HEAD')).map((f) => f.path);
    expect(files.sort()).toEqual(['a.txt', 'src/b.ts', 'src/nested/c.ts']);
  });

  it('handles file names with unusual characters', async () => {
    const dir = buildRepo([
      {
        author: 'Alice <a@x>',
        date: '2024-01-01T00:00:00Z',
        files: {
          'normal.txt': 'x\n',
          'with spaces.txt': 'y\n',
          'unicode-файл.txt': 'z\n',
        },
      },
    ]);
    created.push(dir);
    const files = (await listTrackedFiles(dir, 'HEAD')).map((f) => f.path);
    expect(files.sort()).toEqual(['normal.txt', 'unicode-файл.txt', 'with spaces.txt'].sort());
  });
});
