/**
 * D-221: the kinds of studio used to measure what keeping a team costs (shared by
 * tools/sim-runner/staffcost.report.ts and tests/sim/staffcost.test.ts). Headless, deterministic.
 */
import { career, game, STRATEGIES, type Strategy } from './careers';
import { bookYear, total } from '../../src/sim/systems/finance';
import { employees } from '../../src/sim/systems/team';

const by = (prefix: string) => STRATEGIES.find((s) => s.name.startsWith(prefix + ' '))!;
const ECA = by('ECA');
const TOPICS = ['cooking', 'pirates', 'cat-puzzle', 'robots', 'space-farm'];
/** The scenarios the owner asked for (plus an early multi-hire, the case that started the review). */
export const STAFF_SCENARIOS: { id: string; label: string; st: Strategy }[] = [
  { id: 'PEQ', label: 'pequeña: 1 contratado, prudente', st: ECA },
  { id: 'CRE', label: 'crece: contrata según su dinero', st: by('ECB') },
  { id: 'MED', label: 'mediana: 5 contratados, prudente', st: by('ECT') },
  { id: 'MDC', label: 'mediocre: 3 contratados, minijuegos y juegos pequeños con prisas, nunca despide', st: { name: 'MDC mediocre', hire: 3, next: (_s, c) => (c.games % 2 || c.games < 2 ? game(TOPICS[c.games % TOPICS.length]!, 'small', 1200, 26) : game(TOPICS[c.games % TOPICS.length]!, 'mini', 500, 28)) } },
  { id: 'MD5', label: 'mediocre con 5 contratados (como MDC)', st: { name: 'MD5 mediocre', hire: 5, next: (_s, c) => (c.games % 2 || c.games < 2 ? game(TOPICS[c.games % TOPICS.length]!, 'small', 1200, 26) : game(TOPICS[c.games % TOPICS.length]!, 'mini', 500, 28)) } },
  { id: 'TMP', label: 'contrata 3 pronto, sin recortar', st: by('Z') },
  { id: 'DEU', label: 'deuda: mala gestión 2 años y luego rectifica', st: by('ECR') },
];

export const k = (v: number) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : (v / 1000).toFixed(0) + 'k');

export function staffRun(seed: number, st: Strategy, years: number) {
  const at: number[] = [];
  let redDays = 0, loanDays = 0, worstRed = 0, longestRed = 0;
  const r = career(seed, st, 365 * years, undefined, (s) => {
    if (s.day % 365 === 0) at.push(s.company.money);
    if (s.company.money < 0) { redDays++; worstRed = Math.min(worstRed, s.company.money); }
    if ((s.company.loans ?? []).length) loanDays++;
    if (s.company.redSince !== undefined) longestRed = Math.max(longestRed, s.day - s.company.redSince);
  });
  const rows = Array.from({ length: years }, (_, i) => bookYear(r.state, i + 1));
  const inc = rows.map((y) => total(y?.in ?? {}) - ((y?.in as Record<string, number>)?.loan ?? 0));
  const sal = rows.map((y) => (y?.out as Record<string, number>)?.salaries ?? 0);
  const perHead = (s: typeof r.state) => { const es = employees(s); return es.length ? es.reduce((a, e) => a + (e.salary ?? 0), 0) / es.length : 0; };
  return { r, at, perHead: perHead(r.state), rep: r.state.company.reputation, redDays, loanDays, worstRed, longestRed, inc, sal, team: employees(r.state).length, endRed: r.state.company.money < 0 };
}

