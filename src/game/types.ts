export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;
export const GROUND_Y = 236;

export type GamePhase = 'title' | 'playing' | 'wave_clear' | 'paused' | 'gameover';

export type GameMode = 'gardener' | 'alternating' | 'animal';

export type PlayableAnimalKind =
  | 'rabbit'
  | 'snail'
  | 'hedgehog'
  | 'crow'
  | 'deer'
  | 'donkey'
  | 'mole'
  | 'boar';

export type PlayerRole = 'gardener' | 'animal';

export type VeggieKind =
  | 'carrot'
  | 'lettuce'
  | 'tomato'
  | 'pumpkin'
  | 'radish'
  | 'golden_carrot';

export type AnimalKind =
  | 'rabbit'
  | 'snail'
  | 'deer'
  | 'donkey'
  | 'mole'
  | 'hedgehog'
  | 'crow'
  | 'boar';

export type PowerUpKind = 'scarecrow' | 'turbo_boots' | 'mega_can';

export type AnimalState =
  | 'entering'
  | 'seeking'
  | 'munching'
  | 'annoyed'
  | 'scared'
  | 'satisfied'
  | 'burrowing'
  | 'curled'
  | 'charging';

export interface Platform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'ground' | 'raised_bed' | 'trellis' | 'pergola' | 'balcony';
  oneWay: boolean;
  canSpawnVeggie: boolean;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dropThroughTimer: number;
  animTimer: number;
  state: 'idle' | 'run' | 'jump' | 'fall' | 'spray';
  role: PlayerRole;
  animalKind: PlayableAnimalKind;
  water: number; // 0..100 (also serves as ability energy in animal role)
  maxWater: number;
  sprayCooldown: number;
  sprayAnimTimer: number;
  invulnTimer: number;
  speedBoostTimer: number;
  megaCanTimer: number;
  slimeSlowTimer: number;
  blinkTimer: number;
  isShellProtected: boolean;
  isBurrowing: boolean;
  abilityExhausted: boolean; // held ability ran dry, needs to recharge first
  armorHits: number;
  maxArmorHits: number;
  armorRegenTimer: number;
  dashTimer: number;
  munchTargetId: number | null;
  munchSoundTimer: number;
  slimeTrailTimer: number;
  switchCooldown: number;
}

export interface AiGardener {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  animTimer: number;
  state: 'patrol' | 'chasing' | 'telegraph' | 'spraying' | 'stunned';
  stateTimer: number;
  sprayCooldown: number;
  sprayAnimTimer: number;
  jumpCooldown: number;
  dropThroughTimer: number;
  slimeSlowTimer: number;
  targetVeggieId: number | null;
  emote: '' | '!' | 'heart' | 'anger' | 'sweat';
  emoteTimer: number;
  blinkTimer: number;
}

export interface Veggie {
  id: number;
  kind: VeggieKind;
  x: number;
  y: number; // bottom anchor on platform
  platformId: string;
  growth: number; // 0..1, harvestable at >= 0.95
  hp: number; // 100 down to 0 when eaten
  maxHp: number;
  points: number;
  wobblePhase: number;
  beingEatenBy: number | null;
  sparkleTimer: number;
  justPlantedTimer: number;
}

export interface PowerUpPickup {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number; // bottom anchor on platform
  life: number;
  maxLife: number;
  bobPhase: number;
}

export interface ActiveScarecrow {
  id: number;
  x: number;
  y: number; // bottom anchor
  life: number;
  maxLife: number;
  radius: number;
  wavePhase: number;
}

export interface Animal {
  id: number;
  kind: AnimalKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  state: AnimalState;
  stateTimer: number;
  animTimer: number;
  hopCooldown: number;
  dropThroughTimer?: number;
  targetVeggieId: number | null;
  scareHitsNeeded: number;
  scareHitsTaken: number;
  munchProgress: number;
  emote: '' | '!' | '?' | 'heart' | 'anger' | 'sweat' | 'zzz';
  emoteTimer: number;
  slimeTrailTimer: number;
  isBoss?: boolean;
  chargeCooldown?: number;
  hoverPhase?: number;
}

export interface WaterDroplet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  mega?: boolean;
  owner?: 'player' | 'ai';
}

export interface SlimePatch {
  id: number;
  x: number;
  y: number;
  w: number;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

export interface Butterfly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  phase: number;
}

export interface Cloud {
  x: number;
  y: number;
  speed: number;
  variant: 0 | 1 | 2;
}

export interface GameStats {
  harvestedTotal: number;
  harvestedByKind: Record<VeggieKind, number>;
  munchedByPlayerTotal: number;
  munchedByPlayerByKind: Record<VeggieKind, number>;
  scaredTotal: number;
  scaredByKind: Record<AnimalKind, number>;
  powerUpsCollected: number;
  bossesDefeated: number;
  eatenByAnimals: number;
  bestCombo: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  role: PlayerRole;
  playableAnimal: PlayableAnimalKind;
  selectedStartAnimal: PlayableAnimalKind;
  canSwitchAnimal: boolean;
  abilityActive: boolean;
  armorHits: number;
  maxArmorHits: number;
  score: number;
  highScore: number;
  wave: number;
  waveHarvested: number;
  waveTarget: number;
  hearts: number;
  maxHearts: number;
  water: number;
  maxWater: number;
  combo: number;
  comboTimer: number;
  speedBoostTimer: number;
  megaCanTimer: number;
  scarecrowTimer: number;
  bossActive: { name: string; hp: number; maxHp: number } | null;
  waveBannerText: string;
  waveSubtitleText: string;
  waveHeartBonus: boolean;
  stats: GameStats;
  muted: boolean;
  musicEnabled: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  sprayPressed: boolean;
  sprayHeld: boolean;
  switchPressed: boolean;
}

export interface SavedProgress {
  highScore: number;
  bestWave: number;
  totalHarvested: number;
  totalScared: number;
}
