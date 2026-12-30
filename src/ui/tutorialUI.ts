import type { Command, CommandResult } from '../sim/commands';
import type { GameState } from '../sim/model/state';
import { getFounder } from '../sim/state';
import { currentStep, guideMoment, tutorialProgress, type GuideMoment, type TutorialStep } from '../sim/systems/tutorial';
import type { OfficeScene } from '../render/officeScene';
import { iconUrl, type IconName } from '../render/icons';
import { CATALOGS, t } from '../i18n/i18n';
import { h } from './dom';
import { SIM_CONFIG } from '../sim/config';

const icon = (name: IconName, size = 22) => h('img.px', { src: iconUrl(name, 32), width: size, height: size, alt: '' });
const hasKey = (k: string) => k in CATALOGS.es;

/**
 * In-game tutorial (AW.A): a small coach card that never blocks the game, a
 * glow on the button to use and, for things in the office, a bouncing pointer.
 * Progress lives in the game state (systems/tutorial.ts); this only shows it.
 * Hidden while a decision or any unrelated window is open.
 */
export interface TutorialHost {
  state(): GameState;
  dispatch(cmd: Command): CommandResult;
  modalKind(): string;
  decorActive(): boolean;
  /** 0.43.0: the main menu is on screen (the guide waits until the player is in the game). */
  inTitle?(): boolean;
  toast(text: string, ic?: IconName): void;
  /** B6 (D-209): opens the place a milestone guide is about. */
  goMoment?(m: GuideMoment): void;
}

interface StepView {
  text: string;
  /** CSS selector of the UI element to highlight. */
  target?: string;
  /** Office thing to point at. */
  world?: { empirian?: string; item?: string };
  /** Info step: completed with a button. */
  ok?: boolean;
}

export function finePointer(): boolean {
  try { return matchMedia('(pointer: fine)').matches; } catch { return false; }
}

export class TutorialUI {
  private card: HTMLElement | null = null;
  private arrow: HTMLElement | null = null;
  private key = '';
  private glowing: Element | null = null;
  private view: StepView | null = null;

  constructor(private root: HTMLElement, private scene: OfficeScene, private host: TutorialHost) {}

  /** Records a UI-only fact for the tutorial (e.g. "opened an Empirian card"). */
  mark(step: TutorialStep): void {
    const s = this.host.state();
    if (s.tutorial.active && !s.tutorial.marks.includes(step)) this.host.dispatch({ type: 'tutorial', action: 'mark', step });
  }

  private viewFor(step: TutorialStep, s: GameState, modal: string): StepView | null {
    const shown = (sel: string) => { const el = document.querySelector(sel) as HTMLElement | null; return !!el && el.offsetParent !== null; };
    const desk = finePointer();
    const k = (base: string) => t(desk && hasKey(`${base}_desktop`) ? `${base}_desktop` : base, { name: s.setupComplete ? getFounder(s).name : '' });
    const shelf = s.office.items.find((i) => i.defId === 'bookshelf');
    switch (step) {
      case 'founder': return modal === 'creator' ? { text: k('tut.founder'), target: '#start-game' } : null;
      case 'meet': return { text: k('tut.meet'), world: { empirian: s.founderId } };
      case 'speed': return { text: k('tut.speed'), target: '.speeds' };
      case 'first_game':
        if (modal === 'new-project') return { text: k('tut.plan'), target: '#start-project' };
        if (modal === 'work') return { text: k('tut.first_game'), target: '#choose-game' };
        return { text: k('tut.first_game'), target: '#hud-new-project' };
      case 'progress': return { text: k('tut.progress'), target: '.project-pill' };
      case 'decision': return { text: k('tut.decision') };
      case 'release': return { text: k('tut.release'), target: document.getElementById('hud-release') ? '#hud-release' : '.project-pill' };
      case 'reviews':
        if (modal.startsWith('results:')) return { text: k('tut.reviews_open') };
        return { text: k('tut.reviews'), world: shelf ? { item: shelf.uid } : undefined };
      // UX (D-169): on a phone the destinations live behind «Menú»; the guide points there, then inside.
      case 'decorate':
        // B6 (D-209): the first piece is the guide's gift (until it is used).
        if (!s.tutorial.gift) {
          const g = (base: string) => t(desk && hasKey(`${base}_desktop`) ? `${base}_desktop` : base, { max: SIM_CONFIG.tutorial.giftMax });
          if (this.host.decorActive()) return { text: g('tut.gift_open') };
          return { text: g('tut.gift'), target: '#hud-decor' };
        }
        if (this.host.decorActive()) return { text: k('tut.decorate_open') };
        return { text: k('tut.decorate'), target: '#hud-decor' };
      case 'story': return modal === 'story' ? null : { text: k('tut.story'), world: shelf ? { item: shelf.uid } : undefined };
      case 'hiring':
        // D-212: the Studio's Summary offers the first candidate; Team has all of them.
        if (modal === 'overview') return { text: k('tut.hiring'), target: shown('#hub-hire') ? '#hub-hire' : '[data-sec-tab="team"]', ok: true };
        if (modal === 'team') return { text: k('tut.hiring'), ok: true };
        return { text: k('tut.hiring'), target: '#hud-studio', ok: true };
    }
  }

  /** Windows during which a step may still show (everything else hides the coach). */
  private allowedWith(step: TutorialStep, modal: string): boolean {
    if (!modal) return true;
    if (modal === 'decision') return false;
    return (step === 'founder' && modal === 'creator') || (step === 'first_game' && (modal === 'new-project' || modal === 'work'))
      || (step === 'reviews' && modal.startsWith('results:')) || (step === 'meet' && modal === 'empirian')
      || (step === 'hiring' && (modal === 'overview' || modal === 'team'));
  }

  /** Per frame (cheap): rebuilds the card only when the step or context changes. */
  frame(): void {
    const s = this.host.state();
    const step = currentStep(s);
    if (s.tutorial.active && step === null && s.setupComplete) {
      this.host.dispatch({ type: 'tutorial', action: 'finish' });
      this.host.toast(t('tut.finished'), 'star');
    }
    const modal = this.host.modalKind();
    // B6 (D-209): once the first guide is done (or skipped), it comes back once at each milestone — only with no window open.
    const moment = !step || !s.tutorial.active ? guideMoment(s) : null;
    if (moment && !modal && !this.host.decorActive() && !this.host.inTitle?.()) {
      const mk = `moment|${moment}`;
      if (this.card && !this.card.isConnected) this.key = '#';
      if (mk !== this.key) { this.key = mk; this.view = null; this.renderMoment(moment); }
      this.place();
      return;
    }
    const show = step && !s.pendingDecision && !this.host.inTitle?.() && this.allowedWith(step, modal) && (!this.host.decorActive() || step === 'decorate');
    const v = show && step ? this.viewFor(step, s, modal) : null;
    const key = v ? `${step}|${v.text}|${v.target ?? ''}|${modal}` : '';
    // A window rebuilt its content (or closed): place the guide again.
    if (this.card && !this.card.isConnected) this.key = '#';
    if (key !== this.key) {
      this.key = key;
      this.view = v;
      this.render(step, v);
    }
    this.place();
  }

  /** True while the coach is guiding (the founder's own speech bubble stays quiet). */
  get visible(): boolean {
    return !!this.card;
  }

  private render(step: TutorialStep | null, v: StepView | null): void {
    this.card?.remove();
    this.card = null;
    this.spot = '';
    this.glowing?.classList.remove('tut-target');
    this.glowing = null;
    if (!v || !step) { this.arrow?.remove(); this.arrow = null; return; }
    const p = tutorialProgress(this.host.state());
    // With a window open, the guide sits inside it (never on top of its controls).
    const host = this.host.modalKind() ? document.querySelector<HTMLElement>('.backdrop .card') : null;
    this.card = h(`div.coach${host ? '.inline' : ''}`, { id: 'tutorial-coach', dataset: { step } },
      h('div.coach-head', null, icon('star', 16), t('tut.header', { n: Math.min(p.total, p.done + 1), total: p.total })),
      h('div.coach-text', null, v.text),
      h('div.coach-actions', null,
        v.ok ? h('button.big-btn.mint.small', { id: 'tutorial-ok', onclick: () => this.mark(step) }, t('tut.ok')) : null,
        h('button.link', { id: 'tutorial-skip', onclick: () => { this.host.dispatch({ type: 'tutorial', action: 'skip' }); this.host.toast(t('tut.skipped'), 'alert'); } }, t('tut.skip')),
      ),
    );
    // D-212: in a panel, at the top of what scrolls (its head and tabs stay above).
    const into = host?.querySelector<HTMLElement>(':scope > .sheet-body') ?? host;
    if (into) into.insertBefore(this.card, into.querySelector(':scope > h2')?.nextSibling ?? into.firstChild);
    else this.root.append(this.card);
    if (v.world && !this.arrow) {
      this.arrow = h('div.tut-arrow');
      this.root.append(this.arrow);
    } else if (!v.world) { this.arrow?.remove(); this.arrow = null; }
  }

  /** B6 (D-209): a milestone guide — what is new and a button that takes the player there. */
  private renderMoment(m: GuideMoment): void {
    this.render(null, null);
    const done = () => this.host.dispatch({ type: 'tutorial', action: 'moment', step: m });
    this.card = h('div.coach.moment', { id: 'guide-moment', dataset: { moment: m } },
      h('div.coach-head', null, icon('star', 16), t('guide.header')),
      h('div.coach-text', null, t(`guide.${m}`)),
      h('div.coach-actions', null,
        h('button.big-btn.mint.small', { id: 'guide-go', onclick: () => { done(); this.host.goMoment?.(m); } }, t('guide.go')),
        h('button.link', { id: 'guide-later', onclick: () => done() }, t('guide.later'))));
    this.root.append(this.card);
    // A milestone card keeps clear of the game's controls too (the project's pill, «Publicar», the bars).
    queueMicrotask(() => this.keepClear());
  }

  /** The HUD was rebuilt: highlight the new button right away. */
  reglow(): void {
    this.place();
    if (!this.view && this.card) queueMicrotask(() => this.keepClear()); // a milestone card: the HUD may have moved
  }

  /**
   * B3 (D-206, point 14): the card never covers what it asks to tap. It keeps clear of the
   * highlighted button, the arrow over the office, the decoration bars and the piece
   * being placed, trying the free corners in turn (bottom left first, as before).
   */
  private spot = '';
  private keepClear(): void {
    const card = this.card;
    if (!card || card.classList.contains('inline')) return;
    type Box = { left: number; top: number; right: number; bottom: number; w: number };
    const avoid: Box[] = [];
    const pad = (r: { left: number; top: number; right: number; bottom: number }, m: number, w = 10): Box => ({ left: r.left - m, top: r.top - m, right: r.right + m, bottom: r.bottom + m, w });
    if (this.glowing) { const r = this.glowing.getBoundingClientRect(); if (r.width || r.height) avoid.push(pad(r, 6)); }
    if (this.arrow && this.arrow.style.display !== 'none') { const r = this.arrow.getBoundingClientRect(); avoid.push({ left: r.left - 60, right: r.right + 60, top: r.top - 40, bottom: r.bottom + 90, w: 10 }); }
    // D-212: nor the game's own controls at the bottom (the project's pill, «Publicar»).
    for (const el of document.querySelectorAll('.hud-bottom > :not(.sales-card)')) { const r = el.getBoundingClientRect(); if (r.width && r.height) avoid.push(pad(r, 4)); } // D-224: the line of sales is text, the guide may cover it
    if (this.host.decorActive()) {
      for (const el of document.querySelectorAll('.decor-top, .decor-dock, .decor-cat-panel, .decor-place')) { const r = el.getBoundingClientRect(); if (r.height) avoid.push(pad(r, 4)); }
      const g = this.scene.ghostScreenRect?.();
      if (g) avoid.push(pad(g, 8, 1)); // the piece matters less than the buttons: covered only if nothing else is free
    }
    const W = window.innerWidth, H = window.innerHeight;
    // D-214: the decorating panel stands at the left, full height: the card narrows to fit in the room beside it.
    const side = this.host.decorActive() ? document.querySelector('.decor-panel:not(.collapsed):not(.away)')?.getBoundingClientRect() : null;
    const room = side && side.height > H / 2 && side.left < W / 2 ? Math.floor(W - side.right - 20) : 0;
    const narrow = room >= 220 ? `${room}px` : '';
    if (card.style.maxWidth !== narrow) { card.style.maxWidth = narrow; this.spot = ''; }
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const hud = document.querySelector('.hud-top')?.getBoundingClientRect();
    const topY = Math.max(8, (hud && hud.height && hud.height < H / 3 ? hud.bottom : 0) + 8);
    const low = H - ch - 92, m = 16;
    // D-212: never over the bar of sections (at the left in landscape, at the bottom in portrait).
    const rail = document.querySelector('.rail')?.getBoundingClientRect();
    const left = rail && rail.height > H / 2 ? rail.right + 10 : m;
    // …and right beside each thing to keep clear (the decorating panel sits at the left, by the bar).
    const xs = [left, W - cw - m, ...avoid.flatMap((a) => [a.right + 6, a.left - cw - 6])].filter((x) => x >= left - 1 && x + cw <= W - 4);
    // The usual corners first, then right beside each thing to keep clear (above or below it).
    const ys = [low, topY, (H - ch) / 2, ...avoid.flatMap((a) => [a.bottom + 6, a.top - ch - 6])].filter((y) => y >= 4 && y + ch <= H - 4);
    // The stylesheet's own place, measured where it really is (it differs per layout: above the bottom bar upright).
    const st = card.style, prev = { l: st.left, t: st.top, r: st.right, b: st.bottom };
    st.left = st.top = st.right = st.bottom = '';
    const home = card.getBoundingClientRect();
    st.left = prev.l; st.top = prev.t; st.right = prev.r; st.bottom = prev.b;
    const spots: [string, number, number][] = [['bl', home.left, home.top], ...ys.flatMap((y, i) => xs.map((x, j) => [`s${i}${j}`, x, y] as [string, number, number]))];
    const cost = (x: number, y: number) => avoid.reduce((sum, a) => sum + a.w * Math.max(0, Math.min(x + cw, a.right) - Math.max(x, a.left)) * Math.max(0, Math.min(y + ch, a.bottom) - Math.max(y, a.top)), 0);
    let pick = spots[0]!, best = Infinity;
    for (const sp of spots) { const c = cost(sp[1], sp[2]); if (c < best) { best = c; pick = sp; if (c === 0) break; } }
    pick = [pick[0] === 'bl' ? 'bl' : `${Math.round(pick[1])},${Math.round(pick[2])}`, pick[1], pick[2]];
    if (pick[0] === this.spot) return;
    this.spot = pick[0];
    card.dataset.spot = pick[0];
    if (pick[0] === 'bl') { card.style.left = card.style.top = card.style.right = ''; card.style.bottom = ''; return; } // the stylesheet's place
    card.style.bottom = 'auto';
    card.style.left = `${Math.max(8, Math.round(pick[1]))}px`;
    card.style.top = `${Math.max(8, Math.round(pick[2]))}px`;
  }

  private place(): void {
    const v = this.view;
    if (!v) return;
    queueMicrotask(() => this.keepClear());
    if (v.target) {
      const el = document.querySelector(v.target);
      if (el !== this.glowing) {
        this.glowing?.classList.remove('tut-target');
        el?.classList.add('tut-target');
        this.glowing = el;
      }
    }
    if (this.arrow && v.world) {
      const pos = v.world.empirian ? this.scene.empirianScreenPos(v.world.empirian) : v.world.item ? this.scene.itemScreenPos(v.world.item) : null;
      if (pos) {
        this.arrow.style.left = `${pos.x}px`;
        this.arrow.style.top = `${pos.y - 8}px`;
        this.arrow.style.display = '';
      } else this.arrow.style.display = 'none';
    }
  }
}
