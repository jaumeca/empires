import { lessonsForPlan, studioLessons, type Lesson } from '../sim/systems/lessons';
import { sequelName, suggestNames } from './gameNames';
import { creditName, creditsOf, gamesOf } from '../sim/systems/crew';
import { drawCover, productArt } from '../render/productArt';
import { expectedRevenue } from '../sim/systems/deals';
import { salesSeries, salesTrend, salesWeekTotal, sellingNow, type SalesTrend } from '../sim/systems/salesBoard';
import { gameEconomics, investments } from '../sim/systems/finance';
import { careOption, careOptions, type CareTab } from './care';
import { clientOwned, commissionsOpen, type BusinessState, type CommissionOffer, type RightsOffer } from '../sim/systems/commissions';
/** Read-only view of the studio's commissions (the UI never creates sim state). */
const NO_BUSINESS: BusinessState = { offers: [], nextOffer: 0, rights: [], clients: {}, done: 0 };
const bizOf = (s: GameState): BusinessState => s.company.business ?? NO_BUSINESS;
import { playerStronghold } from '../sim/systems/rivals';
import { acquireBlock, acquireOpen, fameNeeded, rivalValue, saleValue, sellBlock } from '../sim/systems/acquisitions';
import { displayedPieces, museumCapacity } from '../sim/systems/museum';
import { distributionOpen, localizeWork, territoryExpectation, type DistributionOffer } from '../sim/systems/distribution';
import { availablePlatforms, exclusivePay, platformCost, platformShare, platformsOpen, platformStage, portBlock, portCost, portShareFor } from '../sim/systems/platforms';
import { canMeetup, communityBuyers, communityOf, fanLevel, hasVoice, meetupCost, nextMilestone, requestParams } from '../sim/systems/community';
import type { AudioPrefs, Sfx, SoundEngine } from '../audio/sound';
import type { Speed } from '../sim/config';
import type { SimEvent } from '../sim/core/events';
import { PROJECT_LIMITS, planFunds } from '../sim/commands';
import { activeLoans, bankOffers, debtLeft, instalment, loanOffer, loansWeekly, nextPayday, repaymentCapacity, totalRepaid, upcomingBill, type FundsCheck, type WeeklyBill } from '../sim/systems/funds';
import { SIM_CONFIG } from '../sim/config';
import { estimatePlan, estimateProgress, teamSpeedFactor } from '../sim/estimates';
import { projectedProductionDays } from '../sim/systems/moments';
import { hypeWord, hypeTrend, projectSummary } from './projectSummary';
import { superBar, superBlock, superCeiling } from '../sim/systems/superproduction';
import { crowdingFactor, deskOf, employees, freeWorkstations, hiringUnlocked, maxEmployees } from '../sim/systems/team';
import { starsOf } from '../sim/systems/computers';
import { NEXT_SIZE, OFFICE_SIZES, WELCOME_KITS, type OfficeSize } from '../content/officeSizes';
import { getKit } from '../content/zoneKits';
import { movable, moveStatus, type MoveRequirement } from '../sim/systems/moves';
import { SELL_REFUND } from '../sim/systems/office';
import { getItemDef } from '../content/officeItems';
import { BRANDS, getBrand, PLATFORM_MAKER } from '../content/brands';
import { PLATFORMS } from '../content/platforms';
import { ACHIEVEMENT_CATS, ACHIEVEMENTS, memoriesOf, type AchievementCat } from '../sim/systems/story';
import { biography } from '../sim/systems/biography';
import { notableRelations } from '../sim/systems/relations';
import { debtLevel } from '../sim/systems/debt';
import { FAME_ASPECTS, fameLevel, fameOf } from '../sim/systems/reputation';
import { profileFor } from '../sim/systems/ambition';
import { isFresh, sizeNeeds, unlocked } from '../sim/systems/progress';
import type { UnlockId } from '../sim/model/state';
import { nextGoal, pendingGoals, type Goal } from '../sim/systems/goals';
import { launchTier } from '../sim/systems/launch';
import { scoreBand } from '../sim/systems/scoreBand';
import { currentPrefs, reducedMotion, savePrefs, TEXT_SIZES } from './a11y';
import { installLongPress } from './iconHints';
import { classify, NoticeTray, readMs, ToastQueue, type Floating, type NoticeGo, type NoticeLevel } from './notifications';
import { IDEA_WORK, ideaFits, ideaText } from '../sim/systems/inspiration';
import { fansOf, sagaFatigue, sagaOf, sequelBlock } from '../sim/systems/sequels';
import { RIVAL_STYLE, rivalTechPath, rivalTitle } from '../sim/systems/industry';
import { announceBlock, campaignCost } from '../sim/systems/marketing';
import { identityText } from '../sim/systems/identity';
import { knowHow, knowLevel, KNOW, KNOW_SKILLS, type KnowArea } from '../sim/systems/knowhow';
import { ENGINE_VERSION, hwBranchesOpen, labDays, newTools, idleTools, idleToolsCost, openTopics, topicOpened, researchBlock, researchCost, researchWork, studioSpecialty, techLevel, techUnlock } from '../sim/systems/research';
import { labelOpen, pitchRead, fundBlock } from '../sim/systems/label';
import { BOOK_IN, BOOK_OUT, bookYear, monthlyFixed, financeOutlook, profitOf, TAX_FREE, TAX_RATE, total, yearOf } from '../sim/systems/finance';
import { getTech, HW_BRANCHES, TECH_BRANCHES, TECHS } from '../content/tech';
import { soundtrackCost } from '../sim/systems/bigProduction';
import { canStartSide, LEAD_MANAGEMENT, mainTeam, sideActivity, sideLead, sideTeam } from '../sim/systems/teams';
import { bonusCost, candidateFills, concernLevel, fireImpact, hireImpact, isUnhappy, meetingBlock, nextTitle, openRequests, payRatio, salaryRange, teamGaps, unhappyWhy, type MeetingKind } from '../sim/systems/hr';
import { isClassic, LEGACY, studioIdentity } from '../sim/systems/legacy';
import { editionBlock, editionCost, patchBlock, productStatus, productVersion, supportDays, supportOf, updateBlock } from '../sim/systems/products';
import { effectiveRisk, FEATURE_CFG, featureLock } from '../sim/systems/features';
import { FEATURE_SLOTS, FEATURES, getFeature } from '../content/features';
import type { Game } from '../sim/game';
import type { ActivityKind, Appearance, Empirian, GameState, Inspiration, Memory, MemoryKind, PendingDecision, Project, ProjectSize, RelationKind, Role, SkillId, TextRef } from '../sim/model/state';
import { progressToNext, SKILLS, specializations } from '../sim/systems/progression';
import { getActiveProject, getFounder, getProject, getSecondProject } from '../sim/state';
import { mixPenalty, productionProgress } from '../sim/systems/project';
import type { BuildInfo } from '../app/buildInfo';
import { TutorialUI } from './tutorialUI';
import { TOPICS, TOPIC_CATEGORIES, type TopicCategory } from '../content/topics';
import { drawFace } from '../render/face';
import { iconUrl, type IconName } from '../render/icons';
import { sparkSvg, TREND_ARROW } from './salesChart';
import type { OfficeScene, TapTarget } from '../render/officeScene';
import { browLook, partColors } from '../render/models/empirian';
import { ACCESSORY_CHOICES, sanitizeAppearance } from '../content/appearance';
import { MANUAL_SLOTS, type ManualSlot, type SlotInfo } from '../platform/saveManager';
import {
  BEARD_COUNT, BROWS_COUNT, CLOTH_COLORS, GLASSES_COUNT, HAIR_COLORS, HAIR_STYLE_COUNT, hexToCss, PALETTE_HEX, PANTS_COLORS, SKIN_TONES, TOP_COUNT,
} from '../render/palette';
import { clear, h } from './dom';
import { showPetsPanel } from './panels/petsPanel';
import { hardwareTabOpen, showHardwarePanel, showIndustryPanel } from './panels/hardwarePanel';
import type { PanelHost } from './panels/host';
import { DecorUI } from './decorUI';
import { COMPETITORS, topicMood } from '../sim/systems/world';
import { clientOf, estimateDays } from '../sim/systems/contracts';
import { decisionInsight } from '../sim/systems/insight';
import { ACTIVITY_CFG, getActivity } from '../sim/systems/activities';
import { busy as busyFor } from '../sim/systems/products';
import { CATALOGS, fmtCompact, fmtInt, fmtMoney, fmtNum1, fmtNum2, fmtPrice, getLocale, listNames, LOCALE_NAMES, platformDesc, platformName, setDynamicPlatformNames, setLocale, t, tr, type Locale } from '../i18n/i18n';
import { PROJECT_ID } from '../sim/systems/hardware';
import { defaultEngine, engineBehind, engineCapacity, engineChoices, engineQuality, licenceFee, type EngineChoice } from '../sim/systems/engine';

/** Prerelease 1 (D-131): how the game opens (see main.ts). */
export type StartMode = 'title' | 'new' | 'play' | 'quick';

export interface UIServices {
  /** Saves now. 0.45.0 (E3): false when the quick slots failed (the platform layer tells the player what happened); `manual` = the player asked. */
  save(manual?: boolean): boolean | void;
  /** Prerelease 1 (D-131): main menu, manual save slots. Optional so tests can build the UI without them. */
  startMode?: StartMode;
  slots?(): SlotInfo[];
  saveToSlot?(slot: ManualSlot): boolean;
  loadSlot?(slot: ManualSlot): void;
  deleteSlot?(slot: ManualSlot): boolean;
  exportSave(): void;
  importSave(): Promise<void>;
  newGame(): void;
  setCamera(mode: 'iso' | 'dim'): void;
  setLocale(l: Locale): void;
  /** Sound (0.18.0); optional: the game works the same without it. */
  sound?: SoundEngine;
  /** 0.39.0: when the game was last saved (ms since epoch), the durable copy and the platform (diagnostics). */
  lastSaved?(): number | null;
  storageInfo?(): { mirror: string; persisted: boolean | null; platform: string };
  /** 0.39.0: a discreet tap on the hand (iOS / Android only). */
  haptic?(kind: 'light' | 'success'): void;
  /** 0.39.0 (D-123): graphics quality and the diagnostics screen. */
  quality?(): { pref: 'auto' | 'high' | 'medium' | 'low'; level: 'high' | 'medium' | 'low' };
  setQuality?(pref: 'auto' | 'high' | 'medium' | 'low'): void;
  diagnostics?(): Record<string, string | number | boolean | null>;
  /** 0.45.0 (E3): what the saves take on this device and any storage problem (never silent). */
  storageStatus?(): { kb: number; compressed: boolean; mirror: string; mirrorSaved: 'ok' | 'present' | 'pending'; warn: null | 'quick_full' | 'failed' | 'low_space'; quotaPct: number | null };
  /** 0.45.0 (E6): the local support report (read, copied or exported by hand; nothing is sent). */
  supportReport?(): string;
  exportSupport?(): void;
  clearErrors?(): void;
  errorCount?(): number;
}

/** Prerelease 1 (D-128): a fictional brand's mark — its colour, its shape and its initial (nothing copied from real logos). */
const brandBadge = (id: string | undefined, size = 18): HTMLElement | null => {
  const b = id ? getBrand(id) : undefined;
  if (!b) return null;
  return h(`span.brand-badge.${b.shape}`, { 'aria-hidden': 'true', dataset: { brand: b.id }, style: { background: b.color, width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.6)}px` } }, t(`brand.${b.id}.name`).charAt(0));
};
/** HW (D-187): the company that makes a console made during the game (rivals: their id; the studio: none). */
const consoleMaker = (s: GameState, id: string): string | undefined => {
  const c = s.world.consoles?.find((x) => x.id === id);
  return c && c.owner !== 'player' ? c.maker : undefined;
};
/** HW (D-187): texts read the names of the consoles made during the game (kept in step with the state). */
let namesKey = '';
export function syncConsoleNames(s: GameState): void {
  const list = (s.world.consoles ?? []).filter((c) => c.owner !== 'static');
  const key = `${list.length}|${s.hardware?.project?.design.name ?? ''}|${list.map((c) => c.name).join(',')}`;
  if (key === namesKey) return;
  namesKey = key;
  const names: Record<string, { name: string; maker: string }> = {};
  for (const c of list) names[c.id] = { name: c.name, maker: c.owner === 'player' ? 'player' : c.maker };
  if (s.hardware?.project) names[PROJECT_ID] = { name: s.hardware.project.design.name, maker: 'player' };
  setDynamicPlatformNames(names);
}
/** UX (D-170): a floating notice — its text and level (for the queue), where it leads, how it is drawn. */
interface FloatItem extends Floating { go?: NoticeGo; build: () => HTMLElement; /** D-218: the answer to what the player just did — never held under a window. */ now?: boolean }

/** UX (D-171): which «More details» the player keeps open (this browser only; not in the saved game). */
const MORE_KEY = 'empires.ui.more';
/** D-224: screens where the «on sale» card is a line of text under the top bar (phones). */
const SALES_COMPACT = '(max-height: 560px), (orientation: portrait) and (max-width: 760px)';
function moreOpen(id: string): boolean {
  try { return (JSON.parse(localStorage.getItem(MORE_KEY) ?? '[]') as string[]).includes(id); } catch { return false; }
}
function rememberMore(id: string, open: boolean): void {
  try {
    const now = new Set(JSON.parse(localStorage.getItem(MORE_KEY) ?? '[]') as string[]);
    if (open) now.add(id); else now.delete(id);
    localStorage.setItem(MORE_KEY, JSON.stringify([...now].slice(-40)));
  } catch { /* private mode: nothing remembered */ }
}

/** How many games the studio has put on sale (UX, D-169: «Games» appears with the first). */
const released = (s: GameState): number => s.projects.filter((p) => p.result).length;
const icon = (name: IconName, size = 22) => h('img.px', { src: iconUrl(name, 32), width: size, height: size, alt: '', dataset: { icon: name } });

const phaseLabel = (phase: string) => t(`phase.${phase}`);
const projectName = (p: Project) => p.name || t('project.unnamed');
const CATALOG_TOOLS_AT = 6;
/** Pulido: games in sight in the catalogue before the rest fold (without a search or filter). */
const CATALOG_OPEN = 6;

/**
 * Game UI layer: discreet HUD + modal cards (GDD §7). Reads state, sends commands.
 */
const LOOKS_TABS = ['hair', 'face', 'clothes'] as const;
type LooksTab = (typeof LOOKS_TABS)[number];
const MENU_TABS = ['game', 'settings', 'about'] as const;
type MenuTab = (typeof MENU_TABS)[number];

/**
 * D-212: the sections of the bar, and the panel each window is (section and tab). A window not listed is a
 * dialog (a question, a confirmation, a wizard): centred, never beside the office.
 */
type SectionId = 'studio' | 'games' | 'research' | 'industry' | 'market' | 'menu';
interface SecTab { id: string; ic: IconName; label: string; open: () => void; n?: number }
const SECTIONS: SectionId[] = ['studio', 'games', 'research', 'industry', 'market', 'menu'];
const SECTION_ICON: Record<SectionId, IconName> = { studio: 'home', games: 'box', research: 'flask', industry: 'rocket', market: 'coin', menu: 'menu' };
const SECTION_BTN: Record<SectionId, string> = { studio: 'hud-studio', games: 'hud-games', research: 'hud-research', industry: 'hud-industry', market: 'hud-market', menu: 'hud-menu' };
const PANEL_TAB: Record<string, [SectionId, string]> = {
  overview: ['studio', 'overview'], team: ['studio', 'team'], empirian: ['studio', 'team'], pets: ['studio', 'pets'], notices: ['studio', ''],
  project: ['games', 'now'], contract: ['games', 'now'], work: ['games', 'now'], care: ['games', 'now'], commissions: ['games', 'now'],
  products: ['games', 'products'], sales: ['games', 'products'], contracts: ['games', 'contracts'], story: ['games', 'story'], museum: ['games', 'story'],
  hardware: ['industry', 'hardware'], industry: ['industry', 'industry'],
  finance: ['market', 'finance'], daily: ['market', 'daily'], rivals: ['market', 'rivals'],
  menu: ['menu', 'game'], achievements: ['menu', 'achievements'], help: ['menu', 'help'], credits: ['menu', 'about'], diagnostics: ['menu', 'about'], support: ['menu', 'about'],
};
/** The panels that are a tab themselves (the roots: reached from the bar, they offer no «‹ Back»). */
const TAB_KINDS = new Set(['overview', 'team', 'pets', 'project', 'contract', 'work', 'products', 'contracts', 'story', 'research', 'hardware', 'industry', 'finance', 'daily', 'rivals', 'menu', 'achievements', 'help']);
/** Panels with a title of their own instead of their section's tabs. */
const PANEL_SOLO: Record<string, [IconName, string]> = { notices: ['bell', 'notices.title'] };
const isPanel = (kind: string): boolean => kind in PANEL_TAB;

/**
 * D-215: what belongs together is drawn together. In a panel's body, a titled part (a small heading and what
 * follows it, a section, a «More») becomes one block — one rounded box, never a box inside a box; the intro
 * (title and its line) and loose notes stay outside. Windows keep building flat lists; this gives them shape.
 */
const GROUP = '.section, details, .task-list, .sum-block, .grp';
const HEADING = ':scope > .label, :scope > h3, :scope > label';
function groupBlocks(body: HTMLElement): void {
  let box: HTMLElement | null = null;
  for (const el of [...body.children] as HTMLElement[]) {
    const heading = el.matches('.label, h3, label') && !el.closest('.grp');
    if (el.matches('h2, p.sub, .coach, .win-nav, .tut-note')) { box = null; continue; }
    if (el.matches(GROUP)) { el.classList.add('grp'); box = null; continue; }
    if (heading) { box = h('div.grp.grp-auto'); body.insertBefore(box, el); box.append(el); continue; }
    if (box) box.append(el);
  }
  void HEADING;
}
/** Windows that never offer «‹ Back» (questions that must be answered, the start of a game, confirmations). */
const NO_BACK = ['decision', 'confirm', 'creator', 'newgame', 'title', 'dayone', 'announce', 'red', 'load', 'designer', 'console-party'];

/** G4 (D-235): what a choice gains (▲), gives up (▼), what matters in this game (★) and what is uncertain (◆), at a glance. */
const HINT_TONE: Record<string, string> = { '▲': '.gain', '▼': '.loss', '★': '.key', '◆': '.risk' };
/** G6 (D-236): the icon of each activity, and of each idea's side. */
const ACT_ICON: Record<ActivityKind, IconName> = { brainstorm: 'idea', code: 'code', playtest: 'test', soundcheck: 'bell', level: 'flag', glitch: 'bug', pacing: 'rocket' };
const SIDE_ICON: Record<string, IconName> = { graphics: 'design', gameplay: 'play', story: 'book', content: 'box', sound: 'bell', innovation: 'rocket' };

export class GameUI {
  /** 0.28.0 (audit): the candidates notice is shown once, then only when hiring is possible. */
  private cvToastShown = false;
  private hud: HTMLElement;
  private toastBox: HTMLElement;
  private modal: HTMLElement | null = null;
  /** The tab of the looks editor last used (founder creator and Empirian editor). */
  private looksTab: LooksTab = 'hair';
  /** Prerelease 1 (D-131): the main menu is open (HUD hidden, camera swaying), and test sessions' one-page creator. */
  private titleMode = false;
  private quickSetup = false;
  private titleSway = 0;
  /** The in-game menu's tab last used. */
  private menuTab: MenuTab = 'game';
  /** D-212: the tab of each section used last (the bar opens it again). */
  private secTab: Partial<Record<SectionId, string>> = {};
  /** D-212: where each panel was scrolled to (coming back finds it there). */
  private scrollMem = new Map<string, number>();
  private modalKind = '';
  /** 0.43.0: where the games window was opened from (a declined import goes back to it). */
  private loadFrom: 'title' | 'menu' = 'menu';
  private speechEl: HTMLElement | null = null;
  private resumeSpeed: Speed = 1;
  private lastHudKey = '';
  private tutorial!: TutorialUI;
  private shownResultFor = new Set<string>();
  private diag: HTMLElement | null = null;
  readonly decor: DecorUI;

  constructor(private root: HTMLElement, private game: Game, private scene: OfficeScene, private services: UIServices, private debug = false, private build: BuildInfo = { version: '0.0.0-dev', commit: 'dev', date: '' }) {
    this.hud = h('div.hud');
    this.toastBox = h('div.toasts');
    root.append(this.hud, this.toastBox);
    // 0.45.0 (D2): a long press on an icon button says what it is (touch screens).
    installLongPress(this.hud);
    if (debug) {
      this.diag = h('div.diag');
      root.append(this.diag);
    }
    scene.onTap = (target) => {
      // D-212: a tap in the office can open a panel right under the finger; the browser's own click that
      // follows a touch must not press the button that has just appeared there (e.g. «Llamar» on a pet).
      if (this.lastTouch > performance.now() - 120) this.tapShield = performance.now() + 500;
      return this.decor.active ? this.decor.onTap(target) : this.onTap(target);
    };
    document.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') this.lastTouch = performance.now(); }, true);
    document.addEventListener('click', (e) => {
      if (!this.tapShield) return;
      const echo = performance.now() <= this.tapShield && !(e.target as Element | null)?.closest?.('canvas');
      this.tapShield = 0; // one click at most: with a mouse it is the click on the office itself
      if (!echo) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    scene.onHover = (cell, surface, wall) => this.decor.onHover(cell, surface, wall);
    scene.onItemDrag = (uid) => this.decor.active && this.decor.dragItem(uid); // B3: pick a piece up with the finger
    scene.onGhostDrop = () => { if (this.decor.active) this.decor.dropGhost(); };
    // 0.43.0 (D-153): where a pet settles is kept in the game (a save, an export find it there).
    scene.onPetSettled = (id, x, z, act, item) => { this.game.dispatch({ type: 'pet_moved', pet: id, x, z, act, ...(item ? { item } : {}) }); };
    this.tutorial = new TutorialUI(root, scene, {
      state: () => this.state,
      dispatch: (c) => this.game.dispatch(c),
      modalKind: () => this.modalKind,
      decorActive: () => this.decor.active,
      inTitle: () => this.titleMode,
      toast: (text, ic) => this.toast(text, ic),
      // B6 (D-209): each milestone guide takes the player to its place.
      goMoment: (m) => {
        if (m === 'move') return this.showExpand();
        if (m === 'tech' || m === 'consoles') return this.showResearch();
        this.showTeamsSection(); // the second team: its section, in sight (D-212, D-227)
      },
    });
    window.addEventListener('keydown', (ev) => this.onKey(ev));
    // G1 (D-232): a disabled button never answers a click — a press on one says why (its reason, else its
    // title), so a choice that cannot be taken never feels broken. Pointer events still reach disabled
    // buttons where click does not (checked in Chromium; WebKit to confirm on a real iPhone).
    let whyAt = 0;
    this.root.addEventListener('pointerup', (ev) => {
      const b = (ev.target as Element | null)?.closest?.('button:disabled') as HTMLButtonElement | null;
      const why = b?.dataset.why || b?.title;
      if (!b || !why || performance.now() - whyAt < 600) return;
      whyAt = performance.now();
      this.toast(why, 'key');
    }, true);
    // D-212: a turned screen frames the office again beside the open panel.
    window.addEventListener('resize', () => { this.frameForPanel(); this.refitRail(); });
    window.visualViewport?.addEventListener('resize', () => this.refitRail());
    // 0.21.0: back to the whole office (only shown when the camera moved or follows someone).
    this.camBtn = h('button.pill.cam-overview', { id: 'cam-overview', onclick: () => this.scene.rig.overview() });
    root.append(this.camBtn);
    // A soft click on every button (0.18.0); specific moments add their own sound.
    root.addEventListener('pointerdown', (ev) => { if ((ev.target as Element | null)?.closest?.('button:not([disabled])')) this.sfx('click'); });
    // B1 (D-203): remember the button just tapped, so a «no» is said next to it (not only in a floating notice).
    document.addEventListener('click', (ev) => {
      const b = (ev.target as Element | null)?.closest?.('button');
      this.lastTap = b ? { el: b, at: performance.now() } : null;
    }, true);
    this.decor = new DecorUI(root, scene, {
      state: () => this.game.state,
      dispatch: (cmd) => this.game.dispatch(cmd),
      toast: (text, ic, opts) => this.toast(text, ic, opts),
      sfx: (s) => this.sfx(s),
      save: () => this.services.save(),
      expand: () => this.showExpand(),
      pause: () => {
        const before = this.game.clock.speed;
        this.game.clock.setSpeed(0);
        // D-214: the bar of sections stays (Decorate is one more section); the status and the work give way.
        this.hud.classList.add('decorating');
        return () => {
          this.hud.classList.remove('decorating');
          if (before !== 0) this.game.clock.setSpeed(before);
          this.renderHud(true);
        };
      },
      refreshHud: () => this.renderHud(true),
    });
    for (const p of game.state.projects) if (p.result) this.shownResultFor.add(p.id);
  }

  get state(): GameState {
    return this.game.state;
  }

  /** Called after load / new game. */
  reset(game: Game): void {
    this.game = game;
    this.closeModal();
    this.shownResultFor = new Set(game.state.projects.filter((p) => p.result).map((p) => p.id));
    this.queuedResults = [];
    this.lastHudKey = '';
    this.start();
  }

  start(): void {
    const mode = this.services.startMode ?? 'play';
    // Test sessions (?debug) keep the one-page creator that the e2e suites drive.
    this.quickSetup = mode === 'quick' || (mode === 'play' && this.debug);
    if (mode === 'title') this.showTitle();
    else if (!this.state.setupComplete) { if (this.quickSetup) this.showFounderCreation(); else this.showIntro(); }
    else if (this.state.pendingDecision) this.showDecision(this.state.pendingDecision);
    this.renderHud(true);
  }

  // -------------------------------------------------------------- keyboard
  /**
   * Desktop shortcuts. Everything they do is also reachable with mouse or touch;
   * keys only call the same UI actions (never the simulation directly).
   */
  private onKey(ev: KeyboardEvent): void {
    // D-133: Ctrl/Cmd+Z, Ctrl+Y and Ctrl+Shift+Z undo/redo in the office editor.
    if (this.decor.active && (ev.ctrlKey || ev.metaKey) && !ev.altKey && /^[zZyY]$/.test(ev.key)) {
      if (this.decor.handleKey(ev.key.toLowerCase() === 'y' ? 'y' : ev.shiftKey ? 'Z' : 'z')) ev.preventDefault();
      return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const el = ev.target as HTMLElement | null;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
    const s = this.state;
    if (!s.setupComplete || this.titleMode) return;
    const k = ev.key;
    const used = (): void => ev.preventDefault();
    if (this.decor.active) {
      if (this.decor.handleKey(k)) used();
      return;
    }
    if (this.modal) {
      if (this.modalKind === 'decision' && /^[1-9]$/.test(k)) {
        const btn = this.modal.querySelectorAll<HTMLButtonElement>('.option')[Number(k) - 1];
        if (btn && !btn.disabled) { btn.click(); used(); } // an unavailable one says why (G1)
        return;
      }
      // G6 (D-236): an activity plays with number keys too (cards or steps first, then the code lines), Enter sends it.
      if (this.modalKind === 'activity' && (/^[1-9]$/.test(k) || k === 'Enter')) {
        const btn = k === 'Enter' ? this.modal.querySelector<HTMLButtonElement>('#activity-go') : this.modal.querySelectorAll<HTMLButtonElement>('button[data-card], button[data-line]')[Number(k) - 1];
        if (btn && !btn.disabled) { btn.click(); used(); }
        return;
      }
      if (k === 'Escape' && this.modalKind !== 'decision') {
        const close = this.modal.querySelector<HTMLButtonElement>('button.close');
        if (close) { close.click(); used(); }
      }
      return;
    }
    const speeds: Record<string, Speed> = { '1': 1, '2': 2, '3': 4, '4': 8 };
    // Camera (0.21.0): arrows pan, Q/E orbit, +/- zoom, 0 overview; Esc first stops following.
    const rig = this.scene.rig;
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      const step = 40;
      this.scene.panByPixels(k === 'ArrowLeft' ? step : k === 'ArrowRight' ? -step : 0, k === 'ArrowUp' ? step : k === 'ArrowDown' ? -step : 0);
      used(); return;
    }
    if (k === 'q' || k === 'Q') { rig.rotateBy(0.12); used(); return; }
    if (k === 'e' || k === 'E') { rig.rotateBy(-0.12); used(); return; }
    if (k === '+' || k === '=') { rig.zoomBy(1.15); used(); return; }
    if (k === '-' || k === '_') { rig.zoomBy(1 / 1.15); used(); return; }
    if (k === '0' || k === 'Home') { rig.overview(); used(); return; }
    if (k === 'Escape' && rig.followId) { rig.follow(null); used(); return; }
    if (k === ' ') { this.playerSpeed(this.game.clock.speed === 0 ? this.lastPlaySpeed : 0); used(); }
    else if (speeds[k]) { this.playerSpeed(speeds[k]); used(); }
    else if ((k === 'n' || k === 'N') && unlocked(s, 'newspaper')) { this.showDaily(); used(); }
    else if (k === 'd' || k === 'D') { this.decor.open(); used(); }
    else if (k === 'm' || k === 'M' || k === 'Escape') { this.showMenu(); used(); }
    else if ((k === 'c' || k === 'C') && (unlocked(s, 'contracts') || s.contracts.active)) { if (s.contracts.active) this.showContract(); else if (!getActiveProject(s)) this.showContracts(); used(); }
    else if (k === 'p' || k === 'P') {
      if (getActiveProject(s)) this.showProjectPanel();
      else if (s.support) this.showProducts();
      else if (!s.contracts.active) this.showNewProject();
      used();
    }
    else if (k === 'f' || k === 'F') { const f = getFounder(s); this.showEmpirian(f.id); used(); }
    else if (k === 'h' || k === 'H') { this.showStory(); used(); }
    else if (k === '?' || k === 'F1') { this.showHelp(); used(); }
    else if ((k === 't' || k === 'T') && (hiringUnlocked(s) || s.empirians.length > 1)) { this.showTeam(); used(); }
  }

  // ------------------------------------------------------------------- HUD
  /** 0.45.0 (D4): the last notices (toasts). */
  readonly tray = new NoticeTray();
  private hypeSeen = new Map<string, { day: number; hype: number; prev: number }>();
  private hudRefs: { dot?: HTMLElement[]; bellN?: HTMLElement; dayMini?: HTMLElement; day?: HTMLElement; money?: HTMLElement; fans?: HTMLElement; fansPill?: HTMLElement; bar?: HTMLElement; bugs?: HTMLElement; days?: HTMLElement; phase?: HTMLElement } = {};
  /** UX (D-169): the goal last announced (a new goal is said once, as a notice). */
  private goalSeen: string | null = null;

  renderHud(force = false): void {
    syncConsoleNames(this.state);
    this.maybeRotateTip();
    const s = this.state;
    const p = getActiveProject(s);
    // Structure is rebuilt only when it changes; values are patched in place so
    // buttons are never replaced under the player's finger.
    const key = JSON.stringify([this.game.clock.speed, p?.id, p?.phase, s.setupComplete, !!this.modal, s.projects.length, released(s), s.contracts.active?.id, s.support?.projectId ?? null, unlocked(s, 'products'), unlocked(s, 'newspaper'), s.contracts.offers.length, s.empirians.length, hiringUnlocked(s), s.secondProjectId ?? null, getSecondProject(s)?.phase ?? null, canStartSide(s), s.research?.techId ?? null, this.titleMode, s.activity ? `${s.activity.id}:${s.activity.expiresDay - s.day}` : null]);
    if (force || key !== this.lastHudKey) {
      this.lastHudKey = key;
      this.buildHud();
    }
    const r = this.hudRefs;
    if (r.day) r.day.textContent = t('common.day', { day: s.day });
    if (r.dayMini) r.dayMini.textContent = t('hud.day_mini', { day: s.day });
    if (r.money) {
      r.money.textContent = fmtMoney(s.company.money);
      r.money.classList.toggle('neg', s.company.money < 0);
    }
    // D-238: the fans (while a «+N» counts up, the animation writes the number).
    if (r.fans && !this.fansAnim) {
      this.fansShown = Math.round(communityOf(s).members);
      r.fans.textContent = fmtCompact(this.fansShown);
      r.fansPill?.setAttribute('title', t('fans.hud', { n: this.fansShown }));
    }
    this.updateDot();
    this.announceGoal();
    if (s.support && !p && r.bar) r.bar.style.width = `${Math.round(Math.min(1, s.support.done / s.support.work) * 100)}%`;
    const ct = s.contracts.active;
    if (ct && !p) {
      if (r.bar) r.bar.style.width = `${Math.round(Math.min(1, ct.done / ct.work) * 100)}%`;
      if (r.days) r.days.textContent = t('common.days_short', { n: ct.dueDay - s.day });
    }
    if (p) {
      const prog = productionProgress(p);
      // Block 1.1: small moments of creation while the game takes shape (no windows).
      if (p.phase === 'production' || p.phase === 'concept') {
        const mark = prog >= 0.75 ? 75 : prog >= 0.5 ? 50 : prog >= 0.25 ? 25 : 0;
        const prev = this.milestones.get(p.id) ?? (prog >= 0.25 ? mark : 0); // a loaded game doesn't replay old moments
        if (!this.milestones.has(p.id)) this.milestones.set(p.id, prev);
        if (mark > prev) {
          this.milestones.set(p.id, mark);
          const first = s.projects.filter((q) => q.phase === 'released').length === 0;
          if (first || mark === 50) this.toast(t(`ms.${mark}`, { project: projectName(p) }), mark === 25 ? 'idea' : mark === 50 ? 'star' : 'rocket', { topic: `progress:${p.id}` });
        }
      }
      if (r.bar) r.bar.style.width = `${Math.round((p.phase === 'polish' ? 1 : prog) * 100)}%`;
      if (r.bugs) r.bugs.textContent = String(p.bugs.known);
      if (r.days) r.days.textContent = p.openEndedSince !== undefined ? t('hud.no_date') : t('common.days_short', { n: p.deadlineDay - s.day });
    }
    this.updateSales();
  }

  // ------------------------------------------------------------ games on sale (D-224)
  private salesCard: HTMLElement | null = null;
  private salesKey = '';

  /**
   * D-224: the games on sale and the money each one brings in, always on the game screen (the owner's
   * request). Best week first, the first three with a trend arrow. On a big screen the card is ONE control
   * (it opens the games list); on a phone it is a line of text above the bottom buttons, not a control (the bars
   * keep their six controls, UX goals D-212). Out of the way of every window and of Decorate.
   */
  private updateSales(): void {
    const s = this.state;
    const card = this.salesCard;
    if (!card) return;
    const list = s.setupComplete && !this.titleMode ? sellingNow(s) : [];
    card.hidden = !list.length || !!this.modal || this.hud.classList.contains('decorating');
    if (card.hidden) return;
    const compact = matchMedia(SALES_COMPACT).matches;
    const key = JSON.stringify([compact, getLocale(), list.map((g) => [g.projectId, g.week, g.prev, Math.round(g.total)])]);
    if (key === this.salesKey) return;
    this.salesKey = key;
    clear(card);
    const total = salesWeekTotal(list);
    const name = (id: string) => projectName(getProject(s, id)!);
    card.classList.toggle('ticker', compact);
    // A phone: the line sits in the bottom bar, above the game's buttons (the top is for the notices).
    const host = compact ? this.hud.querySelector('.hud-bottom') ?? this.hud : this.hud;
    if (card.parentElement !== host) { if (compact) host.prepend(card); else host.append(card); }
    if (compact) {
      // A phone: a small pill above the bottom buttons (not a control: the bars keep their six, D-212), as visual
      // as the big card (G2, D-233) — the best sellers as their name, the shape of their sales and an arrow, then
      // how many more and the week's total. Upright there is room for one game; sideways, for two.
      const top = list[0]!;
      const shown = list.slice(0, matchMedia('(orientation: portrait)').matches ? 1 : 2);
      card.removeAttribute('role');
      card.setAttribute('aria-label', `${t('sales.ticker', { name: name(top.projectId), amount: top.week })}${list.length > 1 ? ` ${t('sales.ticker_more', { n: list.length - 1, amount: total })}` : ''}`);
      card.append(h('span.tk-pill', { 'aria-hidden': 'true' }, icon('coin', 16),
        ...shown.map((g) => {
          const r = getProject(s, g.projectId)!.result!;
          const tr = salesTrend(r);
          return h(`span.tk-game.t-${tr}`, { dataset: { sale: g.projectId, trend: tr } }, h('span.name', null, name(g.projectId)), sparkSvg(salesSeries(r), tr, 40, 16), h('i.tk-arrow', null, TREND_ARROW[tr]));
        }),
        list.length > shown.length ? h('span.tk-more', null, t('sales.tk_more', { n: list.length - shown.length })) : null,
        h('b.tk-sum', null, t('sales.per_week', { amount: total }))));
      return;
    }
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', t('sales.card_aria', { n: list.length, amount: total }));
    card.append(
      h('div.sales-head', null, icon('coin', 16), h('span.t', null, t('sales.title', { n: list.length })), h('b.sum', null, t('sales.per_week', { amount: total }))),
      // G2 (D-233): each game is its name, the shape of its sales and where they are heading — no figures (the head keeps the week's total).
      h('div.sales-list', null, ...list.slice(0, 3).map((g) => {
        const r = getProject(s, g.projectId)!.result!;
        const tr = salesTrend(r);
        return h('div.sales-row', { dataset: { sale: g.projectId, trend: tr } },
          h('span.name', null, name(g.projectId)),
          h('span.mini-spark', null, sparkSvg(salesSeries(r), tr, 60, 22)),
          h(`span.trend-badge.t-${tr}`, null, h('i', { 'aria-hidden': 'true' }, TREND_ARROW[tr]), t(`sales.trend.${tr}`)));
      })));
    if (list.length > 3) card.append(h('div.sales-more', null, t('sales.more', { n: list.length - 3 })));
  }

  /**
   * G2 (D-233): the sales board — the games on sale as pictures, not figures. Each one is a card with the shape
   * of its weekly sales (a line that rises, holds or falls), a word for where it is heading and a bar for its
   * weight in this week's money. The best one wears a crown and the ones losing players say so. One number only
   * (the week's total); every figure stays one tap away (a game's results, or «Your games»).
   */
  showSales(): void {
    const s = this.state;
    const list = sellingNow(s);
    const total = salesWeekTotal(list);
    const rows = list.map((g) => { const p = getProject(s, g.projectId)!; return { g, p, r: p.result!, tr: salesTrend(p.result!) }; });
    const best = rows.find((x) => x.g.week > 0);
    const losing = rows.filter((x) => x.tr === 'down' || x.tr === 'fading');
    const rising = rows.filter((x) => x.tr === 'up');
    const word = (tr: SalesTrend) => h(`span.trend-badge.t-${tr}`, null, h('i', { 'aria-hidden': 'true' }, TREND_ARROW[tr]), t(`sales.trend.${tr}`));
    const card = h('div.card.wide.sales-board', { id: 'sales-board' }, this.closeBtn(), this.hubHead('games', 'products'),
      h('h2', null, t('sales.board.title')),
      h('p.sub', null, list.length ? t('sales.board.sub') : t('sales.board.none')),
      list.length ? h('div.sales-week', { id: 'sales-week' }, icon('coin', 20), h('span', null, t('sales.board.week')), h('b', null, fmtMoney(total))) : null,
      // At a glance: who leads, who rises, who is fading.
      list.length > 1 ? h('div.sales-glance', { id: 'sales-glance' },
        best ? h('span.glance.best', { dataset: { glance: 'best' } }, icon('star', 16), t('sales.glance.best', { name: projectName(best.p) })) : null,
        rising.length ? h('span.glance.up', { dataset: { glance: 'up' } }, h('i', { 'aria-hidden': 'true' }, '↗'), t('sales.glance.up', { n: rising.length })) : null,
        losing.length ? h('span.glance.down', { dataset: { glance: 'down' } }, h('i', { 'aria-hidden': 'true' }, '↘'), t('sales.glance.down', { names: losing.map((x) => projectName(x.p)).join(', ') })) : null) : null,
      h('div.sales-cards', null, ...rows.map(({ g, p, r, tr }) => {
        const share = total > 0 ? g.week / total : 0;
        return h('button.sale-card', { dataset: { sale: p.id, trend: tr }, 'aria-label': `${projectName(p)}: ${t(`sales.trend.${tr}`)}`, onclick: () => this.showResults(p.id) },
          h('div.sale-top', null, this.cover(p, 40), h('div.sale-name', null, h('b', null, projectName(p), best?.p.id === p.id && list.length > 1 ? h('span.crown', { title: t('sales.glance.best', { name: projectName(p) }) }, icon('trophy', 16)) : null), word(tr))),
          h('div.sale-chart', null, sparkSvg(salesSeries(r), tr, 240, 56, t('sales.chart_aria', { name: projectName(p), trend: t(`sales.trend.${tr}`) }))),
          h('div.sale-weight', { title: t('sales.weight', { pct: share }) }, h('span.lbl', null, t('sales.weight_label')), h('span.bar', null, h('i', { style: { width: `${Math.max(4, Math.round(share * 100))}%` } }))));
      })),
      h('div.actions', null, h('button.big-btn.ghost', { id: 'sales-all-games', onclick: () => this.showProducts() }, icon('box', 18), t('sales.board.all_games'))),
    );
    this.openModal('sales', card);
  }

  /**
   * UX (D-169): the goal left the top bar. It lives in the launcher and at the top of the Studio, and
   * a new one is said once, as a notice that leads to it (never while the guide is still teaching).
   */
  private announceGoal(): void {
    const s = this.state;
    if (!s.setupComplete || this.titleMode) return;
    const g = nextGoal(s);
    const id = g ? g.id : '';
    if (this.goalSeen === null) { this.goalSeen = id; return; }
    if (id === this.goalSeen) return;
    this.goalSeen = id;
    if (g && !s.tutorial.active) this.toast(t('goal.new', { goal: tr(g.text) }), 'star', { level: 'info', go: 'goal' });
  }

  /** UX (D-169): the only badge in the bar — a dot when something important waits (a notice, applicants with a free desk). */
  private waiting(): boolean {
    const s = this.state;
    return this.tray.unread('important') > 0 || (s.hiring.candidates.length > 0 && employees(s).length < maxEmployees(s) && freeWorkstations(s).length > 0);
  }
  private updateDot(): void {
    const on = this.waiting();
    for (const b of this.hudRefs.dot ?? []) {
      const has = !!b.querySelector('.dot');
      if (on && !has) b.append(h('span.dot', { 'aria-hidden': 'true' }));
      else if (!on && has) b.querySelector('.dot')?.remove();
      b.setAttribute('aria-label', `${b.dataset.label ?? ''}${on ? ` · ${t('hud.something_waits')}` : ''}`);
    }
    const n = this.hudRefs.bellN;
    if (n) { const u = this.tray.unread(); n.textContent = u ? String(Math.min(u, 99)) : ''; n.hidden = !u; }
  }

  /** D-220: true while the bar of sections lacks the height for all its buttons (see buildHud). */
  private railTight = false;
  private railFitTimer = 0;

  /** Measures the bar of sections once it is on screen; if its buttons spill out, rebuild it compact. */
  private checkRailFit(): void {
    const rail = this.hud.querySelector<HTMLElement>('nav.rail');
    if (!rail || this.railTight || !matchMedia('(orientation: landscape)').matches) return;
    if (rail.scrollHeight <= rail.clientHeight + 1) return;
    this.railTight = true;
    document.documentElement.classList.add('rail-tight');
    this.renderHud(true);
  }

  /** After a turn or a resize, measure again from the full bar (there may be room now). */
  private refitRail(): void {
    clearTimeout(this.railFitTimer);
    this.railFitTimer = window.setTimeout(() => {
      if (!this.railTight) { this.checkRailFit(); return; }
      this.railTight = false;
      document.documentElement.classList.remove('rail-tight');
      this.renderHud(true);
    }, 160);
  }

  private buildHud(): void {
    const s = this.state;
    const p = getActiveProject(s);
    this.hudRefs = {};
    clear(this.hud);
    if (!s.setupComplete || this.titleMode) {
      this.hud.append(h('div.title-screen', null, h('h1', null, 'EMPIRES'), h('p', null, t('app.tagline'))));
      return;
    }
    const speed = this.game.clock.speed;
    const r = this.hudRefs;
    r.day = h('span.day');
    r.money = h('span.money');
    // D-212: one navigation, the same on every screen — the bar of sections (left in landscape, bottom in portrait).
    const open = this.currentSection();
    const railBtn = (id: string, sec: SectionId | 'decor', ic: IconName, label: string, onclick: () => void, key?: string) =>
      h(`button.rail-btn${open === sec ? '.on' : ''}`, { id, title: key ? t('kbd.tip', { label, key }) : label, 'aria-label': label, 'aria-pressed': String(open === sec), dataset: { sec, label }, onclick },
        h('span.rail-ic', null, icon(ic, 24)), h('span.rail-label', null, label));
    const main = SECTIONS.filter((sec) => sec !== 'menu' && this.sectionAvailable(sec)).map((sec) =>
      railBtn(SECTION_BTN[sec], sec, SECTION_ICON[sec], t(sec === 'research' ? 'sec.rail.research' : `sec.${sec}`), () => this.toggleSection(sec)));
    const studioBtn = main[0]!;
    r.dot = [studioBtn];
    const g = nextGoal(s);
    r.bellN = h('span.n', { hidden: true });
    const decorBtn = railBtn('hud-decor', 'decor', 'decor', t('decor.button'), () => { if (this.decor.active) { this.decor.close(); return; } this.closeModal(); this.decor.open(); }, 'D');
    // D-220: when the bar of sections does not fit (a phone on its side whose browser keeps a strip at
    // the top), «Menu» goes up beside the notices and «Decorate» joins the sections: no button off screen.
    const tight = this.railTight;
    const menuOn = open === 'menu';
    const menuBtn = tight
      ? h(`button.pill.menu-pill${menuOn ? '.on' : ''}`, { id: 'hud-menu', title: t('kbd.tip', { label: t('sec.menu'), key: 'M' }), 'aria-label': t('sec.menu'), 'aria-pressed': String(menuOn), dataset: { sec: 'menu', label: t('sec.menu') }, onclick: () => this.toggleSection('menu') }, icon('menu', 20))
      : railBtn('hud-menu', 'menu', 'menu', t('sec.menu'), () => this.toggleSection('menu'), 'M');
    this.hud.append(
      h('nav.rail', { 'aria-label': t('hub.nav') },
        h('div.rail-main', null, ...main, tight ? decorBtn : null),
        tight ? null : h('div.rail-end', null, decorBtn, menuBtn)),
      h('div.hud-top', null,
        // Money and day: one pill (tap: the books).
        // D-238: the studio's fans are a segment of the same pill, always in sight (a tap on the heart: the fans; anywhere
        // else: the books), like the activity line in the game's pill — one control in the bar, not one more.
        h('button.pill.status-pill', { id: 'hud-money', title: t('fin.button'), 'aria-label': `${t('fin.button')} · ${t('fans.hud', { n: Math.round(communityOf(s).members) })}`,
          onclick: (e: MouseEvent) => ((e.target as Element | null)?.closest?.('#hud-fans') ? this.showFans() : this.showFinance()) },
          icon('coin'), h('span.status-text', null, r.money, (r.dayMini = h('span.day-mini')), r.day),
          (r.fansPill = h('span.fans-seg', { id: 'hud-fans', title: t('fans.hud', { n: Math.round(communityOf(s).members) }) },
            icon('heart', 18), (r.fans = h('span.fans-n', null, fmtCompact(this.fansShown ?? Math.round(communityOf(s).members))))))),
        // The next goal, always in sight (tap: go there).
        g ? h('button.pill.goal-chip', { id: 'hud-goal', dataset: { goal: g.id }, title: tr(g.text), 'aria-label': t('hub.goal', { goal: tr(g.text) }), onclick: () => this.goToGoal(g) }, icon('star', 16), h('span.t', null, tr(g.text))) : null,
        h('div.hud-right', null,
          tight ? menuBtn : null,
          h('button.pill.bell-btn', { id: 'hud-notices', title: t('notices.title'), 'aria-label': t('notices.title'), onclick: () => (this.modalKind === 'notices' ? this.closeModal(true) : this.showNotices()) }, icon('bell', 20), r.bellN),
          // Time: pause / play and the speed (a small menu); keys Space and 1–4 as always.
          h('div.pill.speeds.time-ctl', null,
            h(`button.speed-toggle${speed === 0 ? '.paused' : ''}`, { id: 'hud-playpause', 'aria-label': speed === 0 ? t('hud.resume') : t('hud.pause'), title: t('kbd.tip', { label: speed === 0 ? t('hud.resume') : t('hud.pause'), key: t('kbd.space') }), onclick: () => this.playerSpeed(speed === 0 ? (this.lastPlaySpeed || 1) : 0) }, icon(speed === 0 ? 'play' : 'pause', 18)),
            h('button.speed-menu', { id: 'hud-speed-menu', 'aria-label': `${t('hud.speed_menu')}: ${speed === 0 ? this.lastPlaySpeed || 1 : speed}x`, title: t('hud.speed_menu'), 'aria-haspopup': 'true', onclick: (ev: Event) => this.toggleSpeedMenu(ev.currentTarget as HTMLElement) }, `${speed === 0 ? this.lastPlaySpeed || 1 : speed}x`, h('span.caret', { 'aria-hidden': 'true' }, '▾'))),
        ),
      ),
    );
    this.updateDot();
    if (r.fansPill) this.applyFansFx(r.fansPill); // D-238: a «+N» still floating survives the rebuild
    if (!tight) requestAnimationFrame(() => this.checkRailFit());
    const bottom = h('div.hud-bottom');
    const p2 = getSecondProject(s);
    const p2Live = p2 && p2.phase !== 'released' ? p2 : null;
    if (p) {
      r.bar = h('i');
      r.bugs = h('span');
      r.days = h('span');
      // UX (D-175): the second team is a line inside the project's pill (one control, not two); its game,
      // its job or «free» — the project panel then switches to it, or gives it a game.
      const side = sideActivity(s);
      const what = side === 'contract' ? t('contract.pill', { client: s.contracts.active!.clientId }) : side === 'support' ? t(`support.pill.${s.support!.kind}`, { project: projectName(getProject(s, s.support!.projectId)!) }) : '';
      const second = p2Live
        ? h('span.pill-second', { id: 'hud-second' }, icon('team', 14), h('span.t', null, `${t('hud.second_game')} · ${projectName(p2Live)}`), h('span.bar.mini', null, h('i', { style: { width: `${Math.round(Math.min(1, productionProgress(p2Live)) * 100)}%` } })))
        : what ? h('span.pill-second', { id: 'hud-side' }, icon('team', 14), h('span.t', null, `${t('teams.side')}: ${what}`))
        : !side && canStartSide(s) ? h('span.pill-second.free', { id: 'hud-second-new' }, icon('team', 14), h('span.t', null, t('hud.second_free')))
        : null;
      // G6 (D-236): an activity the team started is a line in the game's own pill (no new control): a tap on the
      // line joins it; the rest of the pill opens the game's panel as always, which offers it too.
      const act = s.activity && s.activity.projectId === p.id ? s.activity : null;
      const actLine = act ? h(`span.pill-second.pill-act.k-${act.kind}`, { id: 'hud-activity' }, icon(ACT_ICON[act.kind], 14), h('span.t', null, t('act.pill', { title: t(`act.${act.kind}.title`) }))) : null;
      bottom.append(
        h(`button.pill.project-pill${second || actLine ? '.with-second' : ''}${actLine ? '.has-activity' : ''}`, { id: 'hud-project', onclick: (e: MouseEvent) => (act && (e.target as Element | null)?.closest?.('#hud-activity') ? this.showActivity() : this.showProjectPanel()), 'aria-label': `${t('hud.open_project')}: ${projectName(p)}${act ? ` · ${t('act.pill', { title: t(`act.${act.kind}.title`) })}` : second ? ` · ${second.textContent}` : ''}` },
          h('div', null, h('div.name', null, projectName(p)), h('div.phase', null, phaseLabel(p.phase))),
          h(`div.bar${p.phase === 'polish' ? '.polish' : ''}`, null, r.bar),
          h('span.stat', { title: t('hud.known_bugs') }, icon('bug', 18), r.bugs),
          h('span.stat', { title: t('hud.days_to_launch') }, icon('clock', 18), r.days),
          actLine ?? second,
        ),
      );
      // D-138: ready, or waiting with no date — publishing is always one clear button away.
      if (p.phase === 'polish' || p.openEndedSince !== undefined) bottom.append(h(`button.big-btn.coral${p.phase === 'polish' ? '.pulse' : ''}`, { id: 'hud-release', onclick: () => this.confirmRelease() }, t('hud.release')));
    } else if (s.contracts.active) {
      const ct = s.contracts.active;
      r.bar = h('i');
      r.days = h('span');
      bottom.append(
        h('button.pill.project-pill.contract', { id: 'hud-contract', onclick: () => this.showContract() },
          h('div', null, h('div.name', null, t('contract.pill', { client: ct.clientId })), h('div.phase', null, t(`ckind.${ct.kind}`))),
          h('div.bar.contract', null, r.bar),
          h('span.stat', null, icon('clock', 18), r.days),
        ),
      );
    } else if (s.support) {
      const job = s.support;
      const jp = getProject(s, job.projectId);
      r.bar = h('i');
      bottom.append(
        h('button.pill.project-pill.contract.support', { id: 'hud-support', onclick: () => this.showProducts() },
          h('div', null, h('div.name', null, t(`support.pill.${job.kind}`, { project: jp ? projectName(jp) : '' })), h('div.phase', null, t('support.phase'))),
          h('div.bar.contract', null, r.bar),
        ),
      );
    } else if (!this.modal) { // D-230: research is the lab's — it never takes the bottom bar
      bottom.append(...[
        h('button.big-btn.mint', { id: 'hud-new-project', onclick: () => this.showNewProject() }, s.projects.length ? t('hud.new_project') : t('hud.first_project')),
        unlocked(s, 'contracts') ? h(`button.big-btn.ghost.badge-host${isFresh(s, 'contracts') ? '.fresh' : ''}`, { id: 'hud-contracts', onclick: () => this.showContracts() }, t('work.contracts'), s.contracts.offers.length ? h('span.count', null, ` (${s.contracts.offers.length})`) : null) : null,
      ].filter((x): x is HTMLButtonElement => !!x));
    }
    // 0.30.0 (D-090): the second team's own game, whatever the main team is doing (with a main game: inside its pill, D-175).
    if (p2 && p2Live && !p) {
      bottom.append(h('button.pill.project-pill.second-pill', { id: 'hud-second', onclick: () => this.showProjectPanel(p2.id), 'aria-label': `${t('hud.open_project')}: ${projectName(p2)}` },
        h('div', null, h('div.name', null, `${t('hud.second_game')} · ${projectName(p2)}`), h('div.phase', null, phaseLabel(p2.phase))),
        h('div.bar', null, h('i', { style: { width: `${Math.round(Math.min(1, productionProgress(p2)) * 100)}%` } }))));
    }
    // Ready to publish is always one clear button away, whichever team made it.
    if (p2Live && p2Live.phase === 'polish') bottom.append(h('button.big-btn.coral.small', { id: 'hud-release-second', onclick: () => this.confirmRelease(p2Live.id) }, t('hud.release')));
    this.hud.append(bottom);
    // D-224: the games on sale (filled by updateSales, which renderHud calls after every rebuild).
    // A tap anywhere on it opens the games list (each game's results are one tap away there).
    this.salesCard = h('div.sales-card', { id: 'hud-sales', hidden: true, onclick: () => { if (!this.salesCard?.classList.contains('ticker')) this.showSales(); }, onkeydown: (ev: KeyboardEvent) => { if ((ev.key === 'Enter' || ev.key === ' ') && !this.salesCard?.classList.contains('ticker')) { ev.preventDefault(); this.showSales(); } } });
    this.salesKey = '';
    this.hud.append(this.salesCard);
    // The guide's highlight follows the rebuilt buttons now, not one frame later (no flicker).
    this.tutorial?.reglow();
  }

  // ------------------------------------------------------------ sections (D-212)
  /** Applicants waiting while the studio still has room (shown as a number on Team). */
  private applicantsWaiting(): number {
    const s = this.state;
    return s.hiring.candidates.length && employees(s).length < maxEmployees(s) ? s.hiring.candidates.length : 0;
  }

  /** A tab whose feature was unlocked in the last days carries the small «new» mark. */
  private tabFresh(id: string): boolean {
    const u = ({ team: 'team', research: 'research', products: 'products', daily: 'newspaper', contracts: 'contracts' } as Record<string, UnlockId>)[id];
    return !!u && isFresh(this.state, u);
  }

  /** The tabs of a section that make sense now (nothing still locked, nothing empty). */
  sectionTabs(sec: SectionId): SecTab[] {
    const s = this.state;
    const tab = (id: string, ic: IconName, label: string, open: () => void, n?: number): SecTab => ({ id, ic, label: t(label), open, ...(n ? { n } : {}) });
    const list: (SecTab | null)[] = sec === 'studio' ? [
      tab('overview', 'home', 'sec.tab.overview', () => this.showOverview()),
      hiringUnlocked(s) || s.empirians.length > 1 ? tab('team', 'team', 'hub.tab.team', () => this.showTeam(), this.applicantsWaiting()) : null,
      s.office.pets?.length ? tab('pets', 'heart', 'hub.tab.pets', () => this.showPets()) : null,
    ] : sec === 'games' ? [
      tab('now', 'rocket', 'sec.tab.now', () => this.showNow()),
      unlocked(s, 'products') ? tab('products', 'box', 'hub.tab.products', () => this.showProducts()) : null,
      unlocked(s, 'contracts') ? tab('contracts', 'coin', 'sec.tab.contracts', () => this.showContracts(), s.contracts.offers.length) : null,
      tab('story', 'book', 'hub.tab.story', () => this.showStory()),
    ] : sec === 'research' ? [
      unlocked(s, 'research') ? tab('research', 'flask', 'hub.tab.research', () => this.showResearch()) : null,
    ] : sec === 'industry' ? [
      hardwareTabOpen(s) ? tab('hardware', 'code', 'hub.tab.hardware', () => this.showHardware()) : null,
      platformsOpen(s) ? tab('industry', 'rocket', 'hub.tab.industry', () => this.showIndustry()) : null,
    ] : sec === 'market' ? [
      tab('finance', 'coin', 'hub.tab.finance', () => this.showFinance()),
      unlocked(s, 'newspaper') ? tab('daily', 'news', 'hub.tab.daily', () => this.showDaily()) : null,
      unlocked(s, 'newspaper') && Object.keys(s.world.rivals ?? {}).length ? tab('rivals', 'trophy', 'hub.tab.rivals', () => this.showRivals()) : null,
    ] : [
      tab('game', 'box', 'menu.tab.game', () => this.showMenu('game')),
      tab('settings', 'grid', 'menu.tab.settings', () => this.showMenu('settings')),
      tab('achievements', 'trophy', 'title.achievements', () => this.showAchievements()),
      tab('help', 'idea', 'menu.help', () => this.showHelp()),
      tab('about', 'heart', 'menu.tab.about', () => this.showMenu('about')),
    ];
    return list.filter((x): x is SecTab => !!x);
  }

  private sectionAvailable(sec: SectionId): boolean {
    return this.sectionTabs(sec).length > 0;
  }

  /** The section whose panel is open (or Decorate), for the bar. */
  currentSection(): SectionId | 'decor' | null {
    if (this.decor?.active) return 'decor';
    return this.modal ? PANEL_TAB[this.modalKind]?.[0] ?? null : null;
  }

  /** The section's tab the player used last, else its first. */
  openSection(sec: SectionId): void {
    const tabs = this.sectionTabs(sec);
    (tabs.find((x) => x.id === this.secTab[sec]) ?? tabs[0])?.open();
  }

  /** Tapping the open section again closes it. */
  private toggleSection(sec: SectionId): void {
    // D-214: Decorate is one more section — another one closes it (what was placed is kept, nothing half-bought).
    if (this.decor.active) this.decor.close();
    if (this.currentSection() === sec) this.closeModal(true);
    else this.openSection(sec);
  }

  /** Kept for the guide and old entry points: the Studio opens on its Summary (or the tab used last). */
  showStudio(): void { this.openSection('studio'); }
  showGames(): void { this.openSection('games'); }

  /** Games › In progress: the game being made, the job under way, or what to do next. */
  showNow(): void {
    const s = this.state;
    if (getActiveProject(s)) this.showProjectPanel();
    else if (s.contracts.active) this.showContract();
    else this.showWorkChooser();
  }

  /**
   * D-212: the head of a section panel — the section (its colour and icon) and its tabs. `kind` is the panel;
   * a panel reached from a tab (an Empirian's card from Team) shows that tab as the current one.
   */
  private sectionHead(kind: string, current?: string): HTMLElement {
    const [sec, tabOf] = PANEL_TAB[kind] ?? ['studio', ''];
    const cur = current ?? (kind === 'menu' ? this.menuTab : tabOf);
    const tabs = this.sectionTabs(sec);
    if (tabs.some((x) => x.id === cur)) this.secTab[sec] = cur;
    const solo = PANEL_SOLO[kind];
    // The current tab is always in sight, also when the row of tabs is narrower than the tabs and slides.
    requestAnimationFrame(() => {
      const row = document.querySelector<HTMLElement>('.card.sheet > .sec-head .sec-tabs');
      const on = row?.querySelector<HTMLElement>('.sec-tab.on');
      if (!row || !on || row.scrollWidth <= row.clientWidth + 1) return;
      const l = on.offsetLeft - row.offsetLeft, r = l + on.offsetWidth;
      if (l < row.scrollLeft) row.scrollLeft = Math.max(0, l - 8);
      else if (r > row.scrollLeft + row.clientWidth * 0.92) row.scrollLeft = r - row.clientWidth * 0.92 + 8;
    });
    return h('div.sec-head', { dataset: { sec } },
      h('div.sec-title', null, h('span.sec-ic', { 'aria-hidden': 'true' }, icon(solo ? solo[0] : SECTION_ICON[sec], 20)), h('span.sec-name', null, solo ? t(solo[1]) : t(`sec.${sec}`)),
        // On a phone held sideways the status bar gives way to the panel: the money stays in sight here.
        h(`span.sec-money${this.state.company.money < 0 ? '.neg' : ''}`, { 'aria-hidden': 'true' }, icon('coin', 16), fmtMoney(this.state.company.money))),
      !solo && tabs.length > 1 ? h('div.sec-tabs', { role: 'tablist', 'aria-label': t(`sec.${sec}`) }, ...tabs.map((tb) =>
        h(`button.sec-tab${tb.id === cur ? '.on' : ''}${this.tabFresh(tb.id) ? '.fresh' : ''}`, { role: 'tab', 'aria-selected': String(tb.id === cur), dataset: { secTab: tb.id, hubTab: tb.id }, onclick: () => tb.open() },
          icon(tb.ic, 18), h('span', null, tb.label), tb.n ? h('span.n', null, String(tb.n)) : null))) : null);
  }
  /** Panels in the extra modules (pets, hardware) still ask for «the head of a destination». */
  private hubHead(_group: string, current: string): HTMLElement {
    return this.sectionHead(current);
  }

  /**
   * UX (D-176): someone wants to work here and there is a desk for them — the first candidate, with
   * the hire button, right in the Summary (hiring in two taps). The rest, and the comparison, stay in Team.
   */
  private hubHireRow(): HTMLElement | null {
    const s = this.state;
    const c = s.hiring.candidates[0];
    if (!c || !this.applicantsWaiting() || !freeWorkstations(s).length) return null;
    const poor = s.company.money < c.salary;
    return h('div.hub-hire', { id: 'hub-hire-row', dataset: { candidate: c.id } },
      this.portraitOf(c.appearance, 'happy'),
      h('div.who', null, h('div.t', null, c.name), h('div.d', null, `${t(`trait.${c.trait}`)} · ${t('team.salary_week', { salary: c.salary })}`)),
      h('button.big-btn.mint.small', { id: 'hub-hire', dataset: { hire: c.id }, disabled: poor, title: poor ? t('error.not_enough_money') : '', 'aria-label': `${t('team.hire')}: ${c.name}`, onclick: () => {
        const r = this.game.dispatch({ type: 'hire', candidateId: c.id });
        if (!r.ok) return this.toast(r.error === 'team_full' ? this.teamFullText(this.game.state) : t(`error.${r.error}`), 'alert');
        this.showOverview();
      } }, t('team.hire')));
  }

  /**
   * D-212: Studio › Summary — the day at a glance: the next goal and tasks (each one takes you there), someone
   * waiting for a desk, the move offer and the notices. It replaces the «More» launcher (D-169).
   */
  showOverview(): void {
    const s = this.state;
    const g = nextGoal(s);
    const unread = this.tray.unread();
    const go = () => h('span.go', { 'aria-hidden': 'true' }, '›');
    const team = employees(s).length;
    const card = h('div.card.overview-card', { id: 'hub' }, this.closeBtn(),
      h('h2', null, s.company.name),
      h('div.ov-facts', null,
        h('span.ov-fact', null, icon('team', 18), t('sec.ov.team', { n: team + 1 })),
        h('span.ov-fact', null, icon('box', 18), ((n) => t(n === 0 ? 'sec.ov.games_none' : n === 1 ? 'sec.ov.games_one' : 'sec.ov.games', { n }))(released(s))),
        h('span.ov-fact', null, icon('home', 18), t(`office.${s.office.size ?? 'room'}`))),
      s.office.moveOffer ? h('button.goal-line.move-line', { id: 'hub-move', onclick: () => this.showExpand() }, icon('home', 16), h('span', null, t('move.chip')), go()) : null,
      this.taskList(g),
      this.hubHireRow(),
      h('button.goal-line', { id: 'hub-notices', onclick: () => this.showNotices() }, icon('bell', 16), h('span', null, unread ? t('hub.notices_n', { n: unread }) : t('notices.button')), go()),
    );
    this.openModal('overview', card);
  }

  /** Per-frame: speech bubble position + diagnostics. */
  private camBtn!: HTMLButtonElement;
  private camKey = '';

  frame(fps: number): void {
    this.tutorial.frame();
    {
      const rig = this.scene.rig;
      const show = this.state.setupComplete && rig.moved && !this.modal && !this.decor.active;
      const key = show ? (rig.followId ? `f:${rig.followId}` : 'm') : '';
      if (key !== this.camKey) {
        this.camKey = key;
        this.camBtn.style.display = show ? 'inline-flex' : 'none';
        clear(this.camBtn);
        if (show) {
          const who = rig.followId ? this.state.empirians.find((x) => x.id === rig.followId)?.name : null;
          this.camBtn.append(icon('rotate', 16), h('span', null, who ? t('cam.stop_follow', { name: who }) : t('cam.overview')));
        }
      }
    }
    const s = this.state;
    const founder = s.setupComplete ? getFounder(s) : null;
    const want = founder && !this.modal && !this.decor.active && !this.tutorial.visible && !getActiveProject(s) && !s.contracts.active && !s.support && founder.activity !== 'celebrating' ? (!s.projects.length ? t('speech.first') : s.contracts.offers.length ? t('speech.idle_options') : t('speech.again')) : null;
    if (want && founder) {
      if (!this.speechEl) {
        this.speechEl = h('div.speech', { onclick: () => (this.state.projects.length ? this.showWorkChooser() : this.showNewProject()) });
        // 0.43.0: under the top bar (a close-up camera used to put it over the buttons and block them).
        this.hud.before(this.speechEl);
      }
      this.speechEl.textContent = want;
      const pos = this.scene.empirianScreenPos(founder.id);
      if (pos) {
        this.speechEl.style.left = `${pos.x}px`;
        this.speechEl.style.top = `${pos.y - 8}px`;
        this.keepSpeechClear(this.speechEl);
      }
    } else if (this.speechEl) {
      this.speechEl.remove();
      this.speechEl = null;
    }
    if (this.diag) {
      const st = this.scene.stats();
      this.diag.textContent = `FPS ${fps.toFixed(0)}  calls ${st.calls}  tris ${(st.triangles / 1000).toFixed(1)}k\ngeo ${st.geometries}  tex ${st.textures}  tick ${s.tick}  cam ${this.scene.getCameraMode()}`;
    }
  }

  setSpeed(v: Speed): void {
    if (this.modal && v !== 0) this.closeModal();
    this.game.clock.setSpeed(v);
    // Remember the player's choice, including a manual pause: closing a menu must not unpause.
    this.resumeSpeed = v;
    if (v !== 0) this.lastPlaySpeed = v;
    this.renderHud(true);
  }
  /** A speed change made by the player (buttons, keys): also teaches the tutorial step. */
  private playerSpeed(v: Speed): void {
    this.setSpeed(v);
    this.tutorial.mark('speed');
  }
  /** Last non-zero speed chosen by the player (Space toggles between it and pause). */
  private lastPlaySpeed: Speed = 1;

  // ---------------------------------------------------------------- events
  handleEvents(events: SimEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'decision_requested':
          if (this.state.pendingDecision) setTimeout(() => this.state.pendingDecision && this.showDecision(this.state.pendingDecision), 650);
          break;
        case 'activity_started': {
          // X4 (D-242): the team calls the boss — the activity opens by itself, like a decision (the game waits while it
          // is open); if another window is open it waits for it. It stays in the game's pill until it is played.
          this.sfx('unlock');
          this.renderHud(true);
          setTimeout(() => this.openActivityWhenFree(), 700);
          break;
        }
        case 'activity_finished': {
          const r = this.state.lastActivity;
          if (r?.id !== e.activityId) {
            // It lapsed (its game came out first): a quiet note, nothing changed.
            const last = this.state.ledger.at(-1);
            if (last?.text.key === 'ledger.act.lapsed') this.toast(tr(last.text), 'clock');
            if (this.modalKind === 'activity') this.closeModal();
          }
          this.renderHud(true);
          break;
        }
        case 'tech_available': {
          // B5 (D-208): a tool presented at its moment — what it lets the studio do, and a way to the research.
          const tech = getTech(e.techId);
          this.sfx('tech');
          this.toast(t('tech.moment', { tech: e.techId, can: t(tech.unlocks ? `tech.unlock.${tech.unlocks}` : `tech.${e.techId}.desc`) }), 'flask', { go: 'research', topic: `tech:${e.techId}` });
          break;
        }
        case 'unlock':
          this.sfx('unlock');
          // Progression (D-062): a friendly "New!" note, one at a time, and the new button appears.
          this.unlockNote(e.unlockId);
          this.renderHud(true);
          break;
        // 0.37.0: key moments with their own sound (each has a minimum gap; world sounds stop with the pause).
        case 'project_started': this.sfx('start'); break;
        case 'award': this.sfx('award'); this.services.haptic?.('success'); break;
        case 'research_done': this.sfx('tech'); break;
        case 'console_launched': {
          // HW (D-186): the studio's console reaches the shops — the first one is an event in the office.
          this.sfx('celebrate');
          this.services.haptic?.('success');
          this.services.save();
          const c = this.state.world.consoles?.find((x) => x.id === e.consoleId);
          if (e.first && c && !this.modal) this.showConsoleParty(c.id);
          else if (c) this.toast(t('hw.celebrate.title', { name: c.name }), 'rocket', { go: 'hardware' });
          break;
        }
        case 'engine_built': this.sfx('tech'); this.toast(t('ledger.engine.version', { version: e.version, gen: e.gen }), 'code', { go: 'research' }); break;
        case 'studio_stage': this.sfx('celebrate'); this.toast(t('hw.stage', { stage: t(`stage.title.${e.stage}`) }), 'star', { go: 'hardware' }); break;
        case 'office_expanded': this.sfx('expand'); break;
        case 'move_available':
          // D-141: the next building is within reach — a note, once per stage.
          this.toast(t('move.toast.available'), 'home');
          break;
        case 'move_proposed':
          // Prerelease 1 (D-132): the studio suggests moving — a note and a chip, never a window on its own.
          this.sfx('notify');
          this.toast(t(`move.toast.${e.reason}`), 'home');
          this.renderHud(true);
          break;
        case 'label':
          // 0.37.0 (D-109): a backed indie game that shines is a small party (the news toast says which).
          if (e.what === 'hit') this.sfx('celebrate');
          break;
        case 'project_released':
          this.services.save();
          this.logModal(`released ${e.projectId}`);
          this.sfx('release');
          this.services.haptic?.('success');
          { const sc = getProject(this.state, e.projectId)?.result?.averageScore ?? 0; if (sc >= 6.5) setTimeout(() => this.sfx('celebrate'), 900); else if (sc < 5) setTimeout(() => this.sfx('flop'), 1400); }
          this.launchBanner(e.projectId);
          setTimeout(() => this.autoResults(e.projectId), 1800);
          break;
        case 'distribution': {
          // 0.38.0 (D-113): a note, not a window.
          this.sfx(e.kind === 'launched' ? 'celebrate' : 'notify');
          this.toast(t(`toast.dist.${e.kind}`), e.kind === 'dropped' ? 'sweat' : 'rocket');
          this.renderHud(true);
          break;
        }
        case 'museum': {
          // 0.38.0 (D-117): a new piece for the museum (a note; the piece itself stands in the display case).
          this.sfx('award');
          const piece = (this.state.company.museum ?? []).find((m) => m.id === e.pieceId);
          if (piece) this.toast(t('toast.museum', { name: t(`museum.${piece.kind}.name`, piece.params) }), 'trophy');
          break;
        }
        case 'commission': {
          // 0.38.0 (D-112): a note, not a window — the offer waits in «What next?».
          this.sfx('notify');
          this.toast(t(`toast.commission.${e.kind}`), e.kind === 'rights' ? 'key' : 'coin');
          this.renderHud(true);
          break;
        }
        case 'client_referral': {
          // 0.20.0: news, not a window. The better offer waits with the others.
          const o = this.state.contracts.offers.find((x) => x.id === e.offerId);
          this.sfx('notify');
          this.toast(t('ledger.contract.referral', { client: e.clientId, other: o?.clientId ?? '' }), 'heart');
          this.renderHud(true);
          break;
        }
        case 'inspiration': {
          // D-068: a quiet note (no window); the idea waits in the new-game dialog.
          const i = (this.state.company.inspirations ?? []).find((x) => x.id === e.inspirationId);
          if (i) { this.sfx('idea'); this.toast(tr(ideaText(this.state, i)), 'idea'); }
          break;
        }
        case 'bug_created': case 'bug_found': this.sfx('bug'); break;
        case 'bug_fixed': this.sfx('fixed'); break;
        case 'idea': this.sfx('idea'); break;
        case 'support_done': {
          this.sfx('confirm');
          const sp = getProject(this.state, e.projectId);
          this.toast(t(`toast.support_done.${e.kind}`, { project: sp ? projectName(sp) : '' }), e.kind === 'patch' ? 'check' : 'rocket');
          this.services.save();
          break;
        }
        case 'sales_ended': {
          // B4 (D-207, point 21): a quiet notice (never a window); tapping it opens the game's summary, also later from the tray.
          const ep = getProject(this.state, e.projectId);
          if (ep?.result && !ep.commission) {
            const pnl = gameEconomics(this.state, ep).profit;
            this.toast(t(pnl >= 0 ? 'sum.notice_profit' : 'sum.notice_loss', { project: projectName(ep), n: Math.abs(pnl) }), 'box', { level: 'info', go: `summary:${ep.id}` });
          }
          break;
        }
        case 'product_happening': {
          // GT.6: a quiet note about a product's later life (never a window).
          const hp = getProject(this.state, e.projectId);
          const yrs = hp?.result?.anniversaries ?? 1;
          this.toast(e.kind === 'anniversary' ? t(yrs === 1 ? 'ledger.product.anniversary_one' : 'ledger.product.anniversary', { project: hp?.name ?? '', years: yrs, units: hp?.result?.totalUnits ?? 0 }) : t(`ledger.product.${e.kind}`, { project: hp?.name ?? '' }), e.kind === 'abandoned' ? 'alert' : e.kind === 'anniversary' ? 'star' : 'box');
          break;
        }
        case 'phase_changed':
          if (e.phase === 'polish') this.sfx('phase'); // 0.37.0: production is done (once per game)
          // 0.28.0 (audit): explained in the first games; afterwards the project bar shows the phase.
          if (this.state.projects.filter((p) => p.result).length >= 3) break;
          if (e.phase === 'polish') this.toast(t('toast.polish'), 'star', { topic: `progress:${e.projectId}` });
          else if (e.phase === 'production') this.toast(t('toast.production'), 'idea');
          break;
        case 'energy_low': {
          // Pulido: who, and what helps (a relaxed pace drains far less energy) — opens the project to change it.
          // X6 (D-239): people who tire within a few days share one notice (the newer one, with every name, replaces the older).
          const name = this.state.empirians.find((x) => x.id === e.empirianId)?.name ?? '';
          if (!this.tired || this.state.day - this.tired.day > 3) this.tired = { day: this.state.day, names: [] };
          if (name && !this.tired.names.includes(name)) this.tired.names.push(name);
          const names = this.tired.names;
          this.toast(names.length > 1 ? t('toast.energy_low_many', { names: listNames(names) }) : t('toast.energy_low', { name }), 'sweat', { go: getActiveProject(this.state) ? 'project' : undefined, topic: 'energy' });
          break;
        }
        case 'money_low':
          this.toast(t('toast.money_low'), 'alert');
          break;
        case 'computers_available': // M3
          this.toast(t('pc.new_models', { list: e.ids.map((id) => t(`item.${id}.name`)).join(', ') }), 'code');
          break;
        case 'topics_opened': // D-140
          this.toast(t('toast.topics_opened', { list: e.topicIds.map((id) => t(`topic.${id}.name`)).join(', ') }), 'idea', { level: 'info' });
          break;
        case 'open_ended': { // D-138
          const q = getProject(this.state, e.projectId);
          if (q) this.toast(t(q.phase === 'polish' ? 'toast.open_ended.ready' : 'toast.open_ended', { project: projectName(q), days: e.days }), 'clock');
          break;
        }
        case 'bills_warning': // M5: before a payday the money will not cover
          this.toast(t('toast.bills_warning', { day: e.day, total: e.total, short: e.short }), 'alert');
          break;
        case 'loan': // D-137
          this.sfx('coin');
          this.toast(t(`toast.loan.${e.what}`, { amount: e.amount }), 'coin');
          break;
        case 'red_numbers': // D-137: told once on entry (a window if the screen is free), reminded every month
          if (e.what === 'out') this.toast(t('toast.red.out', { days: e.days }), 'coin');
          else if (e.what === 'in' && !this.modal) this.showRed();
          else this.toast(t(e.what === 'in' ? 'toast.red.in' : 'toast.red.still', { days: e.days }), 'alert');
          break;
        case 'contract_done':
          this.sfx('coin');
          this.toast(e.lateDays > 0 ? t('toast.contract_late', { days: e.lateDays, pay: e.pay }) : t('toast.contract_done', { pay: e.pay }), 'coin');
          this.services.save();
          break;
        case 'news':
          if (e.importance === 'major') {
            const n = this.state.world.news.find((x) => x.id === e.newsId);
            if (n) this.toast(t('daily.toast', { title: t(`news.${n.kind}.title`, n.params) }), 'news');
          }
          break;
        case 'surprise': {
          // 0.27.0 (D-083): a great game nobody saw coming.
          const p = this.state.projects.find((x) => x.id === e.projectId);
          if (p) this.toast(t('ledger.surprise', { project: p.name }), 'star');
          break;
        }
        case 'lesson': {
          // Prerelease 1 (D-135): a colleague says what the studio has just learned (a note, never a window).
          const l = studioLessons(this.state).find((x) => x.id === e.lessonId);
          if (l) { const w = this.lessonWords(l); this.toast(t('lesson.toast', { name: w.name, say: w.say }), 'idea', { level: 'info' }); }
          break;
        }
        case 'achievement':
          this.sfx('celebrate');
          this.toast(e.itemId ? t('toast.achievement', { achievement: t(`ach.${e.achievementId}.name`), item: t(`item.${e.itemId}.name`) }) : t('toast.achievement_plain', { achievement: t(`ach.${e.achievementId}.name`) }), 'star');
          this.services.save();
          break;
        case 'memory': {
          const m = this.state.story.memories.find((x) => x.id === e.memoryId);
          // D-238: a fans milestone has its own notice (the generic «new memory» would only hide it).
          if (m && !['decision', 'achievement', 'founded', 'hire', 'first_hire', 'farewell', 'unlock'].includes(m.kind) && !m.fact.startsWith('fans:')) this.toast(t('toast.memory'), 'heart', { level: 'secondary' });
          break;
        }
        case 'candidates_arrived':
          // 0.28.0 (audit): only when hiring is possible right now (a free desk), or the very first time; otherwise the badge says it.
          if (freeWorkstations(this.state).length > 0 || !this.cvToastShown) { this.cvToastShown = true; this.toast(t('toast.candidates', { count: e.count }), 'team'); }
          break;
        case 'hired': {
          this.sfx('confirm');
          const who = this.state.empirians.find((x) => x.id === e.empirianId);
          if (who) this.toast(t('toast.hired', { name: who.name }), 'team');
          this.services.save();
          break;
        }
        case 'fired':
          this.toast(t('toast.fired'), 'alert');
          this.services.save();
          break;
        // M7: people management.
        case 'hr_request': {
          const who = this.state.empirians.find((x) => x.id === e.empirianId);
          if (who) this.toast(t(e.kind === 'raise' ? 'toast.hr_raise' : 'toast.hr_promo', { name: who.name }), 'team');
          break;
        }
        case 'hr_unhappy': {
          // X6 (D-239): one notice for everyone at the same level this payday — a need is discreet, urgent is not.
          const people = e.people ?? [{ empirianId: e.empirianId, why: e.why ?? 'mood' }];
          const names = people.map((x) => this.state.empirians.find((y) => y.id === x.empirianId)?.name).filter(Boolean) as string[];
          if (!names.length) break;
          const whys = new Set(people.map((x) => x.why));
          const why = whys.size > 1 ? 'mixed' : [...whys][0]!;
          const level = e.level ?? 3;
          this.toast(t(`toast.hr_${level === 3 ? 'urgent' : 'need'}.${why}`, { names: listNames(names) }), level === 3 ? 'alert' : 'team', { go: 'team', level: level === 3 ? undefined : 'secondary', topic: `hr:${level}` });
          break;
        }
        case 'hr_reminder': {
          const who = this.state.empirians.find((x) => x.id === e.empirianId);
          if (who) this.toast(t('toast.hr_reminder', { name: who.name }), 'team', { go: 'team', level: 'secondary' });
          break;
        }
        case 'salary_auto': {
          // B2 (D-205): this payday's raises in one discreet notice, with the reason.
          const names = (reason: 'living' | 'worth') => e.raises.filter((r) => r.reason === reason).map((r) => this.state.empirians.find((x) => x.id === r.empirianId)?.name).filter(Boolean) as string[];
          const parts = (['worth', 'living'] as const).map((r) => ({ r, who: names(r) })).filter((x) => x.who.length).map((x) => t(`toast.salary_auto.${x.r}`, { names: listNames(x.who) }));
          const extra = e.raises.reduce((a, r) => a + r.to - r.from, 0);
          if (parts.length) this.toast(t('toast.salary_auto', { parts: parts.join(' · '), extra }), 'coin', { level: 'secondary' });
          break;
        }
        case 'resigned': {
          const name = this.state.ledger.at(-1)?.text.params?.name;
          this.toast(t('toast.resigned', { name: String(name ?? '') }), 'alert');
          this.services.save();
          break;
        }
        case 'meeting_held':
          this.sfx('confirm');
          this.toast(t(`toast.meeting.${e.kind}`), 'team');
          break;
        case 'skill_up': {
          const who = this.state.empirians.find((x) => x.id === e.empirianId);
          if (who) this.toast(t('toast.skill_up', { name: who.name, skill: e.skill, level: e.level }), 'star');
          break;
        }
        case 'sales_week': {
          const p = getProject(this.state, e.projectId);
          if (p?.result && p.result.weeklySales.length <= 3) this.sfx('coin');
          if (p?.result && p.result.weeklySales.length <= 3) this.toast(t('toast.sales_week', { project: projectName(p), units: e.units, revenue: e.revenue }), 'coin');
          if (this.modalKind === `results:${e.projectId}`) this.showResults(e.projectId);
          break;
        }
        case 'salary_raise': {
          const who = this.state.empirians.find((x) => x.id === e.empirianId);
          if (who) this.toast(t('toast.salary_raise', { name: who.name, salary: e.salary }), 'coin');
          break;
        }
        case 'fans':
          // D-238: fans came this week — the counter counts up with a «+N»; a milestone is celebrated.
          this.fansPop(e.gained, e.total, e.milestone);
          break;
        case 'community': {
          // 0.33.0 (D-096): the community speaks (a request, a request answered or forgotten, a meetup).
          const c = this.state.company.community;
          if (e.what === 'request' && c?.request) this.toast(t(`toast.community_request.${c.request.kind}`, requestParams(this.state, c.request)), 'chat');
          else if (e.what === 'fulfilled') this.toast(t('toast.community_fulfilled'), 'heart');
          else if (e.what === 'ignored') this.toast(t('toast.community_ignored'), 'chat');
          break;
        }
        case 'year_closed':
          this.toast(t(e.tax ? 'toast.year_closed_tax' : 'toast.year_closed', { year: e.year, profit: e.profit, tax: e.tax }), 'coin');
          this.services.save();
          break;
        case 'day_started':
          if (this.state.day % 7 === 0) this.services.save();
          break;
      }
    }
    this.renderHud();
  }

  private countedUp = new Set<string>();
  private milestones = new Map<string, number>();

  /** Block 5: "Now on sale!" — the game's name over the office while the reviews come in. */
  private launchBanner(projectId: string): void {
    const p = getProject(this.state, projectId);
    if (!p) return;
    const el = h('div.launch-banner', { id: 'launch-banner' }, icon('box', 40), h('div', null, h('div.t', null, projectName(p)), h('div.d', null, t('launch.on_sale'))));
    this.root.append(el);
    setTimeout(() => el.classList.add('out'), 1500);
    setTimeout(() => el.remove(), 2100);
  }

  /**
   * B6 (D-209): a short list of tasks (the next goal first, then up to two more), each one taking the player to it.
   * Tasks with no place to go are left out of the list (except the first: it says what comes next).
   */
  private taskList(first: Goal | null): HTMLElement | null {
    if (!first) return null;
    const rest = pendingGoals(this.state).filter((x) => x.id !== first.id && !!x.action).slice(0, 2);
    const line = (g: Goal, i: number) => h('button.goal-line', { id: i === 0 ? 'hub-goal' : `hub-task-${g.id}`, dataset: { goal: g.id }, onclick: () => { this.closeModal(); this.goToGoal(g); } },
      icon(i === 0 ? 'star' : 'idea', 16), h('span', null, i === 0 ? t('hub.goal', { goal: tr(g.text) }) : tr(g.text)), h('span.go', { 'aria-hidden': 'true' }, '›'));
    return h('div.task-list', { id: 'hub-tasks' }, rest.length ? h('div.label', null, t('hub.tasks')) : null, line(first, 0), ...rest.map((g, i) => line(g, i + 1)));
  }

  /** Tapping the goal opens what it is about. */
  private goToGoal(goal?: Goal): void {
    const g = goal ?? nextGoal(this.state);
    if (!g) return;
    // D-212: from a section's panel the goal is still one tap away (the panel gives way); a dialog waits for its answer.
    if (this.modal && !isPanel(this.modalKind)) return;
    if (g.action === 'new_project') this.showNewProject();
    else if (g.action === 'project') this.showProjectPanel();
    else if (g.action === 'decor') this.decor.open();
    else if (g.action === 'contracts') this.showContracts();
    else if (g.action === 'team') this.showTeam();
    else if (g.action === 'story') this.showStory();
  }

  /** A new unlock: what it is and what it is for (UX, D-170: through the one floating notice, first in line). */
  private unlockNote(id: string): void {
    const text = t('unlock.new', { what: t(`unlock.${id}.name`) });
    if (this.state.setupComplete) this.tray.push({ text: `${text} ${t(`unlock.${id}.text`)}`, icon: 'star', level: 'info', day: this.state.day });
    this.float({ text, level: 'important', build: () => {
      const el = h('div.toast.unlock', { dataset: { unlock: id, ms: '6500' } }, icon('star', 22),
        h('div', null, h('div.t', null, text), h('div.d', null, t(`unlock.${id}.text`))));
      return el;
    } });
  }

  /** A game's cover (0.19.0): the same design as its box on the shelf. */
  private cover(p: Project, w: number): HTMLCanvasElement {
    const hgt = Math.round(w * 1.4);
    const c = h('canvas.cover', { width: w * 2, height: hgt * 2, style: { width: `${w}px`, height: `${hgt}px` }, dataset: { cover: p.id } });
    const ctx = c.getContext('2d');
    if (ctx) drawCover(ctx, productArt(p), p.name || t('project.unnamed'), w * 2, hgt * 2);
    return c;
  }

  /** 0.45.0 (D4): the last notices, newest first; tapping one goes to what it is about. */
  showNotices(): void {
    const items = this.tray.newestFirst();
    const sym: Record<NoticeLevel, string> = { important: '!', info: 'i', secondary: '·' };
    const row = (n: (typeof items)[number]) => h(`li.notice.${n.level}`, { dataset: { level: n.level, go: n.go ?? '' } },
      h(`button.notice-btn${n.read ? '' : '.unread'}`, { disabled: !n.go, 'aria-label': `${t(`notices.level.${n.level}`)}: ${n.text}`, onclick: () => { if (n.go) this.goTo(n.go); } },
        h('span.notice-sym', { 'aria-hidden': 'true' }, sym[n.level]),
        icon(n.icon as IconName, 18),
        h('span.notice-text', null, n.text, n.count > 1 ? h('span.toast-count', null, ` ×${n.count}`) : null),
        h('span.notice-day', null, t('hud.day_mini', { day: n.day })),
        n.go ? h('span.notice-go', { 'aria-hidden': 'true' }, '›') : null));
    // UX (D-170): the latest few first; the rest folded away.
    const SHOWN = 6;
    const card = h('div.card.narrow.notices', { id: 'notices' }, this.closeBtn(),
      h('h2', null, icon('bell', 22), ' ', t('notices.title')),
      h('p.sub', null, t('notices.sub', { n: items.length })),
      items.length
        ? h('ul.notice-list', null, ...items.slice(0, SHOWN).map(row))
        : h('p.hint', null, t('notices.empty')),
      items.length > SHOWN ? this.more('notices-older', t('notices.older', { n: items.length - SHOWN }), h('ul.notice-list', null, ...items.slice(SHOWN).map(row))) : null,
      h('div.actions', null, h('button.big-btn.mint', { onclick: () => this.closeModal(true) }, t('notices.close'))));
    this.tray.markAllRead();
    this.updateDot();
    this.openModal('notices', card, { cls: 'desk-side' });
  }

  /**
   * UX (D-171): «More details» — closed by default on every screen. If the player opens one, it stays
   * open the next times (a preference of this browser, never part of the saved game).
   */
  private more(id: string, label: string, ...content: (Node | string | null | undefined | false)[]): HTMLElement {
    const open = moreOpen(id);
    const d = h('details.more', { id, open }, h('summary', null, h('span', null, label)), ...content.filter((x): x is Node | string => !!x));
    d.addEventListener('toggle', () => rememberMore(id, (d as HTMLDetailsElement).open));
    return d;
  }

  /** Opens what a notice is about. */
  private goTo(go: NoticeGo): void {
    const s = this.state;
    switch (go) {
      case 'project': if (getActiveProject(s)) this.showProjectPanel(); else this.showProducts(); break;
      case 'team': this.showTeam(); break;
      case 'finance': this.showFinance(); break;
      case 'daily': this.showDaily(); break;
      case 'pets': this.showPets(); break;
      case 'fans': this.showFans(); break;
      case 'research': this.showResearch(); break;
      case 'hardware': this.showHardware(); break;
      case 'products': this.showProducts(); break;
      case 'contracts': this.showContracts(); break;
      case 'move': this.showExpand(); break;
      case 'menu': this.showMenu(); break;
      case 'goal': this.goToGoal(); break;
      default: if (go.startsWith('summary:')) this.showSalesSummary(go.slice(8)); // B4 (D-207)
    }
  }

  /** 0.45.0 (A8): the speed menu of narrow phones (1x, 2x, 4x, 8x). */
  private toggleSpeedMenu(anchor: HTMLElement): void {
    const open = document.getElementById('speed-pop');
    if (open) { open.remove(); return; }
    const r = anchor.getBoundingClientRect();
    const speed = this.game.clock.speed;
    const pop = h('div.speed-pop', { id: 'speed-pop', role: 'menu', style: { top: `${Math.round(r.bottom + 6)}px`, right: `${Math.max(6, Math.round(window.innerWidth - r.right))}px` } },
      ...([1, 2, 4, 8] as Speed[]).map((v) => h(`button${speed === v ? '.on' : ''}`, { role: 'menuitem', dataset: { speed: String(v) }, onclick: () => { pop.remove(); this.playerSpeed(v); } }, `${v}x`)));
    document.body.append(pop);
    const away = (ev: Event) => { if (!pop.contains(ev.target as Node) && ev.target !== anchor) { pop.remove(); document.removeEventListener('pointerdown', away, true); } };
    setTimeout(() => document.addEventListener('pointerdown', away, true), 0);
  }

  /** Plays a sound if there is sound (0.18.0). */
  sfx(s: Sfx): void {
    this.services.sound?.play(s);
  }

  toast(text: string, ic: IconName = 'alert', opts: { level?: NoticeLevel; go?: NoticeGo; topic?: string; now?: boolean } = {}): void {
    // 0.45.0 (D4): every notice also goes to the tray (the same one twice is one entry, counted).
    const c = classify(ic, this.state.setupComplete && !!getActiveProject(this.state));
    const level = opts.level ?? c.level;
    const go = opts.go ?? c.go;
    if (this.state.setupComplete) {
      this.tray.push({ text, icon: ic, level, go, day: this.state.day });
      this.updateDot();
    }
    // B1 (D-203): a refusal right after a tap is shown under that button, at once (the floating queue may be busy).
    const tap = this.lastTap;
    // …and if it cannot go there, it floats at once instead of waiting behind other notices.
    // `now`: the answer to something the player did that took a moment (e.g. importing a file) — it floats at once.
    const answer = opts.now || (ic === 'alert' && !!tap && performance.now() - tap.at < 1500);
    const floatIt = () => this.float({ text, level, go, topic: opts.topic, build: () => h('div.toast', null, icon(ic, 18), h('span.toast-text', null, text)) }, answer);
    if (answer && !opts.now && tap!.el.isConnected && this.whyAt(tap!.el, text, floatIt)) return;
    floatIt();
  }

  private lastTap: { el: Element; at: number } | null = null;
  /** B1 (D-203): the reason a button did nothing, right under it (replaces an earlier one there). False if it cannot be shown. */
  private whyAt(btn: Element, text: string, fallback: () => void): boolean {
    const r = (btn as HTMLElement).getBoundingClientRect?.();
    if (!r || (r.width === 0 && r.height === 0)) return false;
    const anchor = btn.closest('.row, .actions, .np-start') ?? btn;
    const parent = anchor.parentElement;
    if (!parent) return false;
    parent.querySelectorAll(':scope > .btn-why').forEach((x) => x.remove());
    const why = h('p.btn-why', { role: 'alert', 'aria-live': 'assertive' }, icon('alert', 16), h('span', null, text));
    anchor.after(why);
    btn.classList.remove('btn-refused');
    void (btn as HTMLElement).offsetWidth;
    btn.classList.add('btn-refused');
    why.scrollIntoView?.({ block: 'nearest' });
    // The window may redraw right after (and take the note with it): then the floating notice says it.
    setTimeout(() => { if (!why.isConnected) fallback(); }, 80);
    return true;
  }

  /**
   * UX (D-170): one floating notice at a time. The same one again counts (×2); others wait their turn
   * or, if secondary (or too many), stay only in the tray. A tap dismisses it and opens what it is about.
   */
  private floatQueue = new ToastQueue<FloatItem>();
  private floatEl: HTMLElement | null = null;
  private floatTimer = 0;
  private float(item: FloatItem, now = false): void {
    if (now) item.now = true;
    const offer = this.floatQueue.offer(item, now);
    if (offer === 'merged') {
      const el = this.floatEl;
      if (el && el.dataset.text === item.text) {
        const n = Number(el.dataset.count ?? '1') + 1;
        el.dataset.count = String(n);
        const badge = el.querySelector('.toast-count') ?? el.appendChild(h('span.toast-count'));
        badge.textContent = `×${n}`;
        this.armFloat(el);
      }
      return;
    }
    if (offer === 'show') this.drawFloat(item, now);
    else if (offer === 'supersede') this.endFloat();
    else if (this.floatEl?.classList.contains('sticky')) this.armFloat(this.floatEl); // B3: a waiting notice gives way
  }
  private drawFloat(item: FloatItem, now = false): void {
    this.floatEl?.remove();
    const el = item.build();
    el.dataset.text = item.text;
    el.dataset.level = item.level;
    el.setAttribute('role', item.level === 'important' ? 'alert' : 'status');
    if (item.go) el.classList.add('has-go');
    el.onclick = () => {
      const go = item.go;
      this.endFloat();
      if (go && !this.modal && !this.decor.active) this.goTo(go);
    };
    this.toastBox.append(el);
    this.floatEl = el;
    // D-218: under a centred window it waits, hidden, unless it answers what the player just did.
    if (!now && !item.now && this.dialogUp()) el.classList.add('held');
    this.armFloat(el);
  }
  /**
   * D-218: a centred window (launch results, a decision, the new-game steps…) fills a phone's screen: a floating
   * notice drawn over it hid its content. Now the notice waits, hidden and with its clock stopped, until the
   * window closes (it is already in the tray). Panels beside the bar leave room, so there it floats as before.
   */
  private dialogUp(): boolean { return !!this.modal && !isPanel(this.modalKind) && this.modalKind !== 'title'; }
  private holdFloat(): void {
    if (!this.floatEl || !this.dialogUp()) return;
    clearTimeout(this.floatTimer);
    this.floatEl.classList.add('held');
  }
  private releaseFloat(): void {
    const el = this.floatEl;
    if (!el?.classList.contains('held') || this.dialogUp()) return;
    el.classList.remove('held');
    this.armFloat(el);
  }
  private armFloat(el: HTMLElement): void {
    if (el.classList.contains('held')) return;
    if (el.dataset.yield) return; // already giving way to the next one (B3)
    clearTimeout(this.floatTimer);
    // B1 (D-203): an important notice waits until it is tapped (it says so); the rest stay as long as
    // their text takes to read. Every one of them is in the tray, to read again.
    if (el.dataset.level === 'important') {
      el.classList.add('sticky');
      if (!el.querySelector('.toast-tap')) el.append(h('span.toast-tap', { 'aria-hidden': 'true' }, '×'));
      // B3: …but only while nothing else is waiting: then it gives way once read (it stays in the tray).
      if (this.floatQueue.waiting.length) { el.dataset.yield = '1'; this.floatTimer = window.setTimeout(() => this.endFloat(), readMs(el.textContent ?? '', true)); }
      return;
    }
    this.floatTimer = window.setTimeout(() => this.endFloat(), readMs(el.textContent ?? '', this.floatQueue.waiting.length > 0));
  }
  private endFloat(): void {
    clearTimeout(this.floatTimer);
    this.floatEl?.remove();
    this.floatEl = null;
    const next = this.floatQueue.next();
    if (next) this.drawFloat(next);
  }

  /** Until when a click that is not on the office is the echo of a tap on it (see `scene.onTap`). */
  private tapShield = 0;
  /** When the last finger left the screen (only a touch is followed by the browser's own click). */
  private lastTouch = -1e9;
  private onTap(target: TapTarget): void {
    if (this.modal) return;
    const s = this.state;
    if (!s.setupComplete) return;
    switch (target.kind) {
      case 'computer':
        if (getActiveProject(s)) this.showProjectPanel();
        else if (s.contracts.active) this.showContract();
        else if (s.support) this.showProducts();
        else this.showWorkChooser();
        break;
      case 'empirian':
        this.showEmpirian(target.id);
        break;
      case 'product':
        this.showResults(target.id);
        break;
      case 'museum':
        this.showMuseum(target.id);
        break;
      case 'pet':
        this.showPets(target.id);
        break;
      case 'shelf':
        // The shelf (and the trophies) open the studio's story (ML.2).
        this.showStory();
        break;
      case 'poster':
        this.toast(t('toast.poster'), 'rocket');
        break;
      case 'news':
        this.showDaily();
        break;
      case 'plant':
        this.toast(t('toast.plant'), 'heart');
        break;
      case 'beanbag':
        this.toast(t('toast.armchair'), 'idea');
        break;
    }
  }

  // ---------------------------------------------------------------- modals
  private modalPaused = false;
  private openModal(kind: string, card: HTMLElement, opts: { pause?: boolean; cls?: string } = {}): void {
    // Moving from a window that paused (Team) to one that does not (Pets, a tab away): time runs again.
    const pausedBefore = !!this.modal && this.modalPaused;
    const replacedKind = this.modal ? this.modalKind : '';
    this.closeModal(false, true);
    if (opts.pause === false && pausedBefore && this.resumeSpeed && !this.state.pendingDecision) this.game.clock.setSpeed(this.resumeSpeed);
    this.logModal(`open ${kind}`);
    // 0.37.0 (audit): the «on sale» banner never covers a window — it moves behind it (still over the office).
    const banner = this.root.querySelector('#launch-banner');
    if (banner) { banner.classList.add('under'); this.root.prepend(banner); }
    // Whether this window is what stopped the clock (time was running): only then does a no-pause window that
    // replaces it set time going again. A player who paused first stays paused.
    if (opts.pause !== false) {
      const stopped = this.game.clock.speed !== 0;
      if (stopped) this.resumeSpeed = this.game.clock.speed;
      this.game.clock.setSpeed(0);
      this.modalPaused = stopped || pausedBefore; // a chain of pausing windows keeps the first one's word
    } else this.modalPaused = false;
    this.modalKind = kind;
    if (kind === 'decision') this.sfx('decision');
    else if (!kind.startsWith('results:') && kind !== 'creator' && kind !== 'newgame') this.sfx('open');
    // D-212: a section's window is a panel beside the bar — fixed head, a body that scrolls, the main buttons fixed below.
    const panel = isPanel(kind);
    if (panel) this.shapePanel(card, kind);
    else if (kind !== 'title') this.shapeDialog(card);
    this.modal = h(`div.backdrop${panel ? '.panel-host' : ''}${opts.cls && !panel ? '.' + opts.cls : ''}`, {
      dataset: panel ? { sec: PANEL_TAB[kind]![0] } : {},
      onpointerdown: (ev: Event) => {
        if (ev.target === this.modal && kind !== 'decision' && kind !== 'creator' && kind !== 'newgame' && kind !== 'dayone' && !this.titleMode) this.closeModal(true);
      },
    }, card);
    this.root.append(this.modal);
    // G3 (D-234): a full-screen page (the research map) hides the office and the bars until it closes.
    const screen = opts.cls === 'screen';
    this.scene.setHidden(screen);
    if (screen) document.documentElement.dataset.screen = kind; else delete document.documentElement.dataset.screen;
    this.holdFloat();
    if (panel) document.documentElement.dataset.panel = PANEL_TAB[kind]![0];
    else delete document.documentElement.dataset.panel;
    // «‹ Back» returns to the window this one was opened from. The tabs of the bar are roots (the bar itself is
    // the way between them); a card reached from a tab (an Empirian from Team) goes back to it. × leaves everything.
    if (replacedKind && replacedKind !== kind) {
      if (this.backing) this.backing = false;
      else if (TAB_KINDS.has(kind)) this.navStack = [];
      else if (this.reopenable(replacedKind) && !NO_BACK.some((k) => kind.startsWith(k))) this.navStack.push({ kind: replacedKind });
    } else if (!replacedKind) this.navStack = [];
    const back = replacedKind !== kind || this.navStack.length ? this.navStack[this.navStack.length - 1] : undefined;
    if (back && !NO_BACK.some((k) => kind.startsWith(k))) {
      const where = this.windowName(back.kind);
      const btn = h('button.win-back', { id: 'win-back', 'aria-label': t('nav.back_to', { where }), onclick: () => this.goBack() }, '‹ ', h('span', null, where));
      const title = card.querySelector(':scope > .sec-head .sec-title');
      if (title) title.prepend(btn);
      else card.insertBefore(h('div.win-nav', null, btn), card.querySelector(':scope > .close')?.nextSibling ?? card.firstChild);
    }
    if (panel) {
      // Coming back (a tab, «Back», or the same panel rebuilt after an action) finds the place where it was left.
      const body = card.querySelector<HTMLElement>(':scope > .sheet-body');
      const y = this.scrollMem.get(this.scrollKey(kind, card)) ?? 0;
      if (body && y) { body.scrollTop = y; requestAnimationFrame(() => { body.scrollTop = y; }); }
    }
    this.frameForPanel();
    this.renderHud(true);
  }

  /** D-212: head (section and tabs), scrolling body and fixed buttons, out of any window's flat list of children. */
  private shapePanel(card: HTMLElement, kind: string): void {
    card.classList.add('sheet');
    if (!card.querySelector(':scope > .sec-head')) card.insertBefore(this.sectionHead(kind), card.querySelector(':scope > .close')?.nextSibling ?? card.firstChild);
    const head = card.querySelector(':scope > .sec-head');
    const keep = new Set<Element>([head, card.querySelector(':scope > .close')].filter((x): x is Element => !!x));
    const kids = [...card.children].filter((k) => !keep.has(k));
    const last = kids[kids.length - 1];
    const foot = last && kids.length > 1 && last.matches('.actions:not(.stack)') ? last : null;
    const body = h('div.sheet-body');
    for (const k of kids) if (k !== foot) body.append(k);
    groupBlocks(body);
    card.append(body);
    if (foot) { foot.classList.add('sheet-foot'); card.append(foot); }
  }

  /** D-212: a dialog whose content is long scrolls inside, and its main buttons (the last row) stay in sight. */
  private shapeDialog(card: HTMLElement): void {
    const kids = [...card.children].filter((k) => !k.matches('.close'));
    const last = kids[kids.length - 1];
    if (!last || kids.length < 2 || !last.matches('.actions:not(.stack)')) return;
    card.classList.add('dlg');
    const body = h('div.sheet-body');
    for (const k of kids) if (k !== last) body.append(k);
    card.insertBefore(body, last);
    last.classList.add('sheet-foot');
  }

  private scrollKey(kind: string, card: Element | null | undefined): string {
    return `${kind}|${card?.id ?? ''}|${(card as HTMLElement | null | undefined)?.dataset?.key ?? ''}`;
  }
  private rememberScroll(): void {
    const card = this.modal?.querySelector('.card.sheet');
    const body = card?.querySelector<HTMLElement>(':scope > .sheet-body');
    if (card && body) this.scrollMem.set(this.scrollKey(this.modalKind, card), body.scrollTop);
  }

  /** D-212: the office is framed in the room the panel leaves (beside it in landscape, above it in portrait). */
  private frameForPanel(): void {
    const set = () => {
      const card = this.modal?.classList.contains('panel-host') ? this.modal.querySelector<HTMLElement>('.card.sheet') : null;
      if (!card || this.decor.active) { if (!this.decor.active) this.scene.setViewInset(0, 0, 0, 0); return; }
      const r = card.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
      if (r.width < W * 0.75) this.scene.setViewInset(0, 0, r.right, 0);
      else this.scene.setViewInset(Math.min(64, r.top / 3), Math.max(0, H - r.top), 0, 0);
    };
    requestAnimationFrame(set);
  }

  /** B7 (D-210): the windows the open one was reached from (for «‹ Back»). */
  private navStack: { kind: string }[] = [];
  /** The tab chosen inside a window, so going back finds it as it was. */
  private lastTab: { story?: 'diary' | 'lessons'; rivals?: 'studios' | 'brands' } = {};
  private backing = false;
  private reopenable(kind: string): boolean { return !!this.reopener(kind); }
  private reopener(kind: string): (() => void) | null {
    const m: Record<string, () => void> = {
      overview: () => this.showOverview(), notices: () => this.showNotices(), team: () => this.showTeam(), research: () => this.showResearch(),
      finance: () => this.showFinance(), pets: () => this.showPets(), fans: () => this.showFans(), hardware: () => this.showHardware(), products: () => this.showProducts(),
      daily: () => this.showDaily(), story: () => this.showStory(this.lastTab.story), rivals: () => this.showRivals(this.lastTab.rivals), industry: () => this.showIndustry(),
      menu: () => this.showMenu(), contracts: () => this.showContracts(), project: () => this.showProjectPanel(), achievements: () => this.showAchievements(),
      museum: () => this.showMuseum(), help: () => this.showHelp(), work: () => this.showWorkChooser(), sales: () => this.showSales(),
    };
    return m[kind] ?? null;
  }
  /** The name of a window, as its button or tab calls it. */
  private windowName(kind: string): string {
    const k: Record<string, string> = { sales: 'sales.board.title', overview: 'sec.tab.overview', notices: 'notices.title', project: 'nav.project', menu: 'sec.menu', contracts: 'sec.tab.contracts', achievements: 'nav.achievements', museum: 'nav.museum', help: 'nav.help', work: 'sec.tab.now' };
    return t(k[kind] ?? `hub.tab.${kind}`);
  }
  /** «‹ Back»: the previous window, rebuilt from the game as it is now, where the player left it. */
  goBack(): void {
    const prev = this.navStack.pop();
    const open = prev && this.reopener(prev.kind);
    if (!prev || !open) return;
    this.backing = true;
    open();
    this.backing = false;
  }

  closeModal(resume = false, replacing = false): void {
    if (!this.modal) return;
    this.logModal(`close ${this.modalKind}${replacing ? ' (replaced)' : ''}`);
    // The reviews step counts once the player has seen (and closed) the results — not when something replaced them.
    if (this.modalKind.startsWith('results:') && !replacing) this.tutorial.mark('reviews');
    if (!replacing) this.sfx('close');
    const hook = this.modalCloseHook;
    this.modalCloseHook = null;
    hook?.();
    this.rememberScroll();
    this.modal.remove();
    this.modal = null;
    if (!replacing) { this.navStack = []; delete document.documentElement.dataset.panel; this.frameForPanel(); }
    if (!replacing) { this.scene.setHidden(false); delete document.documentElement.dataset.screen; } // G3: back to the office
    this.modalKind = '';
    if (resume && this.state.setupComplete && !this.state.pendingDecision) this.game.clock.setSpeed(this.resumeSpeed);
    this.renderHud(true);
    if (!replacing) { this.releaseFloat(); this.showWaiting(); }
  }

  /** What had to wait for the screen to be free: a pending decision first, then launch results (0.17.0), then an activity (X4). */
  private queuedResults: string[] = [];
  /** X4 (D-242): the team called the boss for an activity while another window was open. */
  private activityCalling = false;
  private openActivityWhenFree(): void {
    const a = this.state.activity;
    const ap = a && this.state.projects.find((x) => x.id === a.projectId);
    if (!a || a.snoozedUntil !== undefined || !ap || ap.phase === 'released') { this.activityCalling = false; return; }
    if (this.modal || this.decor.active || this.state.pendingDecision) { this.activityCalling = true; return; }
    this.activityCalling = false;
    this.showActivity();
  }
  /** Last modal moves (for ?debug diagnostics of intermittent UI failures). */
  readonly modalLog: string[] = [];
  private logModal(what: string): void {
    this.modalLog.push(`${Math.round(performance.now())} d${this.state.day}t${this.state.tick} ${what}`);
    if (this.modalLog.length > 40) this.modalLog.shift();
  }
  private showWaiting(): void {
    setTimeout(() => {
      if (this.modal) return;
      // 0.28.0: never over the decoration mode either: try again once the player leaves it.
      if (this.decor.active && !this.state.pendingDecision) { if (this.queuedResults.length || this.activityCalling) this.showWaiting(); return; }
      if (this.state.pendingDecision) this.showDecision(this.state.pendingDecision);
      else if (this.queuedResults.length) this.showResults(this.queuedResults.shift()!);
      else if (this.activityCalling) this.openActivityWhenFree();
    }, 350);
  }

  /** 0.45.0 (E2): what the panels moved to ./panels may use of the game UI (nothing else). */
  private get panelHost(): PanelHost {
    return {
      state: this.state, game: this.game, scene: this.scene,
      toast: (text, ic, opts) => this.toast(text, ic, opts),
      sfx: (x) => this.sfx(x),
      renderHud: (force) => this.renderHud(force),
      closeBtn: () => this.closeBtn(),
      closeModal: (resume) => this.closeModal(resume),
      openModal: (kind, card, opts) => this.openModal(kind, card, opts),
      showPets: (focus, confirmHome, watch) => this.showPets(focus, confirmHome, watch),
      watchTime: () => { if (this.game.clock.speed === 0 && !this.state.pendingDecision) this.game.clock.setSpeed(this.resumeSpeed || this.lastPlaySpeed || 1); },
      hubHead: (group, current) => this.hubHead(group, current),
      more: (id, label, ...content) => this.more(id, label, ...content),
    };
  }

  private closeBtn(): HTMLElement {
    return h('button.close', { 'aria-label': t('common.close'), onclick: () => this.closeModal(true) }, '×');
  }

  // ------------------------------------------------------------ main menu
  /**
   * Prerelease 1 (D-131): the main menu, over the living office (the game in
   * progress, or the empty room of a new one), paused, with the camera swaying
   * slowly and the music of the studio. Continue · New game · Load · Options ·
   * Achievements · Credits.
   */
  showTitle(): void {
    const s = this.state;
    this.titleMode = true;
    this.scene.setFocus(false);
    const auto = this.services.slots?.().find((x) => x.slot === 'auto');
    const canContinue = s.setupComplete;
    const btn = (id: string, label: string, onclick: () => void, cls = 'ghost') => h(`button.big-btn.${cls}`, { id, onclick }, label);
    const card = h('div.card.title-card', { id: 'title' },
      h('div.title-logo', null, h('h1', null, 'EMPIRES'), h('p.slogan', null, t('app.tagline'))),
      canContinue ? h('div.title-save', { id: 'title-save' },
        h('b', null, s.company.name),
        h('span', null, t('title.save_line', { founder: getFounder(s).name, day: s.day, year: yearOf(s.day), games: s.projects.filter((p) => p.result).length })),
        auto?.savedAt ? h('span.hint', null, t('title.saved_at', { when: new Date(auto.savedAt).toLocaleString() })) : null) : null,
      h('div.title-buttons', null,
        canContinue ? btn('title-continue', t('title.continue'), () => this.leaveTitle(), 'mint') : null,
        btn('title-new', t('title.new'), () => this.titleNewGame(), canContinue ? 'ghost' : 'mint'),
        this.services.slots ? btn('title-load', t('title.load'), () => this.showLoad('title')) : null,
        btn('title-options', t('title.options'), () => this.showOptions('title')),
        btn('title-achievements', t('title.achievements'), () => this.showAchievements(undefined, 'title')),
        btn('title-credits', t('title.credits'), () => this.showCredits('title'))),
      h('p.hint.version', { id: 'title-version' }, t('menu.version', { version: this.build.version, commit: this.build.commit, date: this.build.date })),
    );
    this.openModal('title', card, { cls: 'title' });
    this.swayCamera();
  }

  /** A gentle orbit of the camera while the main menu is open (stops as soon as it closes). */
  private swayCamera(): void {
    const id = ++this.titleSway;
    if (reducedMotion()) return; // 0.45.0 (D8): a still camera with reduced motion
    const start = performance.now();
    const step = () => {
      if (id !== this.titleSway || !this.titleMode) { this.scene.rig.setYaw(0); return; }
      this.scene.rig.setYaw(Math.sin((performance.now() - start) / 6000) * 0.3);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /**
   * D-213: on an upright phone, once per session, a quiet suggestion to turn it (EMPIRES is laid out for landscape).
   * It never blocks: it closes with its button, by itself after a while, or as soon as the phone is turned.
   */
  private rotateTipShown = false;
  private rotateTipClose: (() => void) | null = null;
  private maybeRotateTip(): void {
    if (this.modal && this.rotateTipClose) { this.rotateTipClose(); return; } // a panel opened: it steps aside for good
    if (this.rotateTipShown || this.titleMode || this.modal || !this.state.setupComplete) return;
    // The test sandbox (?debug) leaves it out so it never sits over what a check taps; ?rotatetip brings it back.
    if (this.debug && !/[?&]rotatetip\b/.test(location.search)) return;
    let mq: MediaQueryList;
    try { mq = matchMedia('(orientation: portrait) and (max-width: 760px)'); } catch { return; }
    if (!mq.matches) return;
    this.rotateTipShown = true;
    try { if (sessionStorage.getItem('empires.rotateTip')) return; sessionStorage.setItem('empires.rotateTip', '1'); } catch { /* private mode: this page only */ }
    const close = () => { tip.remove(); mq.removeEventListener?.('change', onTurn); clearTimeout(timer); this.rotateTipClose = null; };
    const onTurn = () => { if (!mq.matches) close(); };
    const tip = h('div.rotate-tip', { id: 'rotate-tip', role: 'status' },
      h('span.rot-ic', { 'aria-hidden': 'true' }, icon('rotate', 28)), h('span', null, t('sec.rotate')),
      h('button.big-btn.mint.small', { id: 'rotate-ok', onclick: close }, t('sec.rotate_ok')));
    const timer = window.setTimeout(close, 9000);
    mq.addEventListener?.('change', onTurn);
    this.rotateTipClose = close;
    this.root.append(tip);
  }

  private leaveTitle(): void {
    this.titleMode = false;
    this.titleSway++;
    this.scene.rig.setYaw(0);
    this.closeModal();
    this.renderHud(true);
    if (!this.state.setupComplete) { if (this.quickSetup) this.showFounderCreation(); else this.showIntro(); }
    else if (this.state.pendingDecision) this.showDecision(this.state.pendingDecision);
  }

  /** «New game» from the main menu: a game in progress stays in a backup, after asking. */
  private titleNewGame(): void {
    if (!this.state.setupComplete) { this.leaveTitle(); return; }
    void this.askConfirm(t('title.new_confirm', { company: this.state.company.name, day: this.state.day }), t('title.new')).then((yes) => {
      if (yes) this.services.newGame();
      else this.showTitle();
    });
  }

  /** Back to the main menu from a window opened there. */
  private backBtn(from: 'title' | 'menu' | undefined): HTMLElement | null {
    if (!from) return null;
    return h('button.big-btn.ghost.back', { id: 'back-to', onclick: () => (from === 'title' ? this.showTitle() : this.showMenu()) }, t(from === 'title' ? 'title.back' : 'menu.back'));
  }

  /**
   * Load (D-131): the automatic save and three manual slots, each with what it
   * holds; load, save here, delete — overwriting and deleting ask first.
   */
  showLoad(from: 'title' | 'menu' = 'menu'): void {
    this.loadFrom = from;
    const list = this.services.slots?.() ?? [];
    const s = this.state;
    const reopen = () => this.showLoad(from);
    const row = (info: SlotInfo) => {
      const manual = info.slot !== 'auto' ? (info.slot as ManualSlot) : null;
      const title = manual ? t('load.slot', { n: MANUAL_SLOTS.indexOf(manual) + 1 }) : t('load.auto');
      const body = info.empty ? h('p.hint', null, t('load.empty'))
        : !info.ok ? h('p.hint.warn', null, t(`save.error.${info.problem ?? 'corrupted'}`))
        : h('div.slot-info', null,
            h('b', null, info.company ?? '—'),
            h('span', null, t('load.line', { founder: info.founder ?? '—', day: info.day ?? 0, year: yearOf(info.day ?? 1), games: info.games ?? 0, money: fmtMoney(info.money ?? 0) })),
            info.savedAt ? h('span.hint', null, t('load.saved', { when: new Date(info.savedAt).toLocaleString(), version: info.gameVersion ?? '?' })) : null);
      const actions = h('div.slot-actions', null,
        manual && info.ok ? h('button.big-btn.mint.small', { dataset: { slotLoad: info.slot }, onclick: () => {
          const go = () => this.services.loadSlot?.(manual);
          if (!s.setupComplete) return go();
          void this.askConfirm(t('load.load_confirm', { company: info.company ?? '—', day: info.day ?? 0, current: s.company.name, currentDay: s.day }), t('load.load')).then((yes) => (yes ? go() : reopen()));
        } }, t('load.load')) : null,
        manual && s.setupComplete ? h('button.big-btn.ghost.small', { dataset: { slotSave: info.slot }, onclick: () => {
          const save = () => { const ok = this.services.saveToSlot?.(manual); this.toast(t(ok ? 'load.saved_toast' : 'toast.save_failed'), ok ? 'check' : 'alert'); reopen(); };
          if (info.empty) return save();
          void this.askConfirm(t('load.overwrite_confirm', { n: MANUAL_SLOTS.indexOf(manual) + 1, company: info.company ?? '—', day: info.day ?? 0 }), t('load.overwrite')).then((yes) => (yes ? save() : reopen()));
        } }, t('load.save_here')) : null,
        manual && !info.empty ? h('button.big-btn.ghost.small.danger', { dataset: { slotDelete: info.slot }, onclick: () => {
          void this.askConfirm(t('load.delete_confirm', { n: MANUAL_SLOTS.indexOf(manual) + 1, company: info.company ?? '—' }), t('load.delete')).then((yes) => { if (yes) { this.services.deleteSlot?.(manual); this.toast(t('load.deleted_toast'), 'check'); } reopen(); });
        } }, t('load.delete')) : null,
        !manual && info.ok && from === 'title' && s.setupComplete ? h('button.big-btn.mint.small', { id: 'slot-continue', onclick: () => this.leaveTitle() }, t('title.continue')) : null);
      return h(`div.slot${info.empty ? '.empty' : ''}`, { dataset: { slot: info.slot } }, h('div.slot-title', null, title), body, actions);
    };
    const card = h('div.card.load-card', { id: 'load' }, from === 'menu' ? this.closeBtn() : null,
      h('h2', null, t('load.title')),
      h('p.sub', null, t('load.sub')),
      h('div.slots', null, ...list.map(row)),
      h('div.actions', null,
        h('button.big-btn.ghost.small', { id: 'load-export', onclick: () => this.services.exportSave() }, t('menu.export')),
        h('button.big-btn.ghost.small', { id: 'load-import', onclick: () => void this.services.importSave() }, t('menu.import'))),
      h('div.actions', null, this.backBtn(from)));
    this.openModal('load', card, { cls: from === 'title' ? 'title' : undefined });
  }

  /** Options (D-131): quality, camera, language and sound — from the main menu or the in-game menu. */
  showOptions(from: 'title' | 'menu' = 'menu'): void {
    const card = h('div.card.narrow', { id: 'options' }, from === 'menu' ? this.closeBtn() : null,
      h('h2', null, t('options.title')),
      ...this.settingsSection(() => this.showOptions(from)),
      h('div.actions', null, this.backBtn(from)));
    this.openModal('options', card, { cls: from === 'title' ? 'title' : undefined });
  }

  /** Quality, camera, language and sound controls (shared by Options and the in-game menu). */
  private settingsSection(redraw: () => void): (HTMLElement | null)[] {
    const cam = this.scene.getCameraMode();
    return [
      h('div.actions.stack', null,
        this.services.quality ? ((q) => h('button.big-btn.ghost', { id: 'menu-quality', onclick: () => {
          const order = ['auto', 'high', 'medium', 'low'] as const;
          this.services.setQuality?.(order[(order.indexOf(q.pref) + 1) % order.length]!);
          redraw();
        } }, t('menu.quality', { pref: t(`quality.${q.pref}`), level: t(`quality.${q.level}`) })))(this.services.quality()) : null,
        h('button.big-btn.ghost', { id: 'menu-camera', onclick: () => { this.services.setCamera(cam === 'iso' ? 'dim' : 'iso'); redraw(); } }, t('menu.camera', { mode: t(`menu.camera.${cam}`) })),
        // 0.45.0 (D8): text size (three levels) and reduced motion (or the system's choice).
        ((a) => h('button.big-btn.ghost', { id: 'menu-textsize', onclick: () => { savePrefs({ ...a, text: TEXT_SIZES[(TEXT_SIZES.indexOf(a.text) + 1) % TEXT_SIZES.length]! }); redraw(); } }, t('menu.text_size', { size: t(`menu.text_size.${a.text}`) })))(currentPrefs()),
        ((a) => h('button.big-btn.ghost', { id: 'menu-motion', 'aria-pressed': String(a.motion === 'reduce'), onclick: () => { savePrefs({ ...a, motion: a.motion === 'reduce' ? 'auto' : 'reduce' }); redraw(); } }, t('menu.motion', { mode: t(`menu.motion.${a.motion}`) })))(currentPrefs()),
        h('button.big-btn.ghost', { id: 'menu-language', onclick: () => { const next: Locale = getLocale() === 'es' ? 'en' : 'es'; this.services.setLocale(next); setLocale(next); this.renderHud(true); redraw(); } }, t('menu.language', { lang: LOCALE_NAMES[getLocale()] }))),
      this.soundSection(),
    ];
  }

  // ------------------------------------------------------- new game flow
  /** New game, step 1 (D-131): a short intro before creating the founder. */
  showIntro(): void {
    this.scene.setFocus(false);
    const card = h('div.card.intro-card', { id: 'intro' },
      h('div.title-logo', null, h('h1', null, 'EMPIRES'), h('p.slogan', null, t('app.tagline'))),
      h('p.intro-text', null, t('intro.text1')),
      h('p.intro-text', null, t('intro.text2')),
      h('div.actions', null,
        h('button.big-btn.ghost', { id: 'intro-back', onclick: () => this.showTitle() }, t('title.back')),
        h('button.big-btn.mint', { id: 'intro-next', onclick: () => this.showFounderCreation() }, t('intro.next'))));
    this.openModal('newgame', card, { cls: 'title' });
  }

  // ------------------------------------------------------- founder creation
  /**
   * Founder creation. In the new-game flow it has two steps (the founder, then
   * the studio's name, D-131); test sessions keep the one-page form.
   */
  showFounderCreation(draft?: { a: Appearance; name: string; company: string }, step: 'founder' | 'studio' = 'founder'): void {
    const founder = getFounder(this.state);
    // The draft lives in the UI; the state only changes on setup_founder.
    const a: Appearance = sanitizeAppearance(draft?.a ?? founder.appearance);
    let name = draft?.name ?? (founder.name === 'Alex' ? '' : founder.name);
    let company = draft?.company ?? '';
    this.scene.setFocus(true);
    const update = () => this.scene.setAppearance(founder.id, a);
    update();
    const quick = this.quickSetup;

    const nameInput = h('input', { type: 'text', placeholder: t('creator.name'), id: 'founder-name', maxLength: 24, value: name, oninput: (e: Event) => (name = (e.target as HTMLInputElement).value) });
    const companyInput = h('input', { type: 'text', placeholder: t('creator.company'), id: 'company-name', maxLength: 32, value: company, oninput: (e: Event) => (company = (e.target as HTMLInputElement).value) }) as HTMLInputElement;
    const start = () => {
      const finalName = name.trim() || 'Alex';
      const res = this.game.dispatch({ type: 'setup_founder', name: finalName, companyName: company.trim() || `${finalName} Games`, appearance: a });
      if (!res.ok) return this.toast(t(`error.${res.error}`));
      this.scene.setFocus(false);
      this.closeModal();
      this.services.save();
      this.renderHud(true);
      if (!quick) this.showDayOne();
    };
    const startBtn = h('button.big-btn.mint', { id: 'start-game', onclick: start }, t('creator.start'));
    const randomBtn = h('button.big-btn.ghost', { id: 'creator-random', onclick: () => { Object.assign(a, this.randomLooks()); update(); this.showFounderCreation({ a, name, company }); } }, t('creator.random'));

    let card: HTMLElement;
    if (quick) {
      card = h('div.card', null,
        h('h2', null, t('creator.title')),
        h('p.sub', null, t('creator.sub')),
        h('div.section', null, nameInput),
        h('div.section', null, companyInput),
        ...this.appearanceControls(a, update),
        h('div.actions', null, randomBtn, startBtn));
    } else if (step === 'founder') {
      card = h('div.card', { id: 'creator-founder' },
        h('div.steps', null, t('creator.step', { n: 1, of: 2 })),
        h('h2', null, t('creator.title')),
        h('p.sub', null, t('creator.sub')),
        h('div.section', null, nameInput),
        ...this.appearanceControls(a, update),
        h('div.actions', null, randomBtn,
          h('button.big-btn.mint', { id: 'creator-next', onclick: () => this.showFounderCreation({ a, name, company }, 'studio') }, t('creator.next'))));
    } else {
      const shown = name.trim() || 'Alex';
      card = h('div.card', { id: 'creator-studio' },
        h('div.steps', null, t('creator.step', { n: 2, of: 2 })),
        h('h2', null, t('creator.studio_title')),
        h('p.sub', null, t('creator.studio_sub', { name: shown })),
        h('div.section', null, companyInput),
        h('div.chips.studio-suggest', null, ...[0, 1, 2, 3].map((i) => h('button.chip', { dataset: { studioSuggest: String(i) }, onclick: () => { company = t(`creator.suggest.${i}`, { name: shown }); companyInput.value = company; } }, t(`creator.suggest.${i}`, { name: shown })))),
        h('div.actions', null,
          h('button.big-btn.ghost', { id: 'creator-back', onclick: () => this.showFounderCreation({ a, name, company }, 'founder') }, t('creator.back')),
          startBtn));
    }
    // The stepped flow guides by itself; the tutorial's coach only joins the one-page (test) creator.
    this.openModal(quick ? 'creator' : 'newgame', card, { cls: 'creator' });
  }

  /** New game, last step (D-131): day one, in the founder's own room — then the office and the tutorial. */
  private showDayOne(): void {
    const s = this.state;
    const card = h('div.card.narrow.day-one', { id: 'day-one' },
      h('div.steps', null, t('dayone.kicker')),
      h('h2', null, t('dayone.title', { company: s.company.name })),
      h('p', null, t('dayone.text1', { name: getFounder(s).name })),
      h('p', null, t('dayone.text2')),
      h('div.actions', null, h('button.big-btn.mint', { id: 'day-one-go', onclick: () => this.closeModal(true) }, t('dayone.go'))));
    this.openModal('dayone', card);
  }


  /**
   * Appearance controls shared by the founder creator and the editor (AW.C),
   * split into three tabs so a phone shows one short page at a time (D-130).
   */
  private appearanceControls(a: Appearance, update: () => void, tab: LooksTab = this.looksTab): HTMLElement[] {
    type Key = keyof Appearance;
    const get = (key: Key) => a[key] ?? 0;
    const swatches = (list: { v: number; hex: number; same?: boolean }[], key: Key) => {
      const row = h('div.row');
      const draw = () => {
        clear(row);
        list.forEach(({ v, hex, same }, i) =>
          row.append(h(`button.swatch${same ? '.same' : ''}`, { class: get(key) === v ? 'on' : '', style: { background: hexToCss(PALETTE_HEX[hex] ?? 0) }, dataset: { swatch: `${key} ${i + 1}` }, 'aria-label': same ? t('creator.same_as_hair') : t('creator.swatch', { what: t(`creator.key.${key}`), n: i + 1 }), 'aria-pressed': get(key) === v ? 'true' : 'false', onclick: () => { a[key] = v; update(); draw(); } }, same ? '=' : '')),
        );
      };
      draw();
      return row;
    };
    const plain = (list: number[]) => list.map((hex, v) => ({ v, hex }));
    const stepper = (key: Key, values: readonly number[], prefix: string) => {
      const label = h('span');
      const pos = () => Math.max(0, values.indexOf(get(key)));
      const draw = () => (label.textContent = t(`${prefix}.${values[pos()]}`));
      const mv = (d: number) => { a[key] = values[(pos() + d + values.length) % values.length]!; update(); draw(); };
      draw();
      return h('div.stepper', null, h('button', { 'aria-label': t('common.prev'), onclick: () => mv(-1) }, '‹'), label, h('button', { 'aria-label': t('common.next'), dataset: { step: key }, onclick: () => mv(1) }, '›'));
    };
    const range = (n: number) => Array.from({ length: n }, (_, i) => i);
    const field = (label: string, el: HTMLElement) => h('div.section', null, h('div.label', null, t(label)), el);
    const panels: Record<LooksTab, () => HTMLElement[]> = {
      hair: () => [
        field('creator.hair', stepper('hairStyle', range(HAIR_STYLE_COUNT), 'hair')),
        field('creator.hair_color', swatches(plain(HAIR_COLORS), 'hairColor')),
      ],
      face: () => [
        field('creator.skin', swatches(plain(SKIN_TONES), 'skin')),
        h('div.grid2', null,
          field('creator.brows', stepper('brows', range(BROWS_COUNT), 'brows')),
          field('creator.glasses', stepper('glasses', range(GLASSES_COUNT), 'glasses'))),
        field('creator.beard', stepper('beard', range(BEARD_COUNT), 'beard')),
        field('creator.beard_color', swatches([{ v: 0, hex: HAIR_COLORS[a.hairColor] ?? HAIR_COLORS[0]!, same: true }, ...HAIR_COLORS.map((hex, i) => ({ v: i + 1, hex }))], 'beardColor')),
      ],
      clothes: () => [
        h('div.grid2', null,
          field('creator.top', stepper('top', range(TOP_COUNT), 'top')),
          field('creator.accessory', stepper('accessory', ACCESSORY_CHOICES, 'acc'))),
        field('creator.top_color', swatches(plain(CLOTH_COLORS), 'topColor')),
        field('creator.pants', swatches(plain(PANTS_COLORS), 'pantsColor')),
      ],
    };
    const body = h('div.looks-panel', { role: 'tabpanel' });
    const tabs = h('div.tabs.looks-tabs', { role: 'tablist' });
    const show = (k: LooksTab) => {
      this.looksTab = k;
      clear(tabs);
      for (const id of LOOKS_TABS) tabs.append(h(`button.chip${id === k ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(id === k), dataset: { looksTab: id }, onclick: () => show(id) }, t(`creator.tab.${id}`)));
      clear(body);
      body.append(...panels[k]());
    };
    show(tab);
    return [tabs, body];
  }

  /** A random look, with beards, glasses and accessories now and then (not all at once). */
  private randomLooks(): Appearance {
    return {
      skin: rnd(SKIN_TONES.length), hairStyle: rnd(HAIR_STYLE_COUNT), hairColor: rnd(HAIR_COLORS.length), top: rnd(TOP_COUNT),
      topColor: rnd(CLOTH_COLORS.length), pantsColor: rnd(PANTS_COLORS.length),
      accessory: rnd(3) ? 0 : ACCESSORY_CHOICES[rnd(ACCESSORY_CHOICES.length)]!,
      beard: rnd(2) ? 0 : 1 + rnd(BEARD_COUNT - 1), beardColor: 0, brows: rnd(BROWS_COUNT), glasses: rnd(3) ? 0 : 1 + rnd(GLASSES_COUNT - 1),
    };
  }

  /**
   * Edit an Empirian's looks, name and nickname (AW.C). Only those change:
   * skills, personality, experience, salary and memories are untouched.
   */
  showEditor(id: string): void {
    const e = this.state.empirians.find((x) => x.id === id);
    if (!e) return;
    const original: Appearance = { ...e.appearance };
    const a: Appearance = sanitizeAppearance(e.appearance); // legacy glasses/beard → their own slots
    let name = e.name;
    let nickname = e.nickname ?? '';
    this.scene.setFocus(true, id);
    const update = () => this.scene.setAppearance(id, a);
    const finish = (save: boolean) => {
      if (save) {
        const r = this.game.dispatch({ type: 'edit_empirian', empirianId: id, name, nickname, appearance: a });
        if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
        this.services.save();
        this.toast(t('editor.saved', { name: name.trim() }), 'check');
      } else this.scene.setAppearance(id, original);
      this.scene.setFocus(false);
      this.closeModal(true);
    };
    const card = h('div.card.editor', null,
      h('h2', null, t('editor.title', { name: e.name })),
      h('p.sub', null, t('editor.sub')),
      h('div.grid2', null,
        h('div.section', null, h('div.label', null, t('editor.name')), h('input', { type: 'text', id: 'editor-name', maxLength: 24, value: name, oninput: (ev: Event) => (name = (ev.target as HTMLInputElement).value) })),
        h('div.section', null, h('div.label', null, t('editor.nickname')), h('input', { type: 'text', id: 'editor-nickname', maxLength: 16, placeholder: t('editor.nickname_ph'), value: nickname, oninput: (ev: Event) => (nickname = (ev.target as HTMLInputElement).value) })),
      ),
      ...this.appearanceControls(a, update),
      h('div.actions', null,
        h('button.big-btn.ghost', { id: 'editor-cancel', onclick: () => finish(false) }, t('editor.cancel')),
        h('button.big-btn.mint', { id: 'editor-save', onclick: () => finish(true) }, t('editor.save')),
      ),
    );
    this.openModal('editor', card, { cls: 'creator', pause: true });
  }

  // ------------------------------------------------------------ new project
  showNewProject(opts: { second?: boolean; sequel?: boolean } = {}): void {
    const s = this.state;
    // 0.30.0 (D-090): a game for the second team while the main one is in development.
    const second = !!opts.second && canStartSide(s);
    if (getActiveProject(s) && !second) return this.showProjectPanel();
    const founder = getFounder(s);
    const maxBudget = Math.max(0, Math.floor(Math.min(s.company.money - 500, 8000) / 100) * 100);
    // Progression (D-062): the first game is simple; planning tools come with experience.
    const planning = unlocked(s, 'planning');
    const studio = unlocked(s, 'studio');
    const plan = {
      name: suggestNames(s, TOPICS[0]!.id)[0] ?? '', // AJ3 (D-216): the first of the topic's suggestions
      topicId: TOPICS[0]!.id,
      size: 'small' as ProjectSize,
      focus: 0.5,
      budget: Math.min(1500, maxBudget),
      days: 42,
      price: 9.99,
      features: [] as string[],
      prototype: false,
      ideaId: undefined as string | undefined,
      sequelOf: undefined as string | undefined,
      big: { visuals: 'standard' as 'standard' | 'high' | 'showcase', qa: false, campaign: 0 as 0 | 1 | 2, super: false },
      visuals: 'standard' as 'standard' | 'high' | 'showcase',
      soundtrack: false,
      audience: 'all' as 'all' | 'family' | 'core',
      direction: undefined as 'accessible' | 'deep' | 'experimental' | undefined,
      platforms: ['pc'] as string[],
      engine: defaultEngine(s) as EngineChoice,
    };
    // B7 (D-210): closed without starting, the plan is kept — reopened, it is as the player left it (what is no
    // longer possible falls back to the defaults; the start checks everything again).
    const draft = this.npDraft && this.npDraft.second === second && !opts.sequel && this.npDraft.day >= s.day - 120 ? this.npDraft : null;
    if (draft) {
      const d = draft.plan as typeof plan;
      Object.assign(plan, { name: d.name, topicId: TOPICS.some((x) => x.id === d.topicId) ? d.topicId : plan.topicId, size: d.size, focus: d.focus, budget: Math.min(d.budget, maxBudget), days: d.days, price: d.price, features: [...d.features], prototype: d.prototype, audience: d.audience, platforms: [...d.platforms], engine: d.engine, soundtrack: d.soundtrack, visuals: d.visuals, big: { ...d.big } });
    }
    let started = false;
    // HW (D-189): the engine is a choice once the studio is in the technology stage (before: as always).
    const engineOpen = !!s.company.engine || hwBranchesOpen(s);
    const est = h('div.row', { id: 'np-estimate' });
    let onRefresh = () => {}; // D-143: the wizard's summary line follows every change
    let relayout = () => {}; // B4 (D-207): grids that turn pages re-measure after every change
    let nameSync = () => {}; // AJ3 (D-216): name ideas follow the topic
    const budgetLbl = h('span');
    const daysLbl = h('span');
    const focusLbl = h('span');
    const estimateNow = () => {
      // Features and a prototype add work (AW.D): the estimate includes them.
      const extra = plan.features.reduce((a, id) => a + (getFeature(id)?.work ?? 0), 0) + (plan.prototype ? FEATURE_CFG.prototypeWork : 0) - (s.company.solidBase ? SIM_CONFIG.debt.solidBaseSaving : 0) - (plan.sequelOf ? SIM_CONFIG.sequels.reuse : 0) + (plan.direction ? SIM_CONFIG.identity.direction[plan.direction]!.work : 0);
      return estimatePlan(founder, plan.size, plan.focus, plan.budget, plan.days, teamSpeedFactor(s, plan.focus, 'normal', plan.size) / (1 + extra));
    };
    /** 0.37.0 (audit): a new size starts with a deadline that fits it (before, «Medium» kept the small game's date: «not enough time»). */
    const fitDays = () => {
      const mid = estimateNow().productionDays[1] / 1.25;
      plan.days = Math.max(PROJECT_LIMITS.minDays, Math.min(plan.size === 'mini' ? SIM_CONFIG.mini.maxDays : PROJECT_LIMITS.maxDays, Math.ceil((mid * 1.5) / 7) * 7));
    };
    const startCmd = () => ({ type: 'start_project' as const, ...plan, secondTeam: second || undefined, big: plan.size === 'large' ? plan.big : undefined, visuals: plan.size === 'medium' && plan.visuals !== 'standard' ? plan.visuals : undefined, soundtrack: plan.soundtrack || undefined, audience: studio ? plan.audience : undefined, direction: unlocked(s, 'direction') ? plan.direction : undefined, platforms: platformsOpen(s) ? plan.platforms : undefined, engine: engineOpen ? plan.engine : undefined });
    const refresh = () => {
      const e = estimateNow();
      clear(est);
      // D-137: will the money left cover the first days of production?
      const f = planFunds(s, startCmd());
      if (f.short > 0) est.append(h('span.chip.bad', { id: 'np-funds', dataset: { short: String(f.short) }, title: this.fundsWhy(f) }, icon('coin', 16), t('np.funds.short', { n: f.short })));
      else if (f.reserve > 0) est.append(h('span.chip', { id: 'np-funds', title: t('np.funds.ok_hint', { days: f.days, reserve: f.reserve }) }, icon('coin', 16), t('np.funds.left', { n: f.left })));
      const verdict = { too_short: 'bad', tight: 'warn', ok: 'good', generous: 'warn' }[e.verdict];
      est.append( // B4: the verdict next to the money (two short chips share a line on a phone)
        h(`span.chip.${verdict}`, null, t(`np.verdict.${e.verdict}`)),
        h('span.chip', { id: 'np-prod' }, icon('clock', 16), t('np.production_est', { min: e.productionDays[0], max: e.productionDays[1] })),
      );
      // 0.36.0 (D-104): too many hands for a game this size.
      if (crowdingFactor(plan.size, s.empirians.length) < 1) est.append(h('span.chip.warn', { id: 'np-crowded', title: t('np.crowded.hint', { cap: SIM_CONFIG.team.crowdCap[plan.size] ?? 0 }) }, icon('team', 16), t('np.crowded')));
      // D.4: what kind of project this plan makes (same system, different strategy).
      const profile = profileFor(s, plan.size, plan.features.length);
      if (planning && profile !== 'standard') est.append(h(`span.chip.profile.${profile}`, { id: 'np-profile', title: t(`profile.${profile}.desc`) }, icon(profile === 'indie' ? 'heart' : profile === 'blockbuster' ? 'star' : 'rocket', 16), t(`profile.${profile}`)));
      // F3.8: what players expect from this studio.
      const trust = planning ? fameLevel(fameOf(s).quality) : 'neutral';
      if (trust === 'great' || trust === 'good') est.append(h('span.chip.good', { id: 'np-fame' }, icon('heart', 16), t('np.fame.trust')));
      else if (trust === 'shaky' || trust === 'poor') est.append(h('span.chip.warn', { id: 'np-fame' }, icon('sweat', 16), t('np.fame.doubt')));
      // F3.4: what the studio's code brings into this game.
      const inherited = s.company.techDebt ?? 0;
      if (studio && debtLevel(inherited) !== 'solid') est.append(h('span.chip.warn', { id: 'np-debt', title: t('newproject.inherited_debt', { level: debtLevel(inherited) }) }, icon('code', 16), `${t('project.code')}: ${t(`debt.${debtLevel(inherited)}`)}`));
      if (s.company.solidBase) est.append(h('span.chip.good', { id: 'np-solid', title: t('newproject.solid_base') }, icon('star', 16), t('newproject.solid_base')));
      budgetLbl.textContent = t('np.budget_value', { budget: plan.budget, marketing: plan.budget * 0.3 });
      daysLbl.textContent = t('np.deadline_value', { days: plan.days, day: s.day + plan.days });
      focusLbl.textContent = t(plan.focus < 0.35 ? 'np.focus.design' : plan.focus > 0.65 ? 'np.focus.tech' : 'np.focus.balanced');
      for (const f of steppers) f();
      nameSync();
      onRefresh();
    };
    const ideaWho = (i: Inspiration) => s.empirians.find((e) => e.id === i.by)?.name ?? '';
    const ideaMark = (i: Inspiration) => (ideaWho(i) ? t('np.idea_mark', { name: ideaWho(i) }) : t('np.idea_mark_team'));
    /** D-229: the idea (if any) that touches a topic or a feature — for the bulb on its tile. */
    const ideaFor = (topicId: string, featureId?: string) => (s.company.inspirations ?? []).find((i) => i.kind !== 'polish' && i.topicId === topicId && (!featureId || i.featureId === featureId));
    const topicTiles = h('div.tiles');
    // D-140: with many topics, a row of «kind of world» chips keeps the list short.
    const topicCats = h('div.chips.tcats', { id: 'np-tcats', role: 'group', 'aria-label': t('np.tcat.label') });
    let topicCat = 'all';
    const drawTopics = () => {
      clear(topicTiles);
      clear(topicCats);
      const open = openTopics(s);
      if (open.length > 8) {
        const cats = TOPIC_CATEGORIES.filter((c) => open.some((x) => x.category === c));
        if (topicCat !== 'all' && !cats.includes(topicCat as TopicCategory)) topicCat = 'all';
        for (const c of ['all', ...cats]) topicCats.append(h(`button.chip${topicCat === c ? '.on' : ''}`, { dataset: { tcat: c }, onclick: () => { topicCat = c; drawTopics(); } }, c === 'all' ? t('np.tcat.all') : t(`tcat.${c}`)));
      }
      for (const topic of open.filter((x) => topicCat === 'all' || x.category === topicCat || x.id === plan.topicId)) { // 0.36.0 (D-102): researched genres join the list
        topicTiles.append(h('button.tile', { class: plan.topicId === topic.id ? 'on' : '', dataset: { topic: topic.id }, onclick: () => { plan.topicId = topic.id; drawTopics(); drawFeatures(); drawIdeas(); drawSequels(); drawPlatforms(); drawLessons(); refresh(); } },
          h('div.t', null, t(`topic.${topic.id}.name`)),
          (() => { const m = topicMood(s, topic.id); return m === 'calm' ? null : h(`span.mood.${m}`, null, t(`mood.${m}`)); })(),
          (() => { const i = ideaFor(topic.id); return i ? h('span.idea-mark', null, icon('idea', 13), ' ', ideaMark(i)) : null; })(),
          h('div.d', null, t(`topic.${topic.id}.blurb`))));
      }
      // EC (D-197): the next genres to discover, with what opens them (games and reputation, or the family's experience).
      const next = TOPICS.filter((x) => x.opens && !x.requires && !topicOpened(s, x)).sort((a, b) => a.opens!.games - b.opens!.games).slice(0, 2);
      if (next.length && topicCat === 'all') topicTiles.append(h('p.hint.topic-next', { id: 'np-topic-next' }, icon('key', 14), ' ', next.map((x) => t('np.topic_next', {
        topic: t(`topic.${x.id}.name`),
        need: [t(x.opens!.rep ? 'np.topic_need_rep' : 'np.topic_need', { games: x.opens!.games, rep: x.opens!.rep ?? 0 }), x.opens!.know ? t('topic.opens_know', { area: x.opens!.know.area, level: x.opens!.know.level }) : ''].filter(Boolean).join(' '),
      })).join(' · ')));
    };
    // Prerelease 1 (D-135): what the team remembers about this kind of game (only from real games; words, not numbers).
    const lessonBox = h('div.team-says', { id: 'np-lessons' });
    const drawLessons = () => {
      clear(lessonBox);
      const ls = lessonsForPlan(s, plan.topicId, plan.features);
      if (!ls.length) return;
      lessonBox.append(h('label', null, t('np.team_says')), ...ls.map((l) => {
        const w = this.lessonWords(l);
        return h(`div.quote.${l.tone > 0 ? 'good' : 'bad'}`, { dataset: { lesson: l.id } }, h(`span.chip.level.l${l.level}`, null, t(`lesson.level.${l.level}`)), ' ', t('lesson.says', { name: w.name, say: w.say }));
      }));
    };
    drawTopics();
    // Features (AW.D.1): toggles with words, not numbers.
    const featureBox = h('div.features');
    const drawFeatures = () => {
      clear(featureBox);
      const slots = FEATURE_SLOTS[plan.size] ?? 2;
      plan.features = plan.features.filter((id) => { const f = getFeature(id); return f && !featureLock(s, f, plan.size); }).slice(0, slots);
      featureBox.append(h('label', null, t('np.features', { n: slots })));
      const grid = h('div.feature-grid');
      // Only what can be chosen now (no wall of padlocks); one line says what comes next.
      // M6: what a closed feature needs, in numbers.
      const lockFacts = (f: (typeof FEATURES)[number], lock: string): Record<string, number> => {
        const u = f.unlock ?? {};
        if (lock === 'needs_releases') return { need: u.released ?? 0, have: s.projects.filter((p) => p.phase === 'released').length };
        if (lock === 'needs_reputation') return { need: u.reputation ?? 0, have: Math.round(s.company.reputation) };
        if (lock === 'needs_tech') return { need: u.tech ?? 0, have: Math.max(...s.empirians.map((e) => Math.floor(e.skills.tech))) };
        return {};
      };
      const nextLocked = FEATURES.find((f) => featureLock(s, f, plan.size) && !['too_small', 'replaced'].includes(featureLock(s, f, plan.size)!));
      for (const f of FEATURES) {
        const lock = featureLock(s, f, plan.size);
        if (lock) continue;
        const on = plan.features.includes(f.id);
        const fit = f.fit[plan.topicId] ?? 0;
        const chips = [
          t(f.work <= 0.2 ? 'fchip.work_low' : f.work <= 0.3 ? 'fchip.work_mid' : 'fchip.work_high'),
          ((r) => (r >= 0.3 ? t('fchip.risk_high') : r >= 0.2 ? t('fchip.risk') : null))(effectiveRisk(s, f)),
          f.appeal > 0 && fit >= 0.5 ? t('fchip.fit_good') : f.appeal > 0 && fit < 0 ? t('fchip.fit_bad') : null, // Q-018: every misfit now takes a little away
          f.reach >= 0.1 ? t('fchip.reach') : null,
        ].filter(Boolean) as string[];
        const fIdea = ideaFor(plan.topicId, f.id);
        grid.append(h(`button.feature${on ? '.on' : ''}${lock ? '.locked' : ''}`, { dataset: { feature: f.id }, disabled: !!lock || (!on && plan.features.length >= slots), title: lock ? t(`flock.${lock}`, lockFacts(f, lock)) : t(`feature.${f.id}.desc`), onclick: () => {
          plan.features = on ? plan.features.filter((x) => x !== f.id) : [...plan.features, f.id];
          drawFeatures();
          refresh();
          drawIdeas();
          drawLessons();
        } },
          h('div.t', null, t(`feature.${f.id}`)),
          lock ? h('div.d', null, t(`flock.${lock}`)) : h('div.chips', null, ...chips.map((c) => h(`span.chip${c === t('fchip.fit_bad') || c === t('fchip.risk_high') ? '.bad' : c === t('fchip.fit_good') || c === t('fchip.reach') ? '.good' : ''}`, null, c)), fIdea ? h('span.chip.idea', null, icon('idea', 12), ' ', ideaMark(fIdea)) : null),
        ));
      }
      featureBox.append(...[grid, h('div.hint.np-long', null, t('np.features_hint')),
        nextLocked ? h('div.hint.next-unlock.np-long', { id: 'np-next-feature' }, icon('star', 14), ` ${t('np.next_feature', { feature: nextLocked.id, how: t(`flock.${featureLock(s, nextLocked, plan.size)}`, lockFacts(nextLocked, featureLock(s, nextLocked, plan.size)!)) })}`) : null,
        studio ? h('label.check', null,
          h('input', { type: 'checkbox', id: 'np-prototype', checked: plan.prototype, onchange: (e: Event) => { plan.prototype = (e.target as HTMLInputElement).checked; refresh(); } }),
          ` ${t('np.prototype', { cost: FEATURE_CFG.prototypeCost })}`) : null,
        studio ? h('div.hint.np-long', null, t('np.prototype_hint')) : null].filter((x): x is HTMLDivElement | HTMLLabelElement => !!x));
    };
    drawFeatures();
    // Ideas from the team (0.19.0, D-068). D-229: shown where the game's topic is chosen (they are about
    // what the game is), each saying what it sets and what following it costs; tapping one picks its topic
    // (and its feature); the topic tiles and the features carry a bulb for the ideas that touch them.
    const ideaBox = h('div.ideas', { id: 'np-ideas' });
    const drawIdeas = () => {
      clear(ideaBox);
      const ideas = s.company.inspirations ?? [];
      if (!ideas.length) return;
      if (plan.ideaId) { const cur = ideas.find((i) => i.id === plan.ideaId); if (!cur || !ideaFits(cur, plan)) plan.ideaId = undefined; }
      const list = h('div.np-idea-list');
      ideaBox.append(h('label', null, icon('idea', 16), ' ', t('np.ideas')), list);
      for (const i of ideas) {
        const on = plan.ideaId === i.id;
        const sets = i.kind === 'polish' ? t('np.idea_sets.polish') : i.featureId ? t('np.idea_sets.feature', { topic: t(`topic.${i.topicId}.name`), feature: t(`feature.${i.featureId}`) }) : t('np.idea_sets.topic', { topic: t(`topic.${i.topicId}.name`) });
        list.append(h(`button.idea${on ? '.on' : ''}`, { dataset: { idea: i.id }, 'aria-pressed': String(on), onclick: () => {
          if (on) { plan.ideaId = undefined; drawIdeas(); drawTopics(); refresh(); return; }
          if (i.topicId) plan.topicId = i.topicId;
          if (i.featureId && !plan.features.includes(i.featureId)) plan.features = [...plan.features, i.featureId].slice(-(FEATURE_SLOTS[plan.size] ?? 2));
          plan.ideaId = i.id;
          drawTopics(); drawFeatures(); drawSequels(); drawPlatforms(); drawLessons(); refresh(); drawIdeas();
        } }, icon('idea', 18),
          h('span.idea-body', null, h('b', null, sets), h('span.idea-say', null, tr(ideaText(s, i)))),
          h('span.chip', null, on ? `✓ ${t('np.idea_on')}` : t('np.idea_use'))));
      }
      ideaBox.append(h('div.hint', null, t('np.ideas_hint', { work: Math.round(IDEA_WORK * 100) })));
    };
    drawIdeas();
    // Sequels (0.23.0, D-073): continue a game people liked, in its world. Optional.
    const sequelBox = h('div.ideas.sequels', { id: 'np-sequels' });
    const sequelable = s.projects.filter((q) => !sequelBlock(s, q)).sort((a, b) => b.result!.averageScore - a.result!.averageScore).slice(0, 4);
    /** B4 (D-207, point 16): a sequel fills in its world and a numbered name. */
    const pickSequel = (q: Project) => {
      plan.sequelOf = q.id;
      plan.topicId = q.topicId;
      plan.name = sequelName(s, q); // AJ3 (D-216): «Name II», «Name III»… (always editable)
      (nameInput as HTMLInputElement).value = plan.name;
      drawTopics(); drawFeatures(); drawIdeas(); drawSequels(); refresh();
    };
    const drawSequels = () => {
      clear(sequelBox);
      if (!sequelable.length) return;
      if (plan.sequelOf && sequelable.find((q) => q.id === plan.sequelOf)?.topicId !== plan.topicId) plan.sequelOf = undefined;
      const list = h('div.np-seq-list');
      sequelBox.append(h('label', null, t('np.sequel')), list);
      for (const q of sequelable) {
        const on = plan.sequelOf === q.id;
        const fans = fansOf(q) * sagaFatigue(sagaOf(s, q).length + 1);
        list.append(h(`button.idea${on ? '.on' : ''}`, { dataset: { sequel: q.id }, onclick: () => { if (!on) pickSequel(q); } }, icon('box', 18), h('span', null, t('np.sequel_of', { game: q.name, score: q.result!.averageScore })),
          h(`span.chip${fans >= 0.5 ? '.good' : ''}`, null, t(fans >= 0.5 ? 'np.sequel_fans_many' : fans >= 0.2 ? 'np.sequel_fans_some' : 'np.sequel_fans_few')),
          h('span.chip', null, t(on ? 'np.sequel_on' : 'np.sequel_use'))));
      }
      sequelBox.append(h('div.hint.np-long', null, t('np.sequel_hint')));
    };
    const seg = (options: [string, string][], get: () => string, set: (v: string) => void) => {
      const el = h('div.seg');
      const draw = () => {
        clear(el);
        for (const [v, label] of options) el.append(h('button', { class: get() === v ? 'on' : '', onclick: () => { set(v); draw(); refresh(); } }, label));
      };
      draw();
      return el;
    };
    /**
     * AJ3 (D-216): five name ideas for the chosen topic, none already used in this game. Until the player writes or
     * picks a name, the name follows the topic (its first idea); «Other ideas» draws five more.
     */
    let nameTouched = !!draft;
    let nameRoll = 0;
    let ideasFor = '';
    let nameIdeas: string[] = [];
    const ideasBox = h('div.np-name-ideas', { id: 'np-name-ideas', role: 'group', 'aria-label': t('np.name_ideas') });
    const drawNameIdeas = () => {
      clear(ideasBox);
      for (const n of nameIdeas) {
        const on = n === plan.name;
        ideasBox.append(h(`button.chip.name-idea${on ? '.on' : ''}`, { dataset: { nameIdea: n }, 'aria-pressed': on ? 'true' : 'false', onclick: () => {
          plan.name = n; nameTouched = true; (nameInput as HTMLInputElement).value = n; drawNameIdeas(); refresh();
        } }, n));
      }
      ideasBox.append(h('button.chip.toggle.name-more', { id: 'np-name-more', onclick: () => {
        nameRoll++; ideasFor = ''; syncNameIdeas(true);
      } }, icon('rotate', 14), t('np.name_more')));
    };
    /** New ideas when the topic changes (or on «Other ideas»); the name follows them only if the player has not chosen one. */
    const syncNameIdeas = (force = false) => {
      const key = `${plan.topicId}|${nameRoll}`;
      if (!force && key === ideasFor) return;
      ideasFor = key;
      nameIdeas = suggestNames(s, plan.topicId, nameRoll);
      if (!nameTouched && !plan.sequelOf && nameIdeas[0]) { plan.name = nameIdeas[0]; (nameInput as HTMLInputElement).value = plan.name; }
      drawNameIdeas();
      if (force) refresh();
    };
    const nameInput = h('input', { type: 'text', id: 'np-name', 'aria-label': t('np.name'), value: plan.name, maxLength: 32, oninput: (e: Event) => { plan.name = (e.target as HTMLInputElement).value; nameTouched = true; drawNameIdeas(); refresh(); } });
    nameSync = () => syncNameIdeas();
    syncNameIdeas();
    // 0.26.0 (D-080): big productions get a bigger budget range, more time and their own plan.
    const B = SIM_CONFIG.big;
    const bigMaxBudget = Math.max(0, Math.floor(Math.min(s.company.money - 500, 120000) / 1000) * 1000);
    // B4 (D-207): buttons instead of sliders. Each − / + moves one rung of a ladder of round values (budget), a week (deadline)
    // or 5 % (approach, which keeps the old precision: each genre has its own ideal mix).
    const SP0 = SIM_CONFIG.superprod;
    const nice = (min: number, max: number): number[] => {
      const out: number[] = [];
      for (let k = 1; k <= 1e6; k *= 10) for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8]) { const v = m * k * 100; if (v >= min && v <= max) out.push(v); }
      return out;
    };
    const budgetMax = () => (plan.size === 'large' && plan.big.super ? Math.max(SP0.minBudget, Math.floor(Math.min(s.company.money - 500, SP0.maxBudget) / 5000) * 5000) : plan.size === 'large' ? Math.max(bigMaxBudget, B.minBudget) : maxBudget);
    const budgetLadder = () => {
      const max = budgetMax();
      const min = plan.size === 'large' && plan.big.super ? SP0.minBudget : 0;
      return [...new Set([min, ...nice(Math.max(min, 250), max), max, plan.budget])].filter((v) => v >= min && v <= max).sort((x, y) => x - y);
    };
    const daysMax = () => (plan.size === 'large' && plan.big.super ? SP0.maxDays : plan.size === 'large' ? B.maxDays : plan.size === 'mini' ? SIM_CONFIG.mini.maxDays : PROJECT_LIMITS.maxDays);
    const daysLadder = () => { const out: number[] = []; for (let d = PROJECT_LIMITS.minDays; d <= daysMax(); d += 7) out.push(d); for (const x of [daysMax(), plan.days]) if (!out.includes(x) && x <= daysMax()) out.push(x); return out.sort((x, y) => x - y); };
    const focusLadder = () => Array.from({ length: 17 }, (_, i) => Math.round((0.1 + i * 0.05) * 100) / 100);
    const steppers: (() => void)[] = [];
    /**
     * AJ1 (D-216): the budget is a thick slider again (D-207 had made it − / +). The whole bar takes the
     * finger or the mouse: pressing anywhere jumps there and dragging follows, snapped to the same ladder of
     * round values; the amount above it changes while sliding. − and + stay at its ends for one rung at a time,
     * and the keyboard moves it (arrows, Page Up/Down, Home/End).
     * X2 (D-240): the same slider for the approach (Design ↔ Technology, each end with its share) and the deadline
     * (a square per week, coloured by what the estimate says of that deadline): one system for the three controls.
     */
    type SliderOpts = { cls?: string; scale?: () => [string, string]; ticks?: (v: number) => string; text?: () => string };
    const slider = (id: string, label: string, get: () => number, set: (v: number) => void, ladder: () => number[], show: () => string | (HTMLElement | string)[], o: SliderOpts = {}) => {
      const val = h('b.bs-v', { id: `${id}-value`, 'aria-live': 'polite' });
      const fill = h('i.bs-fill');
      const knob = h('i.bs-knob');
      const ticks = o.ticks ? h('span.bs-ticks', { id: `${id}-ticks`, 'aria-hidden': 'true' }) : null;
      const track = h('div.bs-track', { id: `${id}-track`, role: 'slider', tabindex: '0', 'aria-label': label }, h('i.bs-rail', null, fill), ticks, knob);
      const lo = h('span.bs-lo');
      const hi = h('span.bs-hi');
      const pick = (v: number) => { if (v === get()) return; set(v); refresh(); };
      const step = (d: number) => {
        const L = ladder(), cur = get();
        const i = L.findIndex((x) => x >= cur - 1e-9);
        pick(L[Math.max(0, Math.min(L.length - 1, (i < 0 ? L.length - 1 : i) + d))]!);
      };
      const minus = h('button.stp-b', { id: `${id}-minus`, 'aria-label': t('np.less', { what: label }), onclick: () => step(-1) }, '−');
      const plus = h('button.stp-b', { id: `${id}-plus`, 'aria-label': t('np.more', { what: label }), onclick: () => step(1) }, '+');
      const at = (clientX: number) => {
        const L = ladder(), r = track.getBoundingClientRect();
        const pad = knob.offsetWidth / 2 || 19; // the knob's centre reaches both ends
        const f = Math.max(0, Math.min(1, (clientX - r.left - pad) / Math.max(1, r.width - 2 * pad)));
        pick(L[Math.round(f * (L.length - 1))]!);
      };
      track.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0) return;
        ev.preventDefault();
        track.setPointerCapture(ev.pointerId);
        track.classList.add('drag');
        (track as HTMLElement).focus({ preventScroll: true });
        at(ev.clientX);
      });
      track.addEventListener('pointermove', (ev) => { if (track.hasPointerCapture(ev.pointerId)) at(ev.clientX); });
      const end = (ev: PointerEvent) => { if (track.hasPointerCapture(ev.pointerId)) track.releasePointerCapture(ev.pointerId); track.classList.remove('drag'); };
      track.addEventListener('pointerup', end);
      track.addEventListener('pointercancel', end);
      track.addEventListener('keydown', (ev) => {
        const L = ladder();
        const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -3, PageUp: 3, Home: -L.length, End: L.length }[ev.key];
        if (d === undefined) return;
        ev.preventDefault();
        step(d);
      });
      const el = h(`div.budget-slider.plan-slider${o.cls ? `.${o.cls}` : ''}`, { id, role: 'group', 'aria-label': label }, val, h('div.bs-row', null, minus, track, plus), h('div.bs-scale', null, lo, hi));
      let tickKey = '';
      steppers.push(() => {
        const L = ladder(), cur = get();
        const i = Math.max(0, L.findIndex((x) => x >= cur - 1e-9));
        const pct = L.length > 1 ? (i / (L.length - 1)) * 100 : 0;
        const shown = show();
        clear(val);
        if (typeof shown === 'string') val.textContent = shown; else val.append(...shown);
        (track as HTMLElement).style.setProperty('--p', String(pct / 100));
        const [loT, hiT] = o.scale ? o.scale() : [fmtMoney(L[0] ?? cur), fmtMoney(L[L.length - 1] ?? cur)];
        lo.textContent = loT;
        hi.textContent = hiT;
        if (ticks && o.ticks) {
          // One square per rung, coloured by what it would mean; the ones up to the chosen value are full.
          const kinds = L.map((v) => o.ticks!(v));
          const key = `${L.join(',')}|${kinds.join(',')}|${cur}`;
          if (key !== tickKey) {
            tickKey = key;
            clear(ticks);
            L.forEach((v, k) => ticks.append(h(`i.bs-tick.t-${kinds[k]}${v <= cur + 1e-9 ? '.on' : ''}${Math.abs(v - cur) < 1e-9 ? '.now' : ''}`, { dataset: { v: String(v), kind: kinds[k]! } })));
          }
        }
        el.dataset.value = String(cur);
        el.dataset.min = String(L[0] ?? cur);
        el.dataset.max = String(L[L.length - 1] ?? cur);
        track.setAttribute('aria-valuemin', String(L[0] ?? cur));
        track.setAttribute('aria-valuemax', String(L[L.length - 1] ?? cur));
        track.setAttribute('aria-valuenow', String(cur));
        track.setAttribute('aria-valuetext', o.text ? o.text() : typeof shown === 'string' ? shown : val.textContent ?? '');
        (minus as HTMLButtonElement).disabled = !L.some((x) => x < cur - 1e-9);
        (plus as HTMLButtonElement).disabled = !L.some((x) => x > cur + 1e-9);
      });
      return el;
    };
    const budgetStep = slider('np-budget', t('np.budget'), () => plan.budget, (v) => { plan.budget = v; if (plan.size === 'large' && plan.big.super) drawBig(); }, budgetLadder, () => fmtMoney(plan.budget));
    // X2 (D-240): each week of the deadline is a square, coloured by what the team's estimate says of it.
    const dayKind = (d: number) => { const mid = estimateNow().productionDays[1] / 1.25; return d < mid ? 'short' : d < mid * 1.3 ? 'tight' : d < mid * 2.2 ? 'ok' : 'long'; };
    const daysStep = slider('np-days', t('np.deadline'), () => plan.days, (v) => { plan.days = v; }, daysLadder, () => t('np.sum.days', { days: plan.days }), {
      cls: 'days-slider', ticks: dayKind,
      scale: () => { const L = daysLadder(); return [t('np.sum.days', { days: L[0] ?? plan.days }), t('np.sum.days', { days: L[L.length - 1] ?? plan.days })]; },
    });
    // X2 (D-240): the approach — Design on the left, Technology on the right, each end with its share.
    const focusWord = () => t(plan.focus < 0.35 ? 'np.focus.design' : plan.focus > 0.65 ? 'np.focus.tech' : 'np.focus.balanced');
    const focusStep = slider('np-focus', t('np.focus'), () => plan.focus, (v) => { plan.focus = v; }, focusLadder, focusWord, {
      cls: 'focus-slider',
      scale: () => [t('np.focus.end.design', { n: Math.round((1 - plan.focus) * 100) }), t('np.focus.end.tech', { n: Math.round(plan.focus * 100) })],
      text: () => `${focusWord()} · ${t('np.focus.end.design', { n: Math.round((1 - plan.focus) * 100) })} · ${t('np.focus.end.tech', { n: Math.round(plan.focus * 100) })}`,
    });
    const syncRanges = () => {
      const large = plan.size === 'large';
      const sup = large && plan.big.super;
      if (large && !sup) { plan.budget = Math.min(plan.budget, Math.max(bigMaxBudget, B.minBudget)); plan.days = Math.min(plan.days, B.maxDays); }
      if (!large) { plan.budget = Math.min(plan.budget, maxBudget); plan.days = Math.min(plan.days, PROJECT_LIMITS.maxDays); }
      refresh();
    };
    // 0.28.0 (D-086): the game's creative identity — audience (consolidated studio), direction (four games out).
    const identityBox = h('div.section.identity', { id: 'np-identity' });
    const directionBox = h('div.section.identity', { id: 'np-direction' }); // B4: audience and direction on two screens
    // D-231: each choice shows what it changes, from the simulation's own numbers (▲ good for you, ▼ a cost).
    const IDC = SIM_CONFIG.identity;
    const fmtScore = (x: number) => (Number.isInteger(x) ? fmtNum1(x).replace(/[.,]0$/, '') : Number.isInteger(Math.round(x * 100) / 10) ? fmtNum1(x) : fmtNum2(x));
    const pct = (x: number) => `${x > 0 ? '+' : '−'}${Math.round(Math.abs(x) * 100)}\u00a0%`; // never «%» alone on a line
    const fx = (key: string, delta: number, goodIfUp = true, params: Record<string, string | number> = {}) =>
      h(`span.fx.${(delta > 0) === goodIfUp ? 'up' : 'down'}`, { dataset: { fx: key } }, `${(delta > 0) === goodIfUp ? '▲' : '▼'} ${t(`np.fx.${key}`, { v: pct(delta), ...params })}`);
    const fxRow = (chips: (HTMLElement | null)[]) => { const c = chips.filter((x): x is HTMLElement => !!x); return c.length ? h('div.fxs', null, ...c) : null; };
    const audienceFx = (a: 'all' | 'family' | 'core') => {
      const k = IDC.audience[a]!;
      return fxRow([
        k.reach !== 1 ? fx('reach', k.reach - 1) : null,
        k.price !== 1 ? fx('price', k.price - 1) : null,
        k.tail !== 1 ? fx('tail', k.tail - 1) : null,
        a === 'family' ? h('span.fx.down', { dataset: { fx: 'family' } }, `▼ ${t('np.fx.family')}`) : null,
        a === 'core' ? h('span.fx.down', { dataset: { fx: 'core' } }, `▼ ${t('np.fx.core', { hi: fmtScore(IDC.coreExcellent), lo: fmtScore(IDC.coreMediocre) })}`) : null,
      ]);
    };
    const directionFx = (d: 'accessible' | 'deep' | 'experimental' | undefined) => {
      if (!d) return null;
      const k = IDC.direction[d]!;
      return fxRow([
        k.work ? fx('work', k.work, false) : null,
        k.ceiling ? h(`span.fx.${k.ceiling > 0 ? 'up' : 'down'}`, { dataset: { fx: 'ceiling' } }, `${k.ceiling > 0 ? '▲' : '▼'} ${t('np.fx.ceiling', { v: `${k.ceiling > 0 ? '+' : '−'}${fmtScore(Math.abs(k.ceiling))}` })}`) : null,
        d === 'experimental' ? h('span.fx.bet', { dataset: { fx: 'bet' } }, `◆ ${t('np.fx.bet', { lo: `−${fmtScore(Math.abs(IDC.experimentalSpread[0]))}`, hi: `+${fmtScore(IDC.experimentalSpread[1])}` })}`) : null,
        k.reach !== 1 ? fx('reach', k.reach - 1) : null,
        k.tail !== 1 ? fx('tail', k.tail - 1) : null,
        d === 'experimental' ? h('span.fx.up', { dataset: { fx: 'cult' } }, `▲ ${t('np.fx.cult', { at: fmtScore(IDC.cultAt), v: pct(IDC.cultTail - 1) })}`) : null,
      ]);
    };
    const drawIdentity = () => {
      clear(identityBox);
      clear(directionBox);
      if (!studio) return;
      identityBox.append(h('label', null, t('np.audience')),
        h('div.tiles.small', null, ...(['all', 'family', 'core'] as const).map((a) => h(`button.tile${plan.audience === a ? '.on' : ''}`, { dataset: { audience: a }, onclick: () => { plan.audience = a; drawIdentity(); refresh(); } }, h('div.t', null, t(`np.audience.${a}`)), h('div.d', null, t(`np.audience.${a}.desc`)), audienceFx(a)))));
      if (unlocked(s, 'direction')) {
        directionBox.append(h('label', null, t('np.direction')),
          h('div.tiles.small', null, ...([undefined, 'accessible', 'deep', 'experimental'] as const).map((d) => h(`button.tile${plan.direction === d ? '.on' : ''}`, { dataset: { direction: d ?? 'none' }, onclick: () => { plan.direction = d; drawIdentity(); refresh(); } }, h('div.t', null, t(`np.direction.${d ?? 'none'}`)), h('div.d', null, t(`np.direction.${d ?? 'none'}.desc`)), directionFx(d)))));
      }
    };
    // D-226: publishers no longer fund games (the owner found them senseless; every strategy with one lost money).
    // 0.34.0 (D-099): the platforms it is made for (PC by default); costs and players in words.
    const platBox = h('div.section.platforms', { id: 'np-platforms' });
    const drawPlatforms = () => {
      clear(platBox);
      if (!platformsOpen(s)) { platBox.style.display = 'none'; return; }
      platBox.style.display = '';
      const avail = availablePlatforms(s);
      plan.platforms = plan.platforms.filter((id) => avail.some((d) => d.id === id));
      if (!plan.platforms.length) plan.platforms = ['pc'];
      const excl = plan.platforms.length === 1 && plan.platforms[0] !== 'pc';
      platBox.append(h('label', null, t('np.platforms')),
        h('div.tiles.small', null, ...avail.map((d) => {
          const on = plan.platforms.includes(d.id);
          const share = platformShare(d, plan.topicId, plan.size, s.day);
          const fit = d.kind === 'pc' ? null : share >= 0.35 ? 'good' : share >= 0.15 ? 'ok' : 'bad';
          const stage = platformStage(d, s.day);
          const cost = platformCost(s, ['pc', d.id], plan.size as ProjectSize);
          return h(`button.tile${on ? '.on' : ''}`, { dataset: { platform: d.id }, title: platformDesc(d.id), onclick: () => {
            if (on && plan.platforms.length === 1) return;
            plan.platforms = on ? plan.platforms.filter((x) => x !== d.id) : [...plan.platforms, d.id].slice(-SIM_CONFIG.platforms.maxPlatforms);
            plan.platforms.sort((a, b) => avail.findIndex((x) => x.id === a) - avail.findIndex((x) => x.id === b));
            drawPlatforms(); refresh();
          } },
            h('div.t', null, brandBadge(PLATFORM_MAKER[d.id] ?? consoleMaker(s, d.id)), ' ', platformName(d.id)),
            h('div.d', null, d.kind === 'pc' ? t(`platform.kind.${d.kind}`) : `${t(`platform.kind.${d.kind}`)} · ${t(`platform.stage.${stage}`)}`),
            h('div.chips', null,
              fit ? h(`span.chip.${fit === 'good' ? 'good' : fit === 'bad' ? 'bad' : ''}`, { dataset: { fit } }, t(`np.platform.fit_${fit}`)) : null,
              stage === 'new' && d.launchDay > 0 ? h('span.chip.good', null, t('np.platform.launch_title')) : null,
              h('span.chip', null, d.kind === 'pc' ? t('np.platform.home') : t('np.platform.cost', { cost })),
            ));
        })),
        excl ? h('div.hint', { id: 'np-exclusive' }, icon('star', 14), ` ${t('np.platform.exclusive', { pay: exclusivePay(s, plan.platforms[0]!, plan.topicId, plan.size as ProjectSize), platform: plan.platforms[0]! })}`) : '',
        h('div.hint.np-long', null, t('np.platforms.hint')));
    };
    const bigBox = h('div.section.big-plan', { id: 'np-big' });
    const bigPushBox = h('div.section.big-plan', { id: 'np-big-push' }); // B4: the big plan in two screens (look, then push)
    const drawBig = () => {
      clear(bigBox);
      clear(bigPushBox);
      if (plan.size !== 'large') { bigBox.style.display = 'none'; bigPushBox.style.display = 'none'; relayout(); return; }
      bigBox.style.display = '';
      bigPushBox.style.display = '';
      const bp = plan.big;
      bigBox.append(h('label', null, t('np.big')),
        h('p.hint', null, t('np.big.requires', { team: B.minTeam, budget: B.minBudget })),
        h('div.hint', null, t('np.big.visuals')),
        seg([['standard', t('np.big.visuals.standard')], ['high', t('np.big.visuals.high')], ...(techUnlock(s, 'visuals_showcase') ? [['showcase', t('np.visuals.showcase')] as [string, string]] : [])], () => bp.visuals, (v) => { bp.visuals = v as 'standard' | 'high' | 'showcase'; }),
        h('div.hint', null, t('np.big.visuals_hint')),
        h('label.check', null, h('input', { type: 'checkbox', id: 'np-big-qa', checked: bp.qa, onchange: (e: Event) => { bp.qa = (e.target as HTMLInputElement).checked; } }), ` ${t('np.big.qa', { cost: B.qaCost })}`),
        h('div.hint', null, t('np.big.qa_hint')));
      bigPushBox.append(h('label', null, t('np.big.campaign')),
        seg([0, 1, 2].map((c) => [String(c), t(`np.big.campaign.${c}`, { cost: B.campaignCost[c] ?? 0 })] as [string, string]), () => String(bp.campaign), (v) => { bp.campaign = Number(v) as 0 | 1 | 2; drawBig(); }),
        h('div.hint', { id: 'np-big-bar' }, t('np.big.campaign_hint', { bar: B.expectation[bp.campaign] ?? 7 })));
      // 0.36.0 (D-105): the superproduction (once the studio has the tool).
      // B5 (D-208): it is a size of its own now (the ladder); here, what it needs and what it promises.
      if (bp.super) {
        const SP = SIM_CONFIG.superprod;
        const why = superBlock(s, Math.max(plan.budget, SP.minBudget), Math.min(plan.days, SP.maxDays));
        bigPushBox.append(
          h('label', { id: 'np-super' }, t('np.super')),
          h(`div.hint${why ? '.warn' : ''}`, { id: 'np-super-hint' }, why ? t(`error.${why}`) : t('np.super.hint', { team: SP.minTeam, min: SP.minBudget, max: SP.maxBudget, days: SP.maxDays })),
          bp.super ? h('div.hint', { id: 'np-super-bar' }, icon('star', 14), ` ${t('np.super.bar', { bar: Math.round(superBar(B.expectation[bp.campaign] ?? 7, { id: '', big: bp } as never, s) * 10) / 10, lift: Math.round(superCeiling(plan.budget) * 100) / 100 })}`) : '',
        );
      }
    };
    // 0.36.0 (D-102): what the studio's research makes possible in this game (only once it has the tools).
    const techBox = h('div.section.tech-plan', { id: 'np-tech' });
    const drawTechBox = () => {
      clear(techBox);
      const looks = plan.size === 'medium' ? (['standard', ...(techUnlock(s, 'visuals_medium') ? ['high'] : []), ...(techUnlock(s, 'visuals_showcase') ? ['showcase'] : [])] as const) : ['standard'];
      if (!looks.includes(plan.visuals as never)) plan.visuals = 'standard';
      const sound = techUnlock(s, 'soundtrack') > 0;
      if (looks.length < 2 && !sound && !engineOpen) { techBox.style.display = 'none'; plan.soundtrack = false; return; }
      techBox.style.display = '';
      techBox.append(h('label', null, t('np.tech')));
      if (engineOpen) {
        const choices = engineChoices(s);
        techBox.append(h('div.hint', null, t('np.engine')),
          h('div.seg', { id: 'np-engine' }, ...choices.map((c) => h('button', { class: plan.engine === c ? 'on' : '', dataset: { engine: c }, onclick: () => { plan.engine = c; drawTechBox(); refresh(); } },
            t(`np.engine.${c}`, { cost: licenceFee(plan.size), version: s.company.engine?.version ?? 1 })))),
          h('div.hint', null, t(`np.engine.hint_${plan.engine}`)));
      }
      if (looks.length > 1) techBox.append(h('div.hint', null, t('np.big.visuals')), seg(looks.map((v) => [v, t(v === 'showcase' ? 'np.visuals.showcase' : `np.big.visuals.${v}`)] as [string, string]), () => plan.visuals, (v) => { plan.visuals = v as 'standard' | 'high' | 'showcase'; }), h('div.hint', null, t('np.visuals.hint')));
      if (sound) techBox.append(h('label.check', null, h('input', { type: 'checkbox', id: 'np-soundtrack', checked: plan.soundtrack, onchange: (e: Event) => { plan.soundtrack = (e.target as HTMLInputElement).checked; } }), ` ${t('np.soundtrack', { cost: soundtrackCost(plan.size) })}`), h('div.hint', null, t('np.soundtrack.hint')));
    };

    // B5 (D-208): the size ladder — minigame, small, medium, big production and superproduction, as each opens.
    const superOpen = techUnlock(s, 'superproduction') > 0 && (unlocked(s, 'superproduction') || s.projects.some((p) => !!p.big?.super));
    const sizeOpts: [string, string][] = [
      ...(planning ? [['mini', t('np.size.mini')] as [string, string]] : []),
      ['small', t('np.size.small')],
      ...(studio ? [['medium', t('np.size.medium')] as [string, string]] : []),
      ...(unlocked(s, 'bigproduction') ? [['large', t('np.size.large')] as [string, string]] : []),
      ...(superOpen ? [['super', t('np.size.super')] as [string, string]] : []),
    ];
    const sizeKey = () => (plan.size === 'large' && plan.big.super ? 'super' : plan.size);
    const priceBox = h('div.section', { id: 'np-price' });
    const drawPrice = () => {
      clear(priceBox);
      const prices = PROJECT_LIMITS.prices.filter((p) => plan.size !== 'mini' || p <= SIM_CONFIG.mini.maxPrice);
      if (!prices.includes(plan.price as never)) plan.price = prices[prices.length - 1]!;
      priceBox.append(h('label', null, t('np.price')), seg(prices.map((p) => [String(p), fmtPrice(p)]), () => String(plan.price), (v) => (plan.price = Number(v))));
    };
    const pickSize = (v: string) => {
      const sup = v === 'super';
      plan.size = (sup ? 'large' : v) as ProjectSize;
      plan.big.super = sup;
      fitDays();
      if (plan.size === 'large') { plan.budget = Math.max(plan.budget, Math.min(bigMaxBudget, SIM_CONFIG.big.minBudget)); plan.days = Math.max(plan.days, 154); }
      if (sup) { plan.budget = Math.max(plan.budget, SIM_CONFIG.superprod.minBudget); plan.days = Math.max(plan.days, 280); }
      drawPrice(); drawFeatures(); drawBig(); drawTechBox(); drawPlatforms(); syncRanges();
    };
    if (planning) drawPrice();
    const sizeHint = h('div.hint', { id: 'np-size-hint' }, t(`np.size.hint.${sizeKey()}`));
    // B5 (D-208): the ladder on its own screen (with what each size is); the price on the next one.
    const sizePrice = planning ? h('div.section', { id: 'np-size' }, h('label', null, t('np.size')),
      h('div.seg', { id: 'np-sizes' }, ...sizeOpts.map(([v, label]) => h('button', { class: sizeKey() === v ? 'on' : '', dataset: { size: v }, onclick: (e: Event) => {
        pickSize(v);
        for (const b of Array.from((e.currentTarget as HTMLElement).parentElement!.children)) b.classList.toggle('on', (b as HTMLElement).dataset.size === v);
        sizeHint.textContent = t(`np.size.hint.${v}`);
        refresh();
      } }, label))),
      sizeHint) : null;
    // M6: the next game size still closed, with what it needs in plain facts (no «keep playing» hints).
    const nextSize = !studio ? 'medium' : !unlocked(s, 'bigproduction') ? 'large' : null;
    const sizeNext = nextSize && planning ? h('div.hint.size-next', { id: 'np-size-next' }, t(`np.size_next.${nextSize}`), ' ',
      ...sizeNeeds(s, nextSize).map((n) => h(`span.need${n.ok ? '.ok' : ''}`, { dataset: { need: n.kind } }, t(`np.need.${n.kind}`, { need: n.need, have: n.have })))) : null;
    const focusSec = h('div.section', null, h('label', null, t('np.focus')), focusStep, h('div.hint.np-long', null, t('np.focus_hint')));
    const budgetSec = planning ? h('div.section', null, h('label', null, t('np.budget')), budgetStep, h('div.hint', null, budgetLbl)) : null;
    const daysSec = h('div.section', null, h('label', null, t('np.deadline')), daysStep,
      h('div.row.stp-row', null, h('div.hint', null, daysLbl), h('button.chip.toggle', { id: 'np-days-fit', onclick: () => { fitDays(); syncRanges(); } }, icon('clock', 16), t('np.days_fit'))));
    const nameSec = h('div.section.np-name', null, h('label', null, t('np.name')), nameInput, h('div.hint.np-name-hint', null, t('np.name_hint')), ideasBox);
    const topicSec = h('div.section', null, ideaBox, h('label', null, t('np.topic')), topicCats, topicTiles);
    // B4 (D-207, point 16): first of all, a new game or a sequel (only when a sequel is possible).
    const freshName = plan.name;
    let kind: 'new' | 'sequel' = 'new';
    const kindBox = h('div.section', { id: 'np-kind' });
    const drawKind = () => {
      clear(kindBox);
      kindBox.append(h('label', null, t('np.kind')),
        h('div.tiles.small.np-kinds', null,
          h(`button.tile${kind === 'new' ? '.on' : ''}`, { id: 'np-kind-new', onclick: () => {
            kind = 'new';
            if (plan.sequelOf) { plan.sequelOf = undefined; plan.name = freshName; (nameInput as HTMLInputElement).value = plan.name; nameTouched = false; ideasFor = ''; }
            drawKind(); drawTopics(); drawFeatures(); drawIdeas(); refresh();
          } }, h('div.t', null, icon('rocket', 18), ' ', t('np.kind.new')), h('div.d', null, t('np.kind.new_desc'))),
          h(`button.tile${kind === 'sequel' ? '.on' : ''}`, { id: 'np-kind-sequel', onclick: () => { kind = 'sequel'; if (!plan.sequelOf) pickSequel(sequelable[0]!); drawKind(); } },
            h('div.t', null, icon('box', 18), ' ', t('np.kind.sequel')), h('div.d', null, t('np.kind.sequel_desc')))));
      if (kind === 'sequel') { drawSequels(); kindBox.append(sequelBox); }
      relayout();
    };
    // D-143 / B4 (D-207, point 15): the plan goes step by step (game → production → content → market → summary). Each step is
    // one or more screens that fit without scrolling; long lists of choices turn pages (‹ 1/3 ›) instead of scrolling.
    // Back and Next go screen by screen; every choice is kept when going back; the summary of the plan stays in sight.
    type NpTab = 'game' | 'production' | 'content' | 'market' | 'summary';
    const market = studio || platformsOpen(s);
    const tabsOn: NpTab[] = planning ? ['game', 'production', 'content', ...(market ? ['market' as const] : []), 'summary'] : ['game', 'production', 'summary'];
    type NpPage = { el: HTMLElement; on: () => boolean };
    const pages: Record<NpTab, NpPage[]> = { game: [], production: [], content: [], market: [], summary: [] };
    const visiblePages = (k: NpTab) => pages[k].filter((p) => p.on());
    let curTab: NpTab = draft?.tab && (draft.tab as NpTab) in pages ? (draft.tab as NpTab) : 'game';
    let curPage = draft?.page ?? 0;
    const visited = new Set<NpTab>(['game']);
    const tabBar = h('ol.np-steps', { 'aria-label': t('np.steps') });
    const stepNo = h('span.np-stepno', { id: 'np-stepno' });
    const backBtn = h('button.big-btn.ghost', { id: 'np-back', onclick: () => go(-1) }, '‹ ', t('np.back'));
    const nextBtn = h('button.big-btn.mint', { id: 'np-forward', onclick: () => go(1) }, t('np.next'), ' ›');
    // D-212: a step is one screen that scrolls (its parts one under the other), not a run of pages.
    const showTab = (k: NpTab, _page = 0) => {
      const changed = curTab !== k;
      curTab = k;
      const vis = visiblePages(k);
      curPage = 0;
      visited.add(k);
      for (const tk of Object.keys(pages) as NpTab[]) for (const pg of pages[tk]) pg.el.hidden = !(tk === k && vis.includes(pg));
      if (changed) body.scrollTop = 0;
      for (const b of tabBar.querySelectorAll('button')) {
        const bk = (b as HTMLElement).dataset.tab as NpTab;
        b.classList.toggle('on', bk === k);
        b.classList.toggle('done', bk !== k && visited.has(bk));
        if (bk === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      }
      const i = tabsOn.indexOf(k);
      stepNo.textContent = t('np.step', { n: i + 1, total: tabsOn.length, name: t(`np.tab.${k}`) });
      const last = i === tabsOn.length - 1;
      backBtn.hidden = i === 0;
      nextBtn.hidden = last;
      startWrap.hidden = !last;
      if (k === 'summary') drawSummary();
      relayout();
    };
    const go = (d: number) => {
      const i = tabsOn.indexOf(curTab) + d;
      if (i >= 0 && i < tabsOn.length) showTab(tabsOn[i]!, d < 0 ? -1 : 0);
    };
    tabsOn.forEach((k, i) => tabBar.append(h('li', null, h('button.np-step', { id: `np-tab-${k}`, dataset: { tab: k }, onclick: () => showTab(k) }, h('b', null, String(i + 1)), h('span', null, t(`np.tab.${k}`))))));
    const page = (k: NpTab, cols: (HTMLElement | null)[][], on: () => boolean = () => true) => {
      const el = h(`div.np-panel.np-page${cols.length > 1 ? '.cols' : ''}`, { dataset: { panel: k } }, ...cols.map((c) => h('div.col', null, ...c)));
      pages[k].push({ el, on });
      return el;
    };
    /**
     * B4 (D-207): a grid of choices that turns pages instead of scrolling. After layout, as many tiles as fit in the
     * screen are shown (measured, so it works on any screen and text size); ‹ › move between pages. The page with
     * the chosen tile opens first.
     */
    const pager = (_getGrid: () => Element | null) => { /* D-212: grids scroll with their step */ };
    relayout = () => { const vis = visiblePages(curTab); for (const pg of pages[curTab]) pg.el.hidden = !vis.includes(pg); };
    // The last screen: the name and the whole plan, each line with a way back to change it.
    const summaryBox = h('div.np-summary', { id: 'np-summary' });
    const drawSummary = () => {
      clear(summaryBox);
      const row = (k: string, step: NpTab, value: string) => h('div.np-sum-row', { dataset: { sum: k } },
        h('span.k', null, t(`np.sum.${k}`)), h('span.v', null, value),
        h('button.link', { dataset: { edit: step }, onclick: () => showTab(step) }, t('np.sum.change')));
      const sizeTxt = t(`np.size.${sizeKey()}`);
      summaryBox.append(...[
        row('topic', 'game', `${plan.sequelOf ? `${t('np.sum.sequel')} · ` : ''}${t(`topic.${plan.topicId}.name`)}${planning ? ` · ${sizeTxt}` : ''}${planning ? ` · ${fmtPrice(plan.price)}` : ''}`),
        row('production', 'production', [t(plan.focus < 0.35 ? 'np.focus.design' : plan.focus > 0.65 ? 'np.focus.tech' : 'np.focus.balanced'), planning ? t('np.sum.budget', { budget: plan.budget }) : '', t('np.sum.days', { days: plan.days })].filter(Boolean).join(' · ')),
        planning ? row('content', 'content', [plan.features.length ? plan.features.map((id) => t(`feature.${id}`)).join(', ') : t('np.sum.no_features'), plan.prototype ? t('np.sum.prototype') : '', plan.ideaId ? t('np.sum.idea') : ''].filter(Boolean).join(' · ')) : null,
        market ? row('market', 'market', [studio ? t(`np.audience.${plan.audience}`) : '', plan.direction ? t(`np.direction.${plan.direction}`) : '', platformsOpen(s) ? plan.platforms.map((id) => platformName(id)).join(', ') : ''].filter(Boolean).join(' · ')) : null,
      ].filter((x): x is HTMLDivElement => !!x));
      // D-231: what the creative choices put at stake, in one place before starting.
      const stakes = studio ? [audienceFx(plan.audience), directionFx(plan.direction)].filter((x): x is HTMLDivElement => !!x) : [];
      if (stakes.length) summaryBox.append(h('div.np-stakes.tile', { id: 'np-stakes' }, h('span.k', null, t('np.sum.stakes')), ...stakes));
    };
    // Always in sight: the plan in one line and the estimate.
    const strip = h('div.np-strip', { id: 'np-strip' });
    const drawStrip = () => {
      clear(strip);
      strip.append(...[h('b', null, plan.name || '—'), h('span', null, t(`topic.${plan.topicId}.name`)),
        planning ? h('span', null, t(`np.size.${sizeKey()}`)) : null,
        planning ? h('span', null, fmtPrice(plan.price)) : null,
        h('span', null, t('np.sum.days', { days: plan.days })),
        planning ? h('span', null, t('np.sum.budget', { budget: plan.budget })) : null,
        planning ? h('span', null, t('np.sum.features', { n: plan.features.length, max: FEATURE_SLOTS[plan.size] ?? 2 })) : null].filter((x): x is HTMLElement => !!x));
    };
    onRefresh = () => { drawStrip(); if (curTab === 'summary') drawSummary(); relayout(); };
    const overview = h('div.np-overview', null, h('div.np-head', null, tabBar, stepNo), strip, est);
    const hasSequel = sequelable.length > 0;
    const hasIdentity = () => studio;
    const body = h('div.np-body', null,
      page('game', [[kindBox]], () => hasSequel),
      page('game', [[topicSec]], () => kind === 'new' || !plan.sequelOf),
      ...(planning
        ? [page('game', [[sizePrice, sizeNext]], () => !!sizePrice || !!sizeNext),
            page('game', [[planning ? priceBox : null], [lessonBox]], () => planning || lessonBox.childElementCount > 0),
            page('production', [[focusSec, budgetSec], [daysSec]]),
            page('production', [[bigBox]], () => plan.size === 'large'),
            page('production', [[bigPushBox]], () => plan.size === 'large'),
            page('production', [[techBox]], () => techBox.style.display !== 'none'),
            page('content', [[h('div.section', null, featureBox)]]),
            ...(market ? [page('market', [[identityBox]], hasIdentity), page('market', [[directionBox]], () => studio && unlocked(s, 'direction')), page('market', [[platBox]], () => platformsOpen(s))] : [])]
        : [page('game', [[sizePrice, sizeNext]], () => !!sizePrice || !!sizeNext),
            page('game', [[planning ? priceBox : null], [lessonBox]], () => planning || lessonBox.childElementCount > 0),
            page('game', [[identityBox]], hasIdentity),
            page('game', [[directionBox]], () => studio && unlocked(s, 'direction')),
            page('game', [[platBox]], () => platformsOpen(s)),
            page('production', [[focusSec], [daysSec, h('p.hint.next-unlock', { id: 'np-next' }, icon('star', 16), ` ${t('np.next_planning')}`)]]),
            page('production', [[bigBox]], () => plan.size === 'large'),
            page('production', [[bigPushBox]], () => plan.size === 'large'),
            page('production', [[techBox]], () => techBox.style.display !== 'none')]),
      page('summary', [[nameSec, summaryBox]]));
    const startWrap = h('span.np-start', { dataset: { panel: 'summary' } }); // found by the e2e helpers like a screen of the summary step
    const card = h('div.card.wide.np-wizard', null, this.closeBtn(),
      h('h2', null, second ? t('np.second_team') : t('np.title')),
      h('p.sub', null, second ? t('np.second_team_hint', { project: projectName(getActiveProject(s)!) }) : t('np.sub', { money: s.company.money, living: SIM_CONFIG.economy.dailyLivingCost })),
      overview, body,
      h('div.actions.np-actions', null, backBtn, nextBtn, startWrap),
    );
    startWrap.append(h('button.big-btn.mint', { id: 'start-project', onclick: () => {
      const res = this.game.dispatch(startCmd());
      if (!res.ok) return this.toast(res.error === 'no_reserve' ? this.fundsWhy(planFunds(s, startCmd())) : t(`error.${res.error}`), 'alert');
      started = true;
      this.npDraft = null;
      this.closeModal();
      this.setSpeed(this.resumeSpeed || 1);
      this.toast(t('toast.go'), 'rocket');
    } }, t('np.start')));
    if (opts.sequel && sequelable.length) { kind = 'sequel'; pickSequel(sequelable[0]!); } // B4: from the computer's «Sequel»
    drawKind();
    drawLessons();
    drawBig();
    drawTechBox();
    drawIdentity();
    drawPlatforms();
    refresh();
    // Grids that turn pages: topics, sequels, features, ideas, platforms.
    pager(() => topicTiles);
    pager(() => sequelBox.querySelector('.np-seq-list'));
    pager(() => featureBox.querySelector('.feature-grid'));
    pager(() => ideaBox.querySelector('.np-idea-list'));
    pager(() => platBox.querySelector('.tiles'));
    pager(() => directionBox.querySelector('.tiles'));
    new ResizeObserver(() => relayout()).observe(body);
    showTab(curTab, curPage);
    this.openModal('new-project', card);
    this.modalCloseHook = () => { if (!started) this.npDraft = { second, day: s.day, tab: curTab, page: curPage, plan: JSON.parse(JSON.stringify(plan)) }; };
  }
  /** B7 (D-210): the plan of a game closed before starting it. */
  private npDraft: { second: boolean; day: number; tab: string; page: number; plan: unknown } | null = null;
  /** Called when the open window closes (or is replaced), once. */
  private modalCloseHook: (() => void) | null = null;

  // ---------------------------------------------------------- project panel
  /** 0.27.0 (D-083): announcing the game — a promise (or none) and a campaign; costs and risks in words. */
  showAnnounce(): void {
    const s = this.state;
    const p = getActiveProject(s);
    if (!p || announceBlock(s, p)) return this.showProjectPanel();
    const M = SIM_CONFIG.marketing;
    const choice = { promise: 'none' as 'none' | 'date' | 'polish' | 'features', campaign: 0 as 0 | 1 | 2 };
    const box = h('div');
    const draw = () => {
      clear(box);
      box.append(
        h('div.section', null, h('label', null, t('ann.promise')),
          h('div.tiles', null, ...(['none', 'date', 'polish', 'features'] as const).filter((k) => k !== 'features' || (p.features ?? []).length > 0).map((k) =>
            h(`button.tile${choice.promise === k ? '.on' : ''}`, { dataset: { promise: k }, onclick: () => { choice.promise = k; draw(); } },
              h('div.t', null, t(`ann.p.${k}`)), h('div.d', null, t(`ann.p.${k}.desc`, { day: p.deadlineDay, score: M.polishPromise })))))),
        p.size === 'large' ? h('p.hint', null, t('ann.large_campaign')) : h('div.section', null, h('label', null, t('ann.campaign')),
          h('div.seg', null, ...([0, 1, 2] as const).map((c) => h('button', { class: choice.campaign === c ? 'on' : '', dataset: { campaign: String(c) }, onclick: () => { choice.campaign = c; draw(); } }, t(`ann.c.${c}`, { cost: campaignCost(p, c) })))),
          h('p.hint', null, t(choice.campaign === 2 ? 'ann.c.2.desc' : 'ann.c.desc'))),
      );
    };
    draw();
    const card = h('div.card.narrow', { id: 'announce-card' }, this.closeBtn(),
      h('h2', null, t('ann.title', { project: projectName(p) })),
      h('p.sub', null, t('ann.sub')),
      box,
      h('div.actions', null,
        h('button.big-btn.ghost', { onclick: () => this.showProjectPanel() }, t('ann.not_now')),
        h('button.big-btn.mint', { id: 'announce-confirm', onclick: () => {
          const r = this.game.dispatch({ type: 'announce', promise: choice.promise, campaign: choice.campaign });
          if (!r.ok) return this.toast(t(`error.${r.error}`));
          this.closeModal();
          this.toast(t('ann.done'), 'news');
        } }, t('ann.confirm'))),
    );
    this.openModal('announce', card);
  }

  /**
   * UX (D-175): the second team, from the project panel (its pill line lives in the main game's pill):
   * both games → a switch between them; the second team on a job → that job; free → give it a game.
   */
  private secondTeamRow(p: Project): HTMLElement | null {
    const s = this.state;
    const main = getActiveProject(s);
    const p2 = getSecondProject(s);
    if (!main) return null;
    if (p2 && p2.phase !== 'released') {
      const tab = (id: string, proj: Project, label: string) => h(`button${proj.id === p.id ? '.on' : ''}`, { id, 'aria-pressed': String(proj.id === p.id), onclick: () => { if (proj.id !== p.id) this.showProjectPanel(proj.id); } }, label);
      return h('div.seg.pp-switch', { id: 'pp-switch', role: 'group', 'aria-label': t('teams.title') }, tab('pp-tab-main', main, projectName(main)), tab('pp-tab-second', p2, `${t('hud.second_game')} · ${projectName(p2)}`));
    }
    const side = sideActivity(s);
    if (side === 'contract' || side === 'support') {
      const what = side === 'contract' ? t('contract.pill', { client: s.contracts.active!.clientId }) : t(`support.pill.${s.support!.kind}`, { project: projectName(getProject(s, s.support!.projectId)!) });
      return h('button.goal-line.pp-second', { id: 'pp-side', onclick: () => (side === 'contract' ? this.showContract() : this.showProducts()) }, icon('team', 16), h('span', null, `${t('teams.side')}: ${what}`), h('span.go', { 'aria-hidden': 'true' }, '›'));
    }
    if (!side && canStartSide(s)) return h('button.goal-line.pp-second.free', { id: 'pp-second-new', onclick: () => this.showNewProject({ second: true }) }, icon('team', 16), h('span', null, t('pp.second_new')), h('span.go', { 'aria-hidden': 'true' }, '›'));
    // D-227: teams open but nobody on the second one: say what it is for and take the player there.
    if (!side && unlocked(s, 'teams') && !sideTeam(s).length && s.empirians.length >= 2) return h('button.goal-line.pp-second.setup', { id: 'pp-second-setup', onclick: () => this.showTeamsSection() }, icon('team', 16), h('span', null, t('pp.second_setup')), h('span.go', { 'aria-hidden': 'true' }, '›'));
    return null;
  }

  showProjectPanel(projectId?: string): void {
    this.tutorial.mark('progress');
    const s = this.state;
    // 0.30.0 (D-090): the main game by default, or the given one (the second team's).
    const p = (projectId ? getProject(s, projectId) : null) ?? getActiveProject(s) ?? getSecondProject(s);
    if (!p || p.phase === 'released') return this.showNewProject();
    const isSecond = p.id === s.secondProjectId;
    const founder = getFounder(s);
    const est = estimateProgress(p, founder);
    const send = (cmd: Parameters<Game['dispatch']>[0]) => {
      const r = this.game.dispatch(cmd.type === 'adjust_project' ? { ...cmd, projectId: p.id } : cmd);
      if (!r.ok) this.toast(t(`error.${r.error}`));
      this.showProjectPanel(p.id);
    };
    const seg = (options: [string, string][], current: string, onPick: (v: string) => void) =>
      h('div.seg', null, ...options.map(([v, l]) => h('button', { class: current === v ? 'on' : '', onclick: () => onPick(v) }, l)));
    const prog = productionProgress(p);
    // 0.45.0 (D3): first what matters — on time?, how good?, how many bugs? — and a word from whoever leads it.
    const lead = (isSecond ? sideLead(s) : null) ?? founder;
    const sum = projectSummary({ day: s.day, deadline: p.deadlineDay, openEnded: p.openEndedSince !== undefined, polish: p.phase === 'polish', needDays: projectedProductionDays(p, founder), quality: est.quality, knownBugs: p.bugs.known, energy: founder.energy });
    const sym = { ok: '✓', warn: '!', bad: '✕' } as const;
    const ind = (id: string, ic: IconName, label: string, st: 'ok' | 'warn' | 'bad', aria: string) =>
      h(`div.pp-ind.${st}`, { id, role: 'group', 'aria-label': `${aria}: ${t(`pp.state.${st}`)}` }, h('span.pp-sym', { 'aria-hidden': 'true' }, sym[st]), icon(ic, 18), h('span', null, label));
    const trend = hypeTrend(this.hypeSeen.get(p.id), p.hype);
    this.hypeSeen.set(p.id, { day: s.day, hype: p.hype, prev: this.hypeSeen.get(p.id)?.day === s.day ? this.hypeSeen.get(p.id)!.prev : this.hypeSeen.get(p.id)?.hype ?? p.hype });
    const planningOn = unlocked(s, 'planning');
    const canAnnounce = !isSecond && unlocked(s, 'newspaper') && !announceBlock(s, p);
    const card = h('div.card.project-panel', { id: 'project-panel' }, this.closeBtn(),
      h('h2', null, projectName(p)),
      h('p.sub', null, t('pp.sub', { topic: p.topicId, phase: phaseLabel(p.phase), day: s.day, deadline: p.deadlineDay })),
      this.secondTeamRow(p),
      this.activityBanner(p),
      h('div.pp-summary', { id: 'pp-summary' },
        ind('pp-ind-date', 'clock', p.openEndedSince !== undefined ? t('hud.no_date') : t('pp.ind.days', { n: p.deadlineDay - s.day }), sum.date, t('pp.ind.date')),
        ind('pp-ind-quality', 'star', t('pp.ind.quality', { min: est.quality[0], max: est.quality[1] }), sum.quality, t('pp.ind.quality_label')),
        ind('pp-ind-bugs', 'bug', t('pp.ind.bugs', { n: p.bugs.known }), sum.bugs, t('pp.ind.bugs_label'))),
      h('div.pp-say', { id: 'pp-say' }, this.portraitOf(lead.appearance, sum.mood === 'happy' ? 'happy' : sum.mood === 'worried' ? 'surprised' : 'neutral'), h('p', null, h('b', null, `${lead.name}: `), t(`pp.say.${sum.say}`, { name: lead.name }))),
      // 0.38.0 (D-112): a game made to order — whose it is, when it is due and the score agreed.
      p.commission ? h('p.hint', { id: 'pp-commission' }, icon('briefcase', 16), t(s.day > p.commission.dueDay ? 'pp.commission_late' : 'pp.commission', { client: p.commission.clientId, day: p.commission.dueDay, score: p.commission.minScore })) : null,
      // UX (D-172): visible, only what is changed most — the pace; the rest under «More options» (closed by default).
      h('div.section.pp-pace', null, h('label', null, t('pp.pace')),
        seg([['relaxed', t('pp.pace.relaxed')], ['normal', t('pp.pace.normal')], ['crunch', t('pp.pace.crunch')]], p.pace, (v) => send({ type: 'adjust_project', pace: v as Project['pace'] })),
        h('div.hint', null, t('pp.pace_hint'))),
      p.announced && p.announced.promise !== 'none' ? h('span.chip', { id: 'pp-promise' }, t(`ann.promised.${p.announced.promise}`)) : null,
      this.more('pp-details', t('pp.more', { what: [planningOn ? t('pp.more.tests') : '', t('pp.more.date'), planningOn ? t('pp.more.budget') : '', canAnnounce ? t('pp.more.announce') : '', p.phase !== 'polish' ? t('pp.more.release') : ''].filter(Boolean).join(', ') }),
        unlocked(s, 'planning') ? h('p.hint.pp-hype', { id: 'pp-hype' }, icon('heart', 14), ' ', t('pp.hype_words', { word: t(`hype.${hypeWord(p.hype)}`) }), ' ', h('span.trend', { 'aria-label': t(`trend.${trend}`) }, trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→')) : null,
        h('div.row', null,
          h('span.chip', null, t('pp.content', { pct: prog })),
          h('span.chip', null, icon('star', 16), t('pp.quality', { min: est.quality[0], max: est.quality[1] })),
          h('span.chip', null, icon('bug', 16), t('pp.bugs', { known: p.bugs.known, min: est.hiddenBugs[0], max: est.hiddenBugs[1] })),
          // F3.4: the state of the code in words, not a number (with the "studio" unlock, D-062).
          !unlocked(s, 'studio') ? null : ((lvl) => h(`span.chip.code.${lvl === 'solid' ? 'good' : lvl === 'patched' ? 'warn' : 'bad'}`, { id: 'pp-code', title: t('help.debt.text') }, icon('code', 16), `${t('project.code')}: ${t(`debt.${lvl}`)}`))(debtLevel(p.debt ?? 0)),
          h(`span.chip.${founder.energy < 30 ? 'bad' : 'good'}`, null, icon('sweat', 16), t('pp.energy', { n: founder.energy })),
          unlocked(s, 'planning') ? h('span.chip', null, icon('heart', 16), t('pp.hype', { n: p.hype })) : null,
          unlocked(s, 'planning') ? h('span.chip', null, icon('coin', 16), t('pp.spent', { spent: p.spent, budget: p.budget })) : null,
        ),
        h('div.cols', null, h('div.col', null,
          !unlocked(s, 'planning') ? null : h('div.section', null, h('label', null, t('pp.testing')),
            seg([['0.2', t('pp.testing.low')], ['0.6', t('pp.testing.mid')], ['0.9', t('pp.testing.high')]], String(p.testFocus), (v) => send({ type: 'adjust_project', testFocus: Number(v) }))),
          h('div.section', null, h('label', null, t('pp.deadline')),
            h('div.stepper', null,
              h('button', { 'aria-label': t('pp.date_earlier'), onclick: () => send({ type: 'adjust_project', deadlineDay: p.deadlineDay - 7 }) }, '−7'),
              h('span', { id: 'pp-date' }, p.openEndedSince !== undefined ? t('pp.no_date') : t('common.day', { day: p.deadlineDay })),
              h('button', { 'aria-label': t('pp.date_later'), onclick: () => send({ type: 'adjust_project', deadlineDay: Math.max(p.deadlineDay, s.day) + 7 }) }, '+7')),
            // D-138: the planned date and the decision to publish are different things.
            h('div.hint', { id: 'pp-date-hint' }, p.openEndedSince !== undefined ? t('pp.open_ended', { day: p.originalDeadlineDay, late: Math.max(0, s.day - p.originalDeadlineDay) }) : t(p.deadlineDay > p.originalDeadlineDay ? 'pp.deadline_late' : 'pp.deadline_announced'))),
        ), h('div.col', null,
          !unlocked(s, 'planning') ? null : h('div.section', null, h('label', null, t('pp.budget')),
            h('div.stepper', null,
              h('button', { 'aria-label': t('pp.budget_less'), onclick: () => send({ type: 'adjust_project', budget: Math.max(Math.ceil(p.spent), p.budget - 500) }) }, '−'),
              h('span', null, fmtMoney(p.budget)),
              h('button', { 'aria-label': t('pp.budget_more'), onclick: () => send({ type: 'adjust_project', budget: p.budget + 500 }) }, '+')),
            h('div.hint', null, t('pp.budget_hint'))),
          h('div.row.pp-extra', null,
            // 0.27.0 (D-083): announce the game (once, with an optional promise and campaign).
            canAnnounce ? h('button.big-btn.ghost.small', { id: 'pp-announce', onclick: () => this.showAnnounce() }, icon('news', 18), t('ann.button')) : null,
            // 0.45.0 (D3): an unfinished game's «publish now» is a quiet secondary action (with its consequences on the next screen).
            p.phase !== 'polish' ? h('button.big-btn.ghost.small', { id: 'pp-release', disabled: p.phase === 'concept', onclick: () => this.confirmRelease(p.id) }, t('pp.release_early')) : null),
        )),
      ),
      h('div.actions.sticky', null,
        p.phase === 'polish'
          ? h('button.big-btn.ghost', { id: 'pp-keep', onclick: () => this.closeModal(true) }, t('pp.keep_polishing'))
          : null,
        p.phase === 'polish'
          ? h('button.big-btn.coral', { id: 'pp-release', onclick: () => this.confirmRelease(p.id) }, t('pp.release'))
          : h('button.big-btn.mint', { id: 'pp-keep', onclick: () => this.closeModal(true) }, t('pp.keep_working')),
      ),
    );
    this.openModal('project', card, { cls: 'desk-side' });
  }

  private confirmRelease(projectId?: string): void {
    const p = (projectId ? getProject(this.state, projectId) : null) ?? getActiveProject(this.state);
    if (!p) return;
    const unfinished = p.phase !== 'polish';
    const card = h('div.card.narrow', null,
      h('h2', null, t('rel.title', { project: projectName(p) })),
      h('p.sub', null, unfinished ? t('rel.unfinished', { pct: productionProgress(p) }) : t('rel.finished', { bugs: p.bugs.known })),
      // 0.45.0 (D3): what publishing an unfinished game means, before the player says yes.
      unfinished ? h('ul.rel-cons', { id: 'rel-cons' },
        h('li', null, t('rel.cons.content', { pct: productionProgress(p) })),
        h('li', null, t('rel.cons.bugs', { known: p.bugs.known })),
        h('li', null, t('rel.cons.reviews')),
        p.announced ? h('li', null, t('rel.cons.announced')) : null) : null,
      h('div.actions', null,
        h('button.big-btn.ghost', { onclick: () => this.closeModal(true) }, t('rel.not_yet')),
        h('button.big-btn.coral', { id: 'confirm-release', onclick: () => {
          this.closeModal();
          const r = this.game.dispatch({ type: 'release', projectId: p.id });
          if (!r.ok) this.toast(t(`error.${r.error}`));
        } }, t('rel.confirm')),
      ),
    );
    this.openModal('confirm-release', card);
  }

  // --------------------------------------------------------------- decision
  private portrait(id: string): HTMLCanvasElement {
    const e = this.state.empirians.find((x) => x.id === id) ?? getFounder(this.state);
    return this.portraitOf(e.appearance, 'surprised');
  }

  private portraitOf(a: Appearance, mood: Parameters<typeof drawFace>[1] = 'happy'): HTMLCanvasElement {
    const c = h('canvas.portrait', { width: 40, height: 40 });
    const ctx = c.getContext('2d');
    if (ctx) {
      drawFace(ctx, mood, partColors(a).skin, 4, browLook(a));
      if (a.hairStyle !== 8 && a.hairStyle !== 13) { // bald and receding show the forehead
        ctx.fillStyle = hexToCss(PALETTE_HEX[partColors(a).hair] ?? 0);
        ctx.fillRect(0, 0, 40, 6);
      }
    }
    return c;
  }

  showDecision(d: PendingDecision): void {
    if (this.modalKind === 'decision') return;
    // A launch's results are never swept away by a decision: it waits until they are closed (0.17.0).
    if (this.modalKind.startsWith('results:')) return;
    const speaker = this.state.empirians.find((e) => e.id === d.speakerId);
    // X3 (D-241): what the studio has lived of this decision decides what it is told (the price always; the outcome
    // is discovered: nothing the first time, a vague «it may touch…» later, concrete effects for options already tried).
    const ins = decisionInsight(this.state, d);
    const chip = (x: TextRef) => { const txt = tr(x); return h(`span.chip${HINT_TONE[txt[0] ?? ''] ?? ''}`, null, txt); };
    const lastGame = ins.last?.projectId ? this.state.projects.find((p) => p.id === ins.last!.projectId) : undefined;
    const lastOpt = ins.last ? d.options.find((o) => o.id === ins.last!.option) : undefined;
    const lore = ins.level === 0
      ? h('div.lore.first', { id: 'decision-lore', dataset: { level: '0' } }, icon('idea', 16), t('decision.lore.first'))
      : h('div.lore', { id: 'decision-lore', dataset: { level: String(ins.level) } }, icon('book', 16), h('span', null,
        t(ins.seen === 1 ? 'decision.lore.seen_once' : 'decision.lore.seen', { n: ins.seen }),
        lastOpt && lastGame ? ` ${t(lastGame.result ? 'decision.lore.last_scored' : 'decision.lore.last', { option: tr(lastOpt.label), project: lastGame.name, topic: lastGame.topicId, score: lastGame.result ? fmtNum1(lastGame.result.averageScore) : '' })}` : ''));
    const card = h('div.card.decision.wide', null,
      h('div.row', { style: { alignItems: 'flex-start', flexWrap: 'nowrap' } },
        this.portrait(d.speakerId),
        h('div', { style: { flex: '1' } }, h('div.label', { style: { fontWeight: '900', marginBottom: '4px' } }, speaker?.name ?? ''), h('div.quote', null, tr(d.text))),
      ),
      lore,
      h('div.options', null, ...d.options.map((o, i) =>
        // G1 (D-232): an option that cannot be taken now says why, in sight, and answers a click, a tap or its
        // number with that reason. (Before, it was a silent disabled button that looked like the others.)
        h(`button.option${o.disabledReason ? '.off' : ''}`, { dataset: { option: o.id, ...(o.disabledReason ? { why: tr(o.disabledReason) } : {}) }, 'aria-disabled': o.disabledReason ? 'true' : null, onclick: () => {
          if (o.disabledReason) return this.toast(t('decision.unavailable', { why: tr(o.disabledReason) }), 'key');
          const r = this.game.dispatch({ type: 'choose_option', decisionId: d.id, optionId: o.id });
          if (!r.ok) return this.toast(t(`error.${r.error}`));
          if (this.resumeSpeed === 0) this.resumeSpeed = 1;
          this.closeModal(o.id !== 'release');
          this.services.save();
        } },
          h('div.t', null, h('kbd.key-hint', null, String(i + 1)), tr(o.label)),
          h('div.hs', null, ...(o.disabledReason ? [h('span.chip.why', null, icon('key', 14), t('decision.unavailable', { why: tr(o.disabledReason) }))] : (() => {
            const oi = ins.options[i]!;
            return [
              ...oi.facts.map(chip),
              ...oi.known.map((x) => { const c = chip(x); c.classList.add('learned'); return c; }),
              ...(oi.vague.length ? [h('span.chip.vague', { dataset: { vague: oi.vague.join(',') } }, t('decision.lore.may', { what: oi.vague.map((c) => t(`decision.lore.cat.${c}`)).join(' · ') }))] : []),
              ...(oi.tried ? [h('span.chip.tried', { title: t('decision.lore.tried_hint', { n: oi.tried }) }, t('decision.lore.tried', { n: oi.tried }))] : []),
            ];
          })())),
        ),
      )),
    );
    this.openModal('decision', card, { cls: 'desk-side' });
  }


  // ---------------------------------------------------------------- activities (G6, D-236)
  /**
   * The founder's bubble never goes under the top bar, a floating notice or the bar of sections (seen on an
   * iPhone sideways with a big office, 0.52.0: the founder at the back wall put it under the bar and a notice).
   * If it does not fit over the founder it moves down just enough and loses its tail; it stays inside the screen.
   */
  private keepSpeechClear(el: HTMLElement): void {
    el.classList.remove('pushed');
    const b = el.getBoundingClientRect();
    if (!b.width) return;
    let floor = 0, leftWall = 0;
    const top = this.hud.querySelector('.hud-top');
    if (top) floor = top.getBoundingClientRect().bottom;
    for (const n of this.toastBox.querySelectorAll<HTMLElement>('.toast')) {
      const r = n.getBoundingClientRect();
      if (r.height && r.left < b.right && r.right > b.left && r.top < b.bottom) floor = Math.max(floor, r.bottom);
    }
    const rail = this.hud.querySelector('.rail');
    if (rail) { const r = rail.getBoundingClientRect(); if (r.height > innerHeight / 2 && r.right < innerWidth / 2) leftWall = r.right; }
    const gap = 6;
    const dy = b.top < floor + gap ? floor + gap - b.top : 0;
    const dx = b.left < leftWall + gap ? leftWall + gap - b.left : b.right > innerWidth - gap ? innerWidth - gap - b.right : 0;
    if (dy) { el.style.top = `${parseFloat(el.style.top) + dy}px`; el.classList.add('pushed'); }
    if (dx) el.style.left = `${parseFloat(el.style.left) + dx}px`;
  }

  /** G6 (D-236): in the game's panel, the activity the team has started for it — play it now or later (X4: nobody else plays it). */
  private activityBanner(p: Project): HTMLElement | null {
    const a = this.state.activity;
    if (!a || a.projectId !== p.id) return null;
    const host = this.state.empirians.find((x) => x.id === a.hostId);
    return h(`div.act-banner.k-${a.kind}`, { id: 'pp-activity' },
      this.portrait(a.hostId),
      h('div.act-banner-txt', null, h('b', null, icon(ACT_ICON[a.kind], 16), ' ', t(`act.${a.kind}.title`)), h('span', null, t(`act.invite.${a.kind}`, { name: host?.name ?? '', project: p.name }))),
      h('div.act-banner-btns', null,
        h('button.big-btn.mint', { id: 'pp-activity-join', onclick: () => this.showActivity() }, t('act.play'))));
  }

  /** X4 (D-242): «later» — it opens again in two days (twice), then waits in the game's panel. Nobody plays it for you. */
  private skipActivity(): void {
    const a = this.state.activity;
    if (!a) return;
    const r = this.game.dispatch({ type: 'skip_activity', activityId: a.id });
    if (!r.ok) return this.toast(t(`error.${r.error}`));
    const again = this.state.activity?.snoozedUntil !== undefined;
    this.toast(again ? t('act.later_hint', { days: ACTIVITY_CFG.snoozeDays }) : t('act.later_last'), ACT_ICON[a.kind]);
    this.renderHud(true);
    this.services.save();
  }

  /**
   * The activity itself: a short puzzle built from the game (mouse, touch and keys; no timer, no reflexes).
   * X4 (D-242): six ways to play — pick cards, pair two columns, draw a path on a board, find the odd tiles,
   * put in order (and G6's programming session for old saves). Pauses while open.
   */
  showActivity(): void {
    const a = this.state.activity;
    const p = a && getProject(this.state, a.projectId);
    if (!a || !p) return;
    this.activityCalling = false;
    const def = getActivity(a.kind);
    const mech = def?.mech ?? 'pick';
    const host = this.state.empirians.find((e) => e.id === a.hostId);
    const picks: string[] = [];
    const order: string[] = [];
    const go = h(`button.big-btn.coral`, { id: 'activity-go' }, t(`act.${a.kind}.go`)) as HTMLButtonElement;
    const counter = h('span.act-count', { id: 'activity-count' });
    const star = (key: string) => (host ? h('span.act-hint', null, icon('star', 14), t(key, { name: host.name })) : null);
    const hintTag = (id: string, bug = false) => (a.hint === id ? star(bug ? 'act.hint_bug' : mech === 'order' ? 'act.hint_mid' : 'act.hint') : null);
    const body = h('div.act-body');
    let refresh = () => {};
    let answer = (): { picks: string[]; order?: string[] } => ({ picks: [...picks] });
    const task = h('p.act-task', null, t(`act.${a.kind}.task`, { project: p.name, topic: p.topicId }));

    if (mech === 'code' || mech === 'order') {
      // Put in order: tap the steps in their order (tapping one again takes it and what came after back).
      const seq = h('ol.act-seq', { id: 'activity-seq' });
      const step = (id: string) => { const i = order.indexOf(id); if (i >= 0) order.splice(i); else order.push(id); refresh(); };
      const toggle = (id: string) => { const i = picks.indexOf(id); if (i >= 0) picks.splice(i, 1); else if (picks.length < a.pick) picks.push(id); else { picks.shift(); picks.push(id); } refresh(); };
      body.append(
        h('div.act-row', null, mech === 'code' ? h('p.act-task', null, t('act.code.order')) : task, h('button.big-btn.ghost.small', { id: 'activity-reset', onclick: () => { order.length = 0; refresh(); } }, t('act.order_reset'))),
        h('div.act-steps', null, ...a.cards.map((c, i) => h('button.act-step', { dataset: { card: c.id }, 'aria-pressed': 'false', onclick: () => step(c.id) }, h('span.act-n', { 'data-i': String(i + 1) }, String(i + 1)), h('span', null, tr(c.text)), hintTag(c.id)))),
        seq,
        ...(mech === 'code' ? [
          h('p.act-task', null, t('act.code.bugs')),
          h('div.act-lines', null, ...(a.lines ?? []).map((l) => h('button.act-line', { dataset: { line: l.id }, 'aria-pressed': 'false', onclick: () => toggle(l.id) }, h('code', null, tr(l.text)), hintTag(l.id, true)))),
        ] : []),
      );
      refresh = () => {
        const ready = order.length === a.cards.length && (mech !== 'code' || picks.length === a.pick);
        go.disabled = !ready;
        counter.textContent = mech === 'code' ? t('act.picked', { n: picks.length, max: a.pick }) : t('act.order.count', { n: order.length, max: a.cards.length });
        body.querySelectorAll<HTMLElement>('[data-card],[data-line]').forEach((b) => {
          const id = b.dataset.card ?? b.dataset.line ?? '';
          const on = b.dataset.card ? order.includes(id) : picks.includes(id);
          b.classList.toggle('on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          const n = b.querySelector('.act-n');
          if (n) n.textContent = b.dataset.card && on ? String(order.indexOf(id) + 1) : n.getAttribute('data-i') ?? '';
        });
        seq.replaceChildren(...order.map((id, i) => h('li', null, h('b', null, String(i + 1)), tr(a.cards.find((c) => c.id === id)!.text))));
      };
      answer = () => ({ picks: [...picks], order: [...order] });
    } else if (mech === 'pairs') {
      // Two columns: a moment, then its sound. Each sound once; tapping a paired moment undoes it.
      const pairs = new Map<string, string>();
      let sel: string | null = null;
      const hintPair = a.hint?.split('=') ?? [];
      const left = h('div.act-col.moments', null, ...a.cards.map((c) => h('button.act-pair', { dataset: { moment: c.id }, 'aria-pressed': 'false', onclick: () => { if (pairs.has(c.id)) { pairs.delete(c.id); sel = null; } else sel = sel === c.id ? null : c.id; refresh(); } },
        h('span.act-badge'), h('span.act-t', null, tr(c.text)), hintPair[0] === c.id ? star('act.hint_pair') : null)));
      const right = h('div.act-col.sounds', null, ...(a.lines ?? []).map((l) => h('button.act-pair', { dataset: { sound: l.id }, 'aria-pressed': 'false', onclick: () => {
        const owner = [...pairs].find(([, v]) => v === l.id)?.[0];
        if (owner) pairs.delete(owner);
        if (sel) { pairs.set(sel, l.id); sel = null; } else if (owner) sel = owner;
        refresh();
      } }, h('span.act-badge'), icon('bell', 16), h('span.act-t', null, tr(l.text)), hintPair[1] === l.id ? star('act.hint_pair') : null)));
      body.append(task, h('div.act-pairs', null, left, right));
      refresh = () => {
        const idx = new Map(a.cards.map((c, i) => [c.id, i + 1]));
        left.querySelectorAll<HTMLElement>('[data-moment]').forEach((b) => { const id = b.dataset.moment!; const n = pairs.has(id) ? idx.get(id)! : 0; b.classList.toggle('on', !!n); b.classList.toggle('sel', sel === id); b.setAttribute('aria-pressed', sel === id || n ? 'true' : 'false'); b.querySelector('.act-badge')!.textContent = n ? String(n) : ''; b.dataset.n = String(n); });
        right.querySelectorAll<HTMLElement>('[data-sound]').forEach((b) => { const owner = [...pairs].find(([, v]) => v === b.dataset.sound)?.[0]; const n = owner ? idx.get(owner)! : 0; b.classList.toggle('on', !!n); b.setAttribute('aria-pressed', n ? 'true' : 'false'); b.querySelector('.act-badge')!.textContent = n ? String(n) : ''; b.dataset.n = String(n); });
        body.classList.toggle('picking', !!sel);
        go.disabled = pairs.size < a.cards.length;
        counter.textContent = t('act.pairs.count', { n: pairs.size, max: a.cards.length });
      };
      answer = () => ({ picks: [...pairs].map(([m, snd]) => `${m}=${snd}`) });
    } else if (mech === 'path') {
      // A board: from the start, tap a neighbouring square to walk; tap a square of the path to go back to it.
      const grid = a.grid ?? [], cols = a.cols ?? 5;
      const start = grid.indexOf('S');
      const path: number[] = [start];
      const adj = (x: number, y: number) => (Math.abs(x - y) === cols) || (Math.abs(x - y) === 1 && Math.floor(x / cols) === Math.floor(y / cols));
      const tap = (i: number) => {
        const at = path.indexOf(i);
        if (at >= 0) path.splice(at + 1);
        else if (grid[i] !== 'R' && adj(path.at(-1)!, i) && grid[path.at(-1)!] !== 'G') path.push(i);
        refresh();
      };
      const cellIcon: Record<string, IconName | null> = { S: 'home', G: 'flag', R: 'rock', J: 'gem', '.': null };
      const board = h(`div.act-board.w-${a.world ?? 'quest'}`, { id: 'activity-board', style: { gridTemplateColumns: `repeat(${cols}, 1fr)` }, role: 'grid', tabindex: '0' },
        ...grid.map((c, i) => h(`button.act-cell.c-${c === '.' ? 'free' : c}`, { dataset: { cell: String(i) }, 'aria-label': t(`act.level.cell.${c === '.' ? 'dot' : c}`), onclick: () => tap(i) },
          cellIcon[c] ? icon(cellIcon[c]!, 22) : null, h('span.act-step-n'), a.hint === String(i) ? h('i.act-hint-dot', { title: host ? t('act.hint_cell', { name: host.name }) : '' }, icon('star', 12)) : null)));
      board.addEventListener('keydown', (ev) => {
        const last = path.at(-1)!;
        const d = ({ ArrowUp: -cols, ArrowDown: cols, ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[ev.key];
        if (d === undefined && ev.key !== 'Backspace') return;
        ev.preventDefault();
        if (ev.key === 'Backspace') { if (path.length > 1) path.pop(); refresh(); return; }
        const nx = last + d!;
        if (nx >= 0 && nx < grid.length && adj(last, nx)) tap(nx);
      });
      const undo = h('button.big-btn.ghost.small', { id: 'activity-undo', onclick: () => { if (path.length > 1) path.pop(); refresh(); } }, t('act.level.undo'));
      body.append(h('div.act-row', null, task, undo), board);
      if (a.hint && host) body.append(h('p.hint', null, icon('star', 12), ' ', t('act.hint_cell', { name: host.name })));
      const total = grid.filter((c) => c === 'J').length;
      refresh = () => {
        board.querySelectorAll<HTMLElement>('[data-cell]').forEach((b) => {
          const i = Number(b.dataset.cell);
          const k2 = path.indexOf(i);
          b.classList.toggle('on', k2 >= 0);
          b.classList.toggle('head', i === path.at(-1));
          b.classList.toggle('next', grid[path.at(-1)!] !== 'G' && k2 < 0 && grid[i] !== 'R' && adj(path.at(-1)!, i));
          b.querySelector('.act-step-n')!.textContent = k2 > 0 ? String(k2) : '';
        });
        const gems = path.filter((i) => grid[i] === 'J').length;
        const done = grid[path.at(-1)!] === 'G';
        go.disabled = !done;
        go.dataset.why = done ? '' : t('act.level.reach');
        counter.textContent = t('act.level.count', { n: path.length - 1, gems, total });
        (undo as HTMLButtonElement).disabled = path.length <= 1;
      };
      answer = () => ({ picks: path.map(String) });
    } else if (mech === 'find') {
      // A board of the game's tiles: tap the three that are wrong (the oldest mark gives way).
      const grid = a.grid ?? [], cols = a.cols ?? 4;
      const toggle = (id: string) => { const i = picks.indexOf(id); if (i >= 0) picks.splice(i, 1); else if (picks.length < a.pick) picks.push(id); else { picks.shift(); picks.push(id); } refresh(); };
      const board = h(`div.act-board.find.w-${a.world ?? 'quest'}`, { id: 'activity-board', style: { gridTemplateColumns: `repeat(${cols}, 1fr)` } },
        ...grid.map((c, i) => { const [ic, g] = c.split('|'); return h(`button.act-cell.tile${g ? `.g-${g}` : ''}`, { dataset: { cell: String(i) }, 'aria-pressed': 'false', 'aria-label': `${i + 1}`, onclick: () => toggle(String(i)) }, h('span.tile-art', null, icon(ic as IconName, 30)), a.hint === String(i) ? h('i.act-hint-dot', { title: host ? t('act.hint_glitch', { name: host.name }) : '' }, icon('star', 12)) : null); }));
      body.append(task, board);
      if (a.hint && host) body.append(h('p.hint', null, icon('star', 12), ' ', t('act.hint_glitch', { name: host.name })));
      refresh = () => {
        board.querySelectorAll<HTMLElement>('[data-cell]').forEach((b) => { const on = picks.includes(b.dataset.cell!); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        go.disabled = picks.length < a.pick;
        counter.textContent = t('act.find.count', { n: picks.length, max: a.pick });
      };
    } else {
      // Pick cards (brainstorm, playtest).
      const toggle = (id: string) => { const i = picks.indexOf(id); if (i >= 0) picks.splice(i, 1); else if (picks.length < a.pick) picks.push(id); else { picks.shift(); picks.push(id); } refresh(); };
      body.append(task,
        h(`div.act-cards.k-${a.kind}`, null, ...a.cards.map((c, i) => h('button.act-card', { dataset: { card: c.id, tag: c.tag }, 'aria-pressed': 'false', onclick: () => toggle(c.id) },
          h('span.act-n', { 'data-i': String(i + 1) }, String(i + 1)),
          a.kind === 'brainstorm' ? icon(c.tag === 'trap' ? 'idea' : SIDE_ICON[c.tag] ?? 'idea', 22) : icon('chat', 22),
          h('span.act-t', null, tr(c.text)), hintTag(c.id)))));
      refresh = () => {
        go.disabled = picks.length !== a.pick;
        counter.textContent = t('act.picked', { n: picks.length, max: a.pick });
        body.querySelectorAll<HTMLElement>('[data-card]').forEach((b) => { const on = picks.includes(b.dataset.card!); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      };
    }
    go.onclick = () => {
      if (go.disabled) return;
      const r = this.game.dispatch({ type: 'play_activity', activityId: a.id, ...answer() });
      if (!r.ok) return this.toast(t(`error.${r.error}`));
      this.services.save();
      this.showActivityResult(a);
    };
    const later = h('button.big-btn.ghost', { id: 'activity-skip', title: t('act.later_hint', { days: ACTIVITY_CFG.snoozeDays }), onclick: () => { this.closeModal(true); this.skipActivity(); } }, t('act.later'));
    const card = h(`div.card.wide.activity.k-${a.kind}.m-${mech}`, { id: 'activity-card' }, this.closeBtn(),
      h('header.act-head', null, this.portrait(a.hostId), h('div', null, h('h2', null, icon(ACT_ICON[a.kind], 22), ' ', t(`act.${a.kind}.title`)), h('p.sub', null, t(`act.invite.${a.kind}`, { name: host?.name ?? '', project: p.name })))),
      body,
      h('footer.act-foot', null, counter, later, go));
    this.openModal('activity', card);
    refresh();
  }

  /** What came of it: the score, what it changed, and what the best answer was. */
  private showActivityResult(a: import('../sim/model/state').PendingActivity): void {
    const r = this.state.lastActivity;
    if (!r || r.id !== a.id) return this.closeModal();
    const mech = getActivity(a.kind)?.mech ?? 'pick';
    const band = r.score >= 0.7 ? 'good' : r.score >= 0.35 ? 'fair' : 'poor';
    const fx = r.effects;
    const chips: HTMLElement[] = [];
    const chip = (key: string, tone: 'gain' | 'loss', params?: Record<string, string | number>) => chips.push(h(`span.chip.${tone}`, null, t(key, params)));
    if (fx.quality) chip(fx.quality > 0 ? 'act.effect.quality_up' : 'act.effect.quality_down', fx.quality > 0 ? 'gain' : 'loss');
    if (fx.bugs) chip(fx.bugs < 0 ? 'act.effect.bugs_down' : 'act.effect.bugs_up', fx.bugs < 0 ? 'gain' : 'loss');
    if (fx.debt) chip(fx.debt < 0 ? 'act.effect.debt_down' : 'act.effect.debt_up', fx.debt < 0 ? 'gain' : 'loss');
    for (const s of fx.aspects ?? []) chip('act.effect.aspect', 'gain', { side: s });
    if (fx.work) chip('act.effect.work', 'loss');
    const text = (id: string) => { const c = [...a.cards, ...(a.lines ?? [])].find((x) => x.id === id); return c ? tr(c.text) : id; };
    const mine = () => h('span.act-mine', null, icon('check', 12), t('act.result.mine'));
    let reveal: HTMLElement;
    if (mech === 'code') {
      reveal = h('div.act-reveal', null,
        h('p', null, h('b', null, t('act.result.order'))), h('ol.act-seq.solved', null, ...['s0', 's1', 's2', 's3'].map((id) => h('li', null, text(id)))),
        h('div.act-lines.solved', null, ...(a.lines ?? []).map((l) => h(`div.act-line${l.tag === 'bug' ? '.bug' : ''}${r.picks.includes(l.id) ? '.on' : ''}`, null, h('code', null, tr(l.text)), l.tag === 'bug' ? icon('bug', 14) : null, r.picks.includes(l.id) ? mine() : null))));
    } else if (mech === 'order') {
      reveal = h('div.act-reveal', null, h('p', null, h('b', null, t('act.result.pace'))),
        h('ol.act-seq.solved', null, ...r.best.map((id, i) => h(`li${(r.order ?? [])[i] === id ? '.right' : ''}`, null, text(id), (r.order ?? [])[i] === id ? icon('check', 12) : null))));
    } else if (mech === 'pairs') {
      reveal = h('div.act-reveal', null, h('p', null, h('b', null, t('act.result.pairs'))),
        h('ul.act-pairs-solved', null, ...r.best.map((x) => { const [m, snd] = x.split('='); const ok = r.picks.includes(x); return h(`li${ok ? '.right' : ''}`, null, h('span', null, text(m!)), ' → ', h('b', null, text(snd!)), ok ? icon('check', 12) : null); })));
    } else if (mech === 'path' || mech === 'find') {
      const grid = a.grid ?? [], cols = a.cols ?? 5;
      const route = new Set(r.best), yours = new Set(r.picks);
      const cellIcon: Record<string, IconName | null> = { S: 'home', G: 'flag', R: 'rock', J: 'gem', '.': null };
      reveal = h('div.act-reveal', null, h('p', null, h('b', null, t(mech === 'path' ? 'act.result.route' : 'act.result.glitches'))),
        h(`div.act-board.solved${mech === 'find' ? '.find' : ''}.w-${a.world ?? 'quest'}`, { style: { gridTemplateColumns: `repeat(${cols}, 1fr)` } }, ...grid.map((c, i) => {
          const [ic, g] = c.split('|');
          const id = String(i);
          return mech === 'path'
            ? h(`div.act-cell.c-${c === '.' ? 'free' : c}${route.has(id) ? '.best' : ''}${yours.has(id) ? '.on' : ''}`, null, cellIcon[c] ? icon(cellIcon[c]!, 18) : null)
            : h(`div.act-cell.tile${g ? `.g-${g}.best` : ''}${yours.has(id) ? '.on' : ''}`, null, h('span.tile-art', null, icon(ic as IconName, 22)));
        })),
        mech === 'path' ? h('p.hint', null, h('span.legend.on'), ' ', t('act.result.yours'), ' · ', h('span.legend.best'), ' ', t('act.result.route')) : null);
    } else {
      // X4 (D-242): how much each one really mattered for this game (what to look for next time).
      const worth = (v: number) => (v >= 2 ? 3 : v >= 1.2 ? 2 : v > 0.3 ? 1 : 0);
      reveal = h('div.act-reveal', null, h('p', null, h('b', null, t('act.result.best'))),
        h('div.act-cards.solved', null, ...a.cards.map((c, i) => { const w2 = worth(a.values[i] ?? 0); return h(`div.act-card${r.best.includes(c.id) ? '.best' : ''}${r.picks.includes(c.id) ? '.on' : ''}`, null, r.best.includes(c.id) ? icon('star', 18) : null, h('span.act-t', null, tr(c.text)),
          h(`span.act-worth.w${w2}`, { title: t(`act.result.worth.${w2}`), dataset: { worth: String(w2) } }, h('i'), h('i'), h('i'), h('small', null, t(`act.result.worth.${w2}`))), r.picks.includes(c.id) ? mine() : null); })));
    }
    const card = h(`div.card.wide.activity.result.b-${band}.m-${mech}`, { id: 'activity-result' }, this.closeBtn(),
      h('header.act-head', null, this.portrait(a.hostId), h('div', null, h('h2', null, t(`act.result.${band}`)), h('p.sub', { id: 'activity-score' }, t('act.score', { pct: r.score })))),
      h('div.hs.act-fx', { id: 'activity-effects' }, ...chips),
      h('p.hint', null, t('act.effect.small')),
      reveal,
      h('footer.act-foot', null, h('button.big-btn.mint', { id: 'activity-back', onclick: () => this.closeModal(true) }, t('act.back'))));
    this.openModal('activity-result', card);
  }

  // ---------------------------------------------------------------- results
  /**
   * 0.28.0: the results that open by themselves after a launch never replace a window the
   * player has open (the story, the catalogue, the new-game dialog…): they wait until it closes.
   * (Found by the e2e suites, which kept seeing their window replaced ~1.8 s after a launch.)
   */
  private autoResults(projectId: string): void {
    if ((this.modal && !this.modalKind.startsWith('results:')) || this.decor.active) {
      if (!this.queuedResults.includes(projectId)) this.queuedResults.push(projectId);
      this.logModal(`queue results ${projectId} (player window ${this.modalKind || 'decor'})`);
      if (!this.modal) this.showWaiting();
      return;
    }
    this.showResults(projectId);
  }

  showResults(projectId: string): void {
    const p = getProject(this.state, projectId);
    const r = p?.result;
    if (!p || !r) return;
    this.shownResultFor.add(projectId);
    // Never cover a decision (it would stay pending and invisible, with the game paused): wait (0.17.0).
    if (this.modalKind === 'decision' || (this.state.pendingDecision && !this.modalKind.startsWith('results:'))) {
      if (!this.queuedResults.includes(projectId)) this.queuedResults.push(projectId);
      this.logModal(`queue results ${projectId} (modal ${this.modalKind}, pending ${this.state.pendingDecision?.kind ?? '-'})`);
      return;
    }
    const ledger = this.state.ledger;
    const why = r.explanation.map((id) => ledger.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e);
    const maxW = Math.max(1, ...r.weeklySales);
    // 0.45.0 (D9): one word scale for scores — the subtitle and the banner never name the same score differently.
    const band = scoreBand(r.averageScore);
    const verdict = t(`score.band.${band}`);
    // Block 5: the emotional headline of the launch.
    const tier = launchTier(this.state, p);
    const lesson = tier === 'flop' ? why.find((e) => e.tone < 0) : null;
    const scoreEl = h('div.score-big', { id: 'res-score' }, fmtNum1(r.averageScore));
    // UX: two groups — the verdict (left on a phone held sideways) and the reviews and the why; elsewhere they read as one column.
    const card = h(`div.card.wide.results.tier-${tier}`, null, this.closeBtn(), h('div.res-left', null,
      h('div.tier-banner', { dataset: { tier } }, icon(tier === 'flop' ? 'sweat' : tier === 'ok' ? 'check' : 'star', 22), h('span', null, t(tier === 'surprise' ? 'res.tier.surprise' : `score.verdict.${band}`))),
      h('div.res-head', null, this.cover(p, 64), h('h2', null, projectName(p))),
      h('p.sub', null, t('res.sub', { verdict, day: r.releasedDay, price: r.price })),
      h('div.row', null,
        scoreEl,
        h('div', null,
          h('div.chip', null, icon('box', 16), t('res.units', { n: r.totalUnits })), ' ',
          h('div.chip.good', null, icon('coin', 16), t('res.revenue', { n: r.revenue })),
          r.platforms ? h('div.hint', { id: 'res-platforms' }, t('res.platforms', { list: Object.keys(r.platforms.shares).map((id) => platformName(id)).join(', ') }),
            ...(r.platforms.launchTitle ?? []).map((id) => h('span.chip.good', null, t('res.platforms.launch_title', { platform: id }))),
            ...(r.platforms.cert ?? []).map((id) => h('span.chip.bad', null, t('res.platforms.cert', { platform: id })))) : null,
          p.deal?.lateWeeks && !p.commission ? h('div.hint.warn', { id: 'res-deal-late' }, t('res.deal_late', { publisher: p.deal.publisherId, weeks: p.deal.lateWeeks, share: Math.round(p.deal.share * 100) })) : null,
          p.commission ? h('div.hint', { id: 'res-commission' }, t(p.commission.lateDays ? 'res.commission.late' : r.averageScore >= p.commission.minScore ? 'res.commission.bonus' : 'res.commission.paid', { client: p.commission.clientId, pay: (p.commission.paid ?? 0) + p.commission.upfront, days: p.commission.lateDays ?? 0, score: p.commission.minScore })) : p.deal ? h('div.hint', { id: 'res-deal' }, t('res.deal', { publisher: p.deal.publisherId, advance: p.deal.advance, take: Math.round(r.publisherTake ?? 0), share: Math.round(p.deal.share * 100) })) : null,
          h('div.hint.res-sales', null, r.weeklySales.length === 0 ? t('res.sales_soon') : r.weeklySales.length < SIM_CONFIG.market.salesWeeks ? t('res.sales_week', { n: r.weeklySales.length }) : r.salesEnded ? t('res.sales_over', { weeks: Math.max(1, Math.round(((r.endedDay ?? this.state.day) - r.releasedDay) / 7)) }) : r.weekRevenue && r.weekDay !== undefined && this.state.day - r.weekDay <= 7 ? t('res.sales_tail', { amount: r.weekRevenue }) : t('res.sales_done'),
            // D-238: what this launch does for the studio's fans (the rate is known at launch; the fans come with the sales).
            ' ', this.resultFans(p)),
        ),
      ),
      // 0.37.0 (D-108): the people who made it.
      ((cr) => cr.length ? h('div.hint.credits', { id: 'res-credits' }, h('b', null, `${t('res.credits')}: `), cr.slice(0, 6).map((c) => t('res.credits.hours', { name: creditName(this.state, c.id) ?? '—', hours: c.hours })).join(' · ')) : null)(creditsOf(p)),
      // UX: the three main reasons in sight; every reason with its causes, and the product's life, folded.
      r.weeklySales.length ? h('div.sales', { title: t('res.sales_chart') }, ...r.weeklySales.map((u) => h('i', { style: { height: `${(u / maxW) * 100}%` } }))) : null,
      h('div.section.res-why', null, h('label', null, t('res.why')),
        h('ul.why', null, ...why.slice(0, 3).map((e) => h(`li.${e.tone > 0 ? 'good' : e.tone < 0 ? 'bad' : 'neutral'}`, null, tr(e.text))))),
      lesson ? h('p.hint.lesson', { id: 'res-lesson' }, icon('idea', 16), ` ${t('res.lesson', { what: tr(lesson.text) })}`) : null,
      ), h('div.res-right', null,
      h('div.reviews', null, ...r.reviews.map((rv, i) => h('div.review', { style: { animationDelay: `${0.15 + i * 0.25}s` } }, h('div.o', null, t(`outlet.${rv.outlet}`)), h('div.s', null, fmtNum1(rv.score)), h('div.q', null, t('common.quoted', { text: tr(rv.quote) })), rv.lines?.length ? h('div.lines', null, ...rv.lines.map((l) => h('p', null, t(l)))) : null))),
      ((story) => why.some((e) => e.causes.length) || why.length > 3 || story ? this.more('res-more', t('res.more'),
        h('ul.why.full', null, ...why.map((e) => {
          const causes = e.causes.map((c) => ledger.find((x) => x.id === c)).filter((x) => !!x).slice(0, 2);
          return h(`li.${e.tone > 0 ? 'good' : e.tone < 0 ? 'bad' : 'neutral'}`, null, tr(e.text), ...causes.map((c) => h('span.cause', null, `↳ ${tr(c!.text)}`)));
        })),
        story) : null)(this.productStory(p))),
      // D-212: the buttons under both columns, always in sight.
      h('div.actions', null,
        // GT.6: from a product's box, straight to looking after it.
        unlocked(this.state, 'products') && r.weeklySales.length > 0 ? h('button.big-btn.ghost', { id: 'res-products', onclick: () => this.showProducts() }, icon('box', 18), t('products.button')) : null,
        h('button.big-btn.mint', { onclick: () => this.closeModal(true) }, t(tier === 'flop' ? 'res.continue_flop' : 'res.continue'))),
    );
    this.openModal(`results:${projectId}`, card);
    // The score counts up the first time (UI only; respects reduced motion).
    if (!this.countedUp.has(projectId) && !reducedMotion()) {
      this.countedUp.add(projectId);
      const start = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - start) / 900);
        scoreEl.textContent = fmtNum1(Math.round(r.averageScore * (1 - Math.pow(1 - k, 3)) * 10) / 10);
        if (k < 1 && scoreEl.isConnected) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  /** LS.6 (2nd part) / ML.2: the life of a product, from its box on the shelf. */
  private productStory(p: Project): HTMLElement | null {
    const r = p.result!;
    const mems = memoriesOf(this.state, { projectId: p.id });
    const tail = r.tailWeeks ? t(r.salesEnded ? 'story.product.ended' : 'story.product.tail', { weeks: r.weeklySales.length + r.tailWeeks, units: r.totalUnits }) : null;
    if (!mems.length && !tail) return null;
    return h('div.section', null, h('label', null, t('story.product.title')),
      tail ? h('p.hint', null, tail) : null,
      h('ul.memories', null, ...mems.map((m) => this.memoryRow(m))));
  }

  /** F3.8: what players and clients say about the studio, in words (only what stands out). */
  private fameSection(): HTMLElement {
    const f = fameOf(this.state);
    const shown = FAME_ASPECTS.map((a) => ({ a, lvl: fameLevel(f[a]) })).filter((x) => x.lvl !== 'neutral');
    const icons = { quality: 'star', reliability: 'clock', innovation: 'idea' } as const;
    return h('div.section.fame', { id: 'story-fame' }, h('label', null, t('fame.title')),
      shown.length
        ? h('div.row', null, ...shown.map(({ a, lvl }) => h(`span.chip.${lvl === 'great' || lvl === 'good' ? 'good' : 'bad'}`, { dataset: { fame: a, level: lvl }, title: t(`fame.${a}.desc`) }, icon(icons[a], 16), t(`fame.${a}.${lvl}`))))
        : h('div.hint', null, t('fame.none')),
      shown.length ? h('div.hint', null, t('fame.recover_hint')) : null);
  }

  // ---------------------------------------------------------------- fans (D-238)
  /** X6 (D-239): who tired lately (one shared notice). */
  private tired: { day: number; names: string[] } | null = null;
  private fansShown: number | undefined;
  private fansAnim = 0;

  /** Fans came: the HUD counts up to the new total, a «+N» floats up and the heart beats (a milestone shines). */
  private fansPop(gained: number, total: number, milestone?: number): void {
    const r = this.hudRefs;
    const from = this.fansShown ?? Math.max(0, total - gained);
    if (milestone !== undefined) {
      this.sfx('celebrate');
      this.toast(t('fans.milestone.toast', { fans: milestone }), 'heart', { go: 'fans' });
    }
    // Kept for a moment: if the top bar is rebuilt meanwhile (a launch, a window), the new pill shows it too.
    this.fansFx = { plus: gained >= 1 ? t('fans.gain', { n: gained }) : '', cls: milestone !== undefined ? 'shine' : 'bump', until: performance.now() + 1500 };
    if (!r.fans || !r.fansPill || !r.fansPill.isConnected) { this.fansShown = total; return; }
    const pill = r.fansPill;
    this.applyFansFx(pill, true);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now(), dur = reduce ? 0 : 900;
    const el = r.fans;
    const step = (now: number) => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      const v = Math.round(from + (total - from) * (1 - Math.pow(1 - k, 3)));
      el.textContent = fmtCompact(v);
      this.fansShown = v;
      if (k < 1) this.fansAnim = requestAnimationFrame(step);
      else { this.fansAnim = 0; this.fansShown = total; pill.setAttribute('title', t('fans.hud', { n: total })); }
    };
    if (this.fansAnim) cancelAnimationFrame(this.fansAnim);
    this.fansAnim = requestAnimationFrame(step);
  }

  /** D-238: one line on the results — how this game will do for the fans (and how many it brought so far). */
  private resultFans(p: Project): HTMLElement | null {
    const r = p.result;
    if (!r) return null;
    const F = SIM_CONFIG.community.fans;
    const rel = (r.fanRate ?? 0) / F.scale;
    const band = clientOwned(p) ? 'client' : r.averageScore < F.badFrom && communityOf(this.state).members > 0 ? 'lost' : rel <= 0 ? 'none' : rel < 0.45 ? 'few' : rel < 1.2 ? 'some' : 'many';
    const full = t(`res.fans.${band}`) + ((r.fans ?? 0) >= 1 ? ` ${t('res.fans.so_far', { n: Math.round(r.fans!) })}` : '');
    return h(`span.chip.small.res-fans.f-${band}`, { id: 'res-fans', dataset: { band }, title: full, 'aria-label': full }, icon('heart', 16),
      (r.fans ?? 0) >= 1 ? t('res.fans_chip.so_far', { n: Math.round(r.fans!) }) : t(`res.fans_chip.${band}`));
  }

  private fansFx: { plus: string; cls: string; until: number } | null = null;
  /** The «+N» and the beat (or the milestone's shine) on the fans pill; `fresh`: restart them. */
  private applyFansFx(pill: HTMLElement, fresh = false): void {
    const fx = this.fansFx;
    if (!fx || performance.now() > fx.until) return;
    pill.querySelectorAll('.fans-plus').forEach((x) => x.remove());
    if (fx.plus) {
      const plus = h('span.fans-plus', { 'aria-hidden': 'true' }, fx.plus);
      pill.append(plus);
      setTimeout(() => plus.remove(), Math.max(0, fx.until - performance.now()) + 100);
    }
    pill.classList.remove('bump', 'shine');
    if (fresh) void pill.offsetWidth; // restart the animation
    pill.classList.add(fx.cls);
  }

  /** The fans card: how many, the next milestone, what they do for the studio, the games that brought them, the community. */
  showFans(): void {
    const s = this.state;
    const n = Math.round(communityOf(s).members);
    const M = SIM_CONFIG.community.fans.milestones;
    const level = fanLevel(n);
    const next = nextMilestone(n);
    const prev = level > 0 ? M[level - 1]! : 0;
    // The bar runs under the marks (evenly spaced): full up to the last milestone reached, then part of the way to the next.
    const pct = next ? Math.max(0, Math.min(1, (n - prev) / (next - prev))) : 1;
    const fill = next ? Math.max(0, (level - 1 + (level > 0 ? pct : 0)) / (M.length - 1)) : 1;
    const top = s.projects.filter((p) => (p.result?.fans ?? 0) >= 1).sort((a, b) => (b.result!.fans ?? 0) - (a.result!.fans ?? 0)).slice(0, 3);
    const hypePct = Math.round((s.company.community?.milestone ?? 0) * SIM_CONFIG.community.fans.hypePerLevel * 100);
    const voiceAt = SIM_CONFIG.community.voiceAt;
    const card = h('div.card.wide.fans-card', { id: 'fans-card' }, this.closeBtn(),
      h('header.fans-head', null,
        h('div.fans-big', { id: 'fans-total' }, icon('heart', 28), h('b', null, fmtInt(n))),
        h('div', null, h('h2', null, t('fans.title')), h('p.sub', null, n >= 1 ? t('fans.level', { n: level }) : t('fans.none')))),
      h('div.fans-road', { id: 'fans-road', role: 'img', 'aria-label': next ? t('fans.next', { next }) : t('fans.max') },
        h('div.fans-bar', null, h('i', { style: { width: `${Math.round(fill * 100)}%` } })),
        h('div.fans-marks', null, ...M.map((m, i) => h(`span.fans-mark${i < level ? '.on' : ''}${m === next ? '.next' : ''}`, { dataset: { fans: String(m) } }, fmtCompact(m)))),
        h('p.hint', null, next ? t('fans.next', { next }) : t('fans.max'))),
      h('div.section', null, h('label', null, t('fans.what')),
        h('ul.fans-what', null,
          h('li', null, icon('coin', 16), h('span', null, t('fans.what.buy', { n: communityBuyers(s) }))),
          h('li', null, icon('rocket', 16), h('span', null, hypePct ? t('fans.what.wait', { pct: hypePct }) : t('fans.what.wait_none', { next: M[0]! }))),
          h('li', null, icon('chat', 16), h('span', null, n >= voiceAt ? t('fans.what.voice_on') : t('fans.what.voice', { n: voiceAt }))))),
      top.length ? h('div.section', { id: 'fans-top' }, h('label', null, t('fans.top')),
        h('div.fans-top', null, ...top.map((p) => h('div.fans-game', null, this.cover(p, 40), h('span.t', null, projectName(p)), h('span.chip.good', null, icon('heart', 14), t('fans.top_row', { n: Math.round(p.result!.fans ?? 0) })))))) : null,
      this.communitySection(true),
      h('p.hint', null, t('fans.how')));
    this.openModal('fans', card);
  }

  /**
   * 0.33.0 (D-096): the studio's community — how many, how they feel, what they
   * ask for and, once a year, a fan meetup. Only once there is a community.
   */
  private communitySection(inFans = false): HTMLElement | null {
    const s = this.state;
    const c = s.company.community;
    if (!c || c.members < 1) return null;
    const mood = c.mood >= 75 ? 'great' : c.mood >= 55 ? 'good' : c.mood >= 35 ? 'meh' : 'upset';
    const r = c.request;
    const why = canMeetup(s);
    return h('div.section.community', { id: 'story-community' }, h('label', null, t('community.title')),
      h('div.row', null,
        inFans ? null : h('span.chip', { id: 'community-members' }, icon('team', 16), t('community.members', { n: Math.round(c.members) })), // D-238: the fans card already says it
        h(`span.chip.${mood === 'great' || mood === 'good' ? 'good' : mood === 'upset' ? 'bad' : 'meh'}`, { id: 'community-mood', dataset: { mood } }, icon('heart', 16), t(`community.mood.${mood}`)),
        c.fulfilled ? h('span.chip', null, icon('check', 16), t('community.fulfilled', { n: c.fulfilled })) : null),
      inFans ? null : h('div.hint', null, t('community.buy_hint', { n: communityBuyers(s) })),
      hasVoice(s)
        ? r
          ? h('div.community-request', { id: 'community-request', dataset: { kind: r.kind } }, icon('chat', 18), h('span', null, t(`community.request.${r.kind}`, requestParams(s, r))), h('span.chip', null, t('community.days_left', { n: Math.max(0, r.untilDay - s.day) })))
          : h('div.hint', null, t('community.no_request'))
        : h('div.hint', null, t('community.no_voice', { n: SIM_CONFIG.community.voiceAt })),
      hasVoice(s) ? h('button.big-btn.ghost', {
        id: 'community-meetup', disabled: why !== 'ok',
        title: why === 'ok' ? '' : t(`error.${why}`),
        onclick: () => {
          const res = this.game.dispatch({ type: 'community_meetup' });
          if (!res.ok) return this.toast(t(`error.${res.error}`));
          this.sfx('celebrate');
          this.toast(t('toast.community_meetup'), 'heart');
          if (this.modalKind === 'fans') this.showFans(); else this.showStory();
        },
      }, icon('cup', 18), t('community.meetup', { cost: meetupCost(s) })) : null);
  }

  /** E.3: a few lines on who they get on with (not a table). */
  private relationsSection(id: string): HTMLElement {
    const s = this.state;
    const rels = notableRelations(s, id).slice(0, 3);
    const icons: Record<RelationKind, IconName> = { friends: 'heart', good_team: 'team', respect: 'star', mentor: 'book', tension: 'storm', rivals: 'storm' };
    return h('div.section.relations', null, h('div.label', null, t('bond.title')),
      rels.length ? h('ul.rel-list', null, ...rels.map((r) => {
        const o = s.empirians.find((x) => x.id === r.with);
        if (!o) return null;
        const key = r.kind === 'mentor' ? (r.mentorOf ? 'bond.mentor_of' : 'bond.mentored_by') : `bond.${r.kind}`;
        return h(`li.rel.${r.kind}`, { dataset: { rel: r.kind, with: r.with }, title: t(`bond.${r.kind}.desc`) },
          icon(icons[r.kind], 18), this.portraitOf(o.appearance, r.kind === 'tension' || r.kind === 'rivals' ? 'neutral' : 'happy'),
          h('div', null, h('div.t', null, t(key, { name: o.name, skill: r.skill ?? 'tech' })), h('div.hint', null, t(`bond.${r.kind}.desc`))));
      })) : h('div.hint', null, t('bond.none')));
  }

  private memoryIcon(kind: MemoryKind): IconName {
    switch (kind) {
      case 'founded': return 'rocket';
      case 'first_release': case 'record': case 'saga': return 'box';
      case 'first_hit': case 'hit': case 'achievement': return 'star';
      case 'first_flop': case 'farewell': return 'sweat';
      case 'comeback': return 'heart';
      case 'first_hire': case 'hire': return 'team';
      case 'relation': return 'heart';
      case 'reputation': return 'star';
      case 'unlock': return 'star';
      case 'award': case 'legacy': return 'star';
      case 'anniversary': return 'heart';
      case 'first_contract': case 'money': return 'coin';
      case 'skill_master': return 'idea';
      case 'first_decor': case 'office_moved': return 'decor';
      // 0.37.0 (audit): a decision is not an alarm (it showed a red «!» for good and neutral facts).
      case 'decision': return 'idea';
      case 'community': return 'heart';
      default: return 'alert';
    }
  }

  private memoryRow(m: Memory): HTMLElement {
    const people = (m.empirianIds ?? []).map((id) => this.state.empirians.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e);
    const text = m.kind === 'achievement' ? (m.text.params?.item ? t('memory.achievement', { achievement: t(`ach.${m.text.params?.achievement}.name`), item: t(`item.${m.text.params?.item}.name`) }) : t('memory.achievement_plain', { achievement: t(`ach.${m.text.params?.achievement}.name`) })) : tr(m.text);
    return h(`li.memory.${m.tone > 0 ? 'good' : m.tone < 0 ? 'bad' : 'neutral'}`, { dataset: { memory: m.kind } },
      icon(this.memoryIcon(m.kind), 18),
      h('span.day', null, t('common.day', { day: m.day })),
      h('span.txt', null, text),
      ...people.map((e) => this.portraitOf(e.appearance, 'happy')),
    );
  }

  /** ML.2/ML.3: the studio's story — achievements and memories. Opened from the shelf, trophies, H or the menu. */
  /** 0.25.0 (D-078): who the studio is becoming, and its long-term ambitions (only once it has a history). */
  private legacySection(): HTMLElement | null {
    const s = this.state;
    if (s.projects.filter((p) => p.result).length < 2) return null;
    const ids = studioIdentity(s);
    return h('div.section.legacy', { id: 'story-legacy' },
      h('label', null, t('legacy.title')),
      h('p.identity', { id: 'story-identity', dataset: { identity: ids.map((i) => i.id).join(',') } },
        ids.length ? ids.map((i) => t(`identity.${i.id}`, i.params)).join(' ') : t('identity.none')),
      h('ul.legacy-goals', null, ...LEGACY.map((g) => {
        const done = g.done(s);
        return h(`li${done ? '.done' : ''}`, { dataset: { legacy: g.id } }, icon(done ? 'star' : 'box', 16), ` ${t(`legacyname.${g.id}`)}`, done ? null : h('span.progress', null, ` · ${g.progress(s)}`));
      })),
    );
  }

  /** Prerelease 1: the story shows only the count and the latest achievements; the full list has its own window. */
  private achievementsSummary(): HTMLElement {
    const s = this.state;
    const earned = ACHIEVEMENTS.filter((a) => s.story.achievements[a.id] !== undefined).sort((a, b) => s.story.achievements[b.id]! - s.story.achievements[a.id]!);
    return h('div.section', { id: 'story-achievements' }, h('label', null, t('story.achievements')),
      h('p.hint', null, t('ach.count', { n: earned.length, total: ACHIEVEMENTS.length })),
      earned.length ? h('div.achievements', null, ...earned.slice(0, 3).map((a) => this.achievementTile(a.id))) : null,
      h('div.actions', null, h('button.big-btn.ghost', { id: 'open-achievements', onclick: () => this.showAchievements() }, t('ach.open'))));
  }

  /** One achievement: earned (name, what it was, day), still open (name and goal) or secret («?»). */
  private achievementTile(id: string): HTMLElement {
    const a = ACHIEVEMENTS.find((x) => x.id === id)!;
    const day = this.state.story.achievements[id];
    const on = day !== undefined;
    const hidden = !on && a.secret;
    return h(`div.achievement${on ? '.on' : ''}${hidden ? '.secret' : ''}`, { dataset: { ach: id } },
      hidden ? h('div.mystery', { 'aria-hidden': 'true' }, '?') : icon(on ? 'star' : 'box', 22),
      h('div.t', null, hidden ? t('ach.secret') : t(`ach.${id}.name`)),
      h('div.d', null, hidden ? t('ach.secret_hint') : on ? (a.item ? t('story.earned', { day, item: a.item }) : t('ach.earned_on', { day })) : t(`ach.${id}.goal`)));
  }

  /** Prerelease 1: every achievement, by group (one group at a time: no endless grid). */
  showAchievements(cat?: AchievementCat, from?: 'title'): void {
    const s = this.state;
    const has = (a: (typeof ACHIEVEMENTS)[number]) => s.story.achievements[a.id] !== undefined;
    const first = cat ?? ACHIEVEMENT_CATS.find((c) => ACHIEVEMENTS.some((a) => a.cat === c && !has(a))) ?? 'start';
    const inCat = ACHIEVEMENTS.filter((a) => a.cat === first);
    const card = h('div.card.wide.achievements-card', { id: 'achievements' }, from ? null : this.closeBtn(),
      h('h2', null, t('ach.title')),
      h('p.sub', null, t('ach.count', { n: ACHIEVEMENTS.filter(has).length, total: ACHIEVEMENTS.length })),
      h('div.chips.ach-tabs', { role: 'tablist' }, ...ACHIEVEMENT_CATS.map((c) => {
        const all = ACHIEVEMENTS.filter((a) => a.cat === c);
        return h(`button.chip${c === first ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(c === first), dataset: { achCat: c }, onclick: () => this.showAchievements(c, from) }, `${t(`ach.cat.${c}`)} ${all.filter(has).length}/${all.length}`);
      })),
      h('p.hint', null, t(`ach.cat.${first}.desc`)),
      h('div.achievements', null, ...inCat.map((a) => this.achievementTile(a.id))),
      from ? h('div.actions', null, this.backBtn(from)) : null,
    );
    this.openModal('achievements', card, { cls: from });
  }

  showStory(tab: 'diary' | 'lessons' = 'diary'): void {
    const s = this.state;
    this.lastTab.story = tab;
    this.tutorial.mark('story');
    const mems = [...s.story.memories].reverse();
    // Prerelease 1 (D-135): the journal and «what we've learned», in two tabs (one screen each).
    const tabs = h('div.chips.story-tabs', { role: 'tablist' }, ...(['diary', 'lessons'] as const).map((k) =>
      h(`button.chip${k === tab ? '.on' : ''}`, { id: `story-tab-${k}`, role: 'tab', 'aria-selected': String(k === tab), onclick: () => this.showStory(k) }, t(`story.tab.${k}`))));
    const body = tab === 'lessons'
      ? [this.lessonsSection()]
      : [
          unlocked(s, 'studio') ? this.fameSection() : null,
          this.communitySection(),
          this.legacySection(),
          this.achievementsSummary(),
          h('div.section', null, h('label', null, t('story.memories')),
            mems.length ? this.timeline(mems) : h('p.hint', null, t('story.empty'))),
        ];
    const card = h('div.card.wide.story', null, this.closeBtn(), released(this.state) ? this.hubHead('games', 'story') : null,
      h('h2', null, t('story.title', { company: s.company.name })),
      h('p.sub', null, t('story.sub', { count: s.story.memories.length })),
      tabs,
      ...body,
    );
    this.openModal('story', card, { cls: 'desk-side' });
  }

  /** Prerelease 1 (D-135): a lesson in words — what it says, and how a colleague puts it. */
  private lessonWords(l: Lesson): { text: string; say: string; name: string } {
    const key = `lesson.${l.kind}.${l.tone > 0 ? 'pos' : 'neg'}`;
    const who = this.state.empirians.find((e) => e.id === l.speakerId) ?? getFounder(this.state);
    return { text: t(key, l.params), say: t(`${key}.say`, l.params), name: who.name };
  }

  /** «Lo que hemos aprendido»: real conclusions from the studio's own games, with how sure the team is. */
  private lessonsSection(): HTMLElement {
    const s = this.state;
    const lessons = studioLessons(s);
    const names = (ids: string[]) => ids.map((id) => s.projects.find((p) => p.id === id)?.name ?? '').filter(Boolean).join(', ');
    return h('div.section', { id: 'story-lessons' },
      h('p.hint', null, t('lesson.sub')),
      lessons.length
        ? h('ul.learned-list', null, ...lessons.map((l) => {
            const w = this.lessonWords(l);
            return h(`li.learned.${l.tone > 0 ? 'good' : 'bad'}`, { dataset: { lesson: l.id, level: String(l.level) } },
              h('div.row', null, h(`span.chip.level.l${l.level}`, null, t(`lesson.level.${l.level}`)), h('b', null, w.text)),
              l.mixed ? h('div.hint', null, t('lesson.mixed')) : null,
              h('div.quote', null, t('lesson.says', { name: w.name, say: w.say })),
              h('div.hint.evidence', null, t('lesson.evidence', { games: names(l.evidence) })));
          }))
        : h('p.hint', { id: 'lessons-empty' }, t('lesson.empty')));
  }

  /** 0.32.0 (blocks 13 and 15): the studio's story year by year — its games, its money, the industry's awards, its memories. */
  private timeline(mems: GameState['story']['memories']): HTMLElement {
    const s = this.state;
    const byYear = new Map<number, typeof mems>();
    for (const m of mems) (byYear.get(yearOf(m.day)) ?? byYear.set(yearOf(m.day), []).get(yearOf(m.day))!).push(m);
    const years = [...byYear.keys()].sort((a, b) => b - a);
    if (years.length <= 1) return h('ul.memories', null, ...mems.map((m) => this.memoryRow(m)));
    return h('div.timeline', { id: 'story-timeline' }, ...years.map((y, i) => {
      const games = s.projects.filter((p) => p.result && yearOf(p.result.releasedDay) === y);
      const best = games.reduce<Project | null>((b, p) => (!b || p.result!.averageScore > b.result!.averageScore ? p : b), null);
      const row = bookYear(s, y);
      const awards = (s.world.awardsHistory ?? []).filter((a) => a.year === y); // the ceremony is on day 350 of each year
      return h('details.tl-year', { open: i === 0, dataset: { year: String(y) } },
        h('summary', null,
          h('b', null, t('fin.year', { year: y })),
          h('span.chip', null, icon('box', 14), t('tl.games', { n: games.length })),
          best ? h('span.chip.good', null, icon('star', 14), t('tl.best', { game: best.name, score: best.result!.averageScore })) : null,
          row ? h(`span.chip${profitOf(row) < 0 ? '.bad' : ''}`, null, icon('coin', 14), t('tl.profit', { n: profitOf(row) })) : null,
        ),
        awards.length ? h('div.tl-awards', null, ...awards.map((a) => h(`span.chip${a.who === 'us' ? '.award' : ''}`, { dataset: { awardWho: a.who } }, icon('star', 14), a.who === 'us' ? t('tl.award_us', { cat: a.cat, game: a.game }) : t('tl.award_rival', { cat: a.cat, company: a.who, game: a.game })))) : null,
        h('ul.memories', null, ...byYear.get(y)!.map((m) => this.memoryRow(m))),
      );
    }));
  }

  // -------------------------------------------------------------- empirian
  /** Character sheet (AW.C): beside the office on desktop, made of real facts. */
  private showEmpirian(id: string): void {
    const s = this.state;
    const e = s.empirians.find((x) => x.id === id);
    if (!e) return;
    this.tutorial.mark('meet');
    const skillIcon: Record<SkillId, IconName> = { tech: 'code', design: 'design', creativity: 'idea', management: 'calendar' };
    const skillRow = (k: SkillId) =>
      h('div.skill', null,
        icon(skillIcon[k], 18),
        h('span.skill-name', null, t(`skill.${k}`)),
        h('span.skill-lvl', null, String(Math.floor(e.skills[k]))),
        // M7: how much they have grown here.
        e.skills[k] - e.baseSkills[k] >= 0.1 ? h('span.skill-grow', { title: t('hr.grown_hint') }, `+${fmtNum1(e.skills[k] - e.baseSkills[k])}`) : null,
        h('div.bar.skill-bar', null, h('i', { style: { width: `${Math.round(progressToNext(e, k) * 100)}%` } })),
      );
    const specs = specializations(e);
    const p = getActiveProject(s);
    const working = ['coding', 'designing', 'testing', 'thinking'].includes(e.activity);
    const task = working && p ? t('emp.task.project', { project: projectName(p) }) : working && s.contracts.active ? t('emp.task.contract', { client: s.contracts.active.clientId }) : working && s.support ? t(`support.pill.${s.support.kind}`, { project: getProject(s, s.support.projectId)?.name ?? '' }) : t(`emp.activity.${e.activity}`);
    const since = e.id === s.founderId ? 1 : e.hiredDay ?? 1;
    const mems = memoriesOf(s, { empirianId: e.id }).slice(-5).reverse();
    const big = this.portraitOf(e.appearance, e.energy < 30 ? 'tired' : e.morale >= 60 ? 'happy' : 'neutral');
    big.classList.add('big');
    const card = h('div.card.narrow.sheet', null, this.closeBtn(),
      h('div.row.sheet-head', { style: { flexWrap: 'nowrap' } }, big,
        h('div', null,
          h('h2', null, e.name, e.nickname ? h('span.nick', null, ` ${t('common.quoted', { text: e.nickname })}`) : null),
          h('div.row', null,
            e.trait ? h('span.chip.trait', { title: t(`trait.${e.trait}.desc`) }, t(`trait.${e.trait}`)) : h('span.chip.trait', null, t('team.founder')),
            h(`span.chip.${e.energy < 30 ? 'bad' : 'good'}`, null, icon('sweat', 16), t('emp.energy', { n: e.energy })),
            h('span.chip', null, icon('heart', 16), t('emp.morale', { n: e.morale })),
          ),
        ),
      ),
      h('p.hint.task', null, h('b', null, `${t('emp.task')}: `), task, s.empirians.length >= 2 ? h('span.chip.small', { title: t(`role.${e.role ?? 'auto'}.desc`), style: { marginLeft: '6px' } }, `${t('roles.title')}: ${t(`role.${e.role ?? 'auto'}`)}`) : null),
      // UX (D-173): who they are now — task, skills, their computer, what asks for an answer; their story
      // and everything else about them, folded.
      h('div.section', null, h('div.label', null, t('emp.skills')), ...SKILLS.map(skillRow)),
      // M1: their desk's computer, and a way to upgrade it right from here.
      ((desk) => desk ? h('div.section.emp-pc', { id: 'emp-pc' }, h('div.label', null, t('pc.emp_label')),
        h('div.row.between', null,
          h('span', null, h('b', null, desk.mounts?.computer ? t(`item.${desk.mounts.computer}.name`) : t('pc.none')),
            desk.mounts?.computer ? h('span.stars', null, ` ${'★'.repeat(starsOf(desk.mounts.computer))}${'☆'.repeat(5 - starsOf(desk.mounts.computer))}`) : null),
          unlocked(s, 'equipment') ? h('button.big-btn.mint.small', { id: 'emp-pc-upgrade', onclick: () => { this.closeModal(true); this.decor.openDesk(desk.uid, 'computer'); } }, t('pc.emp_upgrade')) : null)) : null)(deskOf(s, e)),
      this.hrSection(e),
      this.more('emp-more', t('emp.more', { name: e.name }),
      h('p.hint', null, t('emp.since', { day: since, days: Math.max(0, s.day - since) })),
      h('div.bio', null, ...biography(s, e).map((b) => h('p', null, tr(b)))),
      e.trait ? h('p.hint', null, t(`trait.${e.trait}.desc`)) : null,
      h('div.hint', null, t('emp.learning_hint')),
      h('div.section', null, h('div.label', null, t('emp.specialties')),
        specs.length ? h('div.row', null, ...specs.map((sp) => h('span.chip.good', null, icon('star', 16), t('emp.specialty', { topic: sp.topicId, bonus: sp.bonus })))) : h('div.hint', null, t('emp.no_specialty'))),
      // 0.37.0 (D-108): the games they really made.
      ((games) => h('div.section', { id: 'emp-games' }, h('div.label', null, t('emp.games')),
        games.length ? h('div.row', null, ...games.slice(0, 6).map((g) => h(`span.chip.${scoreBand(g.result!.averageScore) === 5 ? 'good' : scoreBand(g.result!.averageScore) <= 2 ? 'bad' : ''}`, { title: `${projectName(g)} · ${t(`score.band.${scoreBand(g.result!.averageScore)}`)}` }, `${projectName(g)} · ${fmtNum1(g.result!.averageScore)}`))) : h('div.hint', null, t('emp.no_games'))))(gamesOf(s, e)),
      s.empirians.length >= 2 ? this.relationsSection(e.id) : null,
      h('div.section', null, h('div.label', null, t('emp.story')),
        mems.length ? h('ul.memories', null, ...mems.map((m) => this.memoryRow(m))) : h('div.hint', null, t('emp.no_memories'))),
      h('div.row', null,
        h('button.big-btn.ghost.small', { id: 'edit-empirian', onclick: () => this.showEditor(e.id) }, t('emp.edit')),
          e.salary !== undefined ? h('button.big-btn.coral.small', { id: 'fire-btn', onclick: () => {
            const fi = fireImpact(s, e); // M7: what letting them go really costs and saves
            void this.askConfirm(t('hr.fire_confirm', { name: e.name, severance: fi.severance, weekly: fi.weekly, morale: fi.morale, rep: fi.reputation }), t('team.fire')).then((yes) => {
              if (!yes) return;
              const r = this.game.dispatch({ type: 'fire', empirianId: e.id });
              if (!r.ok) this.toast(t(`error.${r.error}`), 'alert');
            });
          } }, t('team.fire')) : null)),
      h('div.row.between.sheet-actions', null,
        e.salary !== undefined ? h('span.chip', null, icon('coin', 16), t('team.salary_week', { salary: e.salary })) : h('span'),
        h('div.row', null,
          // 0.21.0: look at them closely, or follow them around the office.
          h('button.big-btn.ghost.small', { id: 'cam-look', onclick: () => { this.closeModal(true); this.scene.lookAtEmpirian(e.id); } }, t('cam.look')),
          h('button.big-btn.mint.small', { id: 'cam-follow', onclick: () => { this.closeModal(true); this.scene.lookAtEmpirian(e.id, true); this.toast(t('cam.following', { name: e.name }), 'heart'); } }, t('cam.follow')))),
    );
    this.openModal('empirian', card, { cls: 'desk-side' }); // B1 (D-203): time stops while you look at someone
  }

  /** M7: an open promotion request, yes or no. B2 (D-205): raises come on their own; no haggling. */
  private requestRow(e: Empirian, after: () => void): HTMLElement | null {
    const ask = e.hr?.ask;
    if (!ask || ask.kind !== 'promotion') return null;
    const answer = (a: 'accept' | 'reject') => {
      const r = this.game.dispatch({ type: 'answer_request', empirianId: e.id, answer: a });
      if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
      after();
    };
    return h('div.hr-request', { dataset: { request: e.id } },
      h('div', null, h('b', null, e.name), ' ', t('hr.asks_promo', { title: t(`hr.title.${ask.title ?? 'senior'}`) })),
      h('div.hint', null, t('hr.ask_expires', { day: ask.day + SIM_CONFIG.hr.askDays })),
      h('div.row', null,
        h('button.big-btn.mint.small', { dataset: { answer: 'accept' }, onclick: () => answer('accept') }, t('hr.accept')),
        h('button.big-btn.coral.small', { dataset: { answer: 'reject' }, onclick: () => answer('reject') }, t('hr.reject'))));
  }

  /**
   * B2 (D-205): someone thinking of leaving — why, from when, and the simple way to keep them
   * (pay what is fair, or a one-to-one talk), one tap away.
   */
  private unhappyRow(e: Empirian): HTMLElement | null {
    const s = this.state;
    const why = unhappyWhy(s, e);
    const level = concernLevel(s, e);
    if (!why || !level) return e.hr?.reviewWait !== undefined ? h('p.hint', { id: 'hr-review-wait' }, t('hr.review_wait')) : null;
    const fair = salaryRange(s, e).fair;
    const from = (e.hr?.warnDay ?? s.day) + SIM_CONFIG.hr.quitWarnDays;
    const fix = why === 'pay'
      ? h('button.big-btn.mint.small', { id: 'hr-fix', onclick: () => {
        const r = this.game.dispatch({ type: 'set_salary', empirianId: e.id, salary: fair });
        if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
        this.showEmpirian(e.id);
      } }, t('hr.fix.pay', { fair }))
      : h('button.big-btn.mint.small', { id: 'hr-fix', onclick: () => {
        const r = this.game.dispatch({ type: 'team_meeting', kind: 'one_on_one' });
        if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
        this.showEmpirian(e.id);
      } }, t('hr.fix.mood'));
    // X6 (D-239): by level — a hint, a need, or urgent (with the day they may leave from).
    const text = level === 3 ? (why === 'pay' ? 'hr.unhappy_pay' : 'hr.unhappy_mood') : `hr.${level === 2 ? 'need' : 'concern'}.${why}`;
    return h('div.hr-unhappy', { id: 'hr-unhappy', dataset: { why, level: String(level) } },
      h(level === 3 ? 'p.hint.warn' : 'p.hint', null, t(text, { name: e.name })),
      level === 3 ? h('p.hint', null, t('hr.leave_from', { day: Math.max(from, s.day) })) : null,
      e.hr?.reviewWait !== undefined ? h('p.hint', { id: 'hr-review-wait' }, t('hr.review_wait')) : null,
      h('div.row', null, fix));
  }

  /** M7: pay, requests, bonuses, promotion and their own history, on their card. */
  private hrSection(e: Empirian): HTMLElement | null {
    const s = this.state;
    if (e.id === s.founderId || e.salary === undefined) return null;
    const K = SIM_CONFIG.hr;
    const r = salaryRange(s, e);
    let draft = e.salary;
    const payLabel = (v: number) => { const q = v / Math.max(1, r.fair); return t(q < K.quitPay ? 'hr.pay.low' : q < 0.95 ? 'hr.pay.bit_low' : q <= 1.05 ? 'hr.pay.fair' : 'hr.pay.high'); };
    const val = h('b', { id: 'hr-salary-val' }, t('team.salary_week', { salary: draft }));
    const mood = h('span.hint', { id: 'hr-pay-mood' }, payLabel(draft));
    const apply = h('button.big-btn.mint.small', { id: 'hr-salary-apply', disabled: true, onclick: () => {
      const res = this.game.dispatch({ type: 'set_salary', empirianId: e.id, salary: draft });
      if (!res.ok) return this.toast(t(`error.${res.error}`), 'alert');
      this.showEmpirian(e.id);
    } }, t('hr.apply'));
    const range = h('input', { type: 'range', id: 'hr-salary', min: r.min, max: r.max, step: 10, value: e.salary, 'aria-label': t('hr.salary'), oninput: (ev: Event) => {
      draft = Number((ev.target as HTMLInputElement).value);
      val.textContent = t('team.salary_week', { salary: draft });
      mood.textContent = payLabel(draft);
      (apply as HTMLButtonElement).disabled = draft === e.salary;
    } });
    const recentBonus = e.hr?.bonusDay !== undefined && s.day - e.hr.bonusDay < K.bonusEveryDays;
    const nt = nextTitle(s, e);
    const log = [...(e.log ?? [])].reverse();
    return h('div.section.emp-hr', { id: 'emp-hr' },
      h('div.label', null, t('hr.title'), e.hr?.title ? h('span.chip.small.good', { id: 'hr-title', style: { marginLeft: '6px' } }, t(`hr.title.${e.hr.title}`)) : null),
      this.unhappyRow(e),
      this.requestRow(e, () => this.showEmpirian(e.id)),
      this.more('emp-hr-more', t('emp.more_hr'),
      h('div.row.between', null, h('span', null, t('hr.salary'), ': ', val), mood),
      range,
      h('div.row.between', null, h('span.hint', null, t('hr.fair', { fair: r.fair })), apply),
      h('div.label.sub', null, t('hr.bonus')),
      h('div.row', { id: 'hr-bonus' }, ...K.bonusWeeks.map((w) => h('button.big-btn.ghost.small', { dataset: { bonus: String(w) }, disabled: recentBonus || s.company.money < bonusCost(e, w), title: recentBonus ? t('error.bonus_recent') : '', onclick: () => {
        const res = this.game.dispatch({ type: 'give_bonus', empirianId: e.id, weeks: w });
        if (!res.ok) return this.toast(t(`error.${res.error}`), 'alert');
        this.toast(t('toast.bonus', { name: e.name, amount: bonusCost(e, w) }), 'coin');
        this.showEmpirian(e.id);
      } }, t('hr.bonus_btn', { amount: bonusCost(e, w) })))),
      h('div.row.between', { id: 'hr-promo' },
        h('span.hint', null, nt ? t(`hr.promo_ready.${nt}`, { raise: Math.round((K.promoRaise[nt] ?? 0) * 100) }) : t('hr.promo_not_yet')),
        nt ? h('button.big-btn.mint.small', { id: 'hr-promote', onclick: () => {
          const res = this.game.dispatch({ type: 'promote', empirianId: e.id });
          if (!res.ok) return this.toast(t(`error.${res.error}`), 'alert');
          this.showEmpirian(e.id);
        } }, t(`hr.promote.${nt}`)) : null),
      h('div.label.sub', null, t('hr.history')),
      log.length ? h('ul.hr-log', { id: 'hr-log' }, ...log.slice(0, 8).map((l) => h('li', null, h('span.d', null, t('common.day', { day: l.day })), ' ', t(l.key, l.params)))) : h('div.hint', null, t('hr.no_history'))),
    );
  }

  /** M7: the team's gaps, open requests and the next meeting, at the top of the team panel. */
  private teamHrSection(): HTMLElement | null {
    const s = this.state;
    if (!employees(s).length) return null;
    const lead = sideLead(s);
    const gaps = teamGaps(s, freeWorkstations(s).length, lead ? lead.name : null);
    const asks = openRequests(s);
    const meeting = (k: MeetingKind) => {
      const err = meetingBlock(s, k);
      return h('button.big-btn.ghost.small.meeting', { dataset: { meeting: k }, disabled: !!err, title: err ? t(`error.${err}`) : t(`hr.meeting.${k}.desc`, { cost: SIM_CONFIG.hr.lunchCost * s.empirians.length }), onclick: () => {
        const r = this.game.dispatch({ type: 'team_meeting', kind: k });
        if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
        this.showTeam();
      } }, t(`hr.meeting.${k}`));
    };
    const last = s.company.meetingDay;
    // UX (D-173): how the team is and what asks for an answer, in sight; the meetings, folded with the rest.
    return h('div.section.team-hr', { id: 'team-hr' },
      h('div.row.gaps-line', null, h('div.label', null, t('hr.gaps')),
      gaps.length ? h('div.row', { id: 'team-gaps' }, ...gaps.map((g) => h(`span.chip.small${g === 'unhappy' || g === 'requests' ? '.bad' : ''}`, { dataset: { gap: g }, title: t(`hr.gap.${g}.desc`) }, t(`hr.gap.${g}`)))) : h('p.hint', { id: 'team-gaps' }, t('hr.no_gaps'))),
      asks.length ? h('div.hr-requests', { id: 'team-requests' }, h('div.label.sub', null, t('hr.requests')), ...asks.map((e) => this.requestRow(e, () => this.showTeam()))) : null,
      this.more('team-more', t('team.more', { what: [t('team.more.hr'), s.empirians.length >= 2 ? t('team.more.roles') : ''].filter(Boolean).join(', ') }),
        h('div.label.sub', null, t('hr.meetings')),
        h('div.row', { id: 'team-meetings' }, meeting('lunch'), meeting('one_on_one'), meeting('retro')),
        h('p.hint', null, last !== undefined && s.day - last < SIM_CONFIG.hr.meetingEveryDays ? t('hr.meeting_next', { day: last + SIM_CONFIG.hr.meetingEveryDays }) : t('hr.meeting_hint')),
        s.empirians.length >= 2 ? this.rolesSection() : null),
    );
  }

  /** Who does what (AW.E.2): a role per person, or let the project decide. */
  private rolesSection(): HTMLElement {
    const s = this.state;
    const roles: Role[] = ['auto', 'design', 'code', 'test'];
    const p = s.activeProjectId ? getProject(s, s.activeProjectId) : null;
    const total = p ? p.workDone.tech + p.workDone.design : 0;
    const allAuto = s.empirians.every((e) => (e.role ?? 'auto') === 'auto');
    // Re-render just this section in place (no modal flash, the game stays paused).
    const refresh = () => el.replaceWith(this.rolesSection());
    const el: HTMLElement = h('div.section.roles', null,
      h('div.row.between', null, h('div.label', null, t('roles.title')),
        h('button.big-btn.ghost.small', { id: 'roles-auto', disabled: allAuto, onclick: () => {
          for (const e of s.empirians) this.game.dispatch({ type: 'set_role', empirianId: e.id, role: 'auto' });
          refresh();
        } }, t('roles.all_auto'))),
      h('p.hint', null, t('roles.hint')),
      ...s.empirians.map((e) => h('div.role-row', { dataset: { roleOf: e.id } },
        h('span.t', null, e.name),
        h('div.seg', null, ...roles.map((r) => h('button', { class: (e.role ?? 'auto') === r ? 'on' : '', dataset: { role: r }, title: t(`role.${r}.desc`), onclick: () => {
          const res = this.game.dispatch({ type: 'set_role', empirianId: e.id, role: r });
          if (!res.ok) return this.toast(t(`error.${res.error}`), 'alert');
          refresh();
        } }, t(`role.${r}`)))))),
      p && total >= SIM_CONFIG.roles.mixMinWork && p.phase !== 'polish' && p.phase !== 'released' ? h('p.hint', { id: 'roles-mix' }, t(mixPenalty(p) > 0 ? 'roles.mix_off' : 'roles.mix_ok', { code: Math.round((p.workDone.tech / total) * 100), want: Math.round(p.focus * 100) })) : null,
    );
    return el;
  }

  // ---------------------------------------------------------------- team (GT.1)
  /** D-227: the team window, scrolled to the two teams. */
  showTeamsSection(): void {
    this.showTeam();
    const fold = document.getElementById('team-teams-more') as HTMLDetailsElement | null;
    if (fold) fold.open = true;
    const show = () => document.getElementById('team-teams')?.scrollIntoView({ block: 'center' });
    show();
    requestAnimationFrame(show);
  }

  showTeam(): void {
    const s = this.state;
    this.tutorial.mark('hiring');
    const free = freeWorkstations(s).length;
    const staff = employees(s);
    const full = staff.length >= maxEmployees(s);
    const skillMini = (sk: Record<SkillId, number>) => h('div.mini-skills', null,
      ...(['tech', 'design', 'creativity', 'management'] as SkillId[]).map((k) => h('span.mini', { title: t(`skill.${k}`) }, icon(({ tech: 'code', design: 'design', creativity: 'idea', management: 'calendar' } as Record<SkillId, IconName>)[k], 14), String(Math.floor(sk[k])))));
    const payroll = staff.reduce((a, e) => a + (e.salary ?? 0), 0);
    const card = h('div.card.wide.team', null, this.closeBtn(), this.hubHead('studio', 'team'),
      h('h2', null, t('team.title')),
      h('p.sub', null, staff.length ? t('team.sub_payroll', { count: staff.length + 1, payroll }) : t('team.sub_solo')),
      h('div.team-row', null, ...s.empirians.map((e) => h('button.member', { dataset: { member: e.id }, onclick: () => this.showEmpirian(e.id) },
        this.portraitOf(e.appearance, e.morale >= 60 ? 'happy' : 'neutral'),
        h('div.t', null, e.name),
        h('div.d', null, e.id === s.founderId ? t('team.founder') : e.hr?.title ? t(`hr.title.${e.hr.title}`) : t(`trait.${e.trait}`)),
        isUnhappy(s, e) ? h('span.badge.warn', { title: t('hr.gap.unhappy') }, '!') : e.hr?.ask?.kind === 'promotion' ? h('span.badge', { title: t('hr.requests') }, '?') : null,
      ))),
      // B7 (D-210): the candidates first, so hiring stays two taps away when the window turns pages.
      h('div.section', null, h('div.label', null, t('team.candidates')),
        full ? h('p.hint.warn', { id: 'team-full' }, this.teamFullText(s)) :
        !s.hiring.candidates.length ? h('p.hint', null, t('team.no_candidates', { day: s.hiring.nextRefreshDay })) :
        ((cards) => h('div.offers', null, ...cards.slice(0, 2), cards.length > 2 ? this.more('team-cands', t('team.more_candidates', { n: cards.length - 2 }), ...cards.slice(2)) : null))(s.hiring.candidates.map((c) => {
          const reason = free === 0 ? 'no_free_desk' : s.company.money < c.salary ? 'not_enough_money' : null;
          // UX (D-173): who they are, what they cost and the button; the comparison with the team, folded.
          return h('div.offer.candidate', { dataset: { candidate: c.id } },
            h('div.row.cand-head', null, this.portraitOf(c.appearance, 'happy'),
              h('div', { style: { flex: '1', minWidth: '0' } }, h('div.t', null, c.name), skillMini(c.baseSkills),
                // B8 (D-211): a hand-made character may bring a line of introduction (custom.<id>.intro in es/en).
                c.customId && `custom.${c.customId}.intro` in CATALOGS.es ? h('div.d.custom-intro', null, t(`custom.${c.customId}.intro`)) : null),
              h('button.big-btn.mint.small', { dataset: { hire: c.id }, disabled: !!reason, title: reason ? t(`error.${reason}`) : '', onclick: () => {
                const r = this.game.dispatch({ type: 'hire', candidateId: c.id });
                if (!r.ok) return this.toast(r.error === 'team_full' ? this.teamFullText(this.game.state) : t(`error.${r.error}`), 'alert');
                this.closeModal(true);
              } }, t('team.hire'))),
            h('div.row', null,
              h('span.chip.trait', { title: t(`trait.${c.trait}.desc`) }, t(`trait.${c.trait}`)),
              h('span.chip', null, icon('coin', 16), t('team.salary_week', { salary: c.salary })),
              ...candidateFills(s, c, teamGaps(s, free, sideLead(s)?.name ?? null)).map((g) => h('span.chip.small.good', { dataset: { fills: g } }, t('hr.fills', { gap: t(`hr.gap.${g}`) }))),
            ),
            h('details.more.mini', null, h('summary', null, h('span', null, t('team.compare'))),
              h('div.hint', null, t(`trait.${c.trait}.desc`)),
              // M7: compared with the team, and what it does to the weekly payroll.
              ((hi) => h('div.hint.compare', { dataset: { compare: c.id } },
                t('hr.payroll_after', { now: hi.payrollNow, after: hi.payrollAfter }), ' · ',
                ...(['tech', 'design'] as SkillId[]).map((k) => h(`span.${hi.skills[k] >= 0 ? 'up' : 'down'}`, null, `${t(`skill.${k}`)} ${hi.skills[k] >= 0 ? '+' : ''}${fmtNum1(hi.skills[k])} `))))(hireImpact(s, c)),
              h('div.hint', null, t('team.expires', { day: c.expiresDay }))),
          );
        }))),
      this.teamsSection(), // D-227: the two teams in sight, not folded under «More»
      this.teamHrSection(),
      // UX: why hiring is blocked and the ways out, in one row (buy a desk, and/or move to a bigger studio).
      ((needDesk, canMove) => needDesk || canMove ? h('div.row.between.desk-hint', null,
        h('span.hint', null, needDesk ? t('team.need_desk') : t('team.expand_hint')),
        h('div.row.desk-hint-btns', null,
          needDesk ? h('button.big-btn.ghost.small', { id: 'team-buy-desk', onclick: () => { this.closeModal(); this.decor.open('desk'); } }, icon('decor', 16), ` ${t('team.go_decor')}`) : null,
          canMove ? h('button.big-btn.ghost.small', { id: 'team-expand', title: t('team.expand_hint'), onclick: () => this.showExpand() }, t('expand.button')) : null)) : null)(
        !full && free === 0, !!NEXT_SIZE[s.office.size ?? 'room'] && unlocked(s, 'expansion') && (full || free === 0)),
    );
    this.openModal('team', card, { cls: 'desk-side' });
  }

  /** D-222: a full office says how many fit, and which building (and how many people) comes next. */
  private teamFullText(s: GameState): string {
    const size = (s.office.size ?? 'room') as keyof typeof OFFICE_SIZES;
    const next = NEXT_SIZE[size];
    const n = maxEmployees(s) + 1; // the founder counts
    return next ? t('team.full_next', { n, office: t(`office.${next}`), m: OFFICE_SIZES[next].maxEmployees + 1 }) : t('team.full_max', { n });
  }

  // ---------------------------------------------------------------- work
  /**
   * B4 (D-207, point 17): the computer shows everything the studio can do now — new game, sequel, patch, DLC,
   * port, client work, made to order, technology, re-releases — with the recommended one first and why.
   * Only what is possible appears (no wall of padlocks).
   */
  showWorkChooser(): void {
    const s = this.state;
    // Before clients know the studio (D-062), and with nothing released, there's only one kind of work: your own game.
    const released = s.projects.filter((p) => p.result);
    if (!unlocked(s, 'contracts') && !released.length) return this.showNewProject();
    const care = careOptions(s);
    const seq = s.projects.filter((q) => !sequelBlock(s, q));
    type Entry = { id: string; ic: IconName; label: string; desc: string; score: number; why?: string; open: () => void };
    const entries: Entry[] = [
      { id: 'game', ic: 'rocket', label: t('work.game'), desc: t('work.game_desc'), score: 50, open: () => this.showNewProject() },
    ];
    if (seq.length) {
      const best = seq.sort((x, y) => y.result!.averageScore - x.result!.averageScore)[0]!;
      entries.push({ id: 'sequel', ic: 'box', label: t('work.sequel'), desc: t('work.sequel_desc', { game: best.name }), score: best.result!.averageScore >= 8 ? 55 : 40, why: best.result!.averageScore >= 8 ? t('work.why.sequel', { game: best.name }) : undefined, open: () => this.showNewProject({ sequel: true }) });
    }
    if (care.patch.length) {
      const worst = care.patch.reduce((x, y) => (y.p.bugs.hidden + y.p.bugs.known > x.p.bugs.hidden + x.p.bugs.known ? y : x));
      const bugs = worst.p.bugs.hidden + worst.p.bugs.known;
      entries.push({ id: 'patch', ic: 'bug', label: t('work.patch'), desc: t('work.patch_desc'), score: bugs >= 6 && !worst.p.result!.salesEnded ? 70 : 30, why: bugs >= 6 ? t('work.why.patch', { game: worst.p.name, n: bugs }) : undefined, open: () => this.showCare('patch') });
    }
    if (care.update.length) {
      const top = care.update.reduce((x, y) => (y.gain > x.gain ? y : x));
      const ripe = top.p.result!.weeklySales.length >= SIM_CONFIG.market.salesWeeks;
      entries.push({ id: 'update', ic: 'idea', label: t('work.update'), desc: t('work.update_desc'), score: ripe ? 60 : 35, why: ripe ? t('work.why.update', { game: top.p.name }) : undefined, open: () => this.showCare('update') });
    }
    if (care.port.length) entries.push({ id: 'port', ic: 'rocket', label: t('work.port'), desc: t('work.port_desc'), score: 38, open: () => this.showCare('port') });
    if (care.reissue.length) entries.push({ id: 'reissue', ic: 'heart', label: t('work.reissue'), desc: t('work.reissue_desc'), score: 34, open: () => this.showCare('reissue') });
    if (unlocked(s, 'contracts')) {
      const short = s.company.money < 5000;
      entries.push({ id: 'contracts', ic: 'coin', label: t('work.contracts') + (s.contracts.offers.length ? ` (${s.contracts.offers.length})` : ''), desc: t('work.contracts_desc'), score: short ? 65 : 30, why: short ? t('work.why.contracts') : undefined, open: () => this.showContracts() });
    }
    // 0.38.0 (D-112): games made to order, once publishers know the studio.
    if (commissionsOpen(s) || distributionOpen(s)) entries.push({ id: 'commissions', ic: 'briefcase', label: t('work.commissions') + ((n) => (n ? ` (${n})` : ''))((commissionsOpen(s) ? bizOf(s).offers.length + bizOf(s).rights.length : 0) + (s.company.distribution?.offers.length ?? 0)), desc: t('work.commissions_desc'), score: 28, open: () => this.showCommissions() });
    if (unlocked(s, 'research') && !s.research) {
      // B5 (D-208): the newest tool the studio could build, with what it makes possible («with this you will be able to…»).
      const fresh = newTools(s).filter((id) => s.progress?.techs?.includes(id) && !researchBlock(s, id));
      const tech = fresh.length ? getTech(fresh[fresh.length - 1]!) : null;
      const can = tech ? t('tech.can', { tech: tech.id, can: t(tech.unlocks ? `tech.unlock.${tech.unlocks}` : `tech.${tech.id}.desc`) }) : '';
      entries.push({ id: 'research', ic: 'flask', label: t('work.research'), desc: tech ? can : t('work.research_desc'), score: tech ? 45 : 32, why: tech ? can : undefined, open: () => this.showResearch() });
    }
    entries.sort((x, y) => y.score - x.score);
    const top = entries[0]!;
    const list = h('div.tiles.work-tiles', { id: 'work-list' }, ...entries.map((e, i) => h(`button.tile${i === 0 ? '.recommended' : ''}`, { id: `choose-${e.id === 'game' ? 'game' : e.id}`, dataset: { work: e.id }, onclick: () => e.open() },
      h('div.t', null, icon(e.ic, 20), ' ', e.label, i === 0 ? h('span.chip.good.rec', null, t('work.recommended')) : null),
      h('div.d', null, i === 0 && e.why ? e.why : e.desc))));
    const card = h('div.card.narrow.work-card', null, this.closeBtn(),
      h('h2', null, t('work.title')),
      h('p.sub', null, t('work.sub_all')),
      list,
    );
    void top;
    this.openModal('work', card);
  }

  /**
   * B4 (D-207, points 18–20): looking after a game, in one clear window: what to do (patch, DLC, port, or a
   * re-release of a classic, kept apart), which game, what it brings (money, fame), what it costs and how long.
   * Patches, DLC and ports are only for games of the last year.
   */
  showCare(kind: CareTab = 'update', projectId?: string, platformId?: string): void {
    const s = this.state;
    const opts = careOptions(s);
    // From a game's own «port to X» button: that platform, even if it isn't among the two best.
    const pp = platformId && projectId ? getProject(s, projectId) : undefined;
    if (kind === 'port' && pp && !opts.port.some((o) => o.p.id === pp.id && o.platformId === platformId)) opts.port.unshift(careOption(s, 'port', pp, platformId));
    const tabs = (['patch', 'update', 'port', 'reissue'] as CareTab[]).filter((k) => k === kind || opts[k].length || (k !== 'port' || platformsOpen(s)));
    const busyNow = busyFor(s);
    const items = opts[kind].filter((o) => (!projectId || o.p.id === projectId) && (!platformId || o.platformId === platformId));
    const famous = (f: string | null) => (f ? t(`care.fame.${f}`) : '');
    const list = h('div.care-list', { id: 'care-list' }, ...(items.length ? items.map((o) => {
      const r = o.p.result!;
      return h('div.care-item', { dataset: { care: o.kind, project: o.p.id, platform: o.platformId ?? '' } },
        h('div.row.care-head', null, this.cover(o.p, 36), h('div', null, h('div.name', null, projectName(o.p)), h('div.hint', null, t('care.line', { score: fmtNum1(r.averageScore), age: Math.max(0, Math.round((s.day - r.releasedDay) / 7)) })))),
        h('div.row.care-facts', null,
          h('span.chip.good', { dataset: { gain: String(o.gain) } }, icon('coin', 16), o.gain > 0 ? t('care.gain', { n: o.gain }) : t(r.salesEnded ? 'care.gain_none' : 'care.gain_small')),
          o.fame ? h('span.chip.good', null, icon('heart', 16), famous(o.fame)) : null,
          h('span.chip', null, t('care.cost', { n: o.cost })),
          h('span.chip', null, icon('clock', 16), t('care.days', { n: o.days })),
          o.what ? h('span.chip', null, o.what) : null),
        h('button.big-btn.mint.small', { dataset: { careGo: `${o.kind}:${o.p.id}:${o.platformId ?? ''}` }, disabled: !!busyNow || s.company.money < o.cost, onclick: () => {
          const res = this.game.dispatch({ type: 'start_support', projectId: o.p.id, kind: o.kind, platformId: o.platformId });
          if (!res.ok) return this.toast(t(`error.${res.error}`), 'alert');
          this.services.save();
          this.closeModal(true);
          this.toast(o.kind === 'port' ? t('support.started.port', { project: projectName(o.p), platform: o.platformId ?? '' }) : t(`support.started.${o.kind}`, { project: projectName(o.p) }), o.kind === 'patch' ? 'bug' : 'idea');
        } }, t(`care.go.${o.kind}`)));
    }) : [h('p.hint', { id: 'care-none' }, t(`care.none.${kind}`))]));
    const card = h('div.card.care-card', { id: 'care-card' }, this.closeBtn(),
      h('h2', null, t('care.title')),
      h('div.seg.care-tabs', { role: 'tablist' }, ...tabs.map((k) => h(`button${k === kind ? '.on' : ''}`, { role: 'tab', dataset: { careTab: k }, 'aria-selected': String(k === kind), onclick: () => this.showCare(k) }, t(`care.tab.${k}`)))),
      h('p.hint', null, t(`care.about.${kind}`)),
      busyNow ? h('p.hint.warn', null, t('care.busy')) : null,
      list,
      h('div.actions', null, h('button.big-btn.ghost', { id: 'care-back', onclick: () => (projectId ? this.showProducts() : this.showWorkChooser()) }, '‹ ', t('np.back'))),
    );
    this.openModal('care', card);
  }

  /**
   * B4 (D-207, point 21): the summary of a game that stopped selling — sales week by week, what it brought and
   * what it cost. Opened from a quiet notice (never by itself) and again from the catalogue at any time.
   */
  showSalesSummary(projectId: string): void {
    const s = this.state;
    const p = getProject(s, projectId);
    if (!p?.result) return;
    const r = p.result;
    const e = gameEconomics(s, p);
    const weeks = [...r.weeklySales, ...(r.tailUnits ? [r.tailUnits] : [])];
    const maxW = Math.max(1, ...weeks);
    const sup = supportOf(p);
    const card = h('div.card.sales-summary', { id: 'sales-summary' }, this.closeBtn(),
      h('div.res-head', null, this.cover(p, 56), h('div', null, h('h2', null, t('sum.title', { project: projectName(p) })), h('p.sub', null, t('sum.sub', { score: fmtNum1(r.averageScore), weeks: Math.max(1, Math.round(((r.endedDay ?? s.day) - r.releasedDay) / 7)) })))),
      h('div.sales.sum-chart', { id: 'sum-chart', role: 'img', 'aria-label': t('sum.chart', { units: r.totalUnits }) },
        ...weeks.map((u, i) => h(`i${i === r.weeklySales.length ? '.tail' : ''}`, { style: { height: `${(u / maxW) * 100}%` }, title: i === r.weeklySales.length ? t('sum.tail', { n: u }) : t('sum.week', { n: i + 1, units: u }) }))),
      h('p.hint', null, t('sum.chart', { units: r.totalUnits }), r.tailUnits ? ` ${t('sum.tail', { n: r.tailUnits })}` : ''),
      h('div.sum-pnl', { id: 'sum-pnl' },
        h('div.row.between', null, h('span', null, t('sum.income')), h('b.good', null, fmtMoney(e.income))),
        h('div.row.between', null, h('span', null, t('sum.production')), h('b', null, `− ${fmtMoney(e.production)}`)),
        h('div.row.between', null, h('span', null, t('sum.team')), h('b', null, `− ${fmtMoney(e.team)}`)),
        h(`div.row.between.total.${e.profit >= 0 ? 'good' : 'bad'}`, { dataset: { profit: String(e.profit) } }, h('span', null, t(e.profit >= 0 ? 'sum.profit' : 'sum.loss')), h('b', null, fmtMoney(e.profit)))),
      sup.patches || sup.updates || (p.platforms ?? []).length > 1 ? h('p.hint', null, t('sum.care', { patches: sup.patches, updates: sup.updates, platforms: Math.max(1, (p.platforms ?? []).length) })) : null,
      h('div.actions', null, h('button.big-btn.mint', { onclick: () => this.closeModal() }, t('sum.ok'))),
    );
    this.openModal('sales-summary', card);
  }

  /**
   * 0.38.0 (D-112): games made to order and rights coming back. Every term is
   * said before accepting, next to what a game of the studio's own would make.
   */
  showCommissions(): void {
    const s = this.state;
    const b = bizOf(s);
    const own = expectedRevenue;
    const busy = !!getActiveProject(s) && !canStartSide(s);
    const offer = (o: CommissionOffer) => {
      const fee = o.upfront + o.onDelivery;
      const orig = o.sequelOf ? s.projects.find((p) => p.id === o.sequelOf) : undefined;
      const name = orig ? sequelName(s, orig) : t('commission.title_fmt', { game: o.title }); // AJ3 (D-216): «Name II»
      return h('div.offer.commission', { dataset: { commission: o.id } },
        h('div.t', null, t(orig ? 'commission.offer_sequel' : 'commission.offer', { client: o.clientId, game: name })),
        h('div.row', null,
          h('span.chip', null, t('commission.kind', { topic: o.topicId, size: o.size })),
          h('span.chip', null, icon('calendar', 16), t('commission.days', { days: o.days })),
          h('span.chip', null, icon('star', 16), t('commission.bar', { score: o.minScore })),
        ),
        h('div.row', null,
          h('span.chip.good', null, icon('coin', 16), t('commission.fee', { fee, upfront: o.upfront })),
          h('span.chip.good', null, t('commission.bonus', { bonus: o.bonus })),
          h('span.chip', null, t('commission.budget', { budget: o.budget })),
        ),
        h('p.hint', null, t('commission.terms', { late: Math.round(SIM_CONFIG.commissions.latePerDay * 100), compare: Math.round(own(s, o.size) / 500) * 500 })),
        h('div.row.between', null,
          h('span.hint', null, t('contracts.expires', { day: o.expires })),
          h('div.row', null,
            h('button.big-btn.small', { dataset: { decline: o.id }, onclick: () => { this.game.dispatch({ type: 'commission_decline', offerId: o.id }); this.showCommissions(); } }, t('commission.decline')),
            h(`button.big-btn.mint.small${busy ? '.disabled' : ''}`, { dataset: { acceptCommission: o.id }, onclick: () => {
              const r = this.game.dispatch({ type: 'commission_accept', offerId: o.id, name, secondTeam: !!getActiveProject(s) });
              if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
              this.closeModal();
              this.setSpeed(this.resumeSpeed || 1);
              this.toast(t('toast.commission_accepted', { client: o.clientId }), 'rocket');
            } }, t('commission.accept')),
          ),
        ),
      );
    };
    const rights = (r: RightsOffer) => {
      const p = s.projects.find((q) => q.id === r.projectId);
      if (!p) return null;
      return h('div.offer.rights', { dataset: { rights: r.id } },
        h('div.t', null, icon('key', 18), t('rights.offer', { client: r.clientId, game: p.name })),
        h('p.hint', null, t('rights.explain', { take: Math.round(p.result?.publisherTake ?? 0), score: p.result?.averageScore ?? 0 })),
        h('div.row.between', null,
          h('span.chip.good', null, icon('coin', 16), t('rights.price', { price: r.price })),
          h('div.row', null,
            h('button.big-btn.small', { onclick: () => { this.game.dispatch({ type: 'commission_decline', offerId: r.id }); this.showCommissions(); } }, t('commission.decline')),
            h('button.big-btn.mint.small', { dataset: { buyRights: r.id }, onclick: () => {
              const res = this.game.dispatch({ type: 'rights_buy', rightsId: r.id });
              if (!res.ok) return this.toast(t(`error.${res.error}`), 'alert');
              this.sfx('celebrate');
              this.toast(t('toast.rights_bought', { game: p.name }), 'key');
              this.showCommissions();
            } }, t('rights.buy')),
          ),
        ),
      );
    };
    // 0.38.0 (D-113): taking a game abroad — with a distributor or alone; both take the team's time first.
    const jobBusy = !!busyFor(s);
    const dist = (o: DistributionOffer) => {
      const p = s.projects.find((q) => q.id === o.projectId);
      if (!p) return null;
      const P = SIM_CONFIG.distribution.partners[o.partnerId]!;
      const loved = SIM_CONFIG.distribution.territories[o.territory]!.loves.includes(p.topicId);
      const days = (mode: 'partner' | 'self') => estimateDays(s, localizeWork(p, mode), 0.5);
      const choose = (mode: 'partner' | 'self') => () => {
        const r = this.game.dispatch({ type: 'distribute', offerId: o.id, mode });
        if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
        this.closeModal();
        this.setSpeed(this.resumeSpeed || 1);
        this.toast(t('toast.dist_started', { territory: o.territory, game: p.name }), 'rocket');
      };
      return h('div.offer.distribution', { dataset: { dist: o.id } },
        h('div.t', null, t('dist.offer', { partner: o.partnerId, game: p.name, territory: o.territory })),
        h('p.hint', null, t(loved ? 'dist.loved' : 'dist.unknown', { territory: o.territory, topic: p.topicId, estimate: Math.round(o.estimate / 500) * 500 })),
        h('div.dist-choices', null,
          h('div.dist-choice', { dataset: { mode: 'partner' } },
            h('div.t', null, t('dist.partner', { partner: o.partnerId })),
            h('div.row', null,
              h('span.chip.good', null, icon('coin', 16), t('dist.advance', { advance: o.advance })),
              h('span.chip', null, t('dist.share', { share: Math.round(o.share * 100) })),
              h('span.chip', null, icon('calendar', 16), t('dist.weeks', { weeks: P.weeks }))),
            h('p.hint', null, t('dist.partner_terms', { expect: territoryExpectation({ advance: o.advance, share: o.share } as never), days: days('partner') })),
            h(`button.big-btn.mint.small${jobBusy ? '.disabled' : ''}`, { dataset: { distPartner: o.id }, onclick: choose('partner') }, t('dist.go_partner', { partner: o.partnerId }))),
          h('div.dist-choice', { dataset: { mode: 'self' } },
            h('div.t', null, t('dist.self')),
            h('div.row', null,
              h('span.chip.bad', null, icon('coin', 16), t('dist.cost', { cost: o.selfCost })),
              h('span.chip', null, t('dist.all_yours'))),
            h('p.hint', null, t('dist.self_terms', { reach: Math.round(SIM_CONFIG.distribution.selfReach * 100), days: days('self') })),
            h(`button.big-btn.small${jobBusy ? '.disabled' : ''}`, { dataset: { distSelf: o.id }, onclick: choose('self') }, t('dist.go_self')))),
        h('div.row.between', null,
          h('span.hint', null, t('contracts.expires', { day: o.expires })),
          h('button.big-btn.small', { onclick: () => { this.game.dispatch({ type: 'distribution_decline', offerId: o.id }); this.showCommissions(); } }, t('commission.decline'))),
      );
    };
    const distOffers = s.company.distribution?.offers ?? [];
    const mine = s.projects.filter((p) => p.commission).slice(-6).reverse();
    const card = h('div.card', null, this.closeBtn(),
      h('h2', null, t('commission.window')),
      h('p.sub', null, t('commission.sub')),
      busy || jobBusy ? h('p.hint.warn', null, t('commission.busy')) : null,
      distOffers.length ? h('div.offers', { id: 'dist-offers' }, h('h3', null, t('dist.title')), ...distOffers.map(dist)) : null,
      b.rights.length ? h('div.offers', { id: 'rights-offers' }, ...b.rights.map(rights)) : null,
      commissionsOpen(s) ? (b.offers.length ? h('div.offers', { id: 'commission-offers' }, h('h3', null, t('commission.title')), h('p.hint', { id: 'commission-explain' }, t('commission.explain')), ...b.offers.map(offer)) : h('p.hint', null, t('commission.none'))) : null,
      mine.length ? h('div.commission-history', null, h('h3', null, t('commission.history')),
        ...mine.map((p) => h('div.hint', { dataset: { made: p.id } }, t(p.result ? (p.commission!.rightsBack ? 'commission.row_rights' : 'commission.row_done') : 'commission.row_now', { game: p.name, client: p.commission!.clientId, pay: (p.commission!.paid ?? 0) + p.commission!.upfront, score: p.result?.averageScore ?? 0, day: p.commission!.dueDay })))) : null,
    );
    this.openModal('commissions', card, { cls: 'desk-side' });
  }

  showContracts(): void {
    const s = this.state;
    const offers = s.contracts.offers;
    const card = h('div.card', null, this.closeBtn(),
      h('h2', null, t('contracts.title')),
      h('p.sub', null, t('contracts.sub')),
      offers.length
        ? h('div.offers', null, ...offers.map((o) => {
            const est = estimateDays(s, o.work, o.focus);
            const risky = est > o.days * 0.9;
            return h('div.offer', { dataset: { offer: o.id } },
              h('div.t', null, t('contracts.offer', { client: o.clientId, kind: o.kind })),
              // D.4: the client's history with the studio, in words.
              ((r) => r.jobs > 0 ? h(`span.chip.small.${r.trust >= 0 ? 'good' : 'warn'}`, { dataset: { clientRel: o.clientId } }, icon(r.trust >= 0 ? 'heart' : 'sweat', 14), t(r.jobs >= SIM_CONFIG.ambition.loyalJobs && r.trust > 0 ? 'client.loyal' : r.trust >= 0 ? 'client.known' : 'client.wary')) : null)(clientOf(s, o.clientId)),
              h('div.row', null,
                h('span.chip.good', null, icon('coin', 16), t('contracts.pay', { pay: o.payment })),
                h('span.chip', null, icon('calendar', 16), t('contracts.days', { days: o.days })),
                h(`span.chip${risky ? '.bad' : ''}`, null, icon('clock', 16), t('contracts.estimate', { days: est })),
                risky ? h('span.chip.warn', null, t('contracts.risky')) : null,
              ),
              h('div.row.between', null,
                h('span.hint', null, t('contracts.expires', { day: o.expiresDay })),
                h('button.big-btn.mint.small', { dataset: { accept: o.id }, onclick: () => {
                  const r = this.game.dispatch({ type: 'accept_contract', offerId: o.id });
                  if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
                  this.closeModal();
                  this.setSpeed(this.resumeSpeed || 1);
                  this.toast(t('toast.contract_accepted'), 'rocket');
                } }, t('contracts.accept')),
              ),
            );
          }))
        : h('p.hint', null, t('contracts.none')),
    );
    this.openModal('contracts', card, { cls: 'desk-side' });
  }

  // ------------------------------------------------------------ GT.6 products
  /** The studio's games after launch: how each one is doing, and looking after them. */
  /** Catalogue view choices (kept while the session lasts). */
  private catalog: { query: string; filter: 'all' | 'selling' | 'care' | 'classics'; sort: 'recent' | 'score' | 'revenue'; sagas: boolean } = { query: '', filter: 'all', sort: 'recent', sagas: false };

  showProducts(): void {
    const s = this.state;
    const rel = s.projects.filter((p) => p.result).sort((a, b) => b.result!.releasedDay - a.result!.releasedDay);
    const job = s.support;
    const row = (p: Project) => {
      const r = p.result!;
      const st = productStatus(p);
      const sup = supportOf(p);
      const bugs = p.bugs.hidden + p.bugs.known;
      const patchErr = patchBlock(s, p);
      const updErr = updateBlock(s, p);
      const working = job?.projectId === p.id;
      const btn = (kind: 'patch' | 'update' | 'remaster' | 'definitive' | 'collection', err: string | null) => {
        const reason = err && err !== 'busy' ? t(`support.block.${err}`) : null;
        if (reason && (err === 'no_bugs' || err === 'updated_enough' || err === 'no_audience' || err === 'too_old' || err === 'rights_client')) return h('span.hint', { dataset: { block: `${kind}:${err}` } }, reason);
        return h(`button.big-btn.small.${kind === 'patch' ? 'ghost' : kind === 'update' ? 'mint' : 'coral'}`, {
          dataset: { support: kind, project: p.id }, disabled: !!err,
          title: err ? t(`support.block.${err}`) : t(`support.${kind}.hint`),
          // B4 (D-207): first what it brings, costs and takes (the care window, on this game), then «start».
          onclick: () => this.showCare(kind === 'patch' ? 'patch' : kind === 'update' ? 'update' : 'reissue', p.id),
        }, t(`support.${kind}.button`, { days: supportDays(s, p, kind), cost: editionCost(kind) }));
      };
      // 0.28.0 (D-087): special editions — only shown when they make sense for this game (never as permanent disabled buttons).
      const editions = (['remaster', 'definitive', 'collection'] as const).map((k) => [k, editionBlock(s, p, k)] as const).filter(([, e]) => !e || e === 'busy' || e === 'not_enough_money').map(([k, e]) => btn(k, e));
      // 0.34.0 (D-099): ports — only to platforms with players for it (never a wall of disabled buttons).
      const ports = platformsOpen(s) ? availablePlatforms(s)
        .map((d) => ({ d, err: portBlock(s, p, d.id) ?? (s.support || (s.activeProjectId && !canStartSide(s)) || s.contracts.active || s.research ? 'busy' : null), share: portShareFor(s, p, d) }))
        .filter((x) => (!x.err || x.err === 'busy' || x.err === 'not_enough_money') && x.share >= 0.08)
        .sort((a, b) => b.share - a.share).slice(0, 2)
        .map(({ d, err }) => h('button.big-btn.small.ghost', { dataset: { port: d.id, project: p.id }, disabled: !!err,
          title: err ? t(`support.block.${err}`) : t('support.port.hint', { cost: portCost(s, p, d), days: supportDays(s, p, 'port', d.id) }),
          onclick: () => this.showCare('port', p.id, d.id) }, t('support.port.to', { platform: d.id }))) : [];
      const weeks = r.weeklySales;
      const maxW = Math.max(1, ...weeks);
      const spark = weeks.length > 1 ? h('div.sales.mini', { title: t('res.sales_chart') }, ...weeks.map((u) => h('i', { style: { height: `${(u / maxW) * 100}%` } }))) : null;
      return h('li.product', { dataset: { product: p.id, status: st } },
        h('div.row', { style: { justifyContent: 'space-between', flexWrap: 'nowrap' } },
          h('div.row', { style: { flexWrap: 'nowrap', gap: '10px' } }, this.cover(p, 40), h('div', null, h('div.name', null, projectName(p)), h('div.hint', null, t('products.line', { topic: t(`topic.${p.topicId}.name`), day: r.releasedDay })))),
          h('div.score-mini', null, fmtNum1(r.averageScore)),
        ),
        h('div.row', null,
          h(`span.chip.status-${st}`, null, t(`products.status.${st}`)),
          h('span.chip', null, icon('box', 16), t('res.units', { n: r.totalUnits })),
          h('span.chip.good', null, icon('coin', 16), t('res.revenue', { n: r.revenue })),
          bugs ? h('span.chip.bad', null, icon('bug', 16), t('products.bugs', { count: bugs })) : null,
          ...(p.platforms ?? []).filter((id) => id !== 'pc' || (p.platforms ?? []).length > 1).map((id) => h('span.chip', { dataset: { onPlatform: id } }, platformName(id))),
          h('span.chip', { dataset: { version: productVersion(p) } }, t('products.version', { version: productVersion(p) })),
          // 0.38.0 (D-112/D-113): whose it is, and where else it sells.
          p.commission && !p.commission.rightsBack ? h('span.chip', { dataset: { owner: p.commission.clientId } }, icon('briefcase', 16), t('products.client', { client: p.commission.clientId })) : null,
          ...Object.entries(r.territories ?? {}).map(([id, run]) => h(`span.chip${run.dropped ? '.bad' : ''}`, { dataset: { territory: id }, title: t('res.abroad', { territory: id, gross: Math.round(run.gross), earned: Math.round(run.earned) }) }, icon('rocket', 16), t(run.pending ? 'products.abroad_soon' : run.dropped ? 'products.abroad_dropped' : 'products.abroad', { territory: id }))),
          sup.patches ? h('span.chip', null, t('products.patches', { count: sup.patches })) : null,
          sup.updates ? h('span.chip', null, t('products.updates', { count: sup.updates })) : null,
          isClassic(p, s.day) ? h('span.chip.award', { dataset: { classic: '1' } }, icon('heart', 16), t('products.classic')) : null,
          ...(['remastered', 'definitive', 'collection'] as const).filter((k) => sup[k]).map((k) => h('span.chip.award', { dataset: { edition: k } }, icon('box', 16), t(`products.${k}`))),
          ((it) => (it ? h('span.chip.identity', { dataset: { identity: `${p.audience ?? 'all'}+${p.direction ?? 'none'}` } }, tr(it)) : null))(identityText(p)),
          // 0.24.0: its saga and its awards.
          ((saga) => (saga.length > 1 || s.projects.some((q) => q.sequelOf === p.id) ? h('span.chip.saga', { dataset: { saga: saga[0]!.id } }, icon('box', 16), t('products.saga', { first: saga[0]!.name, n: saga.length })) : null))(sagaOf(s, p)),
          ...(s.company.awards ?? []).filter((a) => a.projectId === p.id).map((a) => h('span.chip.award', { dataset: { award: a.cat } }, icon('star', 16), t('products.award', { cat: a.cat, year: a.year }))),
        ),
        spark,
        working ? h('p.hint', null, icon('code', 16), ` ${t(`support.working.${job!.kind}`, { pct: Math.min(1, job!.done / job!.work) })}`) : h('div.actions.left', null, btn('patch', patchErr), btn('update', updErr), ...ports,
          // B4 (D-207): re-releases of a classic, apart.
          editions.length ? h('span.reissue-label', null, icon('heart', 14), t('care.tab.reissue')) : null, ...editions,
          r.salesEnded ? h('button.big-btn.small.ghost', { dataset: { summary: p.id }, onclick: () => this.showSalesSummary(p.id) }, icon('book', 16), t('sum.open')) : null),
      );
    };
    // 0.31.0 (block 17): a big catalogue — search, filters, order and sagas together (only once there are enough games).
    const f = this.catalog;
    const needsCare = (p: Project) => !patchBlock(s, p) || !updateBlock(s, p) || (['remaster', 'definitive', 'collection'] as const).some((k) => !editionBlock(s, p, k));
    const filtered = () => {
      const q = f.query.trim().toLowerCase();
      let xs = rel.filter((p) => !q || p.name.toLowerCase().includes(q) || t(`topic.${p.topicId}.name`).toLowerCase().includes(q));
      if (f.filter === 'selling') xs = xs.filter((p) => productStatus(p) !== 'retired');
      if (f.filter === 'care') xs = xs.filter(needsCare);
      if (f.filter === 'classics') xs = xs.filter((p) => isClassic(p, s.day) || (s.company.awards ?? []).some((a) => a.projectId === p.id));
      const by = { recent: (p: Project) => p.result!.releasedDay, score: (p: Project) => p.result!.averageScore, revenue: (p: Project) => p.result!.revenue }[f.sort];
      xs = [...xs].sort((a, b) => by(b) - by(a));
      if (!f.sagas) return xs.map(row);
      // Sagas together: each saga as a group (in order), games alone after.
      const groups = new Map<string, Project[]>();
      for (const p of xs) { const first = sagaOf(s, p)[0]!; (groups.get(first.id) ?? groups.set(first.id, []).get(first.id)!).push(p); }
      const out: HTMLElement[] = [];
      for (const [id, ps] of [...groups].sort((a, b) => (b[1].length > 1 ? 1 : 0) - (a[1].length > 1 ? 1 : 0))) {
        if (ps.length > 1) out.push(h('li.saga-head', { dataset: { sagaGroup: id } }, icon('box', 16), ` ${t('products.saga_group', { first: s.projects.find((q) => q.id === id)?.name ?? ps[0]!.name, n: ps.length })}`));
        out.push(...ps.sort((a, b) => a.result!.releasedDay - b.result!.releasedDay).map(row));
      }
      return out;
    };
    const list = h('ul.products-list', { id: 'products-list' });
    // Pulido: a long career made this list dozens of screens long. Without a search, the newest games are in sight and
    // the rest folded (counted); a search or a filter shows everything that matches.
    const fill = () => {
      const items = filtered();
      const fold = !f.query.trim() && f.filter === 'all' && items.length > CATALOG_OPEN;
      list.replaceChildren(...(!items.length ? [h('li.hint', null, t('products.no_match'))]
        : fold ? [...items.slice(0, CATALOG_OPEN), h('li.products-more', null, this.more('products-older', t('products.older', { n: items.slice(CATALOG_OPEN).filter((x) => x.classList.contains('product')).length }), h('ul.products-list', null, ...items.slice(CATALOG_OPEN))))]
        : items));
    };
    const seg = <K extends 'filter' | 'sort'>(key: K, values: readonly (typeof f)[K][]) => h('div.seg.small', { dataset: { catalog: key } }, ...values.map((v) => h(`button${f[key] === v ? '.on' : ''}`, { dataset: { value: v }, onclick: (ev: Event) => { f[key] = v; for (const b of (ev.currentTarget as HTMLElement).parentElement!.children) b.classList.toggle('on', b === ev.currentTarget); fill(); } }, t(`products.${key}.${v}`))));
    const tools = rel.length >= CATALOG_TOOLS_AT ? h('div.catalog-tools', null,
      h('input.catalog-search', { id: 'catalog-search', type: 'search', placeholder: t('products.search'), 'aria-label': t('products.search'), value: f.query, oninput: (ev: Event) => { f.query = (ev.target as HTMLInputElement).value; fill(); } }),
      seg('filter', ['all', 'selling', 'care', 'classics'] as const),
      seg('sort', ['recent', 'score', 'revenue'] as const),
      h(`button.chip.toggle${f.sagas ? '.on' : ''}`, { id: 'catalog-sagas', onclick: (ev: Event) => { f.sagas = !f.sagas; (ev.currentTarget as HTMLElement).classList.toggle('on', f.sagas); fill(); } }, icon('box', 16), t('products.group_sagas')),
      h('span.hint', null, t('products.count', { n: rel.length })),
    ) : null;
    if (rel.length) fill();
    const card = h('div.card.wide.products', { id: 'products-card' }, this.closeBtn(), this.hubHead('games', 'products'),
      h('h2', null, t('products.title')),
      h('p.sub', null, t('products.sub')),
      sellingNow(s).length ? h('button.big-btn.mint.small', { id: 'open-sales', onclick: () => this.showSales() }, icon('coin', 16), t('sales.board.open')) : null,
      job ? h('div.row', null, h('span.hint', null, t('support.busy_hint')), h('button.link', { id: 'support-cancel', onclick: () => { this.game.dispatch({ type: 'cancel_support' }); this.showProducts(); } }, t('support.cancel'))) : null,
      tools,
      rel.length ? list : h('p.hint', null, t('products.none')),
    );
    this.openModal('products', card, { cls: 'desk-side' });
  }

  private showContract(): void {
    const s = this.state;
    const c = s.contracts.active;
    if (!c) return;
    const card = h('div.card.narrow', null, this.closeBtn(),
      h('h2', null, t('contract.title', { client: c.clientId })),
      h('p.sub', null, t('contracts.offer', { client: c.clientId, kind: c.kind })),
      h('div.row', null,
        h('span.chip', null, t('contract.progress', { pct: Math.min(1, c.done / c.work) })),
        h('span.chip', null, icon('calendar', 16), t('contract.due', { day: c.dueDay })),
        h('span.chip.good', null, icon('coin', 16), t('contracts.pay', { pay: c.payment })),
      ),
      s.day > c.dueDay ? h('p.hint', null, t('contract.late')) : null,
      h('div.actions', null,
        h('button.big-btn.coral', { onclick: () => { this.game.dispatch({ type: 'cancel_contract' }); this.closeModal(true); } }, t('contract.cancel')),
        h('button.big-btn.mint', { onclick: () => this.closeModal(true) }, t('contract.keep')),
      ),
    );
    this.openModal('contract', card, { cls: 'desk-side' });
  }

  // ----------------------------------------------------------- Empires Daily
  private unreadNews(): number {
    const w = this.state.world;
    const idx = w.news.findIndex((n) => n.id === w.lastReadNewsId);
    return idx === -1 ? w.news.length : idx;
  }

  showDaily(): void {
    const s = this.state;
    const news = s.world.news;
    const card = h('div.card.daily', null, this.closeBtn(), this.hubHead('games', 'daily'),
      h('h2.masthead', null, t('daily.title')),
      h('p.sub', null, t('daily.sub', { day: s.day }), ' ', h('button.chip', { id: 'daily-notices', onclick: () => this.showNotices() }, icon('bell', 14), ' ', t('notices.button'))),
      // UX (D-173): the front page is the latest news, headline first; the body of each, the older
      // ones and the industry, folded.
      news.length ? ((items) => h('div.news-list', null, ...items.slice(0, 4),
        items.length > 4 ? this.more('daily-older', t('daily.older', { n: items.length - 4 }), ...items.slice(4)) : null))(
        news.slice(0, 20).map((n, i) => h(`article.news.${n.importance}`, null,
          h('div.news-day', null, t('daily.day', { day: n.day })),
          h('h3', null, t(`news.${n.kind}.title`, n.params)),
          i === 0 ? h('p', null, t(`news.${n.kind}.body`, n.params)) : h('details.news-body', null, h('summary', null, t('daily.read')), h('p', null, t(`news.${n.kind}.body`, n.params)))))) : h('p.hint', null, t('daily.empty')),
      ((box) => box ? this.more('daily-industry-more', t('daily.industry'), box) : null)(this.industryBox()),
    );
    this.game.dispatch({ type: 'mark_news_read' });
    this.openModal('daily', card, { cls: 'desk-side' });
  }

  /** 0.24.0 (D-074): the other studios at a glance — style, prestige, latest game; and the studio's awards. */
  private industryBox(): HTMLElement | null {
    const s = this.state;
    const rivals = s.world.rivals ?? {};
    if (!Object.keys(rivals).length) return null;
    const stars = (p: number) => '★'.repeat(Math.max(1, Math.min(5, Math.round(p / 2)))) + '☆'.repeat(5 - Math.max(1, Math.min(5, Math.round(p / 2))));
    const awards = (s.company.awards ?? []).length;
    return h('section.industry', { id: 'daily-industry' },
      h('h3', null, t('daily.industry')),
      h('div.rivals', null, ...COMPETITORS.map((c) => {
        const r = rivals[c.id];
        const last = r?.games[r.games.length - 1];
        return h('div.rival', { dataset: { rival: c.id } },
          h('div.t', null, t(`company.${c.id}`), h('span.stars', { title: String(r?.prestige ?? '') }, stars(r?.prestige ?? 6.5))),
          h('div.d', null, t(`rival.style.${RIVAL_STYLE[c.id] ?? 'safe'}`)),
          h('div.d', null, last ? t('rival.last', { game: rivalTitle(last), score: last.score }) : t('rival.none')));
      })),
      awards ? h('p.hint', { id: 'daily-awards' }, icon('star', 14), ` ${t('daily.awards', { n: awards })}`) : h('p.hint', null, t('daily.industry_hint')),
      h('button.big-btn.small.ghost', { id: 'open-rivals', onclick: () => this.showRivals() }, t('rivals.open')),
    );
  }

  /**
   * 0.38.0 (D-117): the museum — every piece with its name, why it exists, the
   * game or moment it comes from, when, and who was there. Without a museum
   * facility the pieces wait here (and the window says how to show them).
   */
  /** 0.43.0 (D-153): the Pets menu (0.45.0, E2: built in ./panels/petsPanel). */
  showPets(focus?: string, confirmHome?: string, watch = false): void {
    showPetsPanel(this.panelHost, focus, confirmHome, watch);
  }

  /** HW (D-186): the first console is on sale — a moment, with its colour, before the windows. */
  private showConsoleParty(consoleId: string): void {
    const c = this.state.world.consoles?.find((x) => x.id === consoleId);
    if (!c) return;
    const card = h('div.card.hw-party', { id: 'console-party' },
      h('div.hw-party-box', { style: { background: c.design?.color ?? '#2b2d42' } }, icon('rocket', 48)),
      h('h2', null, t('hw.celebrate.title', { name: c.name })),
      h('p', null, t('hw.celebrate.body', { run: c.stock + c.units })),
      h('div.actions', null, h('button.big-btn.mint', { id: 'console-party-ok', onclick: () => { this.closeModal(true); this.showHardware(); } }, t('hw.celebrate.ok'))));
    this.openModal('console-party', card, { pause: true });
  }

  /** HW (D-186): the studio's hardware (its consoles and the designer). */
  showHardware(): void {
    showHardwarePanel(this.panelHost);
  }

  /** HW (D-187): the console industry (visible once platforms exist for the studio). */
  showIndustry(): void {
    showIndustryPanel(this.panelHost);
  }

  showMuseum(focus?: string): void {
    const s = this.state;
    const pieces = [...(s.company.museum ?? [])].sort((a, b) => a.day - b.day);
    const shown = new Set(displayedPieces(s).map((m) => m.id));
    const cap = museumCapacity(s);
    const card = h('div.card.museum-card', null, this.closeBtn(),
      h('h2', null, icon('trophy', 22), ' ', t('museum.title')),
      h('p.sub', null, t(pieces.length ? 'museum.sub' : 'museum.empty')),
      pieces.length && !cap ? h('p.hint.warn', { id: 'museum-no-room' }, t('museum.no_room')) : pieces.length > cap && cap ? h('p.hint', null, t('museum.full', { shown: cap, total: pieces.length })) : null,
      h('div.museum-list', null, ...pieces.map((m) => {
        const crew = m.names.join(', ');
        const year = Math.floor(Math.max(0, m.day - 1) / 365) + 1;
        return h(`article.museum-piece${m.id === focus ? '.focus' : ''}`, { dataset: { piece: m.id, kind: m.kind, shown: shown.has(m.id) ? '1' : '0' } },
          h('div.t', null, t(`museum.${m.kind}.name`, m.params)),
          h('div.d.why', null, t(`museum.${m.kind}.why`, m.params)),
          h('div.row', null,
            h('span.chip', null, icon('calendar', 14), t('museum.when', { day: m.day, year })),
            m.params.game ? h('span.chip', null, icon('box', 14), String(m.params.game)) : null,
            shown.has(m.id) ? h('span.chip.good', null, t('museum.on_display')) : null),
          crew ? h('div.hint', null, t('museum.crew', { names: crew })) : null);
      })),
    );
    this.openModal('museum', card, { cls: 'desk-side' });
    if (focus) requestAnimationFrame(() => (card.querySelector(`[data-piece="${focus}"]`) as HTMLElement | null)?.scrollIntoView({ block: 'nearest' }));
  }

  /**
   * 0.38.0 (D-115): each rival's evolution and why it stands out — its moment,
   * its specialty, the genre it is a reference in, its recent games and the
   * changes in its strategy (each one with its reason, from the simulation).
   */
  showRivals(tab: 'studios' | 'brands' = 'studios'): void {
    const s = this.state;
    this.lastTab.rivals = tab;
    const rivals = s.world.rivals ?? {};
    const strong = playerStronghold(s);
    const tabs = h('div.chips.ach-tabs', { role: 'tablist' }, ...(['studios', 'brands'] as const).map((k) =>
      h(`button.chip${k === tab ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(k === tab), dataset: { rivalsTab: k }, onclick: () => this.showRivals(k) }, t(`rivals.tab.${k}`))));
    if (tab === 'brands') {
      // Prerelease 1 (D-128): the fictional brands of the business — who makes what, where games are sold and talked about.
      const card = h('div.card.rivals-card', { id: 'brands' }, this.closeBtn(), this.hubHead('games', 'rivals'),
        h('h2', null, t('rivals.title')), tabs,
        h('p.sub', null, t('brands.sub')),
        h('div.brand-list', null, ...BRANDS.map((b) => {
          const made = PLATFORMS.filter((p) => PLATFORM_MAKER[p.id] === b.id && p.id !== 'pc' && p.launchDay <= s.day + 120).map((p) => platformName(p.id));
          return h('section.brand-sheet', { dataset: { brand: b.id } },
            h('div.row', null, brandBadge(b.id, 28), h('div', null, h('h3', null, t(`brand.${b.id}.name`)), h('div.d', null, t(`brand.kind.${b.kind}`)))),
            h('p.hint', null, t(`brand.${b.id}.motto`)),
            made.length ? h('div.chips', null, ...made.map((m) => h('span.chip', null, m))) : null);
        })));
      this.openModal('rivals', card, { cls: 'desk-side' });
      return;
    }
    const card = h('div.card.rivals-card', null, this.closeBtn(), this.hubHead('games', 'rivals'),
      h('h2', null, t('rivals.title')), tabs,
      h('p.sub', null, t('rivals.sub')),
      strong ? h('p.hint', { id: 'rivals-stronghold' }, icon('star', 14), ' ', t('rivals.stronghold', { topic: strong })) : null,
      // D-218: from the fifth year, rival studios can be bought.
      acquireOpen(s) ? h('p.hint', { id: 'rivals-buy-sub' }, icon('coin', 14), ' ', t('rivals.buy.sub', { pct: Math.round(SIM_CONFIG.acquire.upkeepYear * 100) })) : null,
      h('div.rival-list', null, ...COMPETITORS.map((c) => {
        const r = rivals[c.id];
        const mood = r?.mood ?? 'steady';
        const cautious = !!r?.cautiousUntil && s.day < r.cautiousUntil;
        const why = [
          r?.reference ? t('rivals.why.reference', { topic: r.reference }) : '',
          r?.focus ? t('rivals.why.focus', { topic: r.focus }) : '',
          cautious ? t('rivals.why.cautious', { day: r!.cautiousUntil! }) : '',
          r?.faded ? t('rivals.why.faded') : '',
          (r?.rivalry ?? []).length ? t('rivals.why.rivalry', { topic: r!.rivalry!.at(-1)! }) : '',
        ].filter(Boolean);
        return h('section.rival-sheet', { dataset: { rival: c.id, mood } },
          h('div.row.between', null,
            h('h3', null, t(`company.${c.id}`), r?.owned ? h('span.chip.good.owned-chip', { dataset: { owned: c.id } }, icon('star', 12), t('rivals.owned')) : null),
            h(`span.chip.mood-${mood}`, { dataset: { mood } }, t(`rivals.mood.${mood}`))),
          h('div.row', null,
            h('span.chip', null, t(`rival.style.${RIVAL_STYLE[c.id] ?? 'safe'}`)),
            // EC (D-199): how it keeps up with technology.
            rivalTechPath(c.id) ? h('span.chip', { dataset: { rivalTech: rivalTechPath(c.id)! }, title: t(`rival.tech_why.${rivalTechPath(c.id)}`) }, icon('code', 14), t(`rival.tech.${rivalTechPath(c.id)}`)) : null,
            h('span.chip', null, icon('star', 14), t('rivals.prestige', { p: r?.prestige ?? 6.5 })),
            h('span.chip.good', null, t('rivals.hits', { n: r?.hits ?? 0 })),
            r?.flops ? h('span.chip.bad', null, t('rivals.flops', { n: r.flops })) : null),
          why.length ? h('p.hint.rival-why', null, why.join(' ')) : h('p.hint', null, t('rivals.why.none')),
          r?.games.length ? h('div.rival-games', null, ...[...r.games].reverse().map((g) => h('div.rival-game', null, t('rivals.game', { game: rivalTitle(g), topic: g.topicId, score: g.score, day: g.day })))) : h('p.hint', null, t('rival.none')),
          r?.log?.length ? h('ul.rival-log', null, ...[...r.log].reverse().slice(0, 5).map((l) => h('li', { dataset: { change: l.kind } }, t('rivals.log_day', { day: l.day }), ' ', t(`rivals.log.${l.kind}`, { topic: l.topic ?? '', score: l.score ?? 0 })))) : null,
          this.acquireBox(c.id),
        );
      })),
    );
    this.openModal('rivals', card, { cls: 'desk-side' });
  }

  /**
   * D-218: buying a rival studio — its price, why it will not sell yet, or (once it is the player's) what it has
   * earned and cost, what it is worth, and selling it. Millions change hands: both steps ask first.
   */
  private acquireBox(id: string): HTMLElement | null {
    const s = this.state;
    const r = s.world.rivals?.[id];
    const past = (r?.formerlyOwned ?? []).map((o) => h('p.hint', null, t('rivals.past', { day: o.day, sold: o.sold, price: o.price, earned: o.earned, upkeep: o.upkeep, value: o.value })));
    if (r?.owned) {
      const o = r.owned;
      const value = saleValue(s, id);
      const block = sellBlock(s, id);
      return h('div.acquire-box.owned', { dataset: { acquire: id } },
        h('p.hint', null, t('rivals.owned.detail', { day: o.day, price: o.price, earned: o.earned, upkeep: o.upkeep }), ' ', t('rivals.owned.value', { value: rivalValue(s, id) })),
        h('div.actions', null, h('button.big-btn.ghost.small', { dataset: { sellRival: id }, disabled: !!block, title: block ? t(`error.${block}`) : '', onclick: () => {
          void this.askConfirm(t('rivals.sell.confirm', { company: id, value }), t('rivals.sell.yes')).then((yes) => {
            if (yes) {
              const res = this.game.dispatch({ type: 'sell_rival', companyId: id });
              if (!res.ok) this.toast(t(`error.${res.error}`), 'alert'); else { this.toast(t('rivals.sold.toast', { company: id }), 'coin', { now: true }); this.services.save(); }
            }
            this.showRivals('studios');
          });
        } }, t('rivals.sell', { value }))),
        ...past);
    }
    if (!acquireOpen(s)) return past.length ? h('div.acquire-box', null, ...past) : null;
    const price = rivalValue(s, id);
    const block = acquireBlock(s, id);
    const upkeep = Math.round(price * SIM_CONFIG.acquire.upkeepYear / 1000) * 1000;
    const why = block === 'acquire_fame' ? t('rivals.buy.fame', { need: fameNeeded(s, id), fame: Math.round(s.company.reputation) }) : block === 'acquire_money' ? t('rivals.buy.money', { price }) : '';
    return h('div.acquire-box', { dataset: { acquire: id } },
      why ? h('p.hint.warn', null, why) : null,
      h('div.actions', null, h('button.big-btn.mint.small', { dataset: { buyRival: id }, disabled: !!block, title: block ? t(`error.${block}`) : '', onclick: () => {
        void this.askConfirm(t('rivals.buy.confirm', { company: id, price, upkeep }), t('rivals.buy.yes')).then((yes) => {
          if (yes) {
            const res = this.game.dispatch({ type: 'acquire_rival', companyId: id });
            if (!res.ok) this.toast(t(`error.${res.error}`), 'alert'); else { this.sfx('celebrate'); this.toast(t('rivals.bought.toast', { company: id }), 'star', { now: true }); this.services.save(); }
          }
          this.showRivals('studios');
        });
      } }, t('rivals.buy', { price }))),
      ...past);
  }

  // ------------------------------------------------------------------- menu
  /**
   * 0.39.0 (D-121): the Android back button. Closes what is open, like Escape — never a decision
   * (it must be answered). Returns false with nothing open: the app then saves and goes home.
   */
  handleBack(): boolean {
    if (this.decor.active) { this.decor.handleKey('Escape'); return true; }
    if (this.modal) {
      if (this.modalKind === 'decision') return true;
      const close = this.modal.querySelector<HTMLButtonElement>('button.close');
      if (close) close.click(); else this.closeModal(true);
      return true;
    }
    return false;
  }

  /** 0.39.0: the game's own confirmation (instead of the browser's): resolves true only on «yes». */
  askConfirm(text: string, yes = t('common.yes'), no = t('common.no')): Promise<boolean> {
    return new Promise((resolve) => {
      let done = false;
      // 0.43.0: «No» from the games window (e.g. a declined import) goes back to that window, instead of
      // leaving the player on a bare main menu with nothing to tap.
      const backToLoad = this.modalKind === 'load' ? this.loadFrom : null;
      const finish = (v: boolean) => { if (done) return; done = true; this.closeModal(true); if (!v && backToLoad) this.showLoad(backToLoad); resolve(v); };
      const card = h('div.card.narrow.confirm', { role: 'alertdialog', 'aria-modal': 'true' },
        h('button.close', { 'aria-label': t('common.close'), onclick: () => finish(false) }, '×'),
        h('p.confirm-text', null, text),
        h('div.actions', null,
          h('button.big-btn.ghost', { id: 'confirm-no', onclick: () => finish(false) }, no),
          h('button.big-btn.coral', { id: 'confirm-yes', onclick: () => finish(true) }, yes)));
      this.openModal('confirm', card);
    });
  }

  /** 0.39.0 (D-122): a new version of the web game is ready — a discreet chip, never a reload mid-game. */
  showUpdateReady(apply: () => void): void {
    if (this.root.querySelector('#update-ready')) return;
    const chip = h('div.update-ready', { id: 'update-ready', role: 'status' },
      icon('rocket', 16), h('span', null, t('update.ready')),
      h('button.big-btn.mint.small', { id: 'update-apply', onclick: () => { chip.remove(); this.toast(t('update.applying'), 'check'); apply(); } }, t('update.apply')),
      h('button.close', { 'aria-label': t('common.close'), onclick: () => chip.remove() }, '×'));
    this.root.append(chip);
  }

  /** 0.39.0: the browser offers to install the game (shown in the menu while it does). */
  private installPrompt: (() => void) | null = null;
  setInstallPrompt(fn: (() => void) | null): void { this.installPrompt = fn; }

  /**
   * 0.39.0 (D-123): technical facts for support — version, platform, graphics, frame rate,
   * memory, save sizes and storage. Local only: nothing is sent anywhere; «Copy» puts it on
   * the clipboard for the player to share if they want.
   */
  showDiagnostics(): void {
    const d = this.services.diagnostics?.() ?? {};
    const text = Object.entries(d).map(([k, v]) => `${k}: ${v ?? '—'}`).join('\n');
    const card = h('div.card.narrow.diagnostics', { id: 'diagnostics' }, this.closeBtn(),
      h('h2', null, t('diag.title')),
      h('p.sub', null, t('diag.sub')),
      h('dl.diag-list', null, ...Object.entries(d).flatMap(([k, v]) => [h('dt', null, t(`diag.${k}`)), h('dd', null, v === null || v === undefined ? '—' : String(v))])),
      h('div.actions', null,
        h('button.big-btn.ghost', { id: 'diag-copy', onclick: () => { void navigator.clipboard?.writeText(text).then(() => this.toast(t('diag.copied'), 'check'), () => this.toast(t('diag.copy_failed'), 'alert')); } }, t('diag.copy')),
        h('button.big-btn.mint', { onclick: () => this.showMenu() }, t('diag.back'))));
    this.openModal('diagnostics', card);
  }

  /**
   * 0.39.0: credits and licences — what EMPIRES is made of. Everything is original except a few
   * open-source libraries, whose licence texts are shown here (inside the game: no browser, no network).
   */
  showCredits(from: 'title' | 'menu' = 'menu'): void {
    const pre = h('pre.licenses', { id: 'licenses-text' }, t('credits.loading'));
    const card = h('div.card.credits', { id: 'credits' }, from === 'menu' ? this.closeBtn() : null,
      h('h2', null, t('credits.title')),
      h('p.sub', null, t('credits.sub')),
      h('p', null, t('credits.original')),
      h('p', null, t('credits.privacy')),
      // The full policy (web only: in the app the stores link it, and a local page would leave the game).
      (this.services.storageInfo?.().platform ?? 'web') === 'web'
        ? h('p', null, h('a', { id: 'credits-privacy', href: getLocale() === 'es' ? './privacidad/' : './privacy/', target: '_blank', rel: 'noopener' }, t('credits.privacy_link')))
        : null,
      h('h3', null, t('credits.third')),
      pre,
      h('div.actions', null, this.backBtn(from)));
    this.openModal('credits', card, { cls: from === 'title' ? 'title' : undefined });
    void fetch('./third-party-licenses.txt').then((r) => (r.ok ? r.text() : Promise.reject())).then((txt) => { pre.textContent = txt; }, () => { pre.textContent = t('credits.unavailable'); });
  }

  /** 0.45.0 (E3): where the game is kept and how much room it takes; a storage problem is shown, never hidden. */
  private storageLine(): HTMLElement | null {
    const st = this.services.storageStatus?.();
    if (!st) return null;
    const parts = [t('storage.size', { kb: st.kb }), st.compressed ? t('storage.compact') : null, st.mirror !== 'none' ? t(`storage.durable_${st.mirrorSaved}`) : null].filter(Boolean).join(' · ');
    return h('div', { id: 'menu-storage' }, h('p.hint', null, parts));
  }

  private storageWarn(): HTMLElement | null {
    const st = this.services.storageStatus?.();
    return st?.warn ? h('p.hint.warn', { id: 'menu-storage-warn', role: 'status' }, icon('alert', 14), ' ', t(`storage.warn.${st.warn}`, { pct: st.quotaPct ?? 0 })) : null;
  }

  /**
   * 0.45.0 (E6): the support report — version, device, storage and the last errors recorded on this
   * device. Shown to the player as plain text; copied or exported only when they choose. Nothing is sent.
   */
  showSupport(): void {
    const text = this.services.supportReport?.() ?? '';
    const n = this.services.errorCount?.() ?? 0;
    const pre = h('pre.licenses.support-report', { id: 'support-text', tabindex: '0' }, text);
    const card = h('div.card.narrow.diagnostics', { id: 'support' }, this.closeBtn(),
      h('h2', null, t('support.title')),
      h('p.sub', null, t('support.sub')),
      h('p.hint', { id: 'support-count' }, n ? t('support.errors', { n }) : t('support.no_errors')),
      pre,
      h('div.actions', null,
        h('button.big-btn.ghost', { id: 'support-copy', onclick: () => { void navigator.clipboard?.writeText(text).then(() => this.toast(t('diag.copied'), 'check'), () => this.toast(t('diag.copy_failed'), 'alert')); } }, t('diag.copy')),
        this.services.exportSupport ? h('button.big-btn.ghost', { id: 'support-export', onclick: () => this.services.exportSupport?.() }, t('support.export')) : null,
        n ? h('button.big-btn.ghost', { id: 'support-clear', onclick: () => { this.services.clearErrors?.(); this.showSupport(); } }, t('support.clear')) : null,
        h('button.big-btn.mint', { onclick: () => this.showMenu() }, t('diag.back'))));
    this.openModal('support', card);
  }

  /** «Saved 3 min ago» for the menu (0.39.0). */
  private savedLine(): string | null {
    const at = this.services.lastSaved?.();
    if (!at) return null;
    const min = Math.floor((Date.now() - at) / 60000);
    return min < 1 ? t('menu.saved_now') : t('menu.saved_ago', { n: min });
  }

  /**
   * The in-game menu, in four tabs so it never becomes a wall of buttons
   * (Prerelease 1, D-131): the game (save, load, files, new game, main menu),
   * settings, the studio's story, and about. Version and «saved» always visible.
   */
  showMenu(tab: MenuTab = this.menuTab): void {
    this.menuTab = tab;
    const btn = (id: string | null, label: string, onclick: () => void, cls = 'ghost') => h(`button.big-btn.${cls}`, { id: id ?? undefined, onclick }, label);
    const panels: Record<MenuTab, () => (HTMLElement | null)[]> = {
      // UX (D-174): save, slots and the main menu; files and storage folded; a new game, quiet, at the end
      // (it still asks before replacing anything).
      game: () => [h('div.actions.stack', null,
        btn('menu-save', t('menu.save'), () => { if (this.services.save(true) !== false) this.toast(t('toast.saved'), 'check'); this.closeModal(true); }, 'mint'),
        this.services.slots ? btn('menu-load', t('menu.load'), () => this.showLoad('menu')) : null,
        btn('menu-title', t('menu.main_menu'), () => { this.services.save(); this.showTitle(); })),
        this.more('menu-files', t('menu.files'),
          h('div.actions.stack', null,
            btn('menu-export', t('menu.export'), () => this.services.exportSave()),
            btn('menu-import', t('menu.import'), () => void this.services.importSave())),
          this.storageLine()),
        h('div.row.menu-new-row', null, btn('menu-new', t('menu.new_game'), () => { void this.askConfirm(t('menu.new_game_confirm'), t('menu.new_game')).then((yes) => { if (yes) this.services.newGame(); }); }, 'ghost.small.quiet'))],
      settings: () => this.settingsSection(() => this.showMenu('settings')),
      about: () => [h('div.actions.stack', null,
        btn('menu-credits', t('menu.credits'), () => this.showCredits()),
        this.services.diagnostics ? btn('menu-diagnostics', t('menu.diagnostics'), () => this.showDiagnostics()) : null,
        this.services.supportReport ? btn('menu-support', t('menu.support'), () => this.showSupport()) : null,
        this.installPrompt ? btn('menu-install', t('menu.install'), () => { this.installPrompt?.(); this.closeModal(true); }) : null),
        h('p.hint.shortcuts', null, t('menu.shortcuts'))],
    };
    const card = h('div.card.narrow.menu-card', { id: 'menu' }, this.closeBtn(),
      h('h2', null, t('menu.title')),
      h('p.sub', { id: 'menu-company' }, this.state.company.name),
      ((line) => (line ? h('p.hint', { id: 'menu-saved' }, icon('check', 14), ' ', line) : null))(this.savedLine()),
      // A storage problem is the one thing about files that cannot wait.
      tab === 'game' ? this.storageWarn() : null,
      // D-212: the menu's parts are the tabs of its section (Game, Settings, Achievements, Help, About).
      h('div.menu-panel', { role: 'tabpanel', dataset: { menuTab: tab } }, ...panels[tab]()),
      h('p.hint.version', { id: 'menu-version' }, t('menu.version', { version: this.build.version, commit: this.build.commit, date: this.build.date })),
      this.debug ? h('p.hint.version', null, t('menu.debug_sandbox')) : null,
    );
    this.openModal('menu', card);
  }

  /** Sound settings (0.18.0): general, effects, ambience, music (0.33.0) and mute. Saved in this browser. */
  private soundSection(): HTMLElement | null {
    const snd = this.services.sound;
    if (!snd) return null;
    const p = snd.prefs;
    const slider = (vol: keyof Omit<AudioPrefs, 'muted'>) =>
      h('div.sound-row', null, h('span', null, t(`sound.${vol}`)),
        h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(p[vol] * 100)), id: `sound-${vol}`, 'aria-label': t(`sound.${vol}`),
          oninput: (ev: Event) => snd.setPrefs({ [vol]: Number((ev.target as HTMLInputElement).value) / 100 }),
          onchange: () => this.sfx('confirm') }));
    return h('div.section.sound', { id: 'menu-sound' }, h('label', null, t('sound.title')),
      slider('master'), slider('effects'), slider('ambience'), slider('music'),
      h('div.sound-row', null, h('span', null, t('sound.mute')),
        h('input', { type: 'checkbox', id: 'sound-mute', 'aria-label': t('sound.mute'), checked: p.muted, onchange: (ev: Event) => { snd.setPrefs({ muted: (ev.target as HTMLInputElement).checked }); if (!snd.prefs.muted) this.sfx('confirm'); } })),
      snd.ready || !('AudioContext' in window) ? null : h('p.hint', null, t('sound.tap_to_start')));
  }

  /**
   * 0.29.0 (D-089): two teams — who works on the game and who on the other activity. Only once unlocked.
   * D-227 (the owner: «no lo veo claro»): in sight in the team window, as two columns — each team, who is in
   * it and what it is doing now — with one sentence on how it works and the next step as a button
   * (give the second team a game or a contract). A tap on a person moves them to the other team.
   */
  private teamsSection(): HTMLElement | null {
    const s = this.state;
    if (!unlocked(s, 'teams')) return null;
    const side = sideActivity(s);
    const main = getActiveProject(s);
    const p2 = getSecondProject(s);
    const crew = sideTeam(s);
    const mates = mainTeam(s).filter((e) => e.id !== s.founderId);
    const sideWhat = side === 'game' && p2 ? t('teams.doing.game', { name: projectName(p2) })
      : side === 'contract' ? t('teams.doing.contract', { client: s.contracts.active!.clientId })
      : side === 'support' ? t(`support.pill.${s.support!.kind}`, { project: projectName(getProject(s, s.support!.projectId)!) }) : null;
    const mainWhat = main ? t('teams.doing.game', { name: projectName(main) }) : null;
    const person = (e: Empirian, onSide: boolean) => h(`button.team-pill${onSide ? '.side' : ''}`, {
      dataset: { teamToggle: e.id }, title: t(onSide ? 'teams.move_main' : 'teams.move_side', { name: e.name }), onclick: () => {
        const r = this.game.dispatch({ type: 'set_team', empirianId: e.id, team: onSide ? 'main' : 'side' });
        if (!r.ok) return this.toast(t(`error.${r.error}`));
        this.sfx('click');
        this.showTeam();
        requestAnimationFrame(() => document.getElementById('team-teams')?.scrollIntoView({ block: 'nearest' }));
      } }, this.portraitOf(e.appearance, e.morale >= 60 ? 'happy' : 'neutral'), h('span.t', null, e.name), h('span.mv', { 'aria-hidden': 'true' }, onSide ? '←' : '→'));
    const col = (id: string, title: string, what: string | null, idle: string, people: HTMLElement[], empty: string | null) =>
      h('div.team-col', { id },
        h('div.team-col-head', null, h('b', null, title), h(`span.doing${what ? '' : '.idle'}`, null, what ?? idle)),
        h('div.team-col-people', null, ...people, people.length ? null : h('p.hint', null, empty)));
    // The next step, as a button when there is one.
    const next = crew.length === 0 ? h('p.hint', { id: 'teams-next' }, t('teams.next.empty'))
      : mates.length === 0 && !main ? h('p.hint', { id: 'teams-next' }, t('teams.next.alone'))
      : canStartSide(s) ? h('div.row.teams-next', { id: 'teams-next' },
        h('button.big-btn.mint.small', { id: 'teams-give-game', onclick: () => this.showNewProject({ second: true }) }, t('teams.give_game')),
        unlocked(s, 'contracts') && s.contracts.offers.length ? h('button.big-btn.ghost.small', { id: 'teams-give-contract', onclick: () => this.showContracts() }, t('teams.give_contract', { n: s.contracts.offers.length })) : null)
      : !main && !side ? h('p.hint', { id: 'teams-next' }, t('teams.next.no_game'))
      : null;
    const lead = crew.length ? sideLead(s) : null;
    // The heading says how things stand; the detail is open, except upright on a phone (the window stays short, UX goals).
    const status = t('teams.status', { main: mates.length + 1, side: crew.length, what: sideWhat ?? (crew.length ? t('teams.idle.side') : t('teams.idle.empty')) });
    const fold = h('details.more.teams-fold', { id: 'team-teams-more', open: moreOpen('team-teams-more') || !matchMedia('(orientation: portrait) and (max-width: 760px)').matches },
      h('summary', null, h('span', null, status)),
      h('p.hint', null, t('teams.how')),
      h('div.team-cols', null,
        col('team-col-main', t('teams.main_n', { n: mates.length + 1 }), mainWhat, t('teams.idle.main'),
          [h('span.team-pill.founder', null, this.portraitOf(getFounder(s).appearance, 'happy'), h('span.t', null, getFounder(s).name), h('span.mv', { title: t('error.founder_leads') }, '★')), ...mates.map((e) => person(e, false))], null),
        col('team-col-side', t('teams.side_n', { n: crew.length }), sideWhat, crew.length ? t('teams.idle.side') : t('teams.idle.empty'),
          crew.map((e) => person(e, true)), t('teams.side_empty'))),
      crew.length ? h(`p.hint${lead ? '' : '.warn'}`, { id: 'team-lead' }, lead ? t('teams.lead', { name: lead.name }) : t('teams.no_lead', { level: LEAD_MANAGEMENT })) : null);
    fold.addEventListener('toggle', () => rememberMore('team-teams-more', (fold as HTMLDetailsElement).open));
    return h('div.section.teams', { id: 'team-teams' }, h('div.label', null, t('teams.title')), fold, next);
  }

  /** 0.30.0 (D-091): research and the studio's own technology — what each tool solves, its cost and level. */
  /** 0.31.0 (D-092): the studio's books — where the money comes from and where it goes, year by year. */
  showFinance(): void {
    const s = this.state;
    const year = yearOf(s.day);
    const now = bookYear(s, year);
    const prev = bookYear(s, year - 1);
    const col = (row: ReturnType<typeof bookYear>, title: string) => {
      const line = (cat: string, v: number, sign: 1 | -1) => h('div.fin-line', null, h('span', null, t(`fin.cat.${cat}`)), h(`span.v${sign < 0 ? '.neg' : ''}`, null, t('fin.amount', { n: sign * v })));
      const ins = row ? BOOK_IN.filter((c) => (row.in[c] ?? 0) > 0) : [];
      const outs = row ? BOOK_OUT.filter((c) => (row.out[c] ?? 0) > 0) : [];
      const profit = profitOf(row);
      return h('div.fin-col', null,
        h('h3', null, title),
        row ? null : h('p.hint', null, t('fin.empty')),
        row ? h('div.fin-group', null, h('div.fin-head', null, h('span', null, t('fin.in')), h('span.v', null, t('fin.amount', { n: total(row.in) }))), ...ins.map((c) => line(c, row.in[c]!, 1))) : null,
        row ? h('div.fin-group', null, h('div.fin-head', null, h('span', null, t('fin.out')), h('span.v.neg', null, t('fin.amount', { n: -total(row.out) }))), ...outs.map((c) => line(c, row.out[c]!, -1))) : null,
        row ? h(`div.fin-total${profit < 0 ? '.neg' : ''}`, null, h('span', null, t('fin.profit')), h('span.v', null, t('fin.amount', { n: profit }))) : null,
      );
    };
    // A few years of profit, as little bars (the story of the studio's money).
    const years = (s.company.books ?? []).slice(-10);
    const max = Math.max(1, ...years.map((y) => Math.abs(profitOf(y))));
    const chart = years.length >= 2 ? h('div.fin-chart', { 'aria-label': t('fin.history') }, ...years.map((y) => {
      const p = profitOf(y);
      return h(`div.fin-bar${p < 0 ? '.neg' : ''}${y.year === year ? '.now' : ''}`, { title: t('fin.bar', { year: y.year, n: p }) }, h('div.b', { style: { height: `${Math.max(3, Math.round((Math.abs(p) / max) * 70))}px` } }), h('span', null, String(y.year)));
    })) : null;
    const monthly = monthlyFixed(s);
    const runway = monthly > 0 ? Math.floor(s.company.money / monthly) : 0;
    const main = now ? BOOK_IN.filter((c) => c !== 'loan' && (now.in[c] ?? 0) > 0).sort((a, b) => (now.in[b] ?? 0) - (now.in[a] ?? 0))[0] : undefined;
    // UX (D-173): first how the money is doing and the next payment; every detail, folded by subject.
    const bill = upcomingBill(s);
    const pay = nextPayday(s.day);
    const short = s.company.money < bill.total;
    const profit = profitOf(now);
    const red = s.company.redSince !== undefined;
    const label = this.labelSection();
    const pitches = s.company.label?.pitches?.length ?? 0;
    const card = h('div.card.wide.finance', { id: 'finance-card' }, this.closeBtn(), this.hubHead('studio', 'finance'),
      h('h2', null, t('fin.title')),
      h('div.row.fin-summary', null,
        h('span.chip', null, icon('coin', 16), t('fin.cash', { n: s.company.money })),
        monthly > 0 ? h(`span.chip${runway < 3 ? '.bad' : ''}`, { title: t('fin.monthly', { n: monthly }) }, runway > 120 ? t('fin.runway_long') : t('fin.runway', { n: runway })) : null,
        main ? h('span.chip.good', null, t('fin.main', { cat: t(`fin.cat.${main}`) })) : null,
      ),
      h(`p.fin-next${short ? '.warn' : ''}`, { id: 'fin-next' }, icon('calendar', 16), ' ', t('fin.next_pay', { day: pay, n: pay - s.day, total: bill.total }), short ? ` ${t('week.short', { n: Math.round(bill.total - s.company.money) })}` : ''),
      now ? h(`p.fin-year${profit < 0 ? '.neg' : ''}`, { id: 'fin-year' }, t('fin.year_line', { year, n: profit })) : h('p.hint', null, t('fin.empty')),
      // EC (D-193): recurring versus one-off, and where the month is heading at this pace.
      ((o) => h('div.fin-outlook', { id: 'fin-outlook' },
        h('div.fin-line', null, h('span', null, t('fin.recurring')), h('span.v.neg', null, t('fin.per_month', { n: -o.recurringMonth }))),
        h('div.fin-line', null, h('span', null, t('fin.income_pace')), h('span.v', null, t('fin.per_month', { n: o.incomeMonth }))),
        h(`div.fin-line.fin-forecast${o.netMonth < 0 ? '.neg' : ''}`, null, h('span', null, t('fin.forecast')), h('span.v', null, t('fin.per_month', { n: o.netMonth }))),
        o.months !== null ? h(`p.hint${o.months < 6 ? '.warn' : ''}`, null, t('fin.forecast_months', { n: o.months })) : null,
        now ? h('p.hint', null, t('fin.split_year', { rec: o.recurringYear, one: o.oneOffYear })) : null))(financeOutlook(s)),
      // In the red, the bank is what can help: it stays in sight.
      red ? this.loanSection() : null,
      this.more('fin-more-week', t('fin.more.week'), this.weekSection()),
      red ? null : this.more('fin-more-bank', t('fin.more.bank'), this.loanSection()),
      this.more('fin-more-books', t('fin.more.books'),
        h('p.sub', null, t('fin.sub')),
        h('div.fin-cols', null, col(now, t('fin.year_now', { year })), year > 1 ? col(prev, t('fin.year', { year: year - 1 })) : null),
        chart ? h('div.section', null, h('h3', null, t('fin.history')), chart) : null,
        h('p.hint', null, t('fin.tax_note', { rate: TAX_RATE, free: TAX_FREE })),
        this.gamesSection(),
        this.investmentsSection()),
      label ? this.more('fin-more-label', pitches ? t('fin.more.label_n', { n: pitches }) : t('fin.more.label'), label) : null,
    );
    this.openModal('finance', card, { cls: 'desk-side' });
  }

  /** D-137: why a plan can't start (what it spends, what must be left, what is missing) and what can be done. */
  private fundsWhy(f: FundsCheck): string {
    const offer = loanOffer(this.state);
    const tip = 'blocked' in offer ? t('error.no_reserve_tip') : t('error.no_reserve_loan', { amount: offer.amount });
    return `${t('error.no_reserve_detail', { cost: f.cost, reserve: f.reserve, days: f.days, short: f.short })} ${tip}`;
  }

  /** M5 (0.42.0): the next payday — when, what it will cost, line by line, and whether the money covers it. */
  private weekSection(): HTMLElement {
    const s = this.state;
    const bill = upcomingBill(s);
    const pay = nextPayday(s.day);
    const short = s.company.money < bill.total;
    const line = (k: keyof WeeklyBill, v: number) => (v > 0 ? h('div.fin-line', { dataset: { bill: k } }, h('span', null, t(`week.${k}`)), h('span.v.neg', null, t('fin.amount', { n: -v }))) : null);
    return h('div.section.week-bill', { id: 'fin-week' },
      h('h3', null, icon('calendar', 16), ` ${t('week.title')}`),
      h('p.hint', null, t('week.next', { day: pay, n: pay - s.day })),
      line('salaries', bill.salaries), line('rent', bill.rent), line('upkeep', bill.upkeep), line('tools', bill.tools), line('living', bill.living), line('loans', bill.loans),
      idleToolsCost(s) > 0 ? h('p.hint', { id: 'week-idle-tools' }, t('week.idle_tools', { cost: idleToolsCost(s) })) : null,
      h(`div.fin-total${short ? '.neg' : ''}`, { id: 'week-total' }, h('span', null, t('week.total')), h('span.v', null, t('fin.amount', { n: -bill.total }))),
      short ? h('p.warn', { id: 'week-short' }, t('week.short', { n: Math.round(bill.total - s.company.money) })) : null);
  }

  /**
   * M5 (0.42.0): the bank — loans being paid (capital left, what has been paid, pay
   * back now) and the three loans on offer, each with today's terms: choose an
   * amount and see the instalment, the term, the interest and the total before signing.
   */
  private loanSection(): HTMLElement {
    const s = this.state;
    const loans = activeLoans(s);
    const pct = (r: number) => (r * 100).toLocaleString(undefined, { maximumFractionDigits: 1 });
    const active = loans.map((l) => h('div.loan-row', { dataset: { loan: l.id } },
      h('div.fin-line', null, h('strong', null, t(`loan.p.${l.product}`)), h('span.v', null, t('loan.left', { n: Math.round(l.principal) }))),
      h('div.hint', null, t('loan.row', { amount: l.amount, weekly: l.weekly, weeks: l.weeksLeft, paid: Math.round(l.paid), interest: Math.round(l.interest), rate: pct(l.rate) })),
      h('button.big-btn', { dataset: { repay: l.id }, disabled: s.company.money < l.principal, onclick: () => {
        const r = this.game.dispatch({ type: 'repay_loan', loanId: l.id });
        if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
        this.services.save();
        this.showFinance();
      } }, t('loan.repay2', { n: Math.round(l.principal) }))));
    const offers = bankOffers(s).map((o) => {
      const head = h('div.loan-head', null, h('strong', null, t(`loan.p.${o.product}`)), h('span.chip', null, t('loan.terms2', { rate: pct(o.rate), weeks: o.weeks })));
      if (o.blocked) {
        const why = o.blocked === 'loan_requirements' ? t('loan.why.loan_requirements', { games: o.needs!.games, rep: o.needs!.rep }) : t(`loan.why.${o.blocked}`, { day: s.company.loanFreeDay ?? 0, max: 3 });
        return h('div.loan-offer.closed', { dataset: { offer: o.product } }, head, h('p.hint', null, t(`loan.d.${o.product}`)), h('p.hint.why', null, why));
      }
      let amount = Math.max(o.min, Math.min(o.max, Math.round(o.max / 2 / 500) * 500));
      const preview = h('p.loan-preview', { dataset: { preview: o.product } });
      const take = h('button.big-btn.mint', { dataset: { take: o.product } });
      const show = () => {
        const weekly = instalment(amount, o.rate, o.weeks);
        const total = totalRepaid(amount, o.rate, o.weeks);
        preview.textContent = t('loan.preview', { weekly, weeks: o.weeks, total, interest: total - amount });
        take.textContent = t('loan.take', { amount });
      };
      const slider = h('input', { type: 'range', min: String(o.min), max: String(o.max), step: '500', value: String(amount), dataset: { amount: o.product }, 'aria-label': t('loan.amount'), oninput: (ev: Event) => { amount = Number((ev.target as HTMLInputElement).value); show(); } });
      take.onclick = () => {
        const r = this.game.dispatch({ type: 'take_loan', product: o.product, amount });
        if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
        this.services.save();
        this.showFinance();
      };
      show();
      return h('div.loan-offer', { dataset: { offer: o.product } }, head, h('p.hint', null, t(`loan.d.${o.product}`)),
        h('label.loan-amount', null, h('span', null, t('loan.amount')), slider, h('span.hint', null, t('loan.range', { min: o.min, max: o.max }))),
        preview, h('div.actions', null, take));
    });
    const red = s.company.redSince !== undefined;
    const c = s.company.credit;
    return h('div.section.loan', { id: 'fin-loan' },
      h('h3', null, icon('coin', 16), ` ${red ? t('red.title') : t('loan.title')}`),
      red ? h('p', null, t('red.short')) : null,
      loans.length ? h('div.loans', { id: 'fin-loans' }, h('div.label', null, t('loan.active_title', { n: Math.round(debtLeft(s)), weekly: loansWeekly(s) })), ...active) : null,
      h('p.hint', null, t('loan.capacity', { n: repaymentCapacity(s) })),
      c && (c.repaid || c.missed) ? h('p.hint', { id: 'loan-record' }, t('loan.record', { repaid: c.repaid, missed: c.missed })) : null,
      h('div.loan-offers', null, ...offers),
      h('p.hint', null, t('loan.terms')));
  }

  /** D-137: entering the red — what it means and what can be done (no automatic bankruptcy). */
  private showRed(): void {
    const card = h('div.card', { id: 'red-card' }, this.closeBtn(),
      h('h2', null, t('red.title')),
      h('p', null, t('red.body')),
      h('ul.red-ways', null, ...['release', 'contracts', 'loan', 'team'].map((k) => h('li', null, t(`red.way.${k}`)))),
      h('div.actions', null,
        h('button.big-btn.mint', { id: 'red-finance', onclick: () => this.showFinance() }, t('red.open_finance')),
        h('button.big-btn', { onclick: () => this.closeModal(true) }, t('red.ok'))));
    this.openModal('red', card);
  }

  /** 0.38.0: what each game brought in and cost — the best ones and the latest, folded away until asked for. */
  private gamesSection(): HTMLElement | null {
    const s = this.state;
    const games = s.projects.filter((p) => p.result).map((p) => ({ p, e: gameEconomics(s, p) }));
    if (!games.length) return null;
    const best = [...games].sort((a, b) => b.e.profit - a.e.profit).slice(0, 5);
    const latest = [...games].sort((a, b) => b.p.result!.releasedDay - a.p.result!.releasedDay).slice(0, 3).filter((g) => !best.includes(g));
    const row = ({ p, e }: (typeof games)[number]) => h('div.fin-game', { dataset: { game: p.id } },
      h('div.fin-line', null, h('span', null, projectName(p), p.commission && !p.commission.rightsBack ? h('span.hint', null, ` · ${t('fin.made_for', { client: p.commission.clientId })}`) : null), h(`span.v${e.profit < 0 ? '.neg' : ''}`, null, t('fin.amount', { n: e.profit }))),
      h('div.hint', null, t('fin.game_line', { income: e.income, production: e.production, team: e.team })));
    return h('details.section.fin-games', { id: 'fin-games' },
      h('summary', null, h('h3', null, icon('box', 16), ` ${t('fin.games')}`)),
      h('p.hint', null, t('fin.games_hint')),
      ...best.map(row),
      latest.length ? h('div.hint', null, t('fin.latest')) : null,
      ...latest.map(row));
  }

  /** 0.38.0: what the studio put into investments and what came back. */
  private investmentsSection(): HTMLElement | null {
    const v = investments(this.state);
    const lines = [
      v.research ? t('fin.inv.research', { n: v.research }) : '',
      v.labelIn ? t('fin.inv.label', { paid: v.labelIn, back: v.labelBack }) : '',
      v.abroadCost || v.abroadBack ? t('fin.inv.abroad', { cost: v.abroadCost, back: v.abroadBack }) : '',
    ].filter(Boolean);
    if (!lines.length) return null;
    return h('details.section.fin-inv', { id: 'fin-investments' },
      h('summary', null, h('h3', null, icon('rocket', 16), ` ${t('fin.inv')}`)),
      ...lines.map((l) => h('div.hint', null, l)));
  }

  /** 0.37.0 (D-109): the indie label — pitches to fund, games on the way, what came back. */
  private labelSection(): HTMLElement | null {
    const s = this.state;
    if (!labelOpen(s)) return null;
    const L = s.company.label;
    const pitches = L?.pitches ?? [];
    const active = (L?.bets ?? []).filter((b) => b.score === undefined);
    const done = (L?.bets ?? []).filter((b) => b.score !== undefined).slice(-4).reverse();
    const readTone = { promising: '.good', uncertain: '.warn', weak: '.bad', unknown: '' } as const;
    return h('div.section.label', { id: 'fin-label' },
      h('h3', null, icon('box', 16), ` ${t('label.title')}`),
      h('p.hint', null, t('label.sub')),
      pitches.length ? null : h('p.hint', null, t('label.none')),
      ...pitches.map((p) => {
        const read = pitchRead(s, p);
        const block = fundBlock(s, p.id);
        return h('div.label-pitch', { dataset: { pitch: p.id, read } },
          h('div.t', null, t('label.pitch', { game: p.game, team: p.team })),
          h('div.row', null,
            h('span.chip', null, t('label.genre', { topic: p.topicId })),
            h('span.chip', null, t(p.veteran ? 'label.vet' : 'label.new')),
            h('span.chip', null, t('label.ask', { ask: p.ask })),
            h(`span.chip${readTone[read]}`, { title: read === 'unknown' ? t('label.read.hint') : '' }, t(`label.read.${read}`))),
          h('div.hint', null, t('label.expires', { days: Math.max(1, p.expires - s.day) })),
          h('div.actions', null,
            h('button.big-btn.ghost.small', { dataset: { labelDecline: p.id }, onclick: () => { this.game.dispatch({ type: 'label_decline', pitchId: p.id }); this.showFinance(); } }, t('label.decline')),
            h('button.big-btn.mint.small', { dataset: { labelFund: p.id }, disabled: !!block, title: block ? t(`error.${block}`) : '', onclick: () => {
              const r = this.game.dispatch({ type: 'label_fund', pitchId: p.id });
              if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
              this.services.save();
              this.showFinance();
            } }, t('label.fund', { ask: p.ask }))));
      }),
      active.length ? h('div.label-list', null, h('div.fin-head', null, h('span', null, t('label.active'))),
        ...active.map((b) => h('div.fin-line', null, h('span', null, t('label.pitch', { game: b.game, team: b.team })), h('span.v', null, t('label.out_in', { days: Math.max(1, b.releaseDay - s.day) }))))) : null,
      done.length ? h('div.label-list', null, h('div.fin-head', null, h('span', null, t('label.history'))),
        ...done.map((b) => h('div.fin-line', null, h('span', null, t('label.pitch', { game: b.game, team: b.team })), h(`span.v${(b.returned ?? 0) < b.ask ? '.neg' : ''}`, null, t('label.result', { score: b.score!, back: b.returned ?? 0, ask: b.ask }))))) : null,
    );
  }

  /** HW (D-189): the studio's engine — its version, how it ages, who licenses it — and its next version. */
  private engineBox(days: (work: number) => number): HTMLElement | null {
    const s = this.state;
    const e = s.company.engine;
    if (!e) return techUnlock(s, 'own_engine') || !hwBranchesOpen(s) ? null : h('p.hint', { id: 'research-engine' }, t('research.engine_none'));
    const behind = engineBehind(s);
    const block = researchBlock(s, ENGINE_VERSION);
    return h('div.section.engine', { id: 'research-engine' },
      h('p', null, icon('code', 16), ` ${t('research.engine', { version: e.version, gen: e.gen })}`),
      h('p.d', null, t('research.engine_quality', { q: engineQuality(s).toFixed(2), cap: engineCapacity(s).toFixed(2) })),
      behind ? h('p.warn', null, t('research.engine_behind', { n: behind })) : null,
      e.licensees?.length ? h('p.d', null, t('research.engine_licensees', { n: e.licensees.length, money: e.licenceEarned ?? 0 })) : null,
      block !== 'engine_current' ? h('button.big-btn.mint.small', { id: 'engine-version', disabled: !!block, title: block ? t(`error.${block}`) : '', onclick: () => {
        const res = this.game.dispatch({ type: 'start_research', techId: ENGINE_VERSION });
        if (!res.ok) return this.toast(t(`error.${res.error}`));
        this.closeModal(true);
      } }, t('research.engine_version', { cost: researchCost(s, ENGINE_VERSION), days: days(researchWork(s, ENGINE_VERSION)) })) : null);
  }

  /** EC (D-197): «needs experience: graphics level 2 (you have level 1)». */
  private knowNeedText(need: { area: string; level: number }): string {
    return `${t('know.needs', { area: need.area, level: need.level })} ${t('know.needs_have', { have: knowLevel(this.state, need.area as KnowArea) })}`;
  }

  /** EC (D-197): the studio's know-how, folded — level per area, what it gives now, how it grows. */
  private knowBox(): HTMLElement | null {
    const s = this.state;
    const rows = knowHow(s);
    const sp = s.company.genreSpecialty ?? null;
    const gives = (area: string, level: number): string => {
      if (!level) return '';
      const pct = (per: number) => Math.round(per * level * 100);
      switch (area) {
        case 'graphics': return t('know.gives.graphics', { n: pct(KNOW.graphicsWork) });
        case 'hardware': return t('know.gives.hardware', { n: pct(KNOW.hardwareWork) });
        case 'platforms': return t('know.gives.platforms', { n: pct(KNOW.platformsWork) });
        case 'production': return t('know.gives.production', { n: pct(KNOW.productionWork) });
        case 'marketing': return t('know.gives.marketing', { n: pct(KNOW.marketingHype) });
        default: return t('know.gives.family', { n: KNOW.familyScore * level });
      }
    };
    const how = (area: string) => t(`know.how.${(KNOW_SKILLS as readonly string[]).includes(area) ? area : 'family'}`);
    return this.more('research-know', t('know.title'),
      h('p.sub', null, t('know.intro')),
      sp ? h('p.hint', { id: 'know-specialty' }, icon('star', 16), ` ${t('know.specialty', { family: sp })}`) : null,
      rows.length ? h('div.know-list', null, ...rows.map((r) => h('div.know-row', { dataset: { know: r.area, level: String(r.level) }, title: how(r.area) },
        h('div.t', null, t('know.area', { area: r.area })),
        h('div.row', null, h(`span.chip${r.level ? '.good' : ''}`, null, t('know.level', { level: r.level })), h('span.chip', null, r.next ? t('know.next', { n: r.next }) : t('know.top'))),
        r.level ? h('div.d', null, gives(r.area, r.level)) : h('div.d', null, how(r.area))))) : h('p.hint', null, t('know.empty')));
  }

  showResearch(selected?: string): void {
    const s = this.state;
    const r = s.research;
    const idle = idleTools(s);
    const days = (work: number) => labDays(work); // D-230: the lab's days, whoever is in the team
    const hwOpen = hwBranchesOpen(s);
    const branches = TECH_BRANCHES.filter((b) => hwOpen || !HW_BRANCHES.includes(b));
    const sp = studioSpecialty(s);
    const fresh = newTools(s).filter((id) => s.progress?.techs?.includes(id)); // B5 (D-208): presented, not built yet
    // D-230: a map of the research — each branch a column, its tools by tier (basic, advanced, cutting-edge),
    // joined by a line to what they open. A box's state reads at a glance: owned, can start, needs something
    // first, in the lab now. Tapping one shows what it does and its button below.
    const state = (id: string) => {
      const lvl = techLevel(s, id);
      if (r?.techId === id) return 'now';
      const b = researchBlock(s, id);
      if (lvl >= 2 || b === 'tech_maxed') return 'done';
      if (lvl) return 'owned';
      return b === null || b === 'not_enough_money' || b === 'no_reserve' || b === 'research_in_progress' ? 'ready' : 'locked';
    };
    const firstPick = selected ?? r?.techId ?? fresh[fresh.length - 1] ?? TECHS.find((x) => branches.includes(x.branch) && state(x.id) === 'ready')?.id ?? TECHS[0]!.id;
    let pick = firstPick;
    const detail = h('div.tech-detail', { id: 'tech-detail' });
    const drawDetail = () => {
      clear(detail);
      const tech = getTech(pick);
      const lvl = techLevel(s, tech.id);
      const block = researchBlock(s, tech.id);
      const need = block === 'tech_requires' ? t('research.needs', { tools: (tech.requires ?? []).filter((id) => techLevel(s, id) < 1).map((id) => t(`tech.${id}.name`)).join(', ') })
        : block === 'tech_office' ? t(`research.needs_office.${tech.office}`) : block === 'tech_needs_know' ? this.knowNeedText(tech.needsKnow!) : block === 'tech_later' ? t('research.later_branches') : null;
      detail.dataset.techInfo = tech.id;
      detail.append(...[
        h('div.t', null, icon(lvl ? 'star' : 'flask', 18), ` ${t(`tech.${tech.id}.name`)}`, h(`span.chip${lvl ? '.good' : ''}`, null, t(`research.level.${lvl}`)), fresh.includes(tech.id) && !lvl ? h('span.chip.good', null, t('tech.new')) : null),
        h('div.d', null, t(`tech.${tech.id}.desc`)),
        tech.unlocks ? h('div.d.opens', null, t('research.opens', { what: t(`tech.unlock.${tech.unlocks}`) })) : null,
        need ? h('div.hint', { dataset: { need: block! } }, need) : null,
        lvl ? h('div.row', null, h('span.chip', null, t('research.upkeep', { upkeep: tech.upkeep })),
          idle.includes(tech.id) ? h('span.chip.warn', { dataset: { idle: tech.id } }, t('research.idle', { cost: SIM_CONFIG.tree.idleSeat * s.empirians.length })) : null) : null,
        idle.includes(tech.id) ? h('div.hint', null, t('research.idle_why', { games: SIM_CONFIG.tree.idleGames, people: s.empirians.length })) : null,
        r?.techId === tech.id ? null : block === 'tech_maxed' || block === 'tech_requires' || block === 'tech_office' || block === 'tech_needs_know' || block === 'tech_later' ? null
          : h('button.big-btn.mint', { dataset: { research: tech.id }, disabled: !!block, title: block ? t(`error.${block}`) : '', onclick: () => {
            const res = this.game.dispatch({ type: 'start_research', techId: tech.id });
            if (!res.ok) return this.toast(t(`error.${res.error}`));
            this.toast(t('research.started', { tech: tech.id, days: days(researchWork(s, tech.id)) }), 'flask');
            this.showResearch(tech.id);
          } }, t(lvl ? 'research.refine' : 'research.start', { cost: researchCost(s, tech.id), days: days(researchWork(s, tech.id)) })),
        block && block !== 'tech_maxed' && block !== 'tech_requires' && block !== 'tech_office' && block !== 'tech_needs_know' && block !== 'tech_later' ? h('div.hint', null, t(`error.${block}`)) : null,
      ].filter((x): x is HTMLDivElement | HTMLButtonElement => !!x));
      for (const b of map.querySelectorAll<HTMLElement>('.tech-node')) { b.classList.toggle('picked', b.dataset.tech === pick); b.setAttribute('aria-pressed', String(b.dataset.tech === pick)); }
    };
    const node = (tech: (typeof TECHS)[number]) => {
      const st = state(tech.id);
      const lvl = techLevel(s, tech.id);
      const sub = st === 'now' ? t('research.node.now', { days: Math.max(1, Math.ceil((r!.work - r!.done) / SIM_CONFIG.tree.labPointsPerDay)) })
        : st === 'owned' || st === 'done' ? t(`research.level.${lvl}`)
        : st === 'ready' ? t('research.start_short', { cost: researchCost(s, tech.id), days: days(researchWork(s, tech.id)) })
        : t('research.node.locked');
      return h(`button.tech-node.${st}${lvl ? '.owned' : ''}${fresh.includes(tech.id) && !lvl ? '.fresh' : ''}`, { dataset: { tech: tech.id, tier: String(tech.tier) }, 'aria-pressed': 'false', onclick: () => { pick = tech.id; drawDetail(); } },
        h('span.n', null, icon(st === 'now' ? 'flask' : lvl ? 'star' : st === 'locked' ? 'key' : 'idea', 14), ' ', t(`tech.${tech.id}.name`)),
        h('span.s', null, sub),
        st === 'now' ? h('span.bar.mini', null, h('i', { style: { width: `${Math.round(Math.min(1, r!.done / r!.work) * 100)}%` } })) : null);
    };
    const map = h('div.tech-map', { id: 'research-map', role: 'group', 'aria-label': t('research.map') },
      ...branches.map((branch) => h('div.tech-col.tech-branch', { dataset: { branch } },
        h('h3', null, t(`tech.branch.${branch}`)),
        ...([1, 2, 3] as const).map((tier) => {
          const list = TECHS.filter((x) => x.branch === branch && x.tier === tier);
          return list.length ? h(`div.tech-tier.t${tier}`, { dataset: { tier: String(tier) } }, ...list.map(node)) : null;
        }))));
    // G3 (D-234): research is a screen of its own — the office disappears, the map takes the whole screen, and a
    // clear «Back to the office» leads out. Top: the lab and the money; middle: the map; beside it (below on an
    // upright phone): the picked tool. The engine and the studio's experience fold under «More».
    const labLine = r
      ? h('div.rs-lab.busy', { id: 'research-now' }, icon('flask', 18), h('span', null, t('research.working_days', { tech: r.techId, days: Math.max(1, Math.ceil((r.work - r.done) / SIM_CONFIG.tree.labPointsPerDay)) })),
        h('div.bar.contract', null, h('i', { style: { width: `${Math.round(Math.min(1, r.done / r.work) * 100)}%` } })),
        h('button.big-btn.ghost.small', { onclick: () => { this.game.dispatch({ type: 'cancel_research' }); this.showResearch(); } }, t('research.cancel')))
      : h('div.rs-lab.free', { id: 'research-free' }, icon('flask', 18), h('span', null, t('research.lab_free')));
    const card = h('div.card.research-screen', { id: 'research-card' }, this.closeBtn(),
      h('header.rs-top', null,
        h('button.big-btn.ghost.rs-back', { id: 'research-back', onclick: () => this.closeModal(true) }, '‹ ', t('research.back')),
        h('div.rs-title', null, h('h2', null, icon('flask', 22), ' ', t('research.title')), h('p.sub', { id: 'research-lab' }, t('research.lab'))),
        h('div.rs-money', { id: 'research-money' }, icon('coin', 18), h('b', null, fmtMoney(s.company.money)))),
      // D-212: the screen's body is its one scroller on a phone (sideways or upright); a wide screen keeps two columns.
      h('div.rs-body.sheet-body', null,
        h('div.rs-main', null,
          labLine,
          // D-151: tools none of the latest games used cost licences for nothing.
          idle.length ? h('p.warn', { id: 'research-idle' }, t('research.idle_total', { n: idle.length, cost: idleToolsCost(s) })) : null,
          h('div.section.rs-tree', { id: 'research-tree' },
            h('div.rs-tree-head', null, h('div.label', null, t('research.map')),
              h('div.tech-legend', null, ...(['ready', 'owned', 'locked', 'now'] as const).map((k) => h(`span.lg.${k}`, null, t(`research.legend.${k}`))))),
            map,
            hwOpen ? null : h('p.hint', { id: 'research-later' }, t('research.later_branches')))),
        h('aside.rs-side', null,
          detail,
          sp ? h('p.hint', { id: 'research-specialty' }, icon('star', 16), ` ${t('research.specialty', { branch: t(`tech.branch.${sp}`) })}`) : h('p.hint', null, t('research.specialty_none')),
          this.engineBox(days),
          this.knowBox())),
    );
    this.openModal('research', card, { cls: 'screen' });
    drawDetail();
    // The picked box in view: only the map scrolls sideways (scrollIntoView would also move the screen around it).
    const picked = map.querySelector<HTMLElement>('.tech-node.picked');
    if (picked) { const a = map.getBoundingClientRect(), b = picked.getBoundingClientRect(); map.scrollLeft += b.left - a.left - (a.width - b.width) / 2; }
  }

  /**
   * Moving to the next building (AW.E.1; Prerelease 1, D-132): what it gives, what it
   * costs, and what to do with the furniture. Opened by hand or from the studio's own
   * proposal — which can be postponed or declined, and is then not insisted on.
   */
  showExpand(): void {
    const s = this.state;
    const size = s.office.size ?? 'room';
    const next = NEXT_SIZE[size];
    if (!next) return;
    const spec = OFFICE_SIZES[next];
    const cur = OFFICE_SIZES[size];
    const offer = s.office.moveOffer?.to === next ? s.office.moveOffer : undefined;
    const st = moveStatus(s)!;
    const blockedBy = st.reqs.find((r) => !r.ok);
    const loose = s.office.items.filter(movable);
    const refund = loose.reduce((a, it) => a + Math.round(getItemDef(it.defId).price * SELL_REFUND), 0);
    let furniture: 'keep' | 'store' | 'sell' = 'keep';
    const choice = (k: 'keep' | 'store' | 'sell') => h(`button.move-choice${k === furniture ? '.on' : ''}`, { dataset: { moveFurniture: k }, 'aria-pressed': String(k === furniture), onclick: (ev: Event) => {
      furniture = k;
      for (const b of (ev.currentTarget as HTMLElement).parentElement!.children) { b.classList.toggle('on', (b as HTMLElement).dataset.moveFurniture === k); b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.moveFurniture === k)); }
    } }, h('b', null, t(`move.furniture.${k}`)), h('span', null, t(`move.furniture.${k}.d`, { n: loose.length, refund })));
    const answer = (a: 'postpone' | 'decline') => {
      const r = this.game.dispatch({ type: 'answer_move', answer: a });
      if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
      this.closeModal(true);
      this.renderHud(true);
      this.toast(t(`move.answer.${a}`), a === 'postpone' ? 'calendar' : 'heart');
    };
    const card = h('div.card.narrow.expand', null, this.closeBtn(),
      h('h2', null, t(`expand.title.${next}`)),
      offer ? h('p.move-reason', { id: 'move-reason' }, t(`move.reason.${offer.reason}`)) : null,
      h('p.sub', null, t(`expand.sub.${next}`)),
      h('ul.expand-list', null,
        h('li', null, t('expand.space', { w: spec.w, d: spec.d, cw: s.office.w || cur.w, cd: s.office.d || cur.d })),
        h('li', null, t('expand.people', { n: spec.maxEmployees + 1 })),
        // D-222: how much more floor.
        h('li', null, t('expand.area', { x: fmtNum1((spec.w * spec.d) / Math.max(1, (s.office.w || cur.w) * (s.office.d || cur.d))) })),
        h('li', { id: 'move-furnished' }, this.welcomeLine(next)),
        h('li', null, t('move.always_kept')),
        h('li', null, t('expand.rent', { rent: spec.rent })),
      ),
      this.moveReqs(),
      loose.length ? h('div.move-furniture', null,
        h('div.t', null, t('move.furniture.title')),
        h('div.move-choices', { id: 'move-furniture' }, choice('keep'), choice('store'), choice('sell'))) : null,
      h('div.actions', null,
        offer ? h('button.big-btn.ghost', { id: 'move-decline', onclick: () => answer('decline') }, t('move.decline')) : null,
        offer ? h('button.big-btn.ghost', { id: 'move-postpone', onclick: () => answer('postpone') }, t('expand.later')) : h('button.big-btn.ghost', { onclick: () => this.closeModal(true) }, t('expand.later')),
        h('button.big-btn.mint', { id: 'expand-confirm', disabled: !st.ok, title: blockedBy ? t(`error.move_${blockedBy.id}`) : '', onclick: () => {
          const r = this.game.dispatch({ type: 'move_office', furniture });
          if (!r.ok) return this.toast(t(`error.${r.error}`), 'alert');
          this.closeModal(true);
          this.services.save();
          this.renderHud(true);
          this.toast(t('expand.done'), 'star');
          this.moveQuotes(next);
        } }, t('expand.confirm', { price: spec.price })),
      ),
    );
    this.openModal('expand', card);
  }

  /** D-228: what the new building comes furnished with («2 more desks and Rest corner»). */
  private welcomeLine(next: OfficeSize): string {
    const kits = WELCOME_KITS[next];
    const desks = kits.reduce((n, k) => n + (getKit(k)?.parts.filter((p) => getItemDef(p.defId).category === 'desk').length ?? 0), 0);
    const parts = [...(desks ? [t('expand.furnished.desks', { n: desks })] : []), ...kits.filter((k) => k !== 'desk_pair').map((k) => t(`kit.${k}.name`).toLowerCase())];
    const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')}${t('expand.furnished.and')}${parts[parts.length - 1]}` : parts.join('');
    return t('expand.furnished', { list });
  }

  /** D-141: what the next building takes — each requirement ticked or not, and never a dead end. */
  private moveReqs(): HTMLElement {
    const st = moveStatus(this.state)!;
    const line = (r: MoveRequirement) => {
      const text = r.id === 'cooldown' ? (r.ok ? t('move.req.cooldown.ok') : t('move.req.cooldown', { days: r.need - r.have })) : t(`move.req.${r.id}`, { have: r.have, need: r.need });
      return h(`li.${r.ok ? 'ok' : 'no'}`, { dataset: { req: r.id } }, h('b', { 'aria-hidden': 'true' }, r.ok ? '✓' : '✗'), h('span', null, text));
    };
    return h('div.move-reqs', { id: 'move-reqs' },
      h('div.t', null, t('move.reqs.title')),
      h('ul', null, ...st.reqs.filter((r) => r.id !== 'games' || r.need > 0).map(line)),
      h('p.hint', null, st.ok ? t('move.reqs.ok') : t('move.reqs.hint')));
  }

  /** After a move, two of the team say what they think of the new place (no window). */
  private moveQuotes(to: string): void {
    const people = this.state.empirians;
    const n = Number(t(`move.quote.${to}.n`)) || 0;
    if (!n) return;
    // Who speaks and what they say depends on the day (stable on a reload, no randomness in the sim).
    const d = this.state.day;
    const picks = people.length > 1 ? [people[d % people.length]!, people[(d + 1) % people.length]!] : [people[0]!];
    picks.forEach((e, i) => setTimeout(() => this.toast(t('move.quote', { name: e.nickname || e.name, text: t(`move.quote.${to}.${(d + i) % n}`) }), 'chat', { level: 'info' }), 1600 + i * 2200));
  }

  /** Help (AW.A): short guide by topic, keyboard shortcuts on desktop, restart the tutorial. */
  showHelp(): void {
    const s = this.state;
    const desk = matchMedia('(pointer: fine)').matches;
    const topic = (k: string, ic: IconName) => h('div.help-topic', null, h('div.t', null, icon(ic, 18), t(`help.${k}.title`)), h('div.d', null, t(`help.${k}.text`)));
    const card = h('div.card.wide.help', null, this.closeBtn(),
      h('h2', null, t('help.title')),
      h('p.sub', null, t('help.sub')),
      h('div.help-grid', null,
        topic('games', 'rocket'), topic('time', 'clock'), topic('energy', 'sweat'), topic('decisions', 'idea'),
        topic('sales', 'coin'), topic('finance', 'coin'), topic('office', 'decor'), topic('team', 'team'), topic('relations', 'heart'), topic('debt', 'code'), topic('fame', 'star'), topic('profiles', 'rocket'), topic('story', 'star'),
        // 0.31.0 (block 25): what the studio has discovered so far, explained as it appears (no spoilers, D-062).
        ...([['contracts', 'contracts', 'coin'], ['products', 'products', 'box'], ['newspaper', 'marketing', 'rocket'], ['studio', 'identity', 'idea'], ['teams', 'teams', 'team'], ['research', 'research', 'idea'], ['bigproduction', 'bigproduction', 'star'], ['platforms', 'platforms', 'box'], ['label', 'label', 'box']] as const).filter(([u]) => unlocked(s, u)).map(([, k, ic]) => topic(k, ic)),
        // 0.33.0 (D-096): the community, once there is one.
        (s.company.community?.members ?? 0) >= 1 ? topic('community', 'heart') : null,
      ),
      desk ? h('p.hint', null, t('menu.shortcuts')) : null,
      h('div.actions', null,
        h('button.big-btn.ghost', { id: 'help-restart-tutorial', onclick: () => {
          this.game.dispatch({ type: 'tutorial', action: 'restart' });
          this.closeModal(true);
          this.toast(t('tut.restarted'), 'star');
        } }, s.tutorial.active ? t('help.tutorial_restart_active') : t('help.tutorial_restart')),
        h('button.big-btn.mint', { onclick: () => this.closeModal(true) }, t('common.close')),
      ),
    );
    this.openModal('help', card);
  }

  isModalOpen(): boolean {
    return !!this.modal;
  }
}

function rnd(n: number): number {
  return Math.floor(Math.random() * n);
}
