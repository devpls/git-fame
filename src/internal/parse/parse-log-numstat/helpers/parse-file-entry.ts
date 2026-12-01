import type { LogCommit } from '../types/log-commit.type.js';
import { parseCount } from './parse-count.js';

type FileEntry = LogCommit['files'][number];

// `<added>\t<deleted>\t<path>`; for a rename the path is empty and the old and
// new paths follow as the next two NUL-separated fields.
const ENTRY_REGEX = /^(\d+|-)\t(\d+|-)\t(.*)$/s;

export const parseFileEntry = (entry: string, next: () => string | undefined): FileEntry => {
  const match = ENTRY_REGEX.exec(entry);
  if (match === null) {
    throw new Error(`parseLogNumstat: unrecognised file entry: ${entry}`);
  }
  const added = parseCount(match[1] ?? '0');
  const deleted = parseCount(match[2] ?? '0');
  const path = match[3] ?? '';
  if (path !== '') {
    return { path, added, deleted };
  }
  next();
  const newPath = next();
  if (newPath === undefined) {
    throw new Error('parseLogNumstat: truncated rename entry');
  }
  return { path: newPath, added, deleted };
};
