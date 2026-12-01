import { AbortError } from '../../../../errors/abort.error.js';
import { spawnGit } from '../../spawn-git.js';

export const readLargeBlobPrefix = async (
  cwd: string,
  blobSha: string,
  maxBytes: number,
): Promise<Buffer> => {
  const controller = new AbortController();
  const { stdout, done } = spawnGit(['cat-file', 'blob', blobSha], cwd, controller.signal);
  const exit = done.then(
    () => undefined,
    (err: unknown) => (err instanceof Error ? err : new Error(String(err))),
  );

  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of stdout) {
    chunks.push(chunk as Buffer);
    length += (chunk as Buffer).length;
    if (length >= maxBytes) {
      controller.abort();
      break;
    }
  }

  const err = await exit;
  if (err !== undefined && !(err instanceof AbortError)) {
    throw err;
  }
  return Buffer.concat(chunks).subarray(0, maxBytes);
};
