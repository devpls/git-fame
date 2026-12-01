import { GitCommandError } from '../../../../errors/git-command.error.js';
import { collectStream } from '../../collect-stream.js';
import { spawnGit } from '../../spawn-git.js';

const BLOB_LINE_REGEX = /^[0-9a-f]+ blob (\d+)$/;

export const readBlobSizes = async (
  cwd: string,
  blobShas: readonly string[],
): Promise<number[]> => {
  const cmd = 'git cat-file --batch-check';
  const result = spawnGit(
    ['cat-file', '--batch-check'],
    cwd,
    undefined,
    `${blobShas.join('\n')}\n`,
  );
  const [text] = await Promise.all([collectStream(result.stdout), result.done]);
  return text
    .split('\n')
    .slice(0, blobShas.length)
    .map((line) => {
      const match = BLOB_LINE_REGEX.exec(line);
      if (match === null) {
        throw new GitCommandError(cmd, cwd, line, 1);
      }
      return Number(match[1]);
    });
};
