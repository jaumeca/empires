import { it } from 'vitest';
import { ALL_DECISION_KINDS, auditLabel, auditScenario, formatFindings, SCENARIOS, summarize, type Finding } from './decisionAudit';

/**
 * 0.45.0 (A5 + E4): the decision audit — every decision the game asks, every
 * option, paired seeds. Reproducible: same seeds, same report.
 * Run: EMPIRES_REPORT=1 npx vitest run tools/sim-runner/decisions.report.ts
 * Seeds per scenario: EMPIRES_AUDIT_SEEDS (default 16). Filters: EMPIRES_AUDIT_SCENARIOS=a,b and
 * EMPIRES_AUDIT_KINDS=x,y (comma-separated ids).
 */
const N = Number(process.env.EMPIRES_AUDIT_SEEDS ?? 16);
const seeds = Array.from({ length: N }, (_, i) => 4500 + i);

it('decision audit', () => {
  const all: Finding[] = [];
  const onlyScenarios = process.env.EMPIRES_AUDIT_SCENARIOS?.split(',');
  const onlyKinds = process.env.EMPIRES_AUDIT_KINDS?.split(',');
  for (const sc of SCENARIOS.filter((x) => !onlyScenarios || onlyScenarios.includes(x.id))) {
    const t0 = performance.now();
    const fs = auditScenario(sc, seeds, onlyKinds);
    all.push(...fs);
    console.log(`\n== ${sc.id} — ${sc.label} (${N} seeds, ${((performance.now() - t0) / 1000).toFixed(1)} s)`);
    console.log(formatFindings(fs));
  }
  if (!onlyScenarios || onlyScenarios.includes('label-2y')) {
    const label = auditLabel(seeds);
    all.push(label);
    console.log('\n== label-2y — a studio with a record runs its indie label for two years');
    console.log(formatFindings([label]));
  }
  console.log('\n== SUMMARY (one line per decision kind)');
  for (const s of summarize(all, [...ALL_DECISION_KINDS, 'indie_label'])) {
    console.log(`${s.kind.padEnd(20)} ${s.overall.padEnd(16)} ${s.dominantEverywhere ? `(${s.dominantEverywhere}) ` : ''}${Object.entries(s.verdicts).map(([k, v]) => `${k}:${v}`).join(' ')}`);
  }
}, 1_800_000);
