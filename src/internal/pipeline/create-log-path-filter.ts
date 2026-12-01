import {
  compileGitattributeMatchers,
  isGenerated,
  loadGitattributes,
} from '../filter/is-generated/index.js';
import { createPathFilter } from '../filter/matches-user-globs/index.js';

export interface LogPathFilterOptions {
  includeGlobs: readonly string[];
  excludeGlobs: readonly string[];
  includeGenerated: boolean;
}

export const createLogPathFilter = (
  cwd: string,
  options: LogPathFilterOptions,
): ((path: string) => boolean) | undefined => {
  const globFilter = createPathFilter(options.includeGlobs, options.excludeGlobs);
  if (options.includeGenerated) {
    return globFilter;
  }
  const rules = compileGitattributeMatchers(loadGitattributes(cwd));
  return (path) => (globFilter === undefined || globFilter(path)) && !isGenerated(path, rules);
};
