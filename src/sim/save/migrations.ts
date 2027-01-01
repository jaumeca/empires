/**
 * Chain of save migrations: MIGRATIONS[n] converts a schema-n state into schema n+1.
 * Never change the save format without adding a migration and a test (CLAUDE.md).
 *
 * Schema 0 was the pre-release prototype shape used during F1 development:
 * money lived at the root (`money`) and there was no `topicTrends` / `setupComplete`.
 * It is kept as a real example of how migrations work.
 */
import { reachedUnlocks } from '../systems/progress';
import type { GameState } from '../model/state';
import { canPlace, createStartingOffice, freeWallSpot } from '../systems/office';
import { createWorld } from '../systems/world';
import { createRngState } from '../core/rng';
import { migrateLegacyLoan } from '../systems/funds';
import { OFFICE_SIZES } from '../../content/officeSizes';
import { bookYear } from '../systems/finance';
import { yearOf } from '../core/calendar';
import { seedLore } from '../systems/insight';
import { SIM_CONFIG } from '../config';

type AnyState = Record<string, unknown>;

export const MIGRATIONS: Record<number, (s: AnyState) => AnyState> = {
  0: (s) => {
    const { money, companyName, ...rest } = s as AnyState & { money?: number; companyName?: string };
    return {
      ...rest,
      schemaVersion: 1,
      company: { name: companyName ?? 'Mi Estudio', money: money ?? 0, reputation: 30 },
      topicTrends: (rest.topicTrends as AnyState | undefined) ?? {},
      setupComplete: true,
      pendingDecision: rest.pendingDecision ?? null,
      activeProjectId: rest.activeProjectId ?? null,
    };
  },
  /**
   * 1 → 2 (i18n): player-facing sentences became TextRefs. Old Spanish sentences
   * are kept verbatim through the `legacy.text` key; review outlets become ids.
   */
  1: (s) => {
    const legacy = (v: unknown) => (typeof v === 'string' ? { key: 'legacy.text', params: { text: v } } : v);
    const outletIds: Record<string, string> = { PixelPost: 'pixelpost', 'Tecla Crítica': 'tecla', 'Bitácora Lúdica': 'bitacora', 'Modo Arcade': 'arcade' };
    const ledger = ((s.ledger as AnyState[] | undefined) ?? []).map((e) => ({ ...e, text: legacy(e.text) }));
    const projects = ((s.projects as AnyState[] | undefined) ?? []).map((p) => {
      const r = p.result as AnyState | undefined;
      if (!r) return p;
      const reviews = ((r.reviews as AnyState[] | undefined) ?? []).map((rv) => ({ ...rv, outlet: outletIds[rv.outlet as string] ?? rv.outlet, quote: legacy(rv.quote) }));
      return { ...p, result: { ...r, reviews } };
    });
    let pendingDecision = s.pendingDecision as AnyState | null;
    if (pendingDecision) {
      pendingDecision = {
        ...pendingDecision,
        text: legacy(pendingDecision.text),
        options: ((pendingDecision.options as AnyState[]) ?? []).map((o) => ({ ...o, label: legacy(o.label), hints: ((o.hints as unknown[]) ?? []).map(legacy) })),
      };
    }
    return { ...s, schemaVersion: 2, ledger, projects, pendingDecision };
  },
  /**
   * 2 → 3 (LS.1, founder experience): Empirians get creativity/management,
   * starting levels, empty experience and no topic specialization yet.
   */
  2: (s) => {
    const empirians = ((s.empirians as AnyState[] | undefined) ?? []).map((e) => {
      const old = (e.skills as Record<string, number> | undefined) ?? {};
      const skills = { tech: old.tech ?? 5, design: old.design ?? 5, creativity: old.creativity ?? 5, management: old.management ?? 5 };
      return { ...e, skills, baseSkills: { ...skills }, xp: { tech: 0, design: 0, creativity: 0, management: 0 }, topicXp: {} };
    });
    return { ...s, schemaVersion: 3, empirians };
  },
  /** 3 → 4 (LS.2): the bedroom becomes a catalog-based office with the same furniture. */
  3: (s) => {
    let uid = 0;
    return { ...s, schemaVersion: 4, office: createStartingOffice(() => `I-start-${++uid}`) };
  },
  /** 4 → 5 (LS.5): the world (Empires Daily) starts calm; its own random stream is derived from the seed. */
  4: (s) => {
    const rng = { ...(s.rng as AnyState), world: createRngState(s.seed as number, 'world') };
    return { ...s, schemaVersion: 5, rng, world: createWorld() };
  },
  /** 5 → 6 (LS.7): dynamic events start with nothing scheduled. */
  5: (s) => ({ ...s, schemaVersion: 6, scheduled: [], eventLog: { lastDay: null, lastByKind: {} } }),
  /** 6 → 7 (LS.8): no contracts yet; the first offers arrive in a few days. */
  6: (s) => ({ ...s, schemaVersion: 7, contracts: { offers: [], active: null, nextRefreshDay: (s.day as number) + 3, completed: 0 } }),
  /** 7 → 8 (GT.1): still a solo founder; applicants start arriving soon (own random stream). */
  7: (s) => {
    const rng = { ...(s.rng as AnyState), hiring: createRngState(s.seed as number, 'hiring') };
    return { ...s, schemaVersion: 8, rng, hiring: { candidates: [], nextRefreshDay: (s.day as number) + 1, hired: 0, salariesPaid: 0 } };
  },
  /** 8 → 9 (ML.2/ML.3): the studio starts remembering. Past releases and hires become memories on the next day. */
  8: (s) => ({
    ...s,
    schemaVersion: 9,
    story: {
      memories: [{ id: 'M-founded', day: 1, kind: 'founded', text: { key: 'memory.founded', params: { company: (s.company as AnyState).name } }, tone: 1, fact: 'founded', empirianIds: [s.founderId] }],
      achievements: {},
      scannedTick: s.tick,
      seenReleases: [],
    },
  }),
  /**
   * 9 → 10 (AW.A): tutorial. Players who already created a game don't get it
   * (they can start it from Help); games still at the start do.
   */
  9: (s) => {
    const projects = (s.projects as unknown[]).length;
    const veteran = !!s.setupComplete && projects > 0;
    return { ...s, schemaVersion: 10, tutorial: { active: !veteran, marks: [], base: { projects: 0, released: 0, decisions: 0, purchases: 0 } } };
  },
  // v11 (D-062): progressive unlocks. Everything an older save already reached
  // (or used) is unlocked silently — nothing is ever taken away.
  10: (s) => ({ ...s, schemaVersion: 11, progress: { seen: reachedUnlocks(s as unknown as GameState), days: {} } }),
  // v12 (GT.6, D-064): products after launch. No maintenance job yet; the products unlock
  // is announced normally when reached (it is a new feature, not something taken away).
  11: (s) => ({ ...s, schemaVersion: 12, support: null }),
  // v13 (M5, 0.42.0): several bank loans. An older save's single loan becomes the first of them,
  // with the same debt and instalment (its interest was already in the debt). Office costs are
  // paid weekly from now on: the days before loading were already paid day by day.
  12: (s) => {
    const next = { ...s, schemaVersion: 13, company: { ...(s.company as AnyState) } } as AnyState;
    migrateLegacyLoan(next as unknown as GameState);
    return next;
  },
  // v14 (0.43.0, D-152/D-153): tabletop objects (`PlacedItem.on`) and office pets (`Office.pets`)
  // are optional fields; an older save simply has neither. The bump makes older game versions
  // refuse a save that has them, instead of silently dropping them.
  13: (s) => ({ ...s, schemaVersion: 14 }),
  // 0.44.0 (D-155): toys, beds and bowls (a new kind of item), and each pet's fondness, favourites and treats
  // (all optional fields): nothing to convert; the number tells an older version not to open it and lose them.
  14: (s) => ({ ...s, schemaVersion: 15 }),
  // HW (D-183 to D-190): the technology update. Everything new is optional (the engine, the stage, the hardware
  // business, the consoles and makers of the industry); an older save opens where it was: an own engine it already
  // researched becomes version 1 on its first day, the stage and generation are set silently, and the established
  // consoles enter the market model. The number tells an older version not to open it and lose them.
  15: (s) => ({ ...s, schemaVersion: 16 }),
  // EC (D-198): six studio stages instead of four. A stage already announced keeps its meaning (small 1 → 1,
  // growing 2 → 2, technology company 3 → 4, empire 4 → 6); a later stage it already meets is announced once.
  // Know-how (D-197) is worked out from the studio's history, so an older save already has the experience it earned.
  16: (s) => {
    const company = { ...(s.company as AnyState) } as AnyState;
    const old = company.stage as number | undefined;
    const map: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 6 };
    if (old !== undefined) company.stage = map[old] ?? old;
    // The memories and headlines of a stage already reached say the same stage under its new number.
    const story = s.story as AnyState | undefined;
    const memories = ((story?.memories as AnyState[] | undefined) ?? []).map((m) => {
      const n = typeof m.fact === 'string' && m.fact.startsWith('stage:') ? Number(m.fact.slice(6)) : NaN;
      if (!map[n]) return m;
      const text = m.text as AnyState;
      return { ...m, fact: `stage:${map[n]}`, text: { ...text, params: { ...(text.params as AnyState), stage: map[n] } } };
    });
    const world = s.world as AnyState | undefined;
    const news = ((world?.news as AnyState[] | undefined) ?? []).map((n) => {
      const p = n.params as AnyState | undefined;
      return n.kind === 'studio_stage' && p && map[p.stage as number] ? { ...n, params: { ...p, stage: map[p.stage as number] } } : n;
    });
    return { ...s, schemaVersion: 17, company, ...(story ? { story: { ...story, memories } } : {}), ...(world ? { world: { ...world, news } } : {}) };
  },
  // AJ4 (D-216): the rocket poster and the cork board stop being part of the walls and become furniture (layer 'wall'):
  // an older save gets both as its own items, where they always hung (or the nearest free place on the walls if a
  // building's window is there), so they can be moved, swapped, stored or sold. Nothing else changes.
  17: (s) => {
    const office = s.office as AnyState | undefined;
    if (!office || !Array.isArray(office.items)) return { ...s, schemaVersion: 18 };
    const o = { ...office, items: [...(office.items as AnyState[])] } as unknown as GameState['office'];
    let nextId = typeof s.nextId === 'number' ? s.nextId : 1;
    for (const [defId, x, z, rot] of [['wall_poster', 0, 0, 0], ['wall_cork', 0, 1, 1]] as const) {
      if (o.items.some((it) => it.defId === defId)) continue;
      const spot = canPlace(o, defId, x, z, rot) === null ? { x, z, rot } : freeWallSpot(o, defId);
      if (spot) o.items.push({ uid: `I-${nextId++}`, defId, x: spot.x, z: spot.z, rot: spot.rot });
      else o.storage = [...(o.storage ?? []), { defId }];
    }
    return { ...s, schemaVersion: 18, nextId, office: o };
  },
  // D-222: much bigger buildings. An older save's studio, headquarters or own building grows to the new size, only
  // towards the front and the right (as a move does): every item keeps its cell and nothing is closed in. The first
  // room keeps its size.
  18: (s) => {
    const office = s.office as AnyState | undefined;
    const size = office?.size as keyof typeof OFFICE_SIZES | undefined;
    if (!office || !size || size === 'room' || !OFFICE_SIZES[size]) return { ...s, schemaVersion: 19 };
    const spec = OFFICE_SIZES[size];
    return { ...s, schemaVersion: 19, office: { ...office, w: Math.max(Number(office.w) || 0, spec.w), d: Math.max(Number(office.d) || 0, spec.d) } };
  },
  // D-223: the rooms with walls (0.50.0) are gone, at the owner's request. A save that built some loses their walls and
  // doorways — placed or in the storeroom — and gets back what they cost, with a line in the ledger; the rest of the
  // office (furniture, sizes, ready-made zones) stays exactly as it was.
  19: (s) => {
    const office = s.office as AnyState | undefined;
    if (!office) return { ...s, schemaVersion: 20 };
    const items = (office.items as AnyState[] | undefined) ?? [];
    const storage = (office.storage as AnyState[] | undefined) ?? [];
    const gone = (it: AnyState) => (it.defId as string) in REMOVED_WALL_PRICE;
    const refund = [...items, ...storage].filter(gone).reduce((a, it) => a + REMOVED_WALL_PRICE[it.defId as string]!, 0);
    const hadRooms = Array.isArray(office.rooms);
    if (!refund && !hadRooms) return { ...s, schemaVersion: 20 };
    const o: AnyState = { ...office, items: items.filter((it) => !gone(it)) };
    const left = storage.filter((it) => !gone(it));
    if (left.length) o.storage = left; else delete o.storage;
    delete o.rooms;
    delete o.history; // its steps could bring the walls back
    if (!refund) return { ...s, schemaVersion: 20, office: o };
    let nextId = typeof s.nextId === 'number' ? s.nextId : 1;
    const company = { ...(s.company as AnyState), money: Math.round(((Number((s.company as AnyState).money) || 0) + refund) * 100) / 100 };
    const ledger = [...((s.ledger as AnyState[] | undefined) ?? []), { id: `L-${nextId++}`, tick: s.tick ?? 0, day: s.day ?? 0, kind: 'office', text: { key: 'ledger.office.walls_refund', params: { price: refund } }, causes: [], tone: 0 }];
    const out = { ...s, schemaVersion: 20, nextId, company, ledger, office: o } as unknown as GameState;
    out.company.books = (out.company.books ?? []).map((b) => ({ ...b, in: { ...b.in }, out: { ...b.out } }));
    const row = bookYear(out, yearOf(out.day ?? 0), true)!;
    row.in.office = (row.in.office ?? 0) + refund; // in the year's books, like selling furniture
    return out as unknown as AnyState;
  },
  // v21 (D-238 to D-241): fans, what the studio has learned of its decisions, the new activities (all optional).
  // An older save's community keeps its members as its fans, with the milestones they already passed marked as
  // reached (no burst of celebrations on loading); what it learned is worked out from its history (learnFromHistory).
  20: (s) => {
    const company = { ...(s.company as AnyState) } as AnyState;
    const c = company.community as AnyState | undefined;
    if (c && typeof c.members === 'number') company.community = { ...c, milestone: SIM_CONFIG.community.fans.milestones.filter((m) => (c.members as number) >= m).length };
    // X3 (D-241): the decisions its games already lived are known (their hints come back little by little).
    if (!company.lore) company.lore = seedLore((s.projects as Parameters<typeof seedLore>[0] | undefined) ?? []);
    return { ...s, schemaVersion: 21, company };
  },
};

/** D-223: what the room walls and doorways of 0.50.0 cost (refunded when an old save loads). */
const REMOVED_WALL_PRICE: Record<string, number> = { wall_partition: 40, wall_glass: 75, door_frame: 60 };
