/** Apply ruleset's shared pieces. One widget applies any declared ruleset; since 2026-11-11 it carries no code written
 *  for one ruleset (docs/audits/old-naledi-audit.md): every ruleset declares the columns it reads, the path rules
 *  written in a workflow take. The node types it replaced, `policy`, `access_policy` and `xpert`, are refused by name. */
import type {ParamsByType} from './types.js';
import type {NearestRow} from './results.js';

import type {PointFeature} from './types.js';
import {resolveRuleset,rulesetDigest} from './rulesets.js';


export interface Distances {rows:NearestRow[]; centers:PointFeature[]; method:string}

/** The pinned ruleset contract a newly added node carries. */
export function pinnedRuleset(rulesetId:string,version:string):ParamsByType['apply_ruleset']['ruleset']{
  const ruleset=resolveRuleset(rulesetId,version);
  const ports=(ruleset.inputContract as {ports:{inputs:[string,string][]; output:string}}).ports;
  return {id:ruleset.id,version:ruleset.version,title:ruleset.title,sha256:rulesetDigest(ruleset),
    inputs:structuredClone(ports.inputs) as NonNullable<ParamsByType['apply_ruleset']['ruleset']>['inputs'],
    output:ports.output as NonNullable<ParamsByType['apply_ruleset']['ruleset']>['output']};
}

