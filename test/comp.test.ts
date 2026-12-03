import { describe, expect, it } from 'vitest';
import champions from '../src/data/champions.json';
import { analyzeTeamComp, CHAMPION_META, isFlexChampion, matchesRoleFilter } from '../src/lib/comp';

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

  it('has valid metadata for every Data Dragon champion and no extra IDs', () => {
    const championIds = champions.map(({ id }) => id);
    const validRoles = ['TOP', 'JGL', 'MID', 'BOT', 'SUP'];

    for (const id of championIds) {
      expect(CHAMPION_META[id]?.roles.length, `${id} should have at least one role`).toBeGreaterThan(0);
      expect(CHAMPION_META[id]?.roles.every((role) => validRoles.includes(role))).toBe(true);
    }

    expect(Object.keys(CHAMPION_META).sort()).toEqual([...championIds].sort());
  });

  it('only matches support for supported champions and keeps unknown IDs out of role filters', () => {
    for (const id of ['Akshan', 'Garen', 'Fizz', 'Darius', 'MasterYi', 'Leblanc', 'Locke']) {
      expect(matchesRoleFilter(id, 'SUP'), `${id} should not match SUP`).toBe(false);
    }

    for (const id of ['Thresh', 'Lulu', 'Janna', 'Braum', 'Alistar', 'Mel']) {
      expect(matchesRoleFilter(id, 'SUP'), `${id} should match SUP`).toBe(true);
    }

    expect(matchesRoleFilter('Yunara', 'BOT')).toBe(true);
    expect(matchesRoleFilter('Zaahen', 'TOP')).toBe(true);
    expect(matchesRoleFilter('Locke', 'MID')).toBe(true);
    expect(matchesRoleFilter('unknown-champion', 'SUP')).toBe(false);
    expect(matchesRoleFilter('unknown-champion', 'ALL')).toBe(true);
  });

  it('keeps the requested recent champion metadata', () => {
    expect(CHAMPION_META.Smolder).toEqual({ roles: ['BOT', 'MID', 'TOP'], damage: 'MIXED', tags: ['scaling', 'poke'] });
    expect(CHAMPION_META.Aurora).toEqual({ roles: ['MID', 'TOP'], damage: 'AP', tags: ['engage', 'pick'] });
    expect(CHAMPION_META.Ambessa).toEqual({ roles: ['TOP', 'JGL'], damage: 'AD', tags: ['engage', 'scaling'] });
    expect(CHAMPION_META.Mel).toEqual({ roles: ['MID', 'SUP'], damage: 'AP', tags: ['poke', 'peel'] });
    expect(CHAMPION_META.Yunara).toEqual({ roles: ['BOT'], damage: 'AD', tags: ['scaling'] });
    expect(CHAMPION_META.Zaahen).toEqual({ roles: ['TOP', 'JGL'], damage: 'AD', tags: ['frontline', 'scaling'] });
    expect(CHAMPION_META.Locke).toEqual({ roles: ['MID'], damage: 'AP', tags: ['pick'] });
  });
});
