import { describe, expect, it } from 'vitest';
import { analyzeTeamComp, isFlexChampion, matchesRoleFilter } from '../src/lib/comp';

describe('comp analyzer', () => {
  it('flags heavy AD and missing frontline on fragile AD teams', () => {
    const result = analyzeTeamComp(['Jayce', 'LeeSin', 'Tristana', 'Jhin']);
    expect(result.adPercent).toBe(100);
    expect(result.apPercent).toBe(0);
    expect(result.warnings.some((w) => w.includes('Heavy AD'))).toBe(true);
    expect(result.warnings.some((w) => w.includes('frontline'))).toBe(true);
  });

  it('produces balanced split for mixed pro composition', () => {
    const result = analyzeTeamComp(['KSante', 'Sejuani', 'Orianna', 'Varus', 'Rell']);
    expect(result.adPercent).toBeGreaterThanOrEqual(30);
    expect(result.apPercent).toBeGreaterThanOrEqual(30);
    expect(result.tagCounts.engage).toBeGreaterThan(0);
    expect(result.tagCounts.frontline).toBeGreaterThan(0);
    expect(result.warnings).toHaveLength(0);
  });

  it('detects flex picks and filters by role', () => {
    expect(isFlexChampion('Jayce')).toBe(true);
    expect(isFlexChampion('Jinx')).toBe(false);
    expect(matchesRoleFilter('Jayce', 'TOP')).toBe(true);
    expect(matchesRoleFilter('Jayce', 'MID')).toBe(true);
    expect(matchesRoleFilter('Jayce', 'SUP')).toBe(false);
  });
});
