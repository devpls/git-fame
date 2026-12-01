import { collectStream } from './collect-stream.js';
import { spawnGit } from './spawn-git.js';

export interface TrackedFile {
  path: string;
  blobSha: string;
}

// `<mode> SP <type> SP <object> TAB <path>`
const LS_TREE_ENTRY_REGEX = /^\d+ blob ([0-9a-f]+)\t(.+)$/s;

export const listTrackedFiles = async (
  cwd: string,
  rev: string,
  signal?: AbortSignal,
): Promise<TrackedFile[]> => {
  const result = spawnGit(['ls-tree', '-r', '-z', '--full-tree', rev], cwd, signal);
  const [text] = await Promise.all([collectStream(result.stdout), result.done]);
  const files: TrackedFile[] = [];
  for (const entry of text.split('\0')) {
    const match = LS_TREE_ENTRY_REGEX.exec(entry);
    if (match === null) {
      continue;
    }
    files.push({ blobSha: match[1] ?? '', path: match[2] ?? '' });
  }
  return files;
};
