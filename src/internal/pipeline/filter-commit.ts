import type { LogCommit } from '../parse/parse-log-numstat/index.js';

export const filterCommit = (
  commit: LogCommit,
  includePath: (path: string) => boolean,
): LogCommit | undefined => {
  const files = commit.files.filter((f) => includePath(f.path));
  return files.length === 0 ? undefined : { ...commit, files };
};
