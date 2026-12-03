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
  roles: [],
  damage: 'MIXED',
  tags: [],
};

// Curated pro-play metadata keyed by Riot Data Dragon champion IDs
export const CHAMPION_META: Record<string, ChampionMeta> = {
  Aatrox: { roles: ['TOP'], damage: 'AD', tags: ['frontline', 'engage'] },
  Ahri: { roles: ['MID'], damage: 'AP', tags: ['pick'] },
  Akali: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['pick', 'scaling'] },
  Akshan: { roles: ['MID', 'TOP'], damage: 'AD', tags: ['pick', 'scaling'] },
  Alistar: { roles: ['SUP'], damage: 'UTILITY', tags: ['engage', 'frontline', 'peel'] },
  Ambessa: { roles: ['TOP', 'JGL'], damage: 'AD', tags: ['engage', 'scaling'] },
  Amumu: { roles: ['JGL', 'SUP'], damage: 'AP', tags: ['engage', 'frontline'] },
  Anivia: { roles: ['MID'], damage: 'AP', tags: ['scaling', 'peel'] },
  Annie: { roles: ['MID', 'SUP'], damage: 'AP', tags: ['engage', 'pick'] },
  Aphelios: { roles: ['BOT'], damage: 'AD', tags: ['scaling'] },
  Ashe: { roles: ['BOT', 'SUP'], damage: 'AD', tags: ['engage', 'pick'] },
  AurelionSol: { roles: ['MID'], damage: 'AP', tags: ['scaling', 'engage'] },
  Aurora: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['engage', 'pick'] },
  Azir: { roles: ['MID'], damage: 'AP', tags: ['scaling', 'engage'] },
  Bard: { roles: ['SUP'], damage: 'UTILITY', tags: ['pick', 'engage', 'peel'] },
  Belveth: { roles: ['JGL'], damage: 'AD', tags: ['scaling', 'engage'] },
  Blitzcrank: { roles: ['SUP'], damage: 'UTILITY', tags: ['pick', 'engage'] },
  Brand: { roles: ['JGL', 'MID', 'SUP'], damage: 'AP', tags: ['poke', 'scaling'] },
  Braum: { roles: ['SUP'], damage: 'UTILITY', tags: ['frontline', 'peel'] },
  Briar: { roles: ['JGL'], damage: 'AD', tags: ['engage', 'scaling'] },
  Caitlyn: { roles: ['BOT'], damage: 'AD', tags: ['poke', 'scaling'] },
  Camille: { roles: ['TOP'], damage: 'AD', tags: ['pick', 'scaling'] },
  Cassiopeia: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['scaling', 'frontline'] },
  Chogath: { roles: ['TOP', 'MID'], damage: 'AP', tags: ['frontline', 'scaling'] },
  Corki: { roles: ['BOT', 'MID'], damage: 'MIXED', tags: ['poke', 'scaling'] },
  Darius: { roles: ['TOP'], damage: 'AD', tags: ['frontline', 'scaling'] },
  Diana: { roles: ['JGL', 'MID'], damage: 'AP', tags: ['engage', 'scaling'] },
  DrMundo: { roles: ['TOP', 'JGL'], damage: 'AD', tags: ['frontline', 'scaling'] },
  Draven: { roles: ['BOT'], damage: 'AD', tags: ['pick', 'scaling'] },
  Ekko: { roles: ['MID', 'JGL'], damage: 'AP', tags: ['pick', 'scaling'] },
  Elise: { roles: ['JGL'], damage: 'AP', tags: ['pick', 'engage'] },
  Evelynn: { roles: ['JGL'], damage: 'AP', tags: ['pick', 'scaling'] },
  Ezreal: { roles: ['BOT'], damage: 'MIXED', tags: ['poke', 'scaling'] },
  Fiddlesticks: { roles: ['JGL'], damage: 'AP', tags: ['engage', 'pick'] },
  Fiora: { roles: ['TOP'], damage: 'AD', tags: ['scaling', 'pick'] },
  Fizz: { roles: ['MID'], damage: 'AP', tags: ['pick', 'scaling'] },
  Galio: { roles: ['MID', 'SUP'], damage: 'AP', tags: ['engage', 'frontline', 'peel'] },
  Gangplank: { roles: ['TOP'], damage: 'MIXED', tags: ['scaling', 'poke'] },
  Garen: { roles: ['TOP'], damage: 'AD', tags: ['frontline', 'scaling'] },
  Gnar: { roles: ['TOP'], damage: 'AD', tags: ['engage', 'frontline'] },
  Gragas: { roles: ['TOP', 'JGL', 'MID'], damage: 'AP', tags: ['engage', 'peel', 'frontline'] },
  Graves: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['scaling', 'pick'] },
  Gwen: { roles: ['TOP', 'JGL'], damage: 'AP', tags: ['scaling', 'frontline'] },
  Hecarim: { roles: ['JGL'], damage: 'AD', tags: ['engage', 'scaling'] },
  Heimerdinger: { roles: ['TOP', 'MID', 'BOT', 'SUP'], damage: 'AP', tags: ['poke', 'pick'] },
  Hwei: { roles: ['MID', 'SUP'], damage: 'AP', tags: ['poke', 'peel'] },
  Illaoi: { roles: ['TOP'], damage: 'AD', tags: ['frontline', 'scaling'] },
  Irelia: { roles: ['TOP', 'MID'], damage: 'AD', tags: ['engage', 'scaling'] },
  Ivern: { roles: ['JGL'], damage: 'UTILITY', tags: ['peel', 'engage'] },
  Janna: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'engage'] },
  JarvanIV: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage', 'frontline'] },
  Jax: { roles: ['TOP', 'JGL'], damage: 'MIXED', tags: ['scaling', 'pick'] },
  Jayce: { roles: ['TOP', 'MID'], damage: 'AD', tags: ['poke', 'scaling'] },
  Jhin: { roles: ['BOT'], damage: 'AD', tags: ['pick', 'poke'] },
  Jinx: { roles: ['BOT'], damage: 'AD', tags: ['scaling'] },
  KSante: { roles: ['TOP'], damage: 'AD', tags: ['frontline', 'peel'] },
  Kaisa: { roles: ['BOT'], damage: 'MIXED', tags: ['scaling', 'pick'] },
  Kalista: { roles: ['BOT'], damage: 'AD', tags: ['engage', 'pick'] },
  Karma: { roles: ['SUP', 'MID', 'TOP'], damage: 'AP', tags: ['poke', 'peel'] },
  Karthus: { roles: ['JGL', 'BOT'], damage: 'AP', tags: ['scaling', 'poke'] },
  Kassadin: { roles: ['MID'], damage: 'AP', tags: ['scaling', 'pick'] },
  Katarina: { roles: ['MID'], damage: 'AP', tags: ['pick', 'scaling'] },
  Kayle: { roles: ['TOP', 'MID'], damage: 'MIXED', tags: ['scaling'] },
  Kayn: { roles: ['JGL'], damage: 'AD', tags: ['engage', 'pick'] },
  Kennen: { roles: ['TOP', 'MID'], damage: 'AP', tags: ['engage', 'pick'] },
  Khazix: { roles: ['JGL'], damage: 'AD', tags: ['pick', 'scaling'] },
  Kindred: { roles: ['JGL'], damage: 'AD', tags: ['scaling', 'pick'] },
  Kled: { roles: ['TOP'], damage: 'AD', tags: ['engage', 'frontline'] },
  KogMaw: { roles: ['BOT'], damage: 'MIXED', tags: ['scaling', 'poke'] },
  Leblanc: { roles: ['MID'], damage: 'AP', tags: ['pick'] },
  LeeSin: { roles: ['JGL'], damage: 'AD', tags: ['pick', 'engage'] },
  Leona: { roles: ['SUP'], damage: 'UTILITY', tags: ['engage', 'frontline'] },
  Lillia: { roles: ['JGL', 'TOP'], damage: 'AP', tags: ['scaling', 'engage'] },
  Lissandra: { roles: ['MID'], damage: 'AP', tags: ['engage', 'pick'] },
  Locke: { roles: ['MID'], damage: 'AP', tags: ['pick'] },
  Lucian: { roles: ['BOT', 'MID'], damage: 'AD', tags: ['poke', 'pick'] },
  Lulu: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'scaling'] },
  Lux: { roles: ['SUP', 'MID'], damage: 'AP', tags: ['poke', 'pick'] },
  Malphite: { roles: ['TOP'], damage: 'AP', tags: ['engage', 'frontline'] },
  Malzahar: { roles: ['MID'], damage: 'AP', tags: ['pick', 'scaling'] },
  Maokai: { roles: ['SUP', 'JGL', 'TOP'], damage: 'AP', tags: ['engage', 'frontline', 'peel'] },
  MasterYi: { roles: ['JGL'], damage: 'AD', tags: ['scaling', 'pick'] },
  Mel: { roles: ['MID', 'SUP'], damage: 'AP', tags: ['poke', 'peel'] },
  Milio: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'scaling'] },
  MissFortune: { roles: ['BOT'], damage: 'AD', tags: ['poke', 'engage'] },
  Mordekaiser: { roles: ['TOP'], damage: 'AP', tags: ['frontline', 'scaling'] },
  Morgana: { roles: ['SUP', 'MID'], damage: 'AP', tags: ['pick', 'peel'] },
  Naafiri: { roles: ['MID', 'TOP'], damage: 'AD', tags: ['pick', 'scaling'] },
  Nami: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'engage'] },
  Nasus: { roles: ['TOP', 'MID'], damage: 'MIXED', tags: ['scaling', 'frontline'] },
  Nautilus: { roles: ['SUP'], damage: 'UTILITY', tags: ['engage', 'frontline', 'pick'] },
  Neeko: { roles: ['MID', 'SUP'], damage: 'AP', tags: ['engage', 'pick'] },
  Nidalee: { roles: ['JGL'], damage: 'AP', tags: ['poke', 'pick'] },
  Nilah: { roles: ['BOT'], damage: 'AD', tags: ['scaling', 'engage'] },
  Nocturne: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage', 'pick'] },
  Nunu: { roles: ['JGL'], damage: 'AP', tags: ['engage', 'frontline'] },
  Olaf: { roles: ['TOP', 'JGL'], damage: 'AD', tags: ['frontline', 'engage'] },
  Orianna: { roles: ['MID'], damage: 'AP', tags: ['scaling', 'engage'] },
  Ornn: { roles: ['TOP'], damage: 'AP', tags: ['engage', 'frontline', 'scaling'] },
  Pantheon: { roles: ['TOP', 'JGL', 'MID', 'SUP'], damage: 'AD', tags: ['pick', 'engage'] },
  Poppy: { roles: ['TOP', 'JGL', 'SUP'], damage: 'AD', tags: ['frontline', 'peel'] },
  Pyke: { roles: ['SUP', 'MID'], damage: 'AD', tags: ['pick', 'engage'] },
  Qiyana: { roles: ['MID', 'JGL'], damage: 'AD', tags: ['pick', 'engage'] },
  Quinn: { roles: ['TOP'], damage: 'AD', tags: ['pick', 'scaling'] },
  Rakan: { roles: ['SUP'], damage: 'UTILITY', tags: ['engage', 'peel'] },
  Rammus: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage', 'frontline'] },
  RekSai: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage', 'pick'] },
  Rell: { roles: ['SUP', 'JGL'], damage: 'UTILITY', tags: ['engage', 'frontline'] },
  Renata: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'engage'] },
  Renekton: { roles: ['TOP'], damage: 'AD', tags: ['frontline', 'pick'] },
  Rengar: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['pick', 'scaling'] },
  Riven: { roles: ['TOP'], damage: 'AD', tags: ['engage', 'scaling'] },
  Rumble: { roles: ['TOP', 'MID'], damage: 'AP', tags: ['engage', 'poke'] },
  Ryze: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['scaling', 'pick'] },
  Samira: { roles: ['BOT'], damage: 'AD', tags: ['engage', 'scaling'] },
  Sejuani: { roles: ['JGL', 'TOP'], damage: 'AP', tags: ['engage', 'frontline'] },
  Senna: { roles: ['SUP', 'BOT'], damage: 'AD', tags: ['poke', 'scaling'] },
  Seraphine: { roles: ['SUP', 'BOT', 'MID'], damage: 'AP', tags: ['poke', 'peel'] },
  Sett: { roles: ['TOP', 'SUP'], damage: 'AD', tags: ['frontline', 'engage'] },
  Shaco: { roles: ['JGL', 'SUP'], damage: 'MIXED', tags: ['pick', 'poke'] },
  Shen: { roles: ['TOP', 'SUP'], damage: 'AD', tags: ['frontline', 'peel'] },
  Shyvana: { roles: ['JGL', 'TOP'], damage: 'MIXED', tags: ['scaling', 'engage'] },
  Singed: { roles: ['TOP'], damage: 'AP', tags: ['frontline', 'engage'] },
  Sion: { roles: ['TOP'], damage: 'AD', tags: ['engage', 'frontline'] },
  Sivir: { roles: ['BOT'], damage: 'AD', tags: ['scaling', 'engage'] },
  Skarner: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage', 'frontline', 'pick'] },
  Smolder: { roles: ['BOT', 'MID', 'TOP'], damage: 'MIXED', tags: ['scaling', 'poke'] },
  Sona: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'scaling'] },
  Soraka: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'scaling'] },
  Swain: { roles: ['SUP', 'MID', 'BOT'], damage: 'AP', tags: ['frontline', 'engage'] },
  Sylas: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['engage', 'pick'] },
  Syndra: { roles: ['MID'], damage: 'AP', tags: ['pick', 'scaling'] },
  TahmKench: { roles: ['SUP', 'TOP'], damage: 'UTILITY', tags: ['frontline', 'peel'] },
  Taliyah: { roles: ['MID', 'JGL'], damage: 'AP', tags: ['pick', 'peel'] },
  Talon: { roles: ['MID', 'JGL'], damage: 'AD', tags: ['pick', 'engage'] },
  Taric: { roles: ['SUP'], damage: 'UTILITY', tags: ['frontline', 'peel'] },
  Teemo: { roles: ['TOP'], damage: 'AP', tags: ['poke', 'scaling'] },
  Thresh: { roles: ['SUP'], damage: 'UTILITY', tags: ['pick', 'peel'] },
  Tristana: { roles: ['BOT', 'MID'], damage: 'AD', tags: ['scaling', 'pick'] },
  Trundle: { roles: ['TOP', 'JGL'], damage: 'AD', tags: ['frontline', 'pick'] },
  Tryndamere: { roles: ['TOP', 'MID'], damage: 'AD', tags: ['scaling', 'pick'] },
  TwistedFate: { roles: ['MID'], damage: 'AP', tags: ['pick', 'scaling'] },
  Twitch: { roles: ['BOT'], damage: 'AD', tags: ['scaling', 'pick'] },
  Udyr: { roles: ['JGL', 'TOP'], damage: 'MIXED', tags: ['frontline', 'engage'] },
  Urgot: { roles: ['TOP'], damage: 'AD', tags: ['frontline', 'pick'] },
  Varus: { roles: ['BOT'], damage: 'MIXED', tags: ['poke', 'pick'] },
  Vayne: { roles: ['BOT', 'TOP'], damage: 'AD', tags: ['scaling', 'pick'] },
  Veigar: { roles: ['MID', 'BOT'], damage: 'AP', tags: ['scaling', 'pick'] },
  Velkoz: { roles: ['SUP', 'MID'], damage: 'AP', tags: ['poke', 'pick'] },
  Vex: { roles: ['MID'], damage: 'AP', tags: ['pick', 'engage'] },
  Vi: { roles: ['JGL'], damage: 'AD', tags: ['engage', 'pick'] },
  Viego: { roles: ['JGL'], damage: 'AD', tags: ['pick', 'scaling'] },
  Viktor: { roles: ['MID'], damage: 'AP', tags: ['scaling', 'poke'] },
  Vladimir: { roles: ['MID', 'TOP'], damage: 'AP', tags: ['scaling', 'frontline'] },
  Volibear: { roles: ['TOP', 'JGL'], damage: 'MIXED', tags: ['frontline', 'engage'] },
  Warwick: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage', 'pick'] },
  MonkeyKing: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage', 'frontline'] },
  Xayah: { roles: ['BOT'], damage: 'AD', tags: ['scaling', 'peel'] },
  Xerath: { roles: ['SUP', 'MID'], damage: 'AP', tags: ['poke', 'pick'] },
  XinZhao: { roles: ['JGL', 'TOP'], damage: 'AD', tags: ['engage', 'frontline'] },
  Yasuo: { roles: ['MID', 'TOP', 'BOT'], damage: 'AD', tags: ['engage', 'scaling'] },
  Yone: { roles: ['MID', 'TOP'], damage: 'MIXED', tags: ['engage', 'scaling'] },
  Yorick: { roles: ['TOP'], damage: 'AD', tags: ['scaling', 'frontline'] },
  Yunara: { roles: ['BOT'], damage: 'AD', tags: ['scaling'] },
  Yuumi: { roles: ['SUP'], damage: 'UTILITY', tags: ['peel', 'scaling'] },
  Zaahen: { roles: ['TOP', 'JGL'], damage: 'AD', tags: ['frontline', 'scaling'] },
  Zac: { roles: ['JGL', 'TOP'], damage: 'AP', tags: ['engage', 'frontline'] },
  Zed: { roles: ['MID'], damage: 'AD', tags: ['pick', 'scaling'] },
  Zeri: { roles: ['BOT'], damage: 'AD', tags: ['scaling'] },
  Ziggs: { roles: ['BOT', 'MID'], damage: 'AP', tags: ['poke', 'scaling'] },
  Zilean: { roles: ['SUP', 'MID'], damage: 'UTILITY', tags: ['peel', 'scaling'] },
  Zoe: { roles: ['MID'], damage: 'AP', tags: ['pick', 'poke'] },
  Zyra: { roles: ['SUP', 'MID', 'JGL'], damage: 'AP', tags: ['poke', 'peel'] },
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
  return Boolean(CHAMPION_META[championId]?.roles.includes(role));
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
