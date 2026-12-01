import { GitCommandError } from '../../../../errors/git-command.error.js';
import { spawnGit } from '../../spawn-git.js';

const HEADER_REGEX = /^[0-9a-f]+ blob (\d+)$/;

// Streams `git cat-file --batch` output and keeps only the first `maxBytes` of
// each blob, so memory stays bounded by one prefix at a time.
export const streamBlobPrefixes = async (
  cwd: string,
  blobShas: readonly string[],
  maxBytes: number,
  onBlob: (index: number, prefix: Buffer) => void,
): Promise<void> => {
  if (blobShas.length === 0) {
    return;
  }
  const controller = new AbortController();
  const { stdout, done } = spawnGit(
    ['cat-file', '--batch'],
    cwd,
    controller.signal,
    `${blobShas.join('\n')}\n`,
  );
  const exit = done.then(
    () => undefined,
    (err: unknown) => (err instanceof Error ? err : new Error(String(err))),
  );

  let pending: Buffer = Buffer.alloc(0);
  let index = 0;
  // Body bytes plus the trailing LF still to consume; -1 means a header is expected.
  let remaining = -1;
  let prefixChunks: Buffer[] = [];
  let prefixLength = 0;

  for await (const chunk of stdout) {
    pending = pending.length === 0 ? (chunk as Buffer) : Buffer.concat([pending, chunk as Buffer]);
    while (pending.length > 0) {
      if (remaining === -1) {
        const lf = pending.indexOf(0x0a);
        if (lf === -1) {
          break;
        }
        const header = pending.toString('utf8', 0, lf);
        const match = HEADER_REGEX.exec(header);
        if (match === null) {
          controller.abort();
          stdout.destroy();
          await exit;
          throw new GitCommandError('git cat-file --batch', cwd, header, 1);
        }
        pending = pending.subarray(lf + 1);
        remaining = Number(match[1]) + 1;
        prefixChunks = [];
        prefixLength = 0;
        continue;
      }

      const take = Math.min(remaining, pending.length);
      const wanted = Math.min(maxBytes - prefixLength, remaining - 1, take);
      if (wanted > 0) {
        prefixChunks.push(pending.subarray(0, wanted));
        prefixLength += wanted;
      }
      pending = pending.subarray(take);
      remaining -= take;
      if (remaining === 0) {
        onBlob(index, Buffer.concat(prefixChunks));
        index += 1;
        remaining = -1;
      }
    }
  }

  const err = await exit;
  if (err !== undefined) {
    throw err;
  }
};
