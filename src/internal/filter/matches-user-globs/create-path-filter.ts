import { compileMatchers, matchesUserGlobs } from './matches-user-globs.js';

export const createPathFilter = (
  includeGlobs: readonly string[],
  excludeGlobs: readonly string[],
): ((path: string) => boolean) | undefined => {
  if (includeGlobs.length === 0 && excludeGlobs.length === 0) {
    return undefined;
  }
  const includeMatchers = compileMatchers(includeGlobs);
  const excludeMatchers = compileMatchers(excludeGlobs);
  return (path) => matchesUserGlobs(path, includeMatchers, excludeMatchers);
};
