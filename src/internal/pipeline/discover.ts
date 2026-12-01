import { NotAGitRepoError } from '../../errors/not-a-git-repo.error.js';
import {
  compileGitattributeMatchers,
  isGenerated,
  loadGitattributes,
} from '../filter/is-generated/index.js';
import { isMinified, MINIFIED_PROBE_BYTES } from '../filter/is-minified/index.js';
import { compileMatchers, matchesUserGlobs } from '../filter/matches-user-globs/index.js';
import type { Warning } from '../../types/warning.type.js';
import { isBinary } from '../filter/is-binary/index.js';
import { isGitRepo } from '../git/is-git-repo.js';
import { listTrackedFiles } from '../git/list-tracked-files.js';
import type { TrackedFile } from '../git/list-tracked-files.js';
import { readBlobPrefixes } from '../git/read-blob-prefixes/index.js';
import type { ResolvedTarget } from '../git/resolve-target.js';

export interface DiscoverOptions {
  includeGenerated: boolean;
  includeBinary: boolean;
  includeMinified: boolean;
  includeGlobs: readonly string[];
  excludeGlobs: readonly string[];
}

export interface DiscoverResult {
  files: string[];
  warnings: Warning[];
}

export const discover = async (
  cwd: string,
  target: ResolvedTarget,
  options: DiscoverOptions,
): Promise<DiscoverResult> => {
  if (!isGitRepo(cwd)) {
    throw new NotAGitRepoError(cwd);
  }

  const warnings: Warning[] = [];
  const allFiles = target.headSha === '' ? [] : await listTrackedFiles(cwd, target.headSha);

  const attrs = options.includeGenerated ? null : loadGitattributes(cwd);
  const compiledAttrs = attrs !== null ? compileGitattributeMatchers(attrs) : null;
  const includeMatchers = compileMatchers(options.includeGlobs);
  const excludeMatchers = compileMatchers(options.excludeGlobs);

  const candidates: TrackedFile[] = [];
  for (const file of allFiles) {
    if (!matchesUserGlobs(file.path, includeMatchers, excludeMatchers)) {
      continue;
    }
    if (compiledAttrs !== null && isGenerated(file.path, compiledAttrs)) {
      warnings.push({
        code: 'FILE_SKIPPED_GENERATED',
        file: file.path,
        message: `${file.path} is generated; excluded from analysis`,
      });
      continue;
    }
    candidates.push(file);
  }

  if (options.includeBinary && options.includeMinified) {
    return { files: candidates.map((f) => f.path), warnings };
  }

  const textFiles: string[] = [];
  await readBlobPrefixes(
    cwd,
    candidates.map((f) => f.blobSha),
    MINIFIED_PROBE_BYTES,
    (index, prefix) => {
      const relPath = candidates[index]?.path ?? '';
      if (!options.includeBinary && isBinary(prefix)) {
        warnings.push({
          code: 'FILE_SKIPPED_BINARY',
          file: relPath,
          message: `${relPath} is binary; excluded from analysis`,
        });
        return;
      }
      if (!options.includeMinified && isMinified(prefix)) {
        warnings.push({
          code: 'FILE_SKIPPED_MINIFIED',
          file: relPath,
          message: `${relPath} is minified; excluded from analysis`,
        });
        return;
      }
      textFiles.push(relPath);
    },
  );

  return { files: textFiles, warnings };
};
