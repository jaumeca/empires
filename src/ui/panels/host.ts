/**
 * 0.45.0 (E2): what a panel moved out of gameUI.ts may use — the state to read, the game to send
 * commands to, the office view, and the UI's shared pieces (notices, sounds, windows). Panels keep no
 * state of their own: they are rebuilt from the game state each time they open.
 */
import type { Game } from '../../sim/game';
import type { GameState } from '../../sim/model/state';
import type { OfficeScene } from '../../render/officeScene';
import type { IconName } from '../../render/icons';
import type { NoticeGo, NoticeLevel } from '../notifications';
import type { Sfx } from '../../audio/sound';

export interface PanelHost {
  readonly state: GameState;
  readonly game: Game;
  readonly scene: OfficeScene;
  toast(text: string, ic?: IconName, opts?: { level?: NoticeLevel; go?: NoticeGo }): void;
  sfx(s: Sfx): void;
  renderHud(force?: boolean): void;
  closeBtn(): HTMLElement;
  closeModal(resume?: boolean): void;
  openModal(kind: string, card: HTMLElement, opts?: { pause?: boolean; cls?: string }): void;
  showPets(focus?: string, confirmHome?: string, watch?: boolean): void;
  /** B1 (D-204): time runs (at the speed it had) so an action can be seen, even from a pausing window. */
  watchTime(): void;
  /** UX (D-169): the head of a destination window (its tabs; in the Studio, the goal and the notices). */
  hubHead(group: 'studio' | 'games', current: string): HTMLElement;
  /** UX (D-173): a «more» fold, closed by default, remembered per browser. */
  more(id: string, label: string, ...content: (Node | string | null | undefined | false)[]): HTMLElement;
}
