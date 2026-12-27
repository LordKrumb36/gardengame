import {
  AnimalKind,
  GAME_WIDTH,
  GROUND_Y,
  Platform,
  PlayableAnimalKind,
  PowerUpKind,
  VeggieKind,
} from './types';

export const PLATFORMS: Platform[] = [
  // Ebene 0: Hauptboden (durchgehend solide)
  {
    id: 'ground',
    x: 0,
    y: GROUND_Y,
    w: GAME_WIDTH,
    h: 34,
    style: 'ground',
    oneWay: false,
    canSpawnVeggie: true,
  },
  // Ebene 1: Zwei gemütliche Holz-Hochbeete + Tritt-Podest in der Mitte
  {
    id: 'bed_left',
    x: 22,
    y: 184,
    w: 138,
    h: 12,
    style: 'raised_bed',
    oneWay: true,
    canSpawnVeggie: true,
  },
  {
    id: 'bed_mid',
    x: 194,
    y: 192,
    w: 92,
    h: 10,
    style: 'trellis',
    oneWay: true,
    canSpawnVeggie: false,
  },
  {
    id: 'bed_right',
    x: 320,
    y: 184,
    w: 138,
    h: 12,
    style: 'raised_bed',
    oneWay: true,
    canSpawnVeggie: true,
  },
  // Ebene 2: Rankgitter links & rechts + sonnige Gewächshaus-Pergola in der Mitte
  {
    id: 'trellis_left',
    x: 12,
    y: 132,
    w: 110,
    h: 10,
    style: 'trellis',
    oneWay: true,
    canSpawnVeggie: true,
  },
  {
    id: 'pergola_mid',
    x: 152,
    y: 134,
    w: 176,
    h: 11,
    style: 'pergola',
    oneWay: true,
    canSpawnVeggie: true,
  },
  {
    id: 'trellis_right',
    x: 358,
    y: 132,
    w: 110,
    h: 10,
    style: 'trellis',
    oneWay: true,
    canSpawnVeggie: true,
  },
  // Ebene 3: Sonnige Hoch-Balkone (Bonus-Gemüse!)
  {
    id: 'balcony_left',
    x: 68,
    y: 80,
    w: 124,
    h: 10,
    style: 'balcony',
    oneWay: true,
    canSpawnVeggie: true,
  },
  {
    id: 'balcony_right',
    x: 288,
    y: 80,
    w: 124,
    h: 10,
    style: 'balcony',
    oneWay: true,
    canSpawnVeggie: true,
  },
];

export interface VeggieConfig {
  kind: VeggieKind;
  label: string;
  points: number;
  maxHp: number;
  growSpeed: number;
  weight: number;
  crumbColor: string;
}

export const VEGGIE_CONFIGS: Record<VeggieKind, VeggieConfig> = {
  radish: {
    kind: 'radish',
    label: 'Radieschen',
    points: 80,
    maxHp: 85,
    growSpeed: 0.55,
    weight: 22,
    crumbColor: '#ff8da1',
  },
  carrot: {
    kind: 'carrot',
    label: 'Karotte',
    points: 100,
    maxHp: 100,
    growSpeed: 0.45,
    weight: 28,
    crumbColor: '#ff8826',
  },
  lettuce: {
    kind: 'lettuce',
    label: 'Salatkopf',
    points: 120,
    maxHp: 100,
    growSpeed: 0.42,
    weight: 24,
    crumbColor: '#5ec94f',
  },
  tomato: {
    kind: 'tomato',
    label: 'Tomate',
    points: 150,
    maxHp: 105,
    growSpeed: 0.38,
    weight: 20,
    crumbColor: '#e8483c',
  },
  pumpkin: {
    kind: 'pumpkin',
    label: 'Kürbis',
    points: 200,
    maxHp: 155,
    growSpeed: 0.32,
    weight: 12,
    crumbColor: '#f7a531',
  },
  golden_carrot: {
    kind: 'golden_carrot',
    label: 'Gold-Möhre',
    points: 350,
    maxHp: 130,
    growSpeed: 0.5,
    weight: 5,
    crumbColor: '#fff5b8',
  },
};

export interface PowerUpConfig {
  kind: PowerUpKind;
  label: string;
  shortLabel: string;
  color: string;
  description: string;
}

export const POWERUP_CONFIGS: Record<PowerUpKind, PowerUpConfig> = {
  scarecrow: {
    kind: 'scarecrow',
    label: 'Vogelscheuche',
    shortLabel: 'SCHEUCHE',
    color: '#ffe270',
    description: 'Verscheucht 9 Sek. lang alle Tiere im Umkreis & verjagt Krähen!',
  },
  turbo_boots: {
    kind: 'turbo_boots',
    label: 'Gummistiefel-Turbo',
    shortLabel: 'TURBO-STIEFEL',
    color: '#ffae3b',
    description: '8,5 Sek. Blitztempo, Super-Sprung & immun gegen Schneckenschleim!',
  },
  mega_can: {
    kind: 'mega_can',
    label: 'Mega-Brause',
    shortLabel: 'MEGA-BRAUSE',
    color: '#6bd4ff',
    description: '8,5 Sek. 3-fach Wasserfächer ohne Verbrauch & Turbo-Wachstum!',
  },
};

export interface AnimalConfig {
  kind: AnimalKind;
  name: string;
  title: string;
  w: number;
  h: number;
  speed: number;
  munchDps: number;
  scareHits: number;
  scarePoints: number;
  favoriteVeggie: VeggieKind;
  canJumpHigh: boolean;
  maxJumpHeight?: number;
  spikyTop?: boolean;
  flying?: boolean;
  isBoss?: boolean;
  description: string;
}

export const ANIMAL_CONFIGS: Record<AnimalKind, AnimalConfig> = {
  rabbit: {
    kind: 'rabbit',
    name: 'Hoppel',
    title: 'Hase',
    w: 16,
    h: 15,
    speed: 52,
    munchDps: 26,
    scareHits: 1,
    scarePoints: 60,
    favoriteVeggie: 'carrot',
    canJumpHigh: true,
    maxJumpHeight: 56,
    description: 'Hoppelt flink über Hochbeete & liebt Karotten!',
  },
  snail: {
    kind: 'snail',
    name: 'Schleimi',
    title: 'Schnecke',
    w: 16,
    h: 13,
    speed: 22,
    munchDps: 23,
    scareHits: 1,
    scarePoints: 50,
    favoriteVeggie: 'lettuce',
    canJumpHigh: false,
    description: 'Gemütlich, aber hinterlässt glitschigen Schleim!',
  },
  hedgehog: {
    kind: 'hedgehog',
    name: 'Pieksi',
    title: 'Igel',
    w: 16,
    h: 13,
    speed: 34,
    munchDps: 26,
    scareHits: 1,
    scarePoints: 85,
    favoriteVeggie: 'radish',
    canJumpHigh: false,
    spikyTop: true,
    description: 'Stacheliger Rücken! Lieber mit der Gießkanne verscheuchen!',
  },
  crow: {
    kind: 'crow',
    name: 'Krächz',
    title: 'Krähe',
    w: 18,
    h: 15,
    speed: 68,
    munchDps: 28,
    scareHits: 1,
    scarePoints: 95,
    favoriteVeggie: 'tomato',
    canJumpHigh: true,
    flying: true,
    description: 'Fliegt von oben direkt auf hohe Beete & Balkone!',
  },
  deer: {
    kind: 'deer',
    name: 'Flitzi',
    title: 'Reh',
    w: 20,
    h: 20,
    speed: 62,
    munchDps: 29,
    scareHits: 1,
    scarePoints: 90,
    favoriteVeggie: 'tomato',
    canJumpHigh: true,
    maxJumpHeight: 60,
    description: 'Springt elegant bis auf die obersten Balkone!',
  },
  donkey: {
    kind: 'donkey',
    name: 'Brummi',
    title: 'Esel',
    w: 22,
    h: 20,
    speed: 36,
    munchDps: 36,
    scareHits: 2,
    scarePoints: 140,
    favoriteVeggie: 'pumpkin',
    canJumpHigh: false,
    description: 'Stur & hungrig – braucht 2 Spritzer oder 1 Kopf-Boop!',
  },
  mole: {
    kind: 'mole',
    name: 'Buddel',
    title: 'Maulwurf',
    w: 16,
    h: 14,
    speed: 0,
    munchDps: 25,
    scareHits: 1,
    scarePoints: 100,
    favoriteVeggie: 'radish',
    canJumpHigh: false,
    description: 'Taucht mit wackelndem Erdhügel neben Beeten auf!',
  },
  boar: {
    kind: 'boar',
    name: 'Boss Willi',
    title: 'Wildschwein',
    w: 26,
    h: 20,
    speed: 44,
    munchDps: 46,
    scareHits: 4,
    scarePoints: 400,
    favoriteVeggie: 'pumpkin',
    canJumpHigh: false,
    isBoss: true,
    description: 'Der pummelige Garten-Boss! Braucht 4 Treffer & droppt Power-ups!',
  },
};

export interface PlayableAnimalConfig {
  kind: PlayableAnimalKind;
  name: string;
  title: string;
  w: number;
  h: number;
  speed: number;
  jumpVy: number;
  munchDps: number;
  favoriteVeggie: VeggieKind;
  abilityName: string;
  abilityShort: string;
  abilityKind: 'dash' | 'shield' | 'burrow' | 'shove' | 'charge';
  abilityCost: number;
  abilityColor: string;
  energyRegen: number;
  flying?: boolean;
  spiky?: boolean;
  maxArmor: number;
  sprite:
    | 'rabbit_hop_0'
    | 'snail_crawl_0'
    | 'hedgehog_walk_0'
    | 'crow_fly_0'
    | 'deer_walk_0'
    | 'donkey_walk_0'
    | 'mole_peek_0'
    | 'boar_walk_0';
  tip: string;
}

export const PLAYABLE_ANIMAL_ORDER: PlayableAnimalKind[] = [
  'rabbit',
  'snail',
  'hedgehog',
  'crow',
  'deer',
  'donkey',
  'mole',
  'boar',
];

export const PLAYABLE_ANIMAL_CONFIGS: Record<PlayableAnimalKind, PlayableAnimalConfig> = {
  rabbit: {
    kind: 'rabbit',
    name: 'Hoppel',
    title: 'Hase',
    w: 16,
    h: 15,
    speed: 148,
    jumpVy: -328,
    munchDps: 175,
    favoriteVeggie: 'carrot',
    abilityName: 'Turbo-Hopser',
    abilityShort: 'DASH',
    abilityKind: 'dash',
    abilityCost: 38,
    abilityColor: '#ffe270',
    energyRegen: 30,
    maxArmor: 0,
    sprite: 'rabbit_hop_0',
    tip: 'E/Shift = Turbo-Hopser-Dash! Liebt Karotten!',
  },
  snail: {
    kind: 'snail',
    name: 'Schleimi',
    title: 'Schnecke',
    w: 16,
    h: 13,
    speed: 82,
    jumpVy: -296,
    munchDps: 155,
    favoriteVeggie: 'lettuce',
    abilityName: 'Häuschen-Schutz',
    abilityShort: 'SCHUTZ',
    abilityKind: 'shield',
    abilityCost: 36,
    abilityColor: '#70ddff',
    energyRegen: 34,
    maxArmor: 0,
    sprite: 'snail_crawl_0',
    tip: 'E/Shift halten = Häuschen-Schutz! Schleim bremst!',
  },
  hedgehog: {
    kind: 'hedgehog',
    name: 'Pieksi',
    title: 'Igel',
    w: 16,
    h: 13,
    speed: 112,
    jumpVy: -302,
    munchDps: 165,
    favoriteVeggie: 'radish',
    abilityName: 'Stachel-Kugel',
    abilityShort: 'KUGEL',
    abilityKind: 'shield',
    abilityCost: 34,
    abilityColor: '#ffd166',
    energyRegen: 32,
    spiky: true,
    maxArmor: 0,
    sprite: 'hedgehog_walk_0',
    tip: 'E/Shift halten = Stachel-Kugel! Gärtner prallt ab!',
  },
  crow: {
    kind: 'crow',
    name: 'Krächz',
    title: 'Krähe',
    w: 18,
    h: 15,
    speed: 138,
    jumpVy: -120,
    munchDps: 165,
    favoriteVeggie: 'tomato',
    abilityName: 'Sturzflug',
    abilityShort: 'FLUG',
    abilityKind: 'dash',
    abilityCost: 36,
    abilityColor: '#a8b8ff',
    energyRegen: 32,
    flying: true,
    maxArmor: 0,
    sprite: 'crow_fly_0',
    tip: 'W/S = Fliegen! E/Shift = Sturzflug-Boost!',
  },
  deer: {
    kind: 'deer',
    name: 'Flitzi',
    title: 'Reh',
    w: 20,
    h: 20,
    speed: 164,
    jumpVy: -362,
    munchDps: 170,
    favoriteVeggie: 'tomato',
    abilityName: 'Eleganz-Satz',
    abilityShort: 'SATZ',
    abilityKind: 'dash',
    abilityCost: 40,
    abilityColor: '#ffbe76',
    energyRegen: 30,
    maxArmor: 0,
    sprite: 'deer_walk_0',
    tip: 'Super-Sprung! E/Shift = weiter Eleganz-Satz!',
  },
  donkey: {
    kind: 'donkey',
    name: 'Brummi',
    title: 'Esel',
    w: 22,
    h: 20,
    speed: 108,
    jumpVy: -298,
    munchDps: 185,
    favoriteVeggie: 'pumpkin',
    abilityName: 'I-Ah-Rempler',
    abilityShort: 'I-AH',
    abilityKind: 'shove',
    abilityCost: 48,
    abilityColor: '#cbd5e1',
    energyRegen: 28,
    maxArmor: 1,
    sprite: 'donkey_walk_0',
    tip: '1x Sturkopf-Panzer! E/Shift = I-Ah-Schockwelle!',
  },
  mole: {
    kind: 'mole',
    name: 'Buddel',
    title: 'Maulwurf',
    w: 16,
    h: 14,
    speed: 106,
    jumpVy: -294,
    munchDps: 175,
    favoriteVeggie: 'radish',
    abilityName: 'Abtauchen',
    abilityShort: 'GRABEN',
    abilityKind: 'burrow',
    abilityCost: 34,
    abilityColor: '#d9a473',
    energyRegen: 32,
    maxArmor: 0,
    sprite: 'mole_peek_0',
    tip: 'E/Shift halten = Tunnel-Modus (immun & flink)!',
  },
  boar: {
    kind: 'boar',
    name: 'Boss Willi',
    title: 'Wildschwein',
    w: 26,
    h: 20,
    speed: 122,
    jumpVy: -302,
    munchDps: 200,
    favoriteVeggie: 'pumpkin',
    abilityName: 'Staub-Sprint',
    abilityShort: 'SPRINT',
    abilityKind: 'charge',
    abilityCost: 44,
    abilityColor: '#ff9f43',
    energyRegen: 28,
    maxArmor: 1,
    sprite: 'boar_walk_0',
    tip: '1x Panzer! E/Shift = Staub-Sprint (rammt Gärtner)!',
  },
};

export interface WaveConfig {
  wave: number;
  targetHarvest: number;
  maxVeggies: number;
  maxAnimals: number;
  animalSpawnInterval: number;
  veggieSpawnInterval: number;
  allowedAnimals: AnimalKind[];
  hasBoss: boolean;
  banner: string;
  subtitle: string;
}

export function getWaveConfig(wave: number): WaveConfig {
  if (wave === 1) {
    return {
      wave,
      targetHarvest: 8,
      maxVeggies: 6,
      maxAnimals: 3,
      animalSpawnInterval: 4.3,
      veggieSpawnInterval: 2.2,
      allowedAnimals: ['rabbit', 'snail', 'hedgehog'],
      hasBoss: false,
      banner: 'TAG 1: FRÜHLINGS-BEET',
      subtitle: 'Hase, Schnecke & Stachel-Igel Pieksi schnuppern herum!',
    };
  }
  if (wave === 2) {
    return {
      wave,
      targetHarvest: 11,
      maxVeggies: 7,
      maxAnimals: 4,
      animalSpawnInterval: 3.6,
      veggieSpawnInterval: 1.95,
      allowedAnimals: ['rabbit', 'snail', 'hedgehog', 'crow', 'deer'],
      hasBoss: false,
      banner: 'TAG 2: KRÄHEN & REH!',
      subtitle: 'Neu: Krähe Krächz fliegt an & Reh Flitzi springt hoch!',
    };
  }
  if (wave === 3) {
    return {
      wave,
      targetHarvest: 13,
      maxVeggies: 7,
      maxAnimals: 4,
      animalSpawnInterval: 3.5,
      veggieSpawnInterval: 1.8,
      allowedAnimals: ['rabbit', 'snail', 'hedgehog', 'crow', 'donkey'],
      hasBoss: true,
      banner: 'TAG 3: BOSS WILLI KOMMT!',
      subtitle: 'Wildschwein-Boss Willi & Esel Brummi stürmen das Beet!',
    };
  }
  if (wave === 4) {
    return {
      wave,
      targetHarvest: 16,
      maxVeggies: 8,
      maxAnimals: 5,
      animalSpawnInterval: 3.0,
      veggieSpawnInterval: 1.65,
      allowedAnimals: ['rabbit', 'snail', 'hedgehog', 'crow', 'deer', 'donkey', 'mole'],
      hasBoss: false,
      banner: 'TAG 4: MAULWURF-ALARM!',
      subtitle: 'Neu: Maulwurf Buddel gräbt sich direkt ans Gemüse!',
    };
  }
  const hasBoss = wave % 2 === 1;
  return {
    wave,
    targetHarvest: 15 + wave * 2,
    maxVeggies: Math.min(10, 7 + Math.floor(wave / 2)),
    maxAnimals: Math.min(8, 4 + Math.floor(wave / 2)),
    animalSpawnInterval: Math.max(1.75, 3.2 - wave * 0.15),
    veggieSpawnInterval: Math.max(1.15, 1.8 - wave * 0.08),
    allowedAnimals: ['rabbit', 'snail', 'hedgehog', 'crow', 'deer', 'donkey', 'mole'],
    hasBoss,
    banner: hasBoss ? `TAG ${wave}: BOSS-ANSTURM!` : `TAG ${wave}: ERNTE-CHAOS!`,
    subtitle: hasBoss
      ? 'Wildschwein-Boss Willi ist zurück – schnapp dir Power-ups!'
      : 'Alle hungrigen Gartentiere sind unterwegs!',
  };
}
