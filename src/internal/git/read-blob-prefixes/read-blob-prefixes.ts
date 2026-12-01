import { readBlobSizes } from './helpers/read-blob-sizes.js';
import { readLargeBlobPrefix } from './helpers/read-large-blob-prefix.js';
import { streamBlobPrefixes } from './helpers/stream-blob-prefixes.js';

// Blobs above this size are read one by one and cut off after `maxBytes`
// instead of being streamed in full through the batch process.
export const LARGE_BLOB_BYTES = 1024 * 1024;

export const readBlobPrefixes = async (
  cwd: string,
  blobShas: readonly string[],
  maxBytes: number,
  onBlob: (index: number, prefix: Buffer) => void,
): Promise<void> => {
  if (blobShas.length === 0) {
    return;
  }
  const sizes = await readBlobSizes(cwd, blobShas);
  const small: number[] = [];
  const large: number[] = [];
  sizes.forEach((size, i) => {
    (size > LARGE_BLOB_BYTES ? large : small).push(i);
  });

  await streamBlobPrefixes(
    cwd,
    small.map((i) => blobShas[i] ?? ''),
    maxBytes,
    (j, prefix) => {
      onBlob(small[j] ?? -1, prefix);
    },
  );
  for (const i of large) {
    onBlob(i, await readLargeBlobPrefix(cwd, blobShas[i] ?? '', maxBytes));
  }
};
