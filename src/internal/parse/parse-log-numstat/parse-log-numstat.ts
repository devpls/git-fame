import { parseCommitHeader } from './helpers/parse-commit-header.js';
import { parseFileEntry } from './helpers/parse-file-entry.js';
import type { LogCommit } from './types/log-commit.type.js';

// Parses `git log -z --numstat --pretty=format:%H%x00%an%x00%ae%x00%at`.
// Every field is NUL-terminated: four header fields (the last one carries
// `\n<first file entry>` when the commit touches files), then file entries,
// then an empty field closing the commit. Commits without files have no
// closing field.
export const parseLogNumstat = (output: string): LogCommit[] => {
  const tokens = output.split('\0');
  let pos = 0;
  const next = (): string | undefined => {
    const token = tokens[pos];
    pos += 1;
    return token;
  };

  const results: LogCommit[] = [];
  while (pos < tokens.length) {
    const sha = next() ?? '';
    if (sha === '') {
      continue;
    }
    const name = next();
    const mail = next();
    const timeField = next();
    if (name === undefined || mail === undefined || timeField === undefined) {
      throw new Error('parseLogNumstat: truncated commit header');
    }

    const newline = timeField.indexOf('\n');
    const time = newline === -1 ? timeField : timeField.slice(0, newline);
    const commit = parseCommitHeader([sha, name, mail, time].join('\0'));
    results.push(commit);
    if (newline === -1) {
      continue;
    }

    let entry = timeField.slice(newline + 1);
    while (entry !== '') {
      commit.files.push(parseFileEntry(entry, next));
      entry = next() ?? '';
    }
  }
  return results;
};
