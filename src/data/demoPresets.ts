import type { DraftSide } from '../lib/depletion';
import type { Role } from '../lib/comp';

export interface PresetPlayer {
  id: string;
  name: string;
  role: Role;
  team: 'A' | 'B';
  pool: string[];
}

export interface PresetGame {
  gameNumber: number;
  blueTeam: 'A' | 'B';
  blueBans: string[];
  redBans: string[];
  bluePicks: string[];
  redPicks: string[];
  winner: 'A' | 'B';
  coachNote: string;
}

export interface ProSeriesPreset {
  id: string;
  title: string;
  teamAName: string;
  teamBName: string;
  hardFearless: boolean;
  players: PresetPlayer[];
  recordedGames: PresetGame[];
  nextGameBlueTeam: 'A' | 'B';
}

export const DEMO_C9_BO5_PRESET: ProSeriesPreset = {
  id: 'preset-c9-tl-bo5',
  title: 'LTA Playoffs Prep — Cloud9 vs Team Liquid (Game 4 State)',
  teamAName: 'Cloud9',
  teamBName: 'Team Liquid',
  hardFearless: false,
  nextGameBlueTeam: 'A',
  players: [
    // Team A — Cloud9
    { id: 'c9-top', name: 'Thanatos', role: 'TOP', team: 'A', pool: ['KSante', 'Rumble', 'Gnar', 'Renekton', 'Jax', 'Ambessa'] },
    { id: 'c9-jgl', name: 'Blaber', role: 'JGL', team: 'A', pool: ['Vi', 'Sejuani', 'XinZhao', 'LeeSin', 'Nocturne', 'Viego'] },
    { id: 'c9-mid', name: 'Loki', role: 'MID', team: 'A', pool: ['Orianna', 'Azir', 'Ahri', 'Aurora', 'Sylas', 'Yone'] },
    { id: 'c9-bot', name: 'Zven', role: 'BOT', team: 'A', pool: ['Varus', 'Ezreal', 'Ashe', 'Xayah', 'Lucian', 'Jinx'] },
    { id: 'c9-sup', name: 'Vulcan', role: 'SUP', team: 'A', pool: ['Rell', 'Nautilus', 'Rakan', 'Alistar', 'Leona', 'Braum'] },

    // Team B — Team Liquid (intentionally tight Bot & Jungle pools by Game 4 to trigger Pinch Radar)
    { id: 'tl-top', name: 'Impact', role: 'TOP', team: 'B', pool: ['KSante', 'Ornn', 'Renekton', 'Gnar', 'Sion', 'Gragas'] },
    { id: 'tl-jgl', name: 'UmTi', role: 'JGL', team: 'B', pool: ['Sejuani', 'Maokai', 'Vi', 'Skarner', 'XinZhao'] },
    { id: 'tl-mid', name: 'APA', role: 'MID', team: 'B', pool: ['Taliyah', 'Ziggs', 'Azir', 'Neeko', 'Orianna', 'Hwei'] },
    { id: 'tl-bot', name: 'Yeon', role: 'BOT', team: 'B', pool: ['Varus', 'Kaisa', 'Kalista', 'Ezreal', 'Jhin'] },
    { id: 'tl-sup', name: 'CoreJJ', role: 'SUP', team: 'B', pool: ['Rell', 'Rakan', 'Nautilus', 'Renata', 'Braum', 'Bard'] },
  ],
  recordedGames: [
    {
      gameNumber: 1,
      blueTeam: 'A',
      blueBans: ['Skarner', 'Ziggs', 'Aurora', 'Renata', 'Nautilus'],
      redBans: ['Rumble', 'Kalista', 'Orianna', 'Jax', 'Sylas'],
      bluePicks: ['KSante', 'Vi', 'Ahri', 'Varus', 'Rell'],
      redPicks: ['Renekton', 'Sejuani', 'Azir', 'Kaisa', 'Rakan'],
      winner: 'A',
      coachNote: 'C9 Blue side: won mid-jungle 2v2 with Vi + Ahri lock; burned Sejuani + Kaisa from TL.',
    },
    {
      gameNumber: 2,
      blueTeam: 'B',
      blueBans: ['Aurora', 'Rumble', 'Nocturne', 'Gnar', 'Leona'],
      redBans: ['Skarner', 'Ziggs', 'Taliyah', 'Ornn', 'Braum'],
      bluePicks: ['Gragas', 'Maokai', 'Orianna', 'Kalista', 'Renata'],
      redPicks: ['Ambessa', 'XinZhao', 'Yone', 'Ezreal', 'Nautilus'],
      winner: 'B',
      coachNote: 'TL chose Blue after G1 loss. Kalista + Renata lane prio snowballed early drakes.',
    },
    {
      gameNumber: 3,
      blueTeam: 'A',
      blueBans: ['Skarner', 'Ziggs', 'Taliyah', 'Ornn', 'Bard'],
      redBans: ['Rumble', 'Aurora', 'LeeSin', 'Alistar', 'Viego'],
      bluePicks: ['Gnar', 'Nocturne', 'Sylas', 'Ashe', 'Braum'],
      redPicks: ['Sion', 'JarvanIV', 'Neeko', 'Jhin', 'Leona'],
      winner: 'A',
      coachNote: 'TL Bot (Yeon) is now down to 0–1 comfort picks left; target-pinch Jungle/Bot in G4.',
    },
  ],
};

export function getSideForTeam(blueTeam: 'A' | 'B', team: 'A' | 'B'): DraftSide {
  return blueTeam === team ? 'BLUE' : 'RED';
}
