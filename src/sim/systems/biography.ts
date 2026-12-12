import { gamesOf } from './crew';
import type { Empirian, GameState, SkillId, TextRef } from '../model/state';
import { SKILLS, specializations } from './progression';
import { memoriesOf } from './story';
import { careerRank, dreamOf, favouriteOf, yearsIn } from './careerPath';

/**
 * A short, factual biography of an Empirian (AW.C). Every sentence comes from
 * something that really happened in this game — nothing is invented.
 */
export function biography(state: GameState, e: Empirian): TextRef[] {
  const out: TextRef[] = [];
  const founder = e.id === state.founderId;
  const since = founder ? 1 : e.hiredDay ?? 1;
  if (founder) out.push({ key: 'bio.founder', params: { company: state.company.name } });
  else out.push({ key: 'bio.joined', params: { day: since, days: Math.max(0, state.day - since) } });
  const games = gamesOf(state, e); // 0.37.0 (D-108): the games they really worked on
  if (games.length) {
    const best = games.reduce((a, b) => (b.result!.averageScore > a.result!.averageScore ? b : a));
    out.push({ key: 'bio.games', params: { count: games.length, best: best.name, score: Math.round(best.result!.averageScore * 10) / 10 } });
  } else if (!founder || state.projects.length) out.push({ key: 'bio.no_games', params: {} });
  const top: SkillId = SKILLS.reduce((a, b) => (e.skills[b] > e.skills[a] ? b : a));
  out.push({ key: 'bio.strength', params: { skill: top, level: Math.floor(e.skills[top]) } });
  const spec = specializations(e)[0];
  if (spec) out.push({ key: 'bio.specialty', params: { topic: spec.topicId } });
  const mastered = memoriesOf(state, { empirianId: e.id }).filter((m) => m.kind === 'skill_master').length;
  if (mastered) out.push({ key: 'bio.mastered', params: { count: mastered } });
  // 0.24.0 (D-076): where they are in their career, and what they dream of making.
  out.push({ key: `bio.rank.${careerRank(state, e)}`, params: { years: Math.floor(yearsIn(state, e)) } });
  if (!founder) out.push({ key: e.dreamDone ? 'bio.dream_done' : 'bio.dream', params: { topic: dreamOf(state, e) } });
  // 0.28.0 (D-088): their favourite game.
  const fav = favouriteOf(state, e);
  const favGame = fav ? state.projects.find((p) => p.id === fav) : undefined;
  if (favGame) out.push({ key: 'bio.favourite', params: { game: favGame.name } });
  if (e.energy < 30) out.push({ key: 'bio.tired', params: {} });
  else if (e.morale >= 75) out.push({ key: 'bio.happy', params: {} });
  return out;
}
