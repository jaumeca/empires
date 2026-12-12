import { describe, it, expect } from 'vitest';
import { ceilingFactorKey } from '../../src/sim/systems/market';
import { es } from '../../src/i18n/es';
import { en } from '../../src/i18n/en';

describe('ceiling factor explanations (0.37.0)', () => {
  it('explains each ceiling change by its real cause, not always as «the big idea»', () => {
    expect(ceilingFactorKey('ledger.big_idea.approve', 0.5)).toBe('factor.big_idea');
    expect(ceilingFactorKey('ledger.soundtrack', 0.3)).toBe('factor.soundtrack');
    expect(ceilingFactorKey('ledger.specialty', 0.2)).toBe('factor.specialty');
    expect(ceilingFactorKey('ledger.super.cut', -0.4)).toBe('factor.super_cut');
    expect(ceilingFactorKey('ledger.visuals.high', 0.3)).toBe('factor.visuals');
    expect(ceilingFactorKey('ledger.moment.vision_test.listen', -0.3)).toBe('factor.moment_bad');
    expect(ceilingFactorKey('ledger.event.x', -0.3)).toBe('factor.ceiling_bad');
    expect(ceilingFactorKey('', 0.3)).toBe('factor.ceiling_good');
    expect(ceilingFactorKey('ledger.event.unexpected_idea.save', 0.3)).toBe('factor.saved_idea');
    expect(ceilingFactorKey('ledger.event.team_idea.save', 0.3)).toBe('factor.saved_idea');
    expect(ceilingFactorKey('ledger.event.team_idea.adopt', 0.3)).toBe('factor.team_idea');
  });
  it('every key it can return is translated', () => {
    const keys = ['factor.big_idea', 'factor.visuals', 'factor.soundtrack', 'factor.specialty', 'factor.super_budget', 'factor.super_polish', 'factor.super_cut', 'factor.moment_good', 'factor.moment_bad', 'factor.ceiling_good', 'factor.ceiling_bad', 'factor.saved_idea', 'factor.team_idea'];
    for (const k of keys) { expect(es[k]).toBeTruthy(); expect(en[k]).toBeTruthy(); }
  });
});
