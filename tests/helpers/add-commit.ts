import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const AUTHOR_REGEX = /^(.+?) <(.+?)>$/;

export const addCommit = (
  dir: string,
  author: string,
  date: string,
  files: Record<string, string>,
): void => {
  const match = AUTHOR_REGEX.exec(author);
  if (match === null) {
    throw new Error(`Invalid author format: ${author}`);
  }
  for (const [relPath, content] of Object.entries(files)) {
    const full = join(dir, relPath);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content, 'utf8');
  }
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: match[1],
    GIT_AUTHOR_EMAIL: match[2],
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_NAME: match[1],
    GIT_COMMITTER_EMAIL: match[2],
    GIT_COMMITTER_DATE: date,
  };
  for (const args of [
    ['add', '--', ...Object.keys(files)],
    ['commit', '-q', '-m', 'commit'],
  ]) {
    const result = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8' });
    if (result.status !== 0) {
      throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);
    }
  }
};
