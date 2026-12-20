import type { Empirian, GameState } from '../model/state';
import { unlocked } from './progress';

/**
 * Two teams (0.29.0, D-089): the first real simultaneous activities.
 * Employees can move to a **second team** (the founder always leads the main
 * one). While the main team makes a game, the second team can take on ONE
 * other activity at the same time: a client contract or looking after a
 * released game (patch, update, special edition). Each person works on one
 * thing only; each team has its own coordination; pausing freezes both.
 * Without a game in progress, everybody works on the other activity, as before.
 */
export const TEAMS_MIN_PEOPLE = 3;

export function sideTeam(s: GameState): Empirian[] {
  return s.empirians.filter((e) => e.id !== s.founderId && e.team === 'side');
}
export function mainTeam(s: GameState): Empirian[] {
  return s.empirians.filter((e) => e.id === s.founderId || e.team !== 'side');
}

/** A second activity is running next to the game (contract or support, with a project in progress). */
export function sideActivity(s: GameState): 'contract' | 'support' | 'game' | 'research' | null {
  if (s.secondProjectId) return 'game';
  if (!s.activeProjectId) return null;
  return s.contracts.active ? 'contract' : s.support ? 'support' : s.research ? 'research' : null;
}

/** Can a contract / support job start now next to the game in progress? (One at a time, with people on the second team.) */
export function canStartSide(s: GameState): boolean {
  return !!s.activeProjectId && !s.secondProjectId && !s.contracts.active && !s.support && !s.research && sideTeam(s).length > 0 && mainTeam(s).length > 0;
}

/** Can a game start while a contract or support job runs? (The second team keeps it; the main team makes the game.) */
export function canStartGameBeside(s: GameState): boolean {
  return !s.activeProjectId && !s.secondProjectId && !!(s.contracts.active || s.support || s.research) && sideTeam(s).length > 0 && mainTeam(s).length > 0;
}

/** Who works on the game this hour (everyone, unless a second activity runs next to it). */
export function gameWorkers(s: GameState): Empirian[] {
  return sideActivity(s) ? mainTeam(s) : s.empirians;
}

export function setTeam(s: GameState, empirianId: string, team: 'main' | 'side'): string | null {
  if (!unlocked(s, 'teams')) return 'locked';
  const e = s.empirians.find((x) => x.id === empirianId);
  if (!e) return 'unknown_empirian';
  if (e.id === s.founderId) return 'founder_leads';
  // 0.30.0 (D-090): the second team's game cannot be left without anyone.
  if (team === 'main' && e.team === 'side' && s.secondProjectId && sideTeam(s).length <= 1) return 'second_game_needs_team';
  if (team === 'side') e.team = 'side'; else delete e.team;
  return null;
}

/** 0.30.0 (D-090): who leads the second team's game (its lead, else its most experienced member). */
export function secondGameLead(s: GameState): Empirian {
  const crew = sideTeam(s);
  return sideLead(s) ?? (crew.length ? crew.reduce((a, b) => (b.skills.management + b.skills.design + b.skills.tech > a.skills.management + a.skills.design + a.skills.tech ? b : a)) : s.empirians.find((e) => e.id === s.founderId)!);
}

// ------------------------------------------------------------------ team leads (D-089, block 6.4)

/** Management skill that makes someone able to lead the second team on their own. */
export const LEAD_MANAGEMENT = 5;
/** Without a lead, the second team works less well, and the founder's attention is split (the game feels it). */
export const NO_LEAD_SIDE = 0.85;
export const NO_LEAD_FOUNDER = 0.97;

/** The second team's lead: its most experienced organiser, if anyone is experienced enough. */
export function sideLead(s: GameState): Empirian | null {
  // M7: someone promoted to lead leads the second team, even before LEAD_MANAGEMENT.
  const named = sideTeam(s).filter((e) => e.hr?.title === 'lead');
  if (named.length) return named.reduce((a, b) => (b.skills.management > a.skills.management ? b : a));
  const crew = sideTeam(s).filter((e) => e.skills.management >= LEAD_MANAGEMENT);
  return crew.length ? crew.reduce((a, b) => (b.skills.management > a.skills.management ? b : a)) : null;
}

/** Coordination factors while two activities run: [game team, second team]. */
export function twoFrontsFactors(s: GameState): [number, number] {
  if (!sideActivity(s)) return [1, 1];
  return sideLead(s) ? [1, 1] : [NO_LEAD_FOUNDER, NO_LEAD_SIDE];
}
