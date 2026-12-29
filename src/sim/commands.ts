import { answerRequest, giveBonus, holdMeeting, promote, setSalary } from './systems/hr';
import { productionKnowFactor } from './systems/knowhow';
import { hrLog } from './systems/hrLog';
import { computerOpen } from './systems/computers';
import { applyLayout, LAYOUTS, type LayoutId } from './systems/layouts';
import { crewStart } from './systems/crew';
import { projectReactions, teamMoved } from './systems/reactions';
import { declinePitch, fundPitch } from './systems/label';
import { acquireRival, sellRival } from './systems/acquisitions';
import { book } from './systems/finance';
import { dealOffer, dealsOpen } from './systems/deals';
import { canMeetup, holdMeetup } from './systems/community';
import { SIM_CONFIG, type Pace } from './config';
import type { EventSink } from './core/events';
import { newId, record } from './core/ledger';
import type { Appearance, GameState, Project, ProjectSize, Role, Rot } from './model/state';
import { canPlace, canPlaceTop, founderDesk, getItemDef, SELL_REFUND, syncPetItems, syncTops, type PlaceError, type TopSpot } from './systems/office';
import { atLeast, type OfficeSize } from '../content/officeSizes';
import { DESK_MAT_PRICE, deskDecorDef } from '../content/deskDecor';
import { useSavedIdeas } from './systems/events';
import { inheritDebt } from './systems/debt';
import { startingHype } from './systems/reputation';
import { profileFor, profileHype } from './systems/ambition';
import { fire, hire } from './systems/team';
import { tutorialCommand, tutorialGift } from './systems/tutorial';
import { prototypeCost, setupFeatures } from './systems/features';
import { cleanName, sanitizeAppearance } from '../content/appearance';
import { DEFAULT_STYLE, FLOOR_STYLES, STYLE_PRICE, WALL_STYLES } from '../content/officeStyles';
import { isUnlocked, remember, rememberFounding } from './systems/story';
import { answerMove, moveOffice, storedIndex } from './systems/moves';
import { acceptContract, cancelContract } from './systems/contracts';
import { busy, cancelSupport, startSupport } from './systems/products';
import { unlocked } from './systems/progress';
import { ideaFits, useIdea } from './systems/inspiration';
import { recordStep, redoDecor, snapshot, undoDecor } from './systems/decorHistory';
import { canPlaceKit, kitCost, kitLock, kitPlacements, kitRect } from './systems/zoneKits';
import { parseRoomKit } from '../content/rooms';
import { removeRoom } from './systems/rooms';
import { adoptPet, callPet, ensurePets, petMoved, petPet, playPet, sendPetHome, treatPet } from './systems/pets';
import { assignDesk, ensureDesks, personalizeDesk, spareDesks } from './systems/desks';
import { sequelBlock, startSequel } from './systems/sequels';
import { startSuper, superBlock } from './systems/superproduction';
import { applyVisuals, bigPlanCost, soundtrackCost, startBig, startSoundtrack, visualsBlock } from './systems/bigProduction';
import { announce } from './systems/marketing';
import { startIdentity } from './systems/identity';
import { favouriteSequel } from './systems/careerPath';
import { applySpecialty, cancelResearch, openTopics, startResearch, techUnlock } from './systems/research';
import { applyEngine, defaultEngine, engineBlock, engineTerms, type EngineChoice } from './systems/engine';
import { cancelConsole, devFund, retireConsole, setConsolePrice, startConsole } from './systems/hardware';
import { canStartGameBeside, canStartSide, secondGameLead, setTeam } from './systems/teams';
import { getActiveProject, getFounder } from './state';
import { getTopic } from '../content/topics';
import { getPublisher } from '../content/publishers';
import { declineDistribution, distribute } from './systems/distribution';
import { fundsCheck, repayLoan, takeLoan, type FundsCheck } from './systems/funds';
import { businessOf, buyRights, commissionBlock, declineCommission, signCommission } from './systems/commissions';
import { resolveDecision } from './systems/decisions';
import { productionProgress } from './systems/project';
import { releaseProject } from './systems/market';
import { platformBlock, platformCost, setupPlatforms } from './systems/platforms';

/** All player intents. The presentation layer never mutates GameState directly. */
export type Command =
  | { type: 'setup_founder'; name: string; companyName: string; appearance: Appearance }
  | {
      type: 'start_project';
      name: string;
      topicId: string;
      /** AW.D: chosen features and whether to prototype first. */
      features?: string[];
      prototype?: boolean;
      /** 0.19.0: an idea of the team this game follows (D-068). */
      ideaId?: string;
      /** 0.23.0: a sequel of this released game (same topic; D-073). */
      sequelOf?: string;
      /** 0.28.0: creative identity (D-086): audience (with the "studio" unlock) and direction (with "direction"). */
      audience?: 'all' | 'family' | 'core';
      direction?: 'accessible' | 'deep' | 'experimental';
      /** 0.30.0 (D-090): made by the second team while the main team makes another game. */
      secondTeam?: boolean;
      /** 0.38.0 (D-112): set by `commission_accept` (the client's offer this game is made for). */
      commission?: string;
      /** 0.33.0 (D-097): a publisher funds it (advance + marketing) for a share of its sales. */
      publisher?: string;
      /** 0.34.0 (D-099): the platforms it is made for (absent = PC only). */
      platforms?: string[];
      /** 0.26.0: a big production's plan (size 'large' only; D-080). */
      big?: { visuals: 'standard' | 'high' | 'showcase'; qa: boolean; campaign: 0 | 1 | 2; super?: boolean };
      /** 0.36.0 (D-102): a medium game's look (needs the shader lab / the lighting engine). */
      visuals?: 'standard' | 'high' | 'showcase';
      /** 0.36.0 (D-102): its own soundtrack (needs the sound studio). */
      soundtrack?: boolean;
      /** HW (D-189): the engine (absent = the studio's own engine if it has one, else the basic one). */
      engine?: EngineChoice;
      size: ProjectSize;
      focus: number;
      budget: number;
      days: number;
      price: number;
    }
  | { type: 'announce'; promise: 'none' | 'date' | 'polish' | 'features'; campaign: 0 | 1 | 2 }
  | { type: 'adjust_project'; projectId?: string; budget?: number; deadlineDay?: number; pace?: Pace; testFocus?: number; price?: number }
  | { type: 'choose_option'; decisionId: string; optionId: string }
  | { type: 'release'; projectId?: string }
  /** M5: one of the bank's loans (micro by default), for an amount between its min and max (max by default). */
  | { type: 'take_loan'; product?: import('./systems/funds').LoanProduct; amount?: number }
  /** M5: pay back a loan's remaining capital now (the oldest by default). */
  | { type: 'repay_loan'; loanId?: string }
  /** 0.43.0 (D-152): `on` puts an object on a table (required for 'top' items; x/z are then ignored). */
  | { type: 'buy_item'; defId: string; x: number; z: number; rot: Rot; on?: TopSpot }
  | { type: 'mount_item'; defId: string; deskUid: string }
  | { type: 'move_item'; uid: string; x: number; z: number; rot: Rot; on?: TopSpot }
  /** 0.43.0 (D-153): the office pets. */
  | { type: 'adopt_pet'; pet: string }
  | { type: 'pet_pet'; pet: string }
  | { type: 'call_pet'; pet: string }
  | { type: 'pet_moved'; pet: string; x: number; z: number; act: string; item?: string }
  | { type: 'treat_pet'; pet: string }
  | { type: 'play_pet'; pet: string }
  | { type: 'pet_home'; pet: string }
  /** 0.43.0 (D-152): takes an object off its table into the storeroom (placed again for free). */
  | { type: 'store_item'; uid: string }
  | { type: 'apply_layout'; layout: LayoutId }
  /** B3 (D-206): a ready-made zone of a few pieces, from the storeroom first, the rest bought. */
  | { type: 'place_kit'; kit: string; x: number; z: number; rot: Rot }
  /** D-222: removes a room (its walls to the storeroom, or kept as loose walls). */
  | { type: 'remove_room'; id: string; walls?: 'store' | 'keep' }
  | { type: 'sell_item'; uid: string }
  | { type: 'mark_news_read' }
  | { type: 'accept_contract'; offerId: string }
  | { type: 'cancel_contract' }
  | { type: 'undo_decor' }
  /** Prerelease 1 (D-133): the office editor's history, duplicates and personal desks. */
  | { type: 'redo_decor' }
  | { type: 'duplicate_item'; uid: string; x: number; z: number; rot: Rot; on?: TopSpot }
  | { type: 'replace_desk'; uid: string; defId: string }
  /** D-214: one placed piece swapped for another of the same kind, in its place (sold + bought in one step). */
  | { type: 'replace_item'; uid: string; defId: string }
  | { type: 'assign_desk'; empirianId: string; deskUid: string }
  | { type: 'personalize_desk'; deskUid: string; items: string[]; mat?: number }
  | { type: 'start_support'; projectId: string; kind: 'patch' | 'update' | 'remaster' | 'definitive' | 'collection' | 'port'; platformId?: string }
  | { type: 'cancel_support' }
  | { type: 'hire'; candidateId: string }
  /** 0.33.0 (D-096): a fan meetup, once a year. */
  | { type: 'community_meetup' }
  | { type: 'fire'; empirianId: string }
  // M7: people management.
  | { type: 'set_salary'; empirianId: string; salary: number }
  | { type: 'answer_request'; empirianId: string; answer: 'accept' | 'negotiate' | 'reject' }
  | { type: 'give_bonus'; empirianId: string; weeks: number }
  | { type: 'promote'; empirianId: string }
  | { type: 'team_meeting'; kind: 'lunch' | 'one_on_one' | 'retro' }
  | { type: 'tutorial'; action: 'mark' | 'skip' | 'restart' | 'finish' | 'moment'; step?: string }
  | { type: 'edit_empirian'; empirianId: string; name?: string; nickname?: string; appearance?: Appearance }
  | { type: 'set_office_style'; wall?: string; floor?: string }
  | { type: 'expand_office' }
  | { type: 'move_office'; furniture: 'keep' | 'store' | 'sell' }
  | { type: 'answer_move'; answer: 'postpone' | 'decline' }
  | { type: 'place_stored'; defId: string; x: number; z: number; rot: Rot; on?: TopSpot }
  | { type: 'set_team'; empirianId: string; team: 'main' | 'side' }
  | { type: 'start_research'; techId: string }
  /** HW (D-186): design a console and start its development; cancel it; its price, retirement and a fund for other studios. */
  | { type: 'start_console'; design: import('./model/state').ConsoleDesign }
  | { type: 'cancel_console' }
  | { type: 'set_console_price'; consoleId: string; price: number }
  | { type: 'retire_console'; consoleId: string }
  | { type: 'dev_fund' }
  /** 0.37.0 (D-109): the indie label. */
  | { type: 'label_fund'; pitchId: string }
  /** D-218: buy or sell a rival studio. */
  | { type: 'acquire_rival'; companyId: string }
  | { type: 'sell_rival'; companyId: string }
  | { type: 'label_decline'; pitchId: string }
  /** 0.38.0 (D-112): games made to order and their rights. `name` = the working title in the player's language. */
  | { type: 'commission_accept'; offerId: string; name: string; secondTeam?: boolean }
  | { type: 'commission_decline'; offerId: string }
  | { type: 'rights_buy'; rightsId: string }
  /** 0.38.0 (D-113): a game abroad, with the distributor or alone. */
  | { type: 'distribute'; offerId: string; mode: 'partner' | 'self' }
  | { type: 'distribution_decline'; offerId: string }
  | { type: 'cancel_research' }
  | { type: 'set_role'; empirianId: string; role: Role };

/** `error` is a stable code; the UI translates it as `error.<code>`. */
export type CommandResult = { ok: true } | { ok: false; error: string };

const fail = (error: string): CommandResult => ({ ok: false, error });

/**
 * D-137: what starting this plan spends now, what comes in with it (a publisher's
 * advance, a client's upfront fee) and whether the reserve for the first days of
 * production is left. The new-project window shows the same numbers.
 */
export function planFunds(state: GameState, cmd: Extract<Command, { type: 'start_project' }>): FundsCheck {
  const large = cmd.size === 'large';
  const bigPlan = large ? { visuals: cmd.big?.visuals === 'showcase' ? 'showcase' as const : cmd.big?.visuals === 'high' ? 'high' as const : 'standard' as const, qa: !!cmd.big?.qa, campaign: (Math.max(0, Math.min(2, Math.round(cmd.big?.campaign ?? 0))) as 0 | 1 | 2) } : undefined;
  const cost = Math.max(0, cmd.budget) + bigPlanCost(bigPlan) + (cmd.soundtrack ? soundtrackCost(cmd.size) : 0) + platformCost(state, cmd.platforms?.length ? cmd.platforms : ['pc'], cmd.size) + (cmd.prototype ? prototypeCost(state) : 0)
    + engineTerms(state, cmd.engine ?? defaultEngine(state), cmd.size).cost; // HW (D-189): a licensed engine's fee
  const offer = cmd.publisher && dealsOpen(state) ? dealOffer(state, cmd.publisher, cmd.size) : null;
  const advance = offer && !offer.declined ? offer.advance : 0;
  const upfront = cmd.commission ? (businessOf(state).offers.find((o) => o.id === cmd.commission)?.upfront ?? 0) : 0;
  return fundsCheck(state, cost, advance + upfront, cmd.days);
}

export const PROJECT_LIMITS = {
  minDays: 14,
  maxDays: 120,
  prices: [4.99, 9.99, 14.99, 19.99],
} as const;

/** Office edits recorded in the editor's history (D-133); after each one, every desk keeps a valid owner. */
const OFFICE_EDITS = new Set<Command['type']>(['buy_item', 'mount_item', 'move_item', 'apply_layout', 'sell_item', 'place_stored', 'duplicate_item', 'replace_desk', 'replace_item', 'assign_desk', 'personalize_desk', 'store_item', 'place_kit', 'remove_room']);

/**
 * 0.43.0 (D-152): where a piece may go — an object for tables on a table (`on`),
 * everything else on the floor. The same rules the editor's preview uses.
 */
function placeError(state: GameState, defId: string, x: number, z: number, rot: Rot, on: TopSpot | undefined, ignoreUid?: string): PlaceError | null {
  const def = getItemDef(defId);
  if (def.layer === 'top') {
    if (!on || typeof on.host !== 'string') return 'needs_table';
    return canPlaceTop(state.office, defId, on, rot, ignoreUid);
  }
  return canPlace(state.office, defId, x, z, rot, ignoreUid);
}

/** Position fields of a new or moved piece: on a table it shares the table's cell. */
function placeAt(state: GameState, defId: string, x: number, z: number, on: TopSpot | undefined): { x: number; z: number; on?: TopSpot } {
  if (getItemDef(defId).layer !== 'top' || !on) return { x, z };
  const host = state.office.items.find((i) => i.uid === on.host)!;
  return { x: host.x, z: host.z, on: { host: on.host, sx: on.sx, sz: on.sz } };
}

export function applyCommand(state: GameState, cmd: Command, emit: EventSink): CommandResult {
  if (!OFFICE_EDITS.has(cmd.type)) return applyOne(state, cmd, emit);
  const before = snapshot(state);
  const r = applyOne(state, cmd, emit);
  if (r.ok) {
    syncTops(state.office); // objects follow their tables; a table gone sends them to the storeroom
    syncPetItems(state.office); // 0.44.0: a toy, bed or bowl under new furniture moves to the nearest free cell
    ensurePets(state.office); // D-153: a pet where furniture now stands moves to free floor
    ensureDesks(state);
    recordStep(state, before);
  }
  return r;
}

function applyOne(state: GameState, cmd: Command, emit: EventSink): CommandResult {
  switch (cmd.type) {
    case 'setup_founder': {
      const f = getFounder(state);
      const name = cleanName(cmd.name, 24);
      if (!name) return fail('name_required');
      f.name = name;
      f.appearance = sanitizeAppearance(cmd.appearance);
      state.company.name = cleanName(cmd.companyName, 32) || `${name} Studio`;
      state.setupComplete = true;
      rememberFounding(state);
      return { ok: true };
    }

    case 'start_project': {
      // 0.30.0 (D-090): a second game, for the second team, next to the main one.
      const asSecond = !!cmd.secondTeam && !!getActiveProject(state);
      if (asSecond && !canStartSide(state)) return fail('second_team_busy');
      if (getActiveProject(state) && !asSecond) return fail('project_in_progress');
      // 0.29.0 (D-089): with a second team, the game can start while it keeps the contract / support job.
      if (state.contracts.active && !canStartGameBeside(state)) return fail('contract_in_progress');
      if (state.support && !canStartGameBeside(state)) return fail('support_in_progress');
      if (state.research && !canStartGameBeside(state)) return fail('research_in_progress');
      try {
        getTopic(cmd.topicId);
      } catch {
        return fail('unknown_topic');
      }
      // 0.36.0 (D-102): a genre opened by research only once the studio has the tool.
      if (!openTopics(state).some((t) => t.id === cmd.topicId)) return fail('topic_locked');
      const visErr = visualsBlock(state, cmd.size, cmd.size === 'large' ? cmd.big?.visuals : cmd.visuals);
      if (visErr) return fail(visErr);
      if (cmd.soundtrack && !techUnlock(state, 'soundtrack')) return fail('locked');
      const engine = cmd.engine ?? defaultEngine(state);
      const engErr = engineBlock(state, engine, cmd.size);
      if (engErr) return fail(engErr);
      const extraCost = (cmd.soundtrack ? soundtrackCost(cmd.size) : 0) + engineTerms(state, engine, cmd.size).cost;
      // 0.26.0 (D-080): a big production needs the milestone, a team, a real budget, and gets more time.
      const B = SIM_CONFIG.big;
      const large = cmd.size === 'large';
      // M6: medium games once the studio has several small ones behind it (the interface shows what is missing).
      if (cmd.size === 'medium' && !unlocked(state, 'studio')) return fail('size_locked');
      // B5 (D-208): the minigame, from the second game on; short and cheap.
      if (cmd.size === 'mini') {
        if (!unlocked(state, 'planning')) return fail('size_locked');
        if (cmd.days > SIM_CONFIG.mini.maxDays) return fail('invalid_duration');
        if (cmd.price > SIM_CONFIG.mini.maxPrice) return fail('invalid_price');
      }
      if (large) {
        if (!unlocked(state, 'bigproduction')) return fail('locked');
        if (state.empirians.length < B.minTeam) return fail('large_team');
        if (cmd.budget < B.minBudget) return fail('large_budget');
      }
      // 0.36.0 (D-105): a superproduction (large only) has its own requirements and up to a year.
      const superP = large && !!cmd.big?.super;
      if (superP) { const se = superBlock(state, cmd.budget, cmd.days); if (se) return fail(se); }
      if (cmd.days < PROJECT_LIMITS.minDays || cmd.days > (superP ? SIM_CONFIG.superprod.maxDays : large ? B.maxDays : PROJECT_LIMITS.maxDays)) return fail('invalid_duration');
      const bigPlan = large ? { visuals: cmd.big?.visuals === 'showcase' ? 'showcase' as const : cmd.big?.visuals === 'high' ? 'high' as const : 'standard' as const, qa: !!cmd.big?.qa, campaign: (Math.max(0, Math.min(2, Math.round(cmd.big?.campaign ?? 0))) as 0 | 1 | 2) } : undefined;
      const bigCost = bigPlanCost(bigPlan) + extraCost;
      if (bigCost && cmd.budget + bigCost > Math.max(0, state.company.money)) return fail('budget_exceeds_money');
      if (cmd.budget < 0 || cmd.budget > Math.max(0, state.company.money)) return fail('budget_exceeds_money');
      if (cmd.price <= 0) return fail('invalid_price');
      const baseRequired = SIM_CONFIG.work.requiredPoints[cmd.size];
      if (!baseRequired) return fail('invalid_size');
      const required = Math.round(baseRequired * engineTerms(state, engine, cmd.size).work * productionKnowFactor(state, cmd.size)); // 0.36.0 (D-102) / HW (D-189): the engine; EC (D-197): production know-how
      const p: Project = {
        id: newId(state, 'P'),
        name: cmd.name.trim().slice(0, 32), // '' = untitled (UI shows project.unnamed)
        topicId: cmd.topicId,
        size: cmd.size,
        focus: Math.max(0, Math.min(1, cmd.focus)),
        pace: 'normal',
        phase: 'concept',
        startDay: state.day,
        deadlineDay: state.day + Math.round(cmd.days),
        originalDeadlineDay: state.day + Math.round(cmd.days),
        budget: cmd.budget,
        spent: 0,
        price: cmd.price,
        requiredPoints: required,
        workDone: { design: 0, tech: 0 },
        polishDone: 0,
        testingDone: 0,
        ceilingMods: [],
        bugRateMods: [],
        bugs: { hidden: 0, known: 0, fixed: 0 },
        hype: startingHype(state, (cmd.features ?? []).length) + profileHype(profileFor(state, cmd.size, (cmd.features ?? []).length)),
        profile: profileFor(state, cmd.size, (cmd.features ?? []).length),
        testFocus: 0.6,
        decisionsTaken: [],
        bigIdeaOffered: false,
      };
      // Features and prototype (AW.D): validated before anything changes.
      if (cmd.features?.length || cmd.prototype) {
        const err = setupFeatures(state, p, cmd.features ?? [], !!cmd.prototype, '');
        if (err) return fail(err);
      }
      // Creative identity (0.28.0, D-086): revealed with the studio's growth.
      if (cmd.audience && cmd.audience !== 'all' && !unlocked(state, 'studio')) return fail('locked');
      if (cmd.direction && !unlocked(state, 'direction')) return fail('locked');
      if (cmd.audience && cmd.audience !== 'all') p.audience = cmd.audience;
      if (cmd.direction) p.direction = cmd.direction;
      // A sequel (0.23.0): of a released game people liked, in its world (same topic).
      const orig = cmd.sequelOf ? state.projects.find((q) => q.id === cmd.sequelOf) : undefined;
      if (cmd.sequelOf) {
        const block = sequelBlock(state, orig, !!cmd.commission);
        if (block) return fail(block);
        if (orig!.topicId !== cmd.topicId) return fail('sequel_topic');
      }
      // An idea from the team (0.19.0): only if the plan really follows it; checked before anything changes.
      if (cmd.ideaId) {
        const idea = (state.company.inspirations ?? []).find((i) => i.id === cmd.ideaId);
        if (!idea) return fail('idea_gone');
        if (!ideaFits(idea, { topicId: p.topicId, features: p.features })) return fail('idea_not_fit');
      }
      // 0.33.0 (D-097): a publisher's deal, validated before anything changes.
      const offer = cmd.publisher ? dealOffer(state, cmd.publisher, cmd.size) : null;
      if (cmd.publisher && (!dealsOpen(state) || !offer)) return fail(dealsOpen(state) ? 'deal_size' : 'locked');
      if (offer?.declined) return fail('deal_declined');
      // 0.34.0 (D-099): platforms (ports cost work, kits and certification), validated before anything changes.
      const plats = cmd.platforms?.length ? cmd.platforms : ['pc'];
      const platErr = platformBlock(state, plats, cmd.size);
      if (platErr) return fail(platErr);
      if (cmd.budget + bigCost + platformCost(state, plats, cmd.size) > Math.max(0, state.company.money)) return fail('not_enough_money');
      // D-137: what the plan spends must leave enough for the first days of production (salaries, rent…).
      if (planFunds(state, cmd).short > 0) return fail('no_reserve');
      state.projects.push(p);
      setupPlatforms(state, p, plats, '');
      if (offer && cmd.publisher) {
        p.deal = { publisherId: cmd.publisher, share: offer.share, advance: offer.advance };
        // 0.38.0 (D-114): its conditions — a delivery date and, for some, a window with no ports.
        const pub = getPublisher(cmd.publisher);
        if (pub?.dueGrace !== undefined) p.deal.dueDay = state.day + Math.round(cmd.days) + pub.dueGrace;
        if (pub?.exclusiveDays) p.deal.exclusiveDays = pub.exclusiveDays;
        p.hype += offer.hype;
        book(state, 'deals', offer.advance);
        record(state, { kind: 'deal', text: { key: 'ledger.deal', params: { project: p.name, publisher: cmd.publisher, advance: offer.advance, share: Math.round(offer.share * 100) } }, causes: [], tone: 0, projectId: p.id });
      }
      if (cmd.commission) signCommission(state, p, cmd.commission); // 0.38.0 (D-112)
      if (asSecond) state.secondProjectId = p.id; else state.activeProjectId = p.id;
      if (orig) { startSequel(state, p, orig); favouriteSequel(state, p, orig, emit); }
      if (bigPlan) startBig(state, p, bigPlan);
      if (superP) startSuper(state, p, emit);
      // 0.36.0 (D-102): what the research tree makes possible in this game.
      if (!large && cmd.visuals && cmd.visuals !== 'standard') applyVisuals(state, p, cmd.visuals);
      if (cmd.soundtrack) startSoundtrack(state, p);
      applyEngine(state, p, engine); // HW (D-189): after the look, which makes the engine matter more
      applySpecialty(state, p);
      crewStart(state, p); // 0.37.0 (D-108)
      projectReactions(state, p, emit); // 0.37.0 (D-110)
      useSavedIdeas(state, p);
      inheritDebt(state, p, emit);
      // 0.21.0: money set aside for the next launch (office-or-project decision) goes to its marketing.
      if (state.company.launchFund) {
        const C = SIM_CONFIG;
        p.hype += (state.company.launchFund * C.work.marketingShare * C.market.hypePerMarketingMoney) / (1 + p.hype / C.market.hypeSaturation);
        delete state.company.launchFund;
      }
      const startedId = record(state, {
        kind: 'project_started',
        text: { key: 'ledger.project_started', params: { project: p.name, topic: p.topicId, size: p.size, budget: cmd.budget, days: cmd.days } },
        causes: [],
        tone: 0,
        projectId: p.id,
      });
      for (const m of p.bugRateMods) if (!m.causeId) m.causeId = startedId;
      emit({ type: 'project_started', projectId: p.id, severity: 'important' });
      if (cmd.ideaId) useIdea(state, p, cmd.ideaId);
      startIdentity(state, p, startedId);
      return { ok: true };
    }

    case 'adjust_project': {
      // 0.30.0 (D-090): either game in development (the main one by default).
      const p = cmd.projectId ? state.projects.find((q) => q.id === cmd.projectId && (q.id === state.activeProjectId || q.id === state.secondProjectId)) ?? null : getActiveProject(state);
      if (!p || p.phase === 'released') return fail('no_active_project');
      if (cmd.budget !== undefined && cmd.budget !== p.budget) {
        if (cmd.budget < p.spent) return fail('budget_below_spent');
        if (cmd.budget - p.spent > Math.max(0, state.company.money)) return fail('not_enough_money');
        record(state, { kind: 'budget_changed', text: { key: 'ledger.budget_changed', params: { from: Math.round(p.budget), to: Math.round(cmd.budget) } }, causes: [], tone: 0, projectId: p.id });
        p.budget = cmd.budget;
      }
      if (cmd.deadlineDay !== undefined && cmd.deadlineDay !== p.deadlineDay) {
        if (cmd.deadlineDay <= state.day) return fail('deadline_past');
        if (cmd.deadlineDay - p.startDay > PROJECT_LIMITS.maxDays * 1.5) return fail('deadline_too_far');
        const later = cmd.deadlineDay > p.deadlineDay;
        record(state, {
          kind: 'deadline_changed',
          text: { key: later ? 'ledger.deadline_later' : 'ledger.deadline_earlier', params: { day: cmd.deadlineDay } },
          causes: [],
          tone: later ? 0 : -1,
          projectId: p.id,
        });
        p.deadlineDay = cmd.deadlineDay;
        delete p.openEndedSince; // D-138: a new date replaces «no date»
      }
      if (cmd.pace !== undefined && cmd.pace !== p.pace) {
        record(state, { kind: 'pace_changed', text: { key: `ledger.pace.${cmd.pace}` }, causes: [], tone: cmd.pace === 'crunch' ? -1 : 0, projectId: p.id });
        p.pace = cmd.pace;
      }
      if (cmd.testFocus !== undefined && cmd.testFocus !== p.testFocus) {
        const tf = Math.max(0, Math.min(1, cmd.testFocus));
        record(state, { kind: 'testing_changed', text: { key: tf < p.testFocus ? 'ledger.testing_less' : 'ledger.testing_more' }, causes: [], tone: tf < 0.3 ? -1 : 0, projectId: p.id });
        p.testFocus = tf;
      }
      if (cmd.price !== undefined) {
        if (cmd.price <= 0) return fail('invalid_price');
        p.price = cmd.price;
      }
      return { ok: true };
    }

    case 'choose_option': {
      return resolveDecision(state, cmd.decisionId, cmd.optionId, emit);
    }

    case 'buy_item': {
      let def;
      try { def = getItemDef(cmd.defId); } catch { return fail('unknown_item'); }
      if (def.locked) return fail('item_locked');
      if (!isUnlocked(state, def.id)) return fail('item_not_unlocked');
      if (def.needsTech && !techUnlock(state, def.needsTech)) return fail('item_needs_tech');
      if (def.layer === 'mount') return fail('not_placeable');
      if (def.minStage && !atLeast(state.office.size as OfficeSize | undefined, def.minStage)) return fail('needs_bigger_office');
      const gift = tutorialGift(state, def); // B6 (D-209): the guide's first piece is free (whatever money there is)
      // A new desk comes with the basic computer and chair: the money must cover all of it.
      if (!gift && state.company.money < def.price + (def.category === 'desk' ? getItemDef('pc_basic').price + getItemDef('chair_basic').price : 0)) return fail('not_enough_money');
      const err = placeError(state, def.id, cmd.x, cmd.z, cmd.rot, cmd.on);
      if (err) return fail(`place_${err}`);
      if (!def.rotatable && cmd.rot !== 0) return fail('place_not_rotatable');
      const uid = newId(state, 'I');
      state.office.items.push({ uid, defId: def.id, ...placeAt(state, def.id, cmd.x, cmd.z, cmd.on), rot: cmd.rot, ...(def.category === 'desk' ? { mounts: { computer: 'pc_basic', chair: 'chair_basic' } } : {}), ...(gift ? { gift: true } : {}) });
      if (gift) state.tutorial.gift = def.id;
      // A new desk comes with the basic computer and chair (their price is included).
      const paid = gift ? 0 : def.price + (def.category === 'desk' ? getItemDef('pc_basic').price + getItemDef('chair_basic').price : 0);
      book(state, 'office', -paid);
      record(state, { kind: 'office', text: { key: 'ledger.office.bought', params: { item: def.id, price: def.price } }, causes: [], tone: 0 });
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }

    case 'mount_item': {
      let def;
      try { def = getItemDef(cmd.defId); } catch { return fail('unknown_item'); }
      if (def.layer !== 'mount') return fail('not_mountable');
      const desk = state.office.items.find((i) => i.uid === cmd.deskUid);
      if (!desk || getItemDef(desk.defId).category !== 'desk') return fail('no_desk');
      const slot = def.category === 'computer' ? 'computer' : 'chair';
      const old = desk.mounts?.[slot];
      if (old === def.id) return fail('already_mounted');
      // M3: a model is sold only once the studio meets its requirements (installed ones stay).
      if (slot === 'computer' && !computerOpen(state, def.id)) return fail('computer_locked');
      const refund = old ? Math.round(getItemDef(old).price * SELL_REFUND) : 0;
      // M1: the trade-in counts — what matters is the money left after selling the old one.
      if (state.company.money + refund < def.price) return fail('not_enough_money');
      // M1: upgrading a free desk must not move the founder there behind the player's back
      // (the founder's desk was "the best unused one"): it is pinned to where they sit now.
      if (!state.office.founderDesk) { const fd = founderDesk(state.office); if (fd && fd.uid !== desk.uid) state.office.founderDesk = fd.uid; }
      desk.mounts = { ...desk.mounts, [slot]: def.id };
      book(state, 'office', refund - def.price);
      record(state, { kind: 'office', text: { key: 'ledger.office.mounted', params: { item: def.id, price: def.price, refund } }, causes: [], tone: 0 });
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }

    case 'apply_layout': {
      // D-142: a ready-made arrangement of what the studio has (free, undoable; desks keep their owners).
      if (!LAYOUTS.includes(cmd.layout)) return fail('unknown_layout');
      const err = applyLayout(state.office, cmd.layout, founderDesk(state.office)?.uid);
      if (err) return fail(err);
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }
    case 'place_kit': {
      const lock = kitLock(state, cmd.kit);
      if (lock) return fail(lock);
      if (![0, 1, 2, 3].includes(cmd.rot)) return fail('place_not_rotatable');
      const err = canPlaceKit(state.office, cmd.kit, cmd.x, cmd.z, cmd.rot);
      if (err) return fail(`place_${err}`);
      const cost = kitCost(state.office, cmd.kit, cmd.x, cmd.z, cmd.rot);
      if (state.company.money < cost) return fail('not_enough_money');
      const placed = kitPlacements(state.office, cmd.kit, cmd.x, cmd.z, cmd.rot);
      for (const p of placed) {
        if (p.stored) {
          state.office.storage!.splice(storedIndex(state, p.defId), 1);
          if (!state.office.storage!.length) delete state.office.storage;
        }
        state.office.items.push({ uid: newId(state, 'I'), defId: p.defId, x: p.x, z: p.z, rot: p.rot, ...(getItemDef(p.defId).category === 'desk' ? { mounts: { computer: 'pc_basic', chair: 'chair_basic' } } : {}) });
      }
      if (cost > 0) book(state, 'office', -cost);
      const room = parseRoomKit(cmd.kit);
      if (room) {
        // D-222: the room itself (its kind and box); its walls are the pieces just placed.
        const r = kitRect(cmd.kit, cmd.x, cmd.z, cmd.rot)!;
        state.office.rooms = [...(state.office.rooms ?? []), { id: newId(state, 'R'), kind: room.kind, ...r }];
        record(state, { kind: 'office', text: { key: 'ledger.office.room', params: { kind: room.kind, price: cost } }, causes: [], tone: 1 });
      } else record(state, { kind: 'office', text: { key: 'ledger.office.kit', params: { kit: cmd.kit, price: cost, item: placed[0]!.defId } }, causes: [], tone: 0 });
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }

    case 'remove_room': {
      // D-222: the room goes; its walls go to the storeroom or stay as loose walls.
      const err = removeRoom(state, cmd.id, cmd.walls === 'keep' ? 'keep' : 'store');
      if (err) return fail(err);
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }

    case 'move_item': {
      const it = state.office.items.find((i) => i.uid === cmd.uid);
      if (!it) return fail('unknown_item');
      const def = getItemDef(it.defId);
      if (!def.rotatable && cmd.rot !== 0) return fail('place_not_rotatable');
      const err = placeError(state, def.id, cmd.x, cmd.z, cmd.rot, cmd.on, it.uid);
      if (err) return fail(`place_${err}`);
      const at = placeAt(state, def.id, cmd.x, cmd.z, cmd.on);
      it.x = at.x;
      it.z = at.z;
      it.rot = cmd.rot;
      if (at.on) it.on = at.on;
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }

    case 'sell_item': {
      const idx = state.office.items.findIndex((i) => i.uid === cmd.uid);
      const it = state.office.items[idx];
      if (!it) return fail('unknown_item');
      if (it.assignedTo) {
        // D-133: its owner moves to a free desk first; with none free, the desk stays.
        const free = spareDesks(state).find((d) => d.uid !== it.uid);
        if (!free) return fail('desk_in_use');
        free.assignedTo = it.assignedTo;
        delete it.assignedTo;
      }
      const def = getItemDef(it.defId);
      const same = (pred: (d: ReturnType<typeof getItemDef>) => boolean) => state.office.items.filter((i) => pred(getItemDef(i.defId))).length;
      if (def.category === 'desk' && same((d) => d.category === 'desk') <= 1) return fail('last_desk');
      if (def.showcase && same((d) => !!d.showcase) <= 1) return fail('last_showcase');
      let refund = it.gift ? 0 : Math.round(def.price * SELL_REFUND); // B6 (D-209): a gift sells for nothing
      for (const m of [it.mounts?.computer, it.mounts?.chair]) if (m) refund += Math.round(getItemDef(m).price * SELL_REFUND);
      state.office.items.splice(idx, 1);
      book(state, 'office', refund);
      record(state, { kind: 'office', text: { key: 'ledger.office.sold', params: { item: def.id, refund } }, causes: [], tone: 0 });
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }

    case 'adopt_pet': {
      const err = adoptPet(state, cmd.pet, emit);
      if (!err) emit({ type: 'pet', petId: cmd.pet, kind: 'adopted', severity: 'info' });
      return err ? fail(err) : { ok: true };
    }
    case 'pet_pet': {
      const err = petPet(state, cmd.pet);
      if (!err) emit({ type: 'pet', petId: cmd.pet, kind: 'petted', severity: 'info' });
      return err ? fail(err) : { ok: true };
    }
    case 'call_pet': {
      const err = callPet(state, cmd.pet);
      if (!err) emit({ type: 'pet', petId: cmd.pet, kind: 'called', severity: 'info' });
      return err ? fail(err) : { ok: true };
    }
    case 'pet_moved': {
      const err = petMoved(state, cmd.pet, cmd.x, cmd.z, cmd.act, typeof cmd.item === 'string' ? cmd.item : undefined);
      return err ? fail(err) : { ok: true };
    }
    case 'treat_pet': {
      const err = treatPet(state, cmd.pet);
      if (!err) emit({ type: 'pet', petId: cmd.pet, kind: 'treat', severity: 'info' });
      return err ? fail(err) : { ok: true };
    }
    case 'play_pet': {
      const err = playPet(state, cmd.pet);
      if (!err) emit({ type: 'pet', petId: cmd.pet, kind: 'play', severity: 'info' });
      return err ? fail(err) : { ok: true };
    }
    case 'pet_home': {
      const err = sendPetHome(state, cmd.pet);
      if (!err) { emit({ type: 'pet', petId: cmd.pet, kind: 'home', severity: 'info' }); emit({ type: 'office_changed', severity: 'info' }); }
      return err ? fail(err) : { ok: true };
    }
    case 'store_item': {
      // 0.43.0 (D-152): an object off its table, kept for later (nothing is sold or lost).
      const idx = state.office.items.findIndex((i) => i.uid === cmd.uid);
      const it = state.office.items[idx];
      if (!it) return fail('unknown_item');
      // B3 (D-206): any piece can be put away by hand, except desks (people work there) and the last showcase.
      const def = getItemDef(it.defId);
      if (def.category === 'desk') return fail('not_storable');
      if (def.showcase && state.office.items.filter((i) => getItemDef(i.defId).showcase).length <= 1) return fail('last_showcase');
      state.office.items.splice(idx, 1);
      state.office.storage = [...(state.office.storage ?? []), { defId: it.defId }];
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }

    case 'undo_decor': {
      const err = undoDecor(state);
      if (err) return fail(err);
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }
    case 'redo_decor': {
      const err = redoDecor(state);
      if (err) return fail(err);
      ensureDesks(state);
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }
    case 'duplicate_item': {
      // A copy of a piece with everything it carries (a desk's computer, chair and personal touches) — paid in full.
      const src = state.office.items.find((i) => i.uid === cmd.uid);
      if (!src) return fail('unknown_item');
      const def = getItemDef(src.defId);
      if (def.locked) return fail('item_locked');
      if (!isUnlocked(state, def.id)) return fail('item_not_unlocked');
      if (!def.rotatable && cmd.rot !== 0) return fail('place_not_rotatable');
      if (def.minStage && !atLeast(state.office.size as OfficeSize | undefined, def.minStage)) return fail('needs_bigger_office');
      const err = placeError(state, def.id, cmd.x, cmd.z, cmd.rot, cmd.on);
      if (err) return fail(`place_${err}`);
      const extras = [src.mounts?.computer, src.mounts?.chair].filter((m): m is string => !!m).reduce((a, m) => a + getItemDef(m).price, 0)
        + (src.personal?.items ?? []).reduce((a, id) => a + (deskDecorDef(id)?.price ?? 0), 0) + (src.personal?.mat ? DESK_MAT_PRICE : 0);
      const price = def.price + extras;
      if (state.company.money < price) return fail('not_enough_money');
      state.office.items.push({ uid: newId(state, 'I'), defId: def.id, ...placeAt(state, def.id, cmd.x, cmd.z, cmd.on), rot: cmd.rot, ...(src.mounts ? { mounts: { ...src.mounts } } : {}), ...(src.personal ? { personal: JSON.parse(JSON.stringify(src.personal)) } : {}) });
      book(state, 'office', -price);
      record(state, { kind: 'office', text: { key: 'ledger.office.duplicated', params: { item: def.id, price } }, causes: [], tone: 0 });
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }
    case 'replace_desk': {
      // Another desk model in the same place: owner, computer, chair and personal touches stay.
      const it = state.office.items.find((i) => i.uid === cmd.uid);
      if (!it || getItemDef(it.defId).category !== 'desk') return fail('no_desk');
      let def;
      try { def = getItemDef(cmd.defId); } catch { return fail('unknown_item'); }
      if (def.category !== 'desk') return fail('not_a_desk');
      if (def.id === it.defId) return fail('already_mounted');
      if (def.locked) return fail('item_locked');
      if (!isUnlocked(state, def.id)) return fail('item_not_unlocked');
      const err = canPlace(state.office, def.id, it.x, it.z, it.rot, it.uid);
      if (err) return fail(`place_${err}`);
      const refund = Math.round(getItemDef(it.defId).price * SELL_REFUND);
      const cost = def.price - refund;
      if (state.company.money < cost) return fail('not_enough_money');
      it.defId = def.id;
      book(state, 'office', -cost);
      record(state, { kind: 'office', text: { key: 'ledger.office.mounted', params: { item: def.id, price: def.price, refund } }, causes: [], tone: 0 });
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }
    case 'replace_item': {
      // D-214: the same money as selling the piece and buying the other one, in one step (and one undo):
      // same kind, same place and turn (if the new one turns), the same checks as buying it.
      const it = state.office.items.find((i) => i.uid === cmd.uid);
      if (!it) return fail('unknown_item');
      const old = getItemDef(it.defId);
      if (old.category === 'desk') return applyOne(state, { type: 'replace_desk', uid: cmd.uid, defId: cmd.defId }, emit);
      let def;
      try { def = getItemDef(cmd.defId); } catch { return fail('unknown_item'); }
      if (def.id === old.id) return fail('already_mounted');
      if (def.category !== old.category || def.layer !== old.layer || def.layer === 'mount') return fail('not_same_kind');
      if (def.locked) return fail('item_locked');
      if (!isUnlocked(state, def.id)) return fail('item_not_unlocked');
      if (def.needsTech && !techUnlock(state, def.needsTech)) return fail('item_needs_tech');
      if (def.minStage && !atLeast(state.office.size as OfficeSize | undefined, def.minStage)) return fail('needs_bigger_office');
      if (old.showcase && !def.showcase && state.office.items.filter((i) => getItemDef(i.defId).showcase).length <= 1) return fail('last_showcase');
      const rot: Rot = def.rotatable ? it.rot : 0;
      const err = placeError(state, def.id, it.x, it.z, rot, it.on, it.uid);
      if (err) return fail(`place_${err}`);
      const refund = it.gift ? 0 : Math.round(old.price * SELL_REFUND);
      const cost = def.price - refund;
      if (state.company.money < cost) return fail('not_enough_money');
      it.defId = def.id;
      it.rot = rot;
      delete it.gift;
      book(state, 'office', -cost);
      record(state, { kind: 'office', text: { key: 'ledger.office.mounted', params: { item: def.id, price: def.price, refund } }, causes: [], tone: 0 });
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }
    case 'assign_desk': {
      const err = assignDesk(state, cmd.empirianId, cmd.deskUid);
      if (err) return fail(err);
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }
    case 'personalize_desk': {
      if (!Array.isArray(cmd.items)) return fail('bad_choice');
      const err = personalizeDesk(state, cmd.deskUid, cmd.items, cmd.mat);
      if (err) return fail(err);
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }

    case 'accept_contract': {
      const err = acceptContract(state, cmd.offerId);
      return err ? fail(err) : { ok: true };
    }

    case 'start_research': {
      const err = startResearch(state, cmd.techId);
      return err ? fail(err) : { ok: true };
    }
    case 'label_fund': {
      const err = fundPitch(state, cmd.pitchId, emit);
      return err ? fail(err) : { ok: true };
    }
    case 'acquire_rival': {
      const err = acquireRival(state, cmd.companyId, emit);
      return err ? fail(err) : { ok: true };
    }
    case 'sell_rival': {
      const err = sellRival(state, cmd.companyId, emit);
      return err ? fail(err) : { ok: true };
    }
    case 'label_decline': {
      declinePitch(state, cmd.pitchId);
      return { ok: true };
    }
    case 'commission_accept': {
      const block = commissionBlock(state, cmd.offerId);
      if (block) return fail(block);
      const o = businessOf(state).offers.find((x) => x.id === cmd.offerId)!;
      // The client pays for the production: the budget is there for the project's checks, and booked only if it starts.
      state.company.money += o.budget;
      const r = applyCommand(state, { type: 'start_project', name: cmd.name, topicId: o.topicId, size: o.size, focus: getTopic(o.topicId).idealFocus, budget: o.budget, days: o.days, price: o.size === 'small' ? 9.99 : 14.99, secondTeam: cmd.secondTeam, sequelOf: o.sequelOf, commission: o.id }, emit);
      state.company.money -= o.budget;
      if (!r.ok) return r;
      book(state, 'commissions', o.budget);
      return { ok: true };
    }
    case 'commission_decline': {
      const err = declineCommission(state, cmd.offerId);
      return err ? fail(err) : { ok: true };
    }
    case 'distribute': {
      const err = distribute(state, cmd.offerId, cmd.mode, emit, busy(state));
      return err ? fail(err) : { ok: true };
    }
    case 'distribution_decline': {
      const err = declineDistribution(state, cmd.offerId);
      return err ? fail(err) : { ok: true };
    }
    case 'rights_buy': {
      const err = buyRights(state, cmd.rightsId);
      return err ? fail(err) : { ok: true };
    }
    case 'cancel_research': {
      const err = cancelResearch(state);
      return err ? fail(err) : { ok: true };
    }
    case 'start_console': {
      const err = startConsole(state, cmd.design);
      return err ? fail(err) : { ok: true };
    }
    case 'cancel_console': {
      const err = cancelConsole(state);
      return err ? fail(err) : { ok: true };
    }
    case 'set_console_price': {
      const err = setConsolePrice(state, cmd.consoleId, cmd.price);
      return err ? fail(err) : { ok: true };
    }
    case 'retire_console': {
      const err = retireConsole(state, cmd.consoleId, emit);
      return err ? fail(err) : { ok: true };
    }
    case 'dev_fund': {
      const err = devFund(state);
      return err ? fail(err) : { ok: true };
    }

    case 'set_team': {
      const who = state.empirians.find((x) => x.id === cmd.empirianId);
      const from = who?.team === 'side' ? 'side' : 'main';
      const err = setTeam(state, cmd.empirianId, cmd.team);
      if (!err && who && from !== cmd.team) { teamMoved(state, who, from, cmd.team, emit); hrLog(who, state.day, `hr.log.team.${cmd.team}`); } // 0.37.0 (D-110), M7
      return err ? fail(err) : { ok: true };
    }

    case 'set_role': {
      // Who does what (AW.E.2). 'auto' = whatever the project needs.
      const e = state.empirians.find((x) => x.id === cmd.empirianId);
      if (!e) return fail('unknown_empirian');
      if (!['auto', 'design', 'code', 'test'].includes(cmd.role)) return fail('unknown_role');
      if (cmd.role === 'auto') delete e.role; else e.role = cmd.role;
      return { ok: true };
    }
    case 'expand_office':
      // Kept for older callers: a move that carries all the furniture (D-132).
      return moveOffice(state, 'keep', emit);
    case 'move_office':
      if (!['keep', 'store', 'sell'].includes(cmd.furniture)) return fail('bad_choice');
      return moveOffice(state, cmd.furniture, emit);
    case 'answer_move':
      if (cmd.answer !== 'postpone' && cmd.answer !== 'decline') return fail('bad_choice');
      return answerMove(state, cmd.answer);
    case 'place_stored': {
      // Furniture brought from the old office (D-132): placed again for free.
      const i = storedIndex(state, cmd.defId);
      if (i < 0) return fail('not_stored');
      if (!getItemDef(cmd.defId).rotatable && cmd.rot !== 0) return fail('place_not_rotatable');
      const err = placeError(state, cmd.defId, cmd.x, cmd.z, cmd.rot, cmd.on);
      if (err) return fail(`place_${err}`); // 0.43.0: was the bare code (no message in the editor)
      state.office.storage!.splice(i, 1);
      if (!state.office.storage!.length) delete state.office.storage;
      state.office.items.push({ uid: newId(state, 'I'), defId: cmd.defId, ...placeAt(state, cmd.defId, cmd.x, cmd.z, cmd.on), rot: cmd.rot });
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }
    case 'set_office_style': {
      // Paint and floors (AW.C.3): aesthetic only; pay for what changes.
      const cur = state.office.style ?? DEFAULT_STYLE;
      const wall = cmd.wall ?? cur.wall;
      const floor = cmd.floor ?? cur.floor;
      if (!(WALL_STYLES as readonly string[]).includes(wall) || !(FLOOR_STYLES as readonly string[]).includes(floor)) return fail('unknown_style');
      const cost = (wall !== cur.wall ? STYLE_PRICE.wall : 0) + (floor !== cur.floor ? STYLE_PRICE.floor : 0);
      if (cost === 0) return { ok: true };
      if (state.company.money < cost) return fail('not_enough_money');
      book(state, 'office', -cost);
      state.office.style = { wall, floor };
      record(state, { kind: 'office', text: { key: 'ledger.office.restyled', params: { cost } }, causes: [], tone: 0 });
      emit({ type: 'office_changed', severity: 'info' });
      return { ok: true };
    }
    case 'edit_empirian': {
      // Only looks and names change: skills, personality, experience, salary and history stay (AW.C).
      const e = state.empirians.find((x) => x.id === cmd.empirianId);
      if (!e) return fail('unknown_empirian');
      if (cmd.name !== undefined) {
        const name = cleanName(cmd.name, 24);
        if (!name) return fail('name_required');
        e.name = name;
      }
      if (cmd.nickname !== undefined) {
        const nick = cleanName(cmd.nickname, 16);
        if (nick) e.nickname = nick; else delete e.nickname;
      }
      if (cmd.appearance) e.appearance = sanitizeAppearance(cmd.appearance);
      emit({ type: 'empirian_changed', empirianId: e.id, severity: 'info' });
      return { ok: true };
    }
    case 'tutorial': {
      const err = tutorialCommand(state, cmd.action, cmd.step);
      return err ? fail(err) : { ok: true };
    }
    case 'community_meetup': {
      const why = canMeetup(state);
      if (why !== 'ok') return fail(why);
      holdMeetup(state, emit);
      return { ok: true };
    }
    case 'hire': {
      if (!state.setupComplete) return fail('setup_required');
      const err = hire(state, cmd.candidateId, emit);
      return err ? fail(err) : { ok: true };
    }
    case 'fire': {
      const err = fire(state, cmd.empirianId, emit);
      return err ? fail(err) : { ok: true };
    }
    case 'set_salary': { const err = setSalary(state, cmd.empirianId, cmd.salary); return err ? fail(err) : { ok: true }; }
    case 'answer_request': { const err = answerRequest(state, cmd.empirianId, cmd.answer, emit); return err ? fail(err) : { ok: true }; }
    case 'give_bonus': { const err = giveBonus(state, cmd.empirianId, cmd.weeks); return err ? fail(err) : { ok: true }; }
    case 'promote': { const err = promote(state, cmd.empirianId, emit); return err ? fail(err) : { ok: true }; }
    case 'team_meeting': { const err = holdMeeting(state, cmd.kind, emit); return err ? fail(err) : { ok: true }; }
    case 'cancel_contract': {
      const err = cancelContract(state);
      return err ? fail(err) : { ok: true };
    }

    case 'start_support': {
      if (!unlocked(state, cmd.kind === 'port' ? 'platforms' : 'products')) return fail('locked');
      const err = startSupport(state, cmd.projectId, cmd.kind, cmd.platformId);
      return err ? fail(err) : { ok: true };
    }

    case 'cancel_support': {
      const err = cancelSupport(state);
      return err ? fail(err) : { ok: true };
    }

    case 'mark_news_read': {
      state.world.lastReadNewsId = state.world.news[0]?.id ?? null;
      return { ok: true };
    }

    case 'announce': {
      // 0.27.0 (D-083): once per game, after the first release (D-062: the first game stays simple).
      if (!unlocked(state, 'newspaper')) return fail('locked');
      const p = getActiveProject(state);
      const err = announce(state, p as never, cmd.promise, cmd.campaign, emit);
      return err ? fail(err) : { ok: true };
    }

    case 'take_loan': {
      const err = takeLoan(state, emit, cmd.product ?? 'micro', cmd.amount);
      return err ? fail(err) : { ok: true };
    }
    case 'repay_loan': {
      const err = repayLoan(state, emit, cmd.loanId);
      return err ? fail(err) : { ok: true };
    }
    case 'release': {
      // 0.30.0 (D-090): either game in development (the main one by default).
      const p = cmd.projectId ? state.projects.find((q) => q.id === cmd.projectId && (q.id === state.activeProjectId || q.id === state.secondProjectId)) ?? null : getActiveProject(state);
      if (!p || p.phase === 'released') return fail('no_active_project');
      if (state.pendingDecision) return fail('resolve_decision_first');
      if (productionProgress(p) < 1 && p.phase !== 'polish') {
        record(state, { kind: 'delay', text: { key: 'ledger.released_early' }, causes: [], tone: -1, projectId: p.id });
      }
      releaseProject(state, p, p.id === state.secondProjectId ? secondGameLead(state) : getFounder(state), emit);
      return { ok: true };
    }
  }
}
