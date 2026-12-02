import type { Role } from './comp';

export type RiskLevel = 'safe' | 'warning' | 'critical';
export type DraftSide = 'BLUE' | 'RED';

export interface FearlessLockInfo {
  championId: string;
  gameNumber: number;
  side: DraftSide;
  action: 'PICK' | 'BAN';
  teamLabel: string;
}

export interface PlayerPoolEntry {
  id: string;
  name: string;
  role: Role;
  team: 'A' | 'B';
  pool: readonly string[];
}

export interface PlayerDepletionStatus {
  playerId: string;
  name: string;
  role: Role;
  team: 'A' | 'B';
  totalPool: number;
  availablePool: string[];
  lockedFromPool: string[];
  riskLevel: RiskLevel;
  message: string | null;
}

export interface DepletionThresholds {
  warningAt: number;
  criticalAt: number;
}

const DEFAULT_THRESHOLDS: DepletionThresholds = {
  warningAt: 3,
  criticalAt: 2,
};

export function analyzePoolDepletion(
  players: readonly PlayerPoolEntry[],
  lockedChampionIds: ReadonlySet<string>,
  thresholds: DepletionThresholds = DEFAULT_THRESHOLDS,
): PlayerDepletionStatus[] {
  return players.map((player) => {
    const uniquePool = Array.from(new Set(player.pool));
    const availablePool: string[] = [];
    const lockedFromPool: string[] = [];

    for (const champId of uniquePool) {
      if (lockedChampionIds.has(champId)) {
        lockedFromPool.push(champId);
      } else {
        availablePool.push(champId);
      }
    }

    let riskLevel: RiskLevel = 'safe';
    let message: string | null = null;

    if (uniquePool.length > 0) {
      const remaining = availablePool.length;
      if (remaining === 0) {
        riskLevel = 'critical';
        message = `${player.name} (${player.role}) has 0 listed pool champions left — fully pinched!`;
      } else if (remaining <= thresholds.criticalAt) {
        riskLevel = 'critical';
        message = `${player.name} (${player.role}) only has ${remaining} pool champ(s) left — target ban pinch risk.`;
      } else if (remaining <= thresholds.warningAt) {
        riskLevel = 'warning';
        message = `${player.name} (${player.role}) pool tightening (${remaining} left).`;
      }
    }

    return {
      playerId: player.id,
      name: player.name,
      role: player.role,
      team: player.team,
      totalPool: uniquePool.length,
      availablePool,
      lockedFromPool,
      riskLevel,
      message,
    };
  });
}

export function getPinchTargets(
  statuses: readonly PlayerDepletionStatus[],
): PlayerDepletionStatus[] {
  const rank: Record<RiskLevel, number> = { critical: 0, warning: 1, safe: 2 };
  return statuses
    .filter((s) => s.riskLevel !== 'safe')
    .sort((a, b) => {
      if (rank[a.riskLevel] !== rank[b.riskLevel]) {
        return rank[a.riskLevel] - rank[b.riskLevel];
      }
      return a.availablePool.length - b.availablePool.length;
    });
}

export function buildLockBadgeMap(
  locks: readonly FearlessLockInfo[],
): Map<string, FearlessLockInfo> {
  const map = new Map<string, FearlessLockInfo>();
  for (const lock of locks) {
    // Keep the earliest game where the champion became locked
    const existing = map.get(lock.championId);
    if (!existing || lock.gameNumber < existing.gameNumber) {
      map.set(lock.championId, lock);
    }
  }
  return map;
}
