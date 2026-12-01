export interface LogFixtureFile {
  added: number | '-';
  deleted: number | '-';
  path: string;
  // Set for a rename: git prints both paths as separate fields.
  oldPath?: string;
}

export interface LogFixtureCommit {
  sha: string;
  authorName: string;
  authorMail: string;
  authorTime: number;
  files: LogFixtureFile[];
}

const formatFile = (f: LogFixtureFile): string => {
  const counts = `${String(f.added)}\t${String(f.deleted)}\t`;
  return f.oldPath === undefined ? `${counts}${f.path}\0` : `${counts}\0${f.oldPath}\0${f.path}\0`;
};

const formatCommit = (commit: LogFixtureCommit): string => {
  const header = [commit.sha, commit.authorName, commit.authorMail, String(commit.authorTime)].join(
    '\0',
  );
  return commit.files.length === 0 ? header : `${header}\n${commit.files.map(formatFile).join('')}`;
};

// Mirrors `git log -z --numstat --pretty=format:%H%x00%an%x00%ae%x00%at`.
export const buildLogFixture = (commits: LogFixtureCommit[]): string =>
  commits.map(formatCommit).join('\0');
