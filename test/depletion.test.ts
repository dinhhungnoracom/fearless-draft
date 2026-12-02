import { describe, expect, it } from 'vitest';
import { analyzePoolDepletion, buildLockBadgeMap, getPinchTargets } from '../src/lib/depletion';
import { DEMO_C9_BO5_PRESET } from '../src/data/demoPresets';

describe('fearless pool depletion & pinch radar', () => {
  it('detects critical pinch risk on Yeon after 3 games in C9 Bo5 preset', () => {
    const locked = new Set<string>();
    for (const game of DEMO_C9_BO5_PRESET.recordedGames) {
      for (const id of [...game.bluePicks, ...game.redPicks]) {
        locked.add(id);
      }
    }

    const statuses = analyzePoolDepletion(DEMO_C9_BO5_PRESET.players, locked);
    const yeon = statuses.find((s) => s.playerId === 'tl-bot');

    expect(yeon).toBeDefined();
    expect(yeon?.availablePool).toHaveLength(0);
    expect(yeon?.riskLevel).toBe('critical');

    const targets = getPinchTargets(statuses);
    expect(targets[0]?.playerId).toBe('tl-bot');
  });

  it('keeps earliest game badge when champion appears in multiple locks', () => {
    const map = buildLockBadgeMap([
      { championId: 'Varus', gameNumber: 2, side: 'RED', action: 'BAN', teamLabel: 'TL' },
      { championId: 'Varus', gameNumber: 1, side: 'BLUE', action: 'PICK', teamLabel: 'C9' },
    ]);
    expect(map.get('Varus')?.gameNumber).toBe(1);
    expect(map.get('Varus')?.action).toBe('PICK');
  });
});
