export type Role = 'TOP' | 'JGL' | 'MID' | 'BOT' | 'SUP';
export type DamageType = 'AD' | 'AP' | 'MIXED' | 'UTILITY';
export type CompTag = 'engage' | 'frontline' | 'poke' | 'scaling' | 'pick' | 'peel';

export interface ChampionMeta {
  roles: readonly Role[];
  damage: DamageType;
  tags: readonly CompTag[];
}

export interface CompSummary {
  totalPicks: number;
  adScore: number;
  apScore: number;
  adPercent: number;
  apPercent: number;
  tagCounts: Record<CompTag, number>;
  warnings: string[];
}

const DEFAULT_META: ChampionMeta = {
  roles: ['TOP', 'JGL', 'MID', 'BOT', 'SUP'],
  damage: 'MIXED',
  tags: [],
};

// Curated pro-play metadata keyed by Riot Data Dragon champion IDs
export const CHAMPION_META: Record<string, ChampionMeta> = {
  // Top / Flex
  KSante: { roles: ['TOP'], damage: 'AD', tags: ['frontline', 'peel'] },
  Rumble: { roles: ['TOP', 'MID'], damage: 'AP', tags: ['engage', 'poke'] },
  Gnar: { roles: ['TOP'], damage: 'AD', tags: ['engage', 'frontline'] },
  Renekton: { roles: ['TOP'], damage: 'AD', tags: ['frontline', 'pick'] },
  Jax: { roles: ['TOP'], damage: 'MIXED', tags: ['scaling', 'pick'] },
  Jayce: { roles: ['TOP', 'MID'], damage: 'AD', tags: ['poke'] },
  Ambessa: { roles: ['TOP', 'JGL'], damage: 'AD', tags: ['engage', 'scaling'] },
  Ornn: { roles: ['TOP'], damage: 'AP', tags: ['engage', 'frontline', 'scaling'] },
  Sion: { roles: ['TOP'], damage: 'AD', tags: ['engage', 'frontline'] },
  Aatrox: { roles: ['TOP'], damage: 'AD', tags: ['frontline'] },
  Camille: { roles: ['TOP'], damage: 'AD', tags: ['pick', 'scaling'] },
  Gwen: { roles: ['TOP'], damage: 'AP', tags: ['scaling'] },
  Kennen: { roles: ['TOP'], damage: 'AP', tags: ['engage'] },
  Gragas: { roles: ['TOP', 'JGL', 'MID'], damage: 'AP', tags: ['engage', 'peel', 'frontline'] },
  Poppy: { roles: ['TOP', 'JGL', 'SUP'], damage: 'AD', tags: ['frontline', 'peel'] },

  // Jungle / Flex
  Vi: { roles: ['JGL'], damage: 'AD', tags: ['engage', 'pick'] },
  Sejuani: { roles: ['JGL', 'TOP'], damage: 'AP', tags: ['engage', 'frontline'] },
  Maokai: { roles: ['JGL', 'SUP', 'TOP'], damage: 'AP', tags: ['engage', 'frontline', 'peel'] },
  XinZhao: { roles: ['JGL'], damage: 'AD', tags: ['engage', 'frontline'] },
  LeeSin: { roles: ['JGL'], damage: 'AD', tags: ['pick', 'engage'] },
  Skarner: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage', 'frontline', 'pick'] },
  Viego: { roles: ['JGL'], damage: 'AD', tags: ['pick', 'scaling'] },
  MonkeyKing: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage'] },
  Zyra: { roles: ['JGL', 'SUP'], damage: 'AP', tags: ['poke', 'peel'] },
  Brand: { roles: ['JGL', 'MID', 'SUP'], damage: 'AP', tags: ['poke', 'scaling'] },
  Nidalee: { roles: ['JGL'], damage: 'AP', tags: ['poke'] },
  Nocturne: { roles: ['JGL'], damage: 'AD', tags: ['engage', 'pick'] },
  JarvanIV: { roles: ['JGL'], damage: 'AD', tags: ['engage', 'frontline'] },
  Lillia: { roles: ['JGL'], damage: 'AP', tags: ['scaling', 'engage'] },
  Ivern: { roles: ['JGL'], damage: 'UTILITY', tags: ['peel'] },
  Pantheon: { roles: ['JGL', 'SUP', 'TOP'], damage: 'AD', tags: ['pick', 'engage'] },

  // Mid / Flex
  Orianna: { roles: ['MID'], damage: 'AP', tags: ['scaling', 'engage'] },
  Azir: { roles: ['MID'], damage: 'AP', tags: ['scaling', 'engage'] },
  Ahri: { roles: ['MID'], damage: 'AP', tags: ['pick'] },
  Taliyah: { roles: ['MID', 'JGL'], damage: 'AP', tags: ['pick', 'peel'] },
  Yone: { roles: ['MID', 'TOP'], damage: 'MIXED', tags: ['engage', 'scaling'] },
  Sylas: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['engage', 'pick'] },
  Aurora: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['engage', 'pick'] },
  Corki: { roles: ['MID', 'BOT'], damage: 'AD', tags: ['poke', 'scaling'] },
  Tristana: { roles: ['MID', 'BOT'], damage: 'AD', tags: ['scaling'] },
  Smolder: { roles: ['MID', 'BOT', 'TOP'], damage: 'MIXED', tags: ['scaling', 'poke'] },
  Syndra: { roles: ['MID'], damage: 'AP', tags: ['pick', 'scaling'] },
  Viktor: { roles: ['MID'], damage: 'AP', tags: ['scaling', 'poke'] },
  Hwei: { roles: ['MID', 'SUP'], damage: 'AP', tags: ['poke', 'peel'] },
  LeBlanc: { roles: ['MID'], damage: 'AP', tags: ['pick'] },
  Neeko: { roles: ['MID', 'SUP'], damage: 'AP', tags: ['engage', 'pick'] },
  Galio: { roles: ['MID', 'SUP'], damage: 'AP', tags: ['engage', 'frontline', 'peel'] },
  Akali: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['pick'] },
  TwistedFate: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['pick'] },

  // Bot
  Varus: { roles: ['BOT'], damage: 'MIXED', tags: ['poke', 'pick'] },
  Kaisa: { roles: ['BOT'], damage: 'MIXED', tags: ['scaling', 'pick'] },
  Ezreal: { roles: ['BOT'], damage: 'MIXED', tags: ['poke'] },
  Ashe: { roles: ['BOT', 'SUP'], damage: 'AD', tags: ['engage', 'pick'] },
  Jhin: { roles: ['BOT'], damage: 'AD', tags: ['pick', 'poke'] },
  Kalista: { roles: ['BOT'], damage: 'AD', tags: ['engage'] },
  Xayah: { roles: ['BOT'], damage: 'AD', tags: ['scaling', 'peel'] },
  Zeri: { roles: ['BOT'], damage: 'AD', tags: ['scaling'] },
  Jinx: { roles: ['BOT'], damage: 'AD', tags: ['scaling'] },
  Lucian: { roles: ['BOT', 'MID'], damage: 'AD', tags: ['poke'] },
  MissFortune: { roles: ['BOT'], damage: 'AD', tags: ['engage'] },
  Caitlyn: { roles: ['BOT'], damage: 'AD', tags: ['poke', 'scaling'] },
  Aphelios: { roles: ['BOT'], damage: 'AD', tags: ['scaling'] },
  Sivir: { roles: ['BOT'], damage: 'AD', tags: ['scaling', 'engage'] },
  Ziggs: { roles: ['BOT', 'MID'], damage: 'AP', tags: ['poke'] },

  // Support
  Rell: { roles: ['SUP', 'JGL'], damage: 'UTILITY', tags: ['engage', 'frontline'] },
  Nautilus: { roles: ['SUP'], damage: 'UTILITY', tags: ['engage', 'frontline', 'pick'] },
  Rakan: { roles: ['SUP'], damage: 'UTILITY', tags: ['engage', 'peel'] },
  Alistar: { roles: ['SUP'], damage: 'UTILITY', tags: ['engage', 'frontline', 'peel'] },
  Leona: { roles: ['SUP'], damage: 'UTILITY', tags: ['engage', 'frontline'] },
  Braum: { roles: ['SUP'], damage: 'UTILITY', tags: ['frontline', 'peel'] },
  Renata: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel'] },
  Nami: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'engage'] },
  Lulu: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'scaling'] },
  Milio: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'scaling'] },
  Bard: { roles: ['SUP'], damage: 'UTILITY', tags: ['pick', 'engage'] },
  Blitzcrank: { roles: ['SUP'], damage: 'UTILITY', tags: ['pick'] },
  TahmKench: { roles: ['SUP', 'TOP'], damage: 'UTILITY', tags: ['frontline', 'peel'] },
  Thresh: { roles: ['SUP'], damage: 'UTILITY', tags: ['pick', 'peel'] },
};

export function getChampionMeta(championId: string): ChampionMeta {
  return CHAMPION_META[championId] ?? DEFAULT_META;
}

export function isFlexChampion(championId: string): boolean {
  const meta = CHAMPION_META[championId];
  return Boolean(meta && meta.roles.length > 1);
}

export function matchesRoleFilter(championId: string, role: Role | 'ALL'): boolean {
  if (role === 'ALL') return true;
  const meta = CHAMPION_META[championId];
  if (!meta) return true;
  return meta.roles.includes(role);
}

export function analyzeTeamComp(championIds: readonly string[]): CompSummary {
  let adScore = 0;
  let apScore = 0;

  const tagCounts: Record<CompTag, number> = {
    engage: 0,
    frontline: 0,
    poke: 0,
    scaling: 0,
    pick: 0,
    peel: 0,
  };

  for (const id of championIds) {
    const meta = getChampionMeta(id);
    if (meta.damage === 'AD') adScore += 1;
    else if (meta.damage === 'AP') apScore += 1;
    else if (meta.damage === 'MIXED') {
      adScore += 0.5;
      apScore += 0.5;
    }

    for (const tag of meta.tags) {
      tagCounts[tag] += 1;
    }
  }

  const totalDamage = adScore + apScore;
  const adPercent = totalDamage === 0 ? 50 : Math.round((adScore / totalDamage) * 100);
  const apPercent = totalDamage === 0 ? 50 : 100 - adPercent;

  const warnings: string[] = [];
  if (championIds.length >= 4) {
    if (adPercent >= 80) warnings.push('Heavy AD comp — vulnerable to armor stacking.');
    if (apPercent >= 80) warnings.push('Heavy AP comp — vulnerable to MR stacking.');
    if (tagCounts.frontline === 0) warnings.push('No primary frontline tank.');
    if (tagCounts.engage === 0) warnings.push('Low hard engage — relies on poke or counter-engage.');
  }

  return {
    totalPicks: championIds.length,
    adScore,
    apScore,
    adPercent,
    apPercent,
    tagCounts,
    warnings,
  };
}
