import { InvalidRevError } from '../../errors/invalid-rev.error.js';
import { resolveRange } from './resolve-range.js';
import { resolveRev } from './resolve-rev.js';

export interface ResolvedTarget {
  headSha: string;
  headRef: string;
  range?: { fromSha: string; toSha: string; fromRef: string; toRef: string };
}

export interface TargetSpec {
  rev?: string;
  range?: { from: string; to: string };
}

// Resolves the analysed commit once per run. An explicit rev or range must
// exist; only an implicit HEAD may be unborn (empty repo → headSha '').
export const resolveTarget = async (cwd: string, spec: TargetSpec): Promise<ResolvedTarget> => {
  if (spec.range !== undefined) {
    const { fromSha, toSha } = await resolveRange(cwd, spec.range);
    return {
      headSha: toSha,
      headRef: spec.range.to,
      range: { fromSha, toSha, fromRef: spec.range.from, toRef: spec.range.to },
    };
  }
  if (spec.rev !== undefined) {
    return { headSha: await resolveRev(cwd, spec.rev), headRef: spec.rev };
  }
  try {
    return { headSha: await resolveRev(cwd, 'HEAD'), headRef: 'HEAD' };
  } catch (err) {
    if (err instanceof InvalidRevError) {
      return { headSha: '', headRef: 'HEAD' };
    }
    throw err;
  }
};
