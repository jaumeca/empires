/**
 * Domain events emitted by the simulation. The presentation layer consumes them
 * to drive bubbles, animations and notifications. They are never persisted.
 */
export type Severity = 'info' | 'important' | 'decisive';

export type SimEvent =
  | { type: 'day_started'; day: number; severity: 'info' }
  | { type: 'work'; empirianId: string; kind: 'design' | 'tech' | 'test' | 'polish'; amount: number; severity: 'info' }
  | { type: 'bug_created'; empirianId: string; count: number; severity: 'info' }
  | { type: 'bug_found'; empirianId: string; count: number; severity: 'info' }
  | { type: 'bug_fixed'; empirianId: string; count: number; severity: 'info' }
  | { type: 'idea'; empirianId: string; severity: 'info' }
  | { type: 'quality_up'; empirianId: string; severity: 'info' }
  | { type: 'energy_low'; empirianId: string; severity: 'important' }
  | { type: 'phase_changed'; projectId: string; phase: string; severity: 'important' }
  | { type: 'decision_requested'; decisionId: string; severity: 'decisive' }
  | { type: 'decision_resolved'; decisionId: string; optionId: string; severity: 'info' }
  /** G6 (D-236): an activity started (an invitation) and finished. */
  | { type: 'activity_started'; activityId: string; severity: 'info' }
  | { type: 'activity_finished'; activityId: string; severity: 'info' }
  | { type: 'project_started'; projectId: string; severity: 'important' }
  | { type: 'project_released'; projectId: string; severity: 'decisive' }
  | { type: 'sales_week'; projectId: string; units: number; revenue: number; severity: 'info' }
  | { type: 'money_low'; severity: 'important' }
  | { type: 'topics_opened'; topicIds: string[]; severity: 'info' }
  | { type: 'computers_available'; ids: string[]; severity: 'info' }
  | { type: 'open_ended'; projectId: string; days: number; severity: 'info' }
  | { type: 'loan'; what: 'taken' | 'repaid'; amount: number; severity: 'info' }
  /** M5: the weekly bills were paid (salaries, office, living, loans). */
  | { type: 'bills_paid'; salaries: number; office: number; living: number; loans: number; total: number; severity: 'info' }
  /** M5: the next payday is close and the money will not cover it. */
  | { type: 'bills_warning'; day: number; total: number; short: number; severity: 'important' }
  | { type: 'hr_request'; empirianId: string; kind: 'raise' | 'promotion'; severity: 'important' }
  // X6 (D-239): grouped — everyone whose trouble reached the same level this payday (2: a need, 3: urgent, they may leave).
  | { type: 'hr_unhappy'; empirianId: string; why?: 'pay' | 'mood'; level?: 2 | 3; people?: { empirianId: string; why: 'pay' | 'mood' }[]; severity: 'important' }
  | { type: 'hr_reminder'; empirianId: string; severity: 'info' }
  /** B2 (D-205): this payday's raises, all in one (cost of living on an anniversary, or worth more now). */
  | { type: 'salary_auto'; raises: { empirianId: string; from: number; to: number; reason: 'living' | 'worth' }[]; severity: 'info' }
  | { type: 'resigned'; empirianId: string; severity: 'important' }
  | { type: 'meeting_held'; kind: 'lunch' | 'one_on_one' | 'retro'; severity: 'info' }
  | { type: 'red_numbers'; what: 'in' | 'still' | 'out'; days: number; severity: 'important' | 'info' }
  | { type: 'office_changed'; severity: 'info' }
  | { type: 'contract_done'; contractId: string; pay: number; lateDays: number; severity: 'important' }
  | { type: 'client_referral'; clientId: string; offerId: string; severity: 'important' }
  | { type: 'inspiration'; inspirationId: string; empirianId?: string; severity: 'info' }
  | { type: 'award'; category: string; projectId: string; severity: 'important' }
  | { type: 'legacy'; goal: string; severity: 'important' }
  | { type: 'salary_raise'; empirianId: string; salary: number; severity: 'info' }
  | { type: 'community'; what: 'request' | 'fulfilled' | 'ignored' | 'meetup'; projectId?: string; severity: 'info' }
  /** D-238: fans came this week (the HUD counts them up); `milestone`: a milestone reached (its number of fans). */
  | { type: 'fans'; gained: number; total: number; milestone?: number; severity: 'info' }
  | { type: 'year_closed'; year: number; income: number; costs: number; profit: number; tax: number; severity: 'important' }
  | { type: 'research_done'; techId: string; level: number; severity: 'important' }
  /** HW (D-184): the studio reached a new stage. */
  | { type: 'studio_stage'; stage: number; severity: 'important' }
  /** HW (D-189): a new version of the studio's engine is ready. */
  | { type: 'engine_built'; version: number; gen: number; severity: 'important' }
  /** D-218: the studio bought a rival studio. */
  | { type: 'rival_acquired'; companyId: string; price: number; severity: 'important' }
  /** HW (D-186/D-187): the studio's console — development finished and launched, a weekly report, retired. */
  | { type: 'console_launched'; consoleId: string; first: boolean; severity: 'decisive' }
  | { type: 'console_retired'; consoleId: string; severity: 'important' }
  | { type: 'announced'; projectId: string; severity: 'important' }
  | { type: 'surprise'; projectId: string; severity: 'info' }
  | { type: 'work_anniversary'; empirianId: string; years: number; severity: 'info' }
  | { type: 'sales_ended'; projectId: string; severity: 'info' } // B4 (D-207): a game stops selling (its summary can be read)
  | { type: 'support_done'; projectId: string; kind: 'patch' | 'update' | 'remaster' | 'definitive' | 'collection' | 'port' | 'localize'; severity: 'important' }
  | { type: 'product_happening'; projectId: string; kind: string; severity: 'important' }
  | { type: 'empirian_reaction'; empirianId: string; kind: 'promoted' | 'eager' | 'wary' | 'pulled' | 'shuffled' | 'nostalgia'; severity: 'info' }
  | { type: 'museum'; pieceId: string; kind: import('../systems/museum').MuseumKind; severity: 'important' }
  | { type: 'distribution'; kind: 'offer' | 'dropped' | 'launched'; projectId: string; severity: 'important' | 'info' }
  | { type: 'commission'; kind: 'offer' | 'sequel' | 'rights'; severity: 'important' | 'info' }
  | { type: 'label'; what: 'funded' | 'hit' | 'ok' | 'flop'; severity: 'important' | 'info' }
  | { type: 'news'; newsId: string; kind: string; importance: 'major' | 'minor'; severity: 'important' | 'info' }
  | { type: 'coffee'; empirianId: string; severity: 'info' }
  | { type: 'pet'; petId: string; kind: 'adopted' | 'petted' | 'called' | 'home' | 'treat' | 'play'; severity: 'info' }
  | { type: 'skill_up'; empirianId: string; skill: string; level: number; severity: 'important' }
  | { type: 'candidates_arrived'; count: number; severity: 'important' }
  | { type: 'hired'; empirianId: string; severity: 'important' }
  | { type: 'fired'; empirianId: string; severity: 'important' }
  | { type: 'payroll'; total: number; severity: 'info' }
  | { type: 'memory'; memoryId: string; severity: 'info' }
  | { type: 'empirian_changed'; empirianId: string; severity: 'info' }
  | { type: 'office_expanded'; size: string; severity: 'important' }
  | { type: 'move_available'; to: string; severity: 'info' }
  | { type: 'move_proposed'; to: string; reason: 'team' | 'success'; severity: 'important' }
  | { type: 'prototype_validated'; projectId: string; severity: 'info' }
  | { type: 'routine'; empirianId: string; kind: 'drink' | 'rest' | 'chat'; partnerId?: string; mentoring?: boolean; severity: 'info' }
  | { type: 'unlock'; unlockId: import('../model/state').UnlockId; severity: 'important' }
  /** B5 (D-208): a tool that opens a possibility can now be researched (presented once). */
  | { type: 'tech_available'; techId: string; severity: 'info' }
  | { type: 'fame'; aspect: import('../model/state').FameAspect; level: 'great' | 'poor' | 'recovered'; severity: 'important' }
  | { type: 'relation'; a: string; b: string; kind: import('../model/state').RelationKind; severity: 'info' }
  | { type: 'achievement'; achievementId: string; itemId: string; severity: 'important' }
  | { type: 'lesson'; lessonId: string; level: number; speakerId: string; severity: 'info' };

export type EventSink = (e: SimEvent) => void;
