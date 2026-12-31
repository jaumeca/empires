import { it } from 'vitest';
import { ACTIVITY_CFG } from '../../src/sim/systems/activities';
import { career, mean, pct, STRATEGIES } from './careers';
import { SIM_CONFIG } from '../../src/sim/config';
import { EC } from '../../src/sim/ecConfig';
import type { GameState } from '../../src/sim/model/state';

/**
 * D-225: how long games sell and what that does to the studio's money. Per strategy: money at years 1, 3
 * and 5, the lowest point, how many careers went into the red, how many weeks a game keeps selling, and the
 * share of its units sold after the ten launch weeks.
 * EMPIRES_REPORT=1 npx vitest run tools/sim-runner/salesLife.report.ts --silent=false
 * Compare curves without touching the code: SALES_CURVE="decay,tailShare,tailDecay,audience"
 * (e.g. the curve before D-225: SALES_CURVE=0.72,0.05,0.93,1100). SALES_SEEDS (8), SALES_YEARS (5).
 */
const curve = process.env.SALES_CURVE?.split(',').map(Number);
if (curve) {
  const m = SIM_CONFIG.market as { weeklySalesDecay: number; tailShare: number; tailDecay: number }; // a report may bend the config (never the game)
  [m.weeklySalesDecay, m.tailShare, m.tailDecay, EC.baseAudience] = curve as [number, number, number, number];
}
// G3 (D-234): measure the price of research (LAB_COST multiplies every tool's price).
if (process.env.LAB_COST) (SIM_CONFIG.tree as { labCostFactor: number }).labCostFactor = Number(process.env.LAB_COST);
// G6 (D-236): measure the activities (NO_ACT=1 turns them off: no activity in any game).
if (process.env.NO_ACT) for (const k of Object.keys(ACTIVITY_CFG.perGame)) (ACTIVITY_CFG.perGame as Record<string, number>)[k] = 0;
const SEEDS = Array.from({ length: Number(process.env.SALES_SEEDS ?? 8) }, (_, i) => 5100 + i);
const YEARS = Number(process.env.SALES_YEARS ?? 5);
const PICK = (process.env.SALES_ONLY ?? 'A games only,G1 minigames,B growth,C contracts,H realistic,K realistic,P big,Q empire,M games + look').split(',');

function life(s: GameState) {
  const sold = s.projects.filter((p) => p.result && s.day - p.result.releasedDay > 70);
  const weeks = sold.map((p) => ((p.result!.endedDay ?? s.day) - p.result!.releasedDay) / 7);
  const ended = sold.filter((p) => p.result!.salesEnded).map((p) => (p.result!.endedDay! - p.result!.releasedDay) / 7);
  const tail = sold.reduce((a, p) => a + (p.result!.tailUnits ?? 0), 0) / Math.max(1, sold.reduce((a, p) => a + p.result!.totalUnits, 0));
  const perGame = sold.length ? sold.reduce((a, p) => a + p.result!.revenue, 0) / sold.length : 0;
  const selling = s.projects.filter((p) => p.result && !p.result.salesEnded).length;
  return { weeks: mean(weeks), ended: ended.length ? mean(ended) : NaN, tail, perGame, selling };
}

it('sales life', () => {
  const M = SIM_CONFIG.market;
  console.log(`\n== D-225 SALES LIFE — decay ${M.weeklySalesDecay} tail ${M.tailShare}×${M.tailDecay} audience ${EC.baseAudience} — ${SEEDS.length} seeds × ${YEARS} years`);
  console.log('strategy'.padEnd(34), 'Y1 money'.padStart(9), 'Y3 money'.padStart(9), `Y${YEARS} money`.padStart(9), 'p10'.padStart(9), 'min'.padStart(8), 'red', 'games', '€/game'.padStart(7), 'weeks', 'ended', 'tail%', 'on sale');
  for (const st of STRATEGIES.filter((x) => PICK.some((p) => x.name.startsWith(p)))) {
    const rows = SEEDS.map((sd) => {
      const at: Record<number, number> = {};
      const r = career(sd, st, 365 * YEARS, undefined, (s) => { if ((s.day - 1) % 365 === 0) at[(s.day - 1) / 365] = s.company.money; });
      return { ...r, at, life: life(r.state) };
    });
    console.log(
      st.name.slice(0, 34).padEnd(34),
      mean(rows.map((r) => r.at[1] ?? 0)).toFixed(0).padStart(9),
      mean(rows.map((r) => r.at[3] ?? 0)).toFixed(0).padStart(9),
      mean(rows.map((r) => r.money)).toFixed(0).padStart(9),
      pct(rows.map((r) => r.money), 0.1).toFixed(0).padStart(9),
      mean(rows.map((r) => r.minMoney)).toFixed(0).padStart(8),
      String(rows.filter((r) => r.minMoney < 0).length).padStart(3),
      mean(rows.map((r) => r.games)).toFixed(1).padStart(5),
      mean(rows.map((r) => r.life.perGame)).toFixed(0).padStart(7),
      mean(rows.map((r) => r.life.weeks)).toFixed(1).padStart(5),
      mean(rows.filter((r) => !Number.isNaN(r.life.ended)).map((r) => r.life.ended)).toFixed(1).padStart(5),
      (100 * mean(rows.map((r) => r.life.tail))).toFixed(0).padStart(5),
      mean(rows.map((r) => r.life.selling)).toFixed(1).padStart(7),
    );
  }
}, 3_600_000); // a report (prints, asserts nothing)
