import {
  ActiveScarecrow,
  AiGardener,
  Animal,
  AnimalKind,
  Butterfly,
  Cloud,
  FloatingText,
  GAME_HEIGHT,
  GAME_WIDTH,
  GameMode,
  GamePhase,
  GameStats,
  GROUND_Y,
  HudSnapshot,
  InputState,
  Particle,
  Platform,
  PlayableAnimalKind,
  Player,
  PlayerRole,
  PowerUpKind,
  PowerUpPickup,
  SlimePatch,
  Veggie,
  VeggieKind,
  WaterDroplet,
} from './types';
import {
  ANIMAL_CONFIGS,
  getWaveConfig,
  PLATFORMS,
  PLAYABLE_ANIMAL_CONFIGS,
  PLAYABLE_ANIMAL_ORDER,
  POWERUP_CONFIGS,
  VEGGIE_CONFIGS,
} from './level';
import { audio } from './audio';
import { renderGame } from './renderer';
import { warmSpriteCache } from './sprites';
import { loadProgress, saveProgress } from './storage';

const GRAVITY = 760;
const PLAYER_RUN_SPEED = 132;
const PLAYER_BOOST_SPEED = 184;
const PLAYER_SLIME_SPEED = 84;
const PLAYER_JUMP_VY = -318;
const PLAYER_BOOST_JUMP_VY = -348;
const MAX_HEARTS = 5;
// Share of the veggie cap reserved for the ground, where most animals can reach it
const GROUND_VEGGIE_SHARE = 0.25;
// Energy a drained held ability must recharge to before it can be used again
const ABILITY_RECHARGE_MIN = 25;

function createEmptyStats(): GameStats {
  return {
    harvestedTotal: 0,
    harvestedByKind: {
      carrot: 0,
      lettuce: 0,
      tomato: 0,
      pumpkin: 0,
      radish: 0,
      golden_carrot: 0,
    },
    munchedByPlayerTotal: 0,
    munchedByPlayerByKind: {
      carrot: 0,
      lettuce: 0,
      tomato: 0,
      pumpkin: 0,
      radish: 0,
      golden_carrot: 0,
    },
    scaredTotal: 0,
    scaredByKind: {
      rabbit: 0,
      snail: 0,
      deer: 0,
      donkey: 0,
      mole: 0,
      hedgehog: 0,
      crow: 0,
      boar: 0,
    },
    powerUpsCollected: 0,
    bossesDefeated: 0,
    eatenByAnimals: 0,
    bestCombo: 0,
  };
}

function createInitialPlayer(
  role: PlayerRole = 'gardener',
  animalKind: PlayableAnimalKind = 'rabbit',
): Player {
  const aCfg = PLAYABLE_ANIMAL_CONFIGS[animalKind];
  const w = role === 'animal' ? aCfg.w : 12;
  const h = role === 'animal' ? aCfg.h : 17;
  const maxArmor = role === 'animal' ? aCfg.maxArmor : 0;
  return {
    x: role === 'animal' ? 76 : GAME_WIDTH / 2 - 6,
    y: role === 'animal' && aCfg.flying ? 86 : GROUND_Y - h,
    vx: 0,
    vy: 0,
    w,
    h,
    facing: 1,
    onGround: role !== 'animal' || !aCfg.flying,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    dropThroughTimer: 0,
    animTimer: 0,
    state: 'idle',
    role,
    animalKind,
    water: 100,
    maxWater: 100,
    sprayCooldown: 0,
    sprayAnimTimer: 0,
    invulnTimer: 0,
    speedBoostTimer: 0,
    megaCanTimer: 0,
    slimeSlowTimer: 0,
    blinkTimer: 2.4,
    isShellProtected: false,
    isBurrowing: false,
    abilityExhausted: false,
    armorHits: maxArmor,
    maxArmorHits: maxArmor,
    armorRegenTimer: 0,
    dashTimer: 0,
    munchTargetId: null,
    munchSoundTimer: 0,
    slimeTrailTimer: 0.75,
    switchCooldown: 0,
  };
}

function createAiGardener(): AiGardener {
  return {
    x: GAME_WIDTH - 92,
    y: GROUND_Y - 17,
    vx: 0,
    vy: 0,
    w: 12,
    h: 17,
    facing: -1,
    onGround: true,
    animTimer: 0,
    state: 'patrol',
    stateTimer: 0,
    sprayCooldown: 1.4,
    sprayAnimTimer: 0,
    jumpCooldown: 0.8,
    dropThroughTimer: 0,
    slimeSlowTimer: 0,
    targetVeggieId: null,
    emote: '',
    emoteTimer: 0,
    blinkTimer: 2.2,
  };
}

export class GardenGameEngine {
  private phase: GamePhase = 'title';
  private mode: GameMode = 'alternating';
  private selectedStartAnimal: PlayableAnimalKind = 'rabbit';
  private role: PlayerRole = 'gardener';
  private playableAnimal: PlayableAnimalKind = 'rabbit';
  private time = 0;
  private nextId = 1;

  private score = 0;
  private highScore = 0;
  private wave = 1;
  private waveHarvested = 0;
  private waveTarget = 8;
  private hearts = MAX_HEARTS;

  private combo = 0;
  private comboTimer = 0;
  private waveClearTimer = 0;
  private waveBannerText = '';
  private waveSubtitleText = '';
  private waveIntroBannerTimer = 0;

  private shakeTimer = 0;
  private shakeIntensity = 0;

  private veggieSpawnTimer = 0.6;
  private animalSpawnTimer = 2.0;
  private powerUpSpawnTimer = 8.5;
  private bossSpawnedThisWave = false;
  private bossSpawnTimer = 0;
  private runTrailTimer = 0;

  private player: Player = createInitialPlayer();
  private aiGardener: AiGardener | null = null;
  private veggies: Veggie[] = [];
  private animals: Animal[] = [];
  private powerUps: PowerUpPickup[] = [];
  private scarecrows: ActiveScarecrow[] = [];
  private droplets: WaterDroplet[] = [];
  private slimePatches: SlimePatch[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private clouds: Cloud[] = [];
  private butterflies: Butterfly[] = [];
  private stats: GameStats = createEmptyStats();

  private hudCallback: (snapshot: HudSnapshot) => void;
  private hudSyncAccum = 0;
  private savedHarvested = 0;
  private savedScared = 0;
  private waveHeartBonus = false;

  constructor(onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.hudCallback = onHudUpdate;
    warmSpriteCache();
    this.highScore = loadProgress().highScore;
    this.initAmbient();
    this.setupTitleShowcase();
    this.emitHud();
  }

  private initAmbient(): void {
    this.clouds = [
      { x: 40, y: 22, speed: 6, variant: 0 },
      { x: 180, y: 38, speed: 4.5, variant: 1 },
      { x: 330, y: 18, speed: 7, variant: 2 },
      { x: 455, y: 46, speed: 5.2, variant: 0 },
    ];
    this.butterflies = [
      { x: 90, y: 120, vx: 18, vy: 0, color: '#ffe270', phase: 0 },
      { x: 350, y: 95, vx: -15, vy: 0, color: '#ff9ec2', phase: 2.1 },
      { x: 240, y: 165, vx: 14, vy: 0, color: '#8ae8ff', phase: 4.4 },
    ];
  }

  private setupTitleShowcase(): void {
    this.veggies = [];
    this.animals = [];
    this.powerUps = [];
    this.scarecrows = [];
    this.droplets = [];
    this.slimePatches = [];
    this.particles = [];
    this.floatingTexts = [];
    this.player = createInitialPlayer();
    this.aiGardener = null;
    this.role = 'gardener';

    this.spawnVeggieAt('carrot', PLATFORMS[1], 72, 1);
    this.spawnVeggieAt('lettuce', PLATFORMS[3], 370, 1);
    this.spawnVeggieAt('tomato', PLATFORMS[5], 240, 1);
    this.spawnVeggieAt('pumpkin', PLATFORMS[0], 115, 1);
    this.spawnVeggieAt('radish', PLATFORMS[0], 355, 1);
    this.spawnVeggieAt('golden_carrot', PLATFORMS[7], 130, 1);

    this.spawnShowcaseAnimal('rabbit', 52, GROUND_Y - 15, 1);
    this.spawnShowcaseAnimal('hedgehog', 150, GROUND_Y - 13, 1);
    this.spawnShowcaseAnimal('snail', 395, 184 - 13, -1);
    this.spawnShowcaseAnimal('crow', 310, 56, -1);
    this.spawnShowcaseAnimal('boar', 330, GROUND_Y - 20, -1);
  }

  private spawnShowcaseAnimal(kind: AnimalKind, x: number, y: number, facing: 1 | -1): void {
    const cfg = ANIMAL_CONFIGS[kind];
    this.animals.push({
      id: this.nextId++,
      kind,
      name: cfg.name,
      x,
      y,
      vx: facing * cfg.speed * 0.45,
      vy: 0,
      w: cfg.w,
      h: cfg.h,
      facing,
      onGround: !cfg.flying,
      state: 'seeking',
      stateTimer: 0,
      animTimer: Math.random() * 5,
      hopCooldown: 0.7 + Math.random(),
      targetVeggieId: null,
      scareHitsNeeded: cfg.scareHits,
      scareHitsTaken: 0,
      munchProgress: 0,
      emote: '',
      emoteTimer: 0,
      slimeTrailTimer: 2,
      isBoss: cfg.isBoss,
      hoverPhase: Math.random() * Math.PI * 2,
    });
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    this.emitHud();
  }

  public setSelectedStartAnimal(kind: PlayableAnimalKind): void {
    this.selectedStartAnimal = kind;
    this.emitHud();
  }

  public switchAnimal(): void {
    if (this.phase !== 'playing' || this.role !== 'animal' || this.mode !== 'animal') return;
    if (this.player.switchCooldown > 0) return;

    const idx = PLAYABLE_ANIMAL_ORDER.indexOf(this.playableAnimal);
    const next = PLAYABLE_ANIMAL_ORDER[(idx + 1) % PLAYABLE_ANIMAL_ORDER.length];
    this.applyPlayerAnimalKind(next, true);
    this.emitHud();
  }

  private applyPlayerAnimalKind(kind: PlayableAnimalKind, withFx: boolean): void {
    const p = this.player;
    const cfg = PLAYABLE_ANIMAL_CONFIGS[kind];
    const prevBottom = p.y + p.h;
    const prevCenterX = p.x + p.w / 2;

    this.playableAnimal = kind;
    p.animalKind = kind;
    p.w = cfg.w;
    p.h = cfg.h;
    p.x = Math.max(4, Math.min(GAME_WIDTH - 4 - p.w, prevCenterX - p.w / 2));
    p.y = Math.max(12, Math.min(GROUND_Y - p.h, prevBottom - p.h));
    p.isShellProtected = false;
    p.isBurrowing = false;
    p.dashTimer = 0;
    p.munchTargetId = null;
    p.maxArmorHits = cfg.maxArmor;
    p.armorHits = cfg.maxArmor;
    p.armorRegenTimer = 0;
    p.switchCooldown = 0.3;

    if (withFx) {
      audio.roleSwitch();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, cfg.abilityColor, 12, 78);
      this.spawnFloatingText(
        p.x + p.w / 2,
        p.y - 12,
        `${cfg.name.toUpperCase()}!`,
        cfg.abilityColor,
      );
    }
  }

  private resolveWaveRole(waveNum: number): { role: PlayerRole; animal: PlayableAnimalKind } {
    if (this.mode === 'gardener') {
      return { role: 'gardener', animal: 'rabbit' };
    }
    if (this.mode === 'animal') {
      const animal = waveNum === 1 ? this.selectedStartAnimal : this.playableAnimal;
      return { role: 'animal', animal };
    }
    // Alternating mode: odd waves = Gardener, even waves = rotates through all 8 animals!
    if (waveNum % 2 === 1) {
      return { role: 'gardener', animal: this.playableAnimal };
    }
    const animalTurn = Math.floor(waveNum / 2) - 1;
    return {
      role: 'animal',
      animal: PLAYABLE_ANIMAL_ORDER[animalTurn % PLAYABLE_ANIMAL_ORDER.length],
    };
  }

  public startNewGame(): void {
    if (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'wave_clear') {
      this.persistProgress();
    }
    audio.unlock();
    audio.startMusic();
    this.phase = 'playing';
    this.score = 0;
    this.wave = 1;
    this.hearts = MAX_HEARTS;
    this.combo = 0;
    this.comboTimer = 0;
    this.stats = createEmptyStats();
    this.savedHarvested = 0;
    this.savedScared = 0;
    this.waveHeartBonus = false;

    this.veggies = [];
    this.animals = [];
    this.powerUps = [];
    this.scarecrows = [];
    this.droplets = [];
    this.slimePatches = [];
    this.particles = [];
    this.floatingTexts = [];
    this.aiGardener = null;

    const first = this.resolveWaveRole(1);
    this.role = first.role;
    this.playableAnimal = first.animal;
    this.player = createInitialPlayer(first.role, first.animal);

    this.beginWave(1);
    this.emitHud();
  }

  private beginWave(waveNum: number): void {
    this.wave = waveNum;
    const prevRole = this.role;
    const { role, animal } = this.resolveWaveRole(waveNum);
    this.role = role;
    this.playableAnimal = animal;

    // Clear leftover actors cleanly when switching roles
    this.droplets = [];
    this.slimePatches = [];
    this.scarecrows = [];
    this.animals = [];
    this.waveHeartBonus = false;
    this.waveHarvested = 0;
    this.waveIntroBannerTimer = 3.1;
    this.veggieSpawnTimer = 0.4;
    this.powerUpSpawnTimer = 7.0;
    this.bossSpawnedThisWave = false;

    if (role === 'animal') {
      const aCfg = PLAYABLE_ANIMAL_CONFIGS[animal];
      this.player = createInitialPlayer('animal', animal);
      this.aiGardener = createAiGardener();
      this.waveTarget = 5 + Math.min(6, Math.floor(waveNum / 2) + 1);
      this.animalSpawnTimer = 999;
      this.bossSpawnTimer = 0;

      this.waveBannerText = `TAG ${waveNum}: ${aCfg.name.toUpperCase()}-ZEIT!`;
      this.waveSubtitleText = `Stibitze ${this.waveTarget} Gemüse! ${aCfg.tip}`;

      if (waveNum > 1) {
        audio.roleSwitch();
        this.spawnBurst(this.player.x + aCfg.w / 2, this.player.y + aCfg.h / 2, aCfg.abilityColor, 14, 85);
      }

      // Guarantee plenty of veggies incl. favorite veggie for instant fun!
      this.veggies = [];
      const fav: VeggieKind = aCfg.favoriteVeggie;
      this.spawnVeggieAt(fav, PLATFORMS[1], 88, 0.92);
      this.spawnVeggieAt(fav, PLATFORMS[0], 348, 0.92);
      for (let i = 0; i < 4; i++) {
        this.spawnRandomVeggie(true);
      }
      return;
    }

    // Gardener role wave
    this.aiGardener = null;
    if (prevRole !== 'gardener') {
      this.player = createInitialPlayer('gardener', animal);
      if (waveNum > 1) {
        audio.roleSwitch();
      }
    }
    const cfg = getWaveConfig(waveNum);
    this.waveTarget = cfg.targetHarvest;
    this.waveBannerText = cfg.banner;
    this.waveSubtitleText = cfg.subtitle;
    this.animalSpawnTimer = 1.8;
    this.bossSpawnTimer = cfg.hasBoss ? 3.4 : 0;

    // Seed initial veggies
    const needed = Math.max(0, 4 - this.veggies.length);
    for (let i = 0; i < needed; i++) {
      this.spawnRandomVeggie(true);
    }
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.emitHud();
    }
  }

  public toggleMute(): void {
    audio.muted = !audio.muted;
    if (audio.muted) {
      audio.stopMusic();
    } else if (audio.musicEnabled && this.phase === 'playing') {
      audio.startMusic();
    }
    this.emitHud();
  }

  public toggleMusic(): void {
    audio.musicEnabled = !audio.musicEnabled;
    if (!audio.musicEnabled) {
      audio.stopMusic();
    } else if (this.phase === 'playing') {
      audio.startMusic();
    }
    this.emitHud();
  }

  public returnToTitle(): void {
    if (this.phase === 'playing' || this.phase === 'paused' || this.phase === 'wave_clear') {
      this.persistProgress();
    }
    audio.stopMusic();
    this.phase = 'title';
    this.setupTitleShowcase();
    this.emitHud();
  }

  public dispose(): void {
    audio.stopMusic();
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public persistProgress(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused' && this.phase !== 'wave_clear') return;

    const harvested = this.stats.harvestedTotal + this.stats.munchedByPlayerTotal;
    const scared = this.stats.scaredTotal;
    const saved = saveProgress({
      score: this.score,
      wave: this.wave,
      harvested,
      scared,
      harvestedDelta: Math.max(0, harvested - this.savedHarvested),
      scaredDelta: Math.max(0, scared - this.savedScared),
    });
    this.savedHarvested = harvested;
    this.savedScared = scared;
    this.highScore = saved.highScore;
  }

  public update(dtRaw: number, input: InputState): void {
    const dt = Math.min(dtRaw, 0.05);
    this.time += dt;

    this.updateAmbient(dt);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.phase === 'title') {
      this.updateTitleShowcase(dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      return;
    }

    if (this.phase === 'paused' || this.phase === 'gameover') {
      return;
    }

    if (this.waveIntroBannerTimer > 0) {
      this.waveIntroBannerTimer = Math.max(0, this.waveIntroBannerTimer - dt);
    }

    if (this.phase === 'wave_clear') {
      this.waveClearTimer -= dt;
      if (this.role === 'animal') {
        this.updateAnimalPlayer(dt, input, true);
      } else {
        this.updatePlayer(dt, input);
      }
      this.updateWaterDroplets(dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      if (this.waveClearTimer <= 0) {
        this.phase = 'playing';
        this.beginWave(this.wave + 1);
        this.emitHud();
      }
      return;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    this.updateSpawners(dt);
    this.updateVeggies(dt);
    if (this.role === 'animal') {
      this.updateAnimalPlayer(dt, input, false);
      this.updateAiGardener(dt);
    } else {
      this.updatePlayer(dt, input);
      this.updateScarecrows(dt);
      this.updateAnimals(dt);
    }
    this.updatePowerUps(dt);
    this.updateSlimePatches(dt);
    this.updateWaterDroplets(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (this.waveHarvested >= this.waveTarget) {
      this.completeWave();
    }

    if (this.hearts <= 0) {
      this.triggerGameOver();
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.emitHud();
    }
  }

  private updateAmbient(dt: number): void {
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > GAME_WIDTH + 30) {
        c.x = -55;
      }
    }
    for (const b of this.butterflies) {
      b.x += b.vx * dt;
      b.y += Math.sin(this.time * 3.5 + b.phase) * 14 * dt;
      if (b.x < -12) b.x = GAME_WIDTH + 10;
      if (b.x > GAME_WIDTH + 12) b.x = -10;
    }
  }

  private updateTitleShowcase(dt: number): void {
    this.player.animTimer += dt;
    this.player.blinkTimer -= dt;
    if (this.player.blinkTimer <= 0) {
      this.player.blinkTimer = 2.2 + Math.random() * 2.5;
    }
    for (const a of this.animals) {
      a.animTimer += dt;
      a.x += a.vx * dt;
      if (a.kind === 'crow') {
        a.y = 54 + Math.sin(this.time * 3 + (a.hoverPhase ?? 0)) * 10;
      } else if (a.kind === 'rabbit') {
        a.hopCooldown -= dt;
        if (a.hopCooldown <= 0 && a.onGround) {
          a.vy = -140;
          a.onGround = false;
          a.hopCooldown = 0.8 + Math.random() * 0.5;
        }
        if (!a.onGround) {
          a.vy += GRAVITY * dt;
          a.y += a.vy * dt;
          if (a.y + a.h >= GROUND_Y) {
            a.y = GROUND_Y - a.h;
            a.vy = 0;
            a.onGround = true;
          }
        }
      }
      if (a.x < 18) {
        a.x = 18;
        a.facing = 1;
        a.vx = Math.abs(a.vx);
      } else if (a.x + a.w > GAME_WIDTH - 18) {
        a.x = GAME_WIDTH - 18 - a.w;
        a.facing = -1;
        a.vx = -Math.abs(a.vx);
      }
    }
  }

  private updateSpawners(dt: number): void {
    const cfg = getWaveConfig(this.wave);

    // Spawn veggies
    this.veggieSpawnTimer -= dt;
    if (this.veggieSpawnTimer <= 0) {
      const maxV = this.role === 'animal' ? Math.max(7, cfg.maxVeggies) : cfg.maxVeggies;
      if (this.veggies.length < maxV) {
        this.spawnRandomVeggie(this.role === 'animal');
      }
      this.veggieSpawnTimer = cfg.veggieSpawnInterval * (0.85 + Math.random() * 0.35);
    }

    // Spawn Power-ups periodically
    this.powerUpSpawnTimer -= dt;
    if (this.powerUpSpawnTimer <= 0) {
      if (this.powerUps.length < 2) {
        this.spawnRandomPowerUp();
      }
      this.powerUpSpawnTimer = 10.5 + Math.random() * 4.5;
    }

    if (this.role === 'animal') {
      return;
    }

    // Spawn Boss Willi on boss waves!
    if (cfg.hasBoss && !this.bossSpawnedThisWave) {
      this.bossSpawnTimer -= dt;
      if (this.bossSpawnTimer <= 0) {
        this.bossSpawnedThisWave = true;
        this.spawnBoarBoss();
      }
    }

    // Spawn hungry animals
    const activeAnimals = this.animals.filter(
      (a) => a.state !== 'scared' && a.state !== 'satisfied' && !a.isBoss,
    ).length;
    this.animalSpawnTimer -= dt;
    if (this.animalSpawnTimer <= 0) {
      if (activeAnimals < cfg.maxAnimals && this.veggies.length > 0) {
        this.spawnRandomAnimal(cfg.allowedAnimals);
      }
      this.animalSpawnTimer = cfg.animalSpawnInterval * (0.85 + Math.random() * 0.35);
    }
  }

  private spawnRandomPowerUp(fixedPos?: { x: number; y: number }): void {
    const kinds: PowerUpKind[] = ['scarecrow', 'turbo_boots', 'mega_can'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];

    let x = fixedPos?.x ?? GAME_WIDTH / 2;
    let y = fixedPos?.y ?? 134;

    if (!fixedPos) {
      const upperPlatforms = PLATFORMS.filter((p) => p.id !== 'ground');
      const plat = upperPlatforms[Math.floor(Math.random() * upperPlatforms.length)];
      x = plat.x + 18 + Math.random() * Math.max(10, plat.w - 36);
      y = plat.y;
    }

    this.powerUps.push({
      id: this.nextId++,
      kind,
      x,
      y,
      life: 11.5,
      maxLife: 11.5,
      bobPhase: Math.random() * Math.PI * 2,
    });
    this.spawnBurst(x, y - 8, POWERUP_CONFIGS[kind].color, 8, 65);
  }

  private spawnBoarBoss(): void {
    const cfg = ANIMAL_CONFIGS.boar;
    const fromLeft = Math.random() < 0.5;
    const facing: 1 | -1 = fromLeft ? 1 : -1;
    const hitScale = Math.min(6, cfg.scareHits + Math.floor(Math.max(0, this.wave - 3) / 2));

    this.animals.push({
      id: this.nextId++,
      kind: 'boar',
      name: cfg.name,
      x: fromLeft ? -cfg.w : GAME_WIDTH,
      y: GROUND_Y - cfg.h,
      vx: facing * cfg.speed,
      vy: 0,
      w: cfg.w,
      h: cfg.h,
      facing,
      onGround: true,
      state: 'entering',
      stateTimer: 0.7,
      animTimer: 0,
      hopCooldown: 0,
      targetVeggieId: null,
      scareHitsNeeded: hitScale,
      scareHitsTaken: 0,
      munchProgress: 0,
      emote: 'anger',
      emoteTimer: 1.6,
      slimeTrailTimer: 0,
      isBoss: true,
      chargeCooldown: 2.8,
    });

    audio.boarEntrance();
    this.triggerShake(4.5, 0.35);
    this.spawnFloatingText(GAME_WIDTH / 2, 68, 'BOSS WILLI STÜRMT AN!', '#ff9f43');
    this.emitHud();
  }

  private pickWeightedVeggieKind(): VeggieKind {
    const kinds = Object.values(VEGGIE_CONFIGS);
    const total = kinds.reduce((acc, k) => acc + k.weight, 0);
    let r = Math.random() * total;
    for (const k of kinds) {
      r -= k.weight;
      if (r <= 0) return k.kind;
    }
    return 'carrot';
  }

  private spawnRandomVeggie(startNearlyRipe: boolean): void {
    let spawnPlatforms = PLATFORMS.filter((p) => p.canSpawnVeggie);
    if (this.role === 'gardener') {
      // Keep part of the crop on the ground so snail, hedgehog, donkey & boss have targets
      const maxVeggies = getWaveConfig(this.wave).maxVeggies;
      const reserved = Math.round(maxVeggies * GROUND_VEGGIE_SHARE);
      const onGround = this.veggies.filter((v) => v.platformId === 'ground').length;
      const above = this.veggies.length - onGround;
      if (onGround < reserved && (above >= maxVeggies - reserved || Math.random() < 0.5)) {
        spawnPlatforms = spawnPlatforms.filter((p) => p.id === 'ground');
      }
    }
    for (let attempt = 0; attempt < 14; attempt++) {
      const plat = spawnPlatforms[Math.floor(Math.random() * spawnPlatforms.length)];
      let minX = plat.x + 14;
      let maxX = plat.x + plat.w - 14;
      if (plat.id === 'ground') {
        if (Math.random() < 0.5) {
          minX = 28;
          maxX = 172;
        } else {
          minX = 308;
          maxX = 452;
        }
      }
      const x = minX + Math.random() * Math.max(4, maxX - minX);
      const tooClose = this.veggies.some(
        (v) => Math.abs(v.x - x) < 26 && Math.abs(v.y - plat.y) < 16,
      );
      if (tooClose) continue;

      const kind = this.pickWeightedVeggieKind();
      this.spawnVeggieAt(kind, plat, x, startNearlyRipe ? 0.85 : 0.15);
      return;
    }
  }

  private spawnVeggieAt(kind: VeggieKind, plat: Platform, x: number, initialGrowth: number): void {
    const cfg = VEGGIE_CONFIGS[kind];
    this.veggies.push({
      id: this.nextId++,
      kind,
      x,
      y: plat.y,
      platformId: plat.id,
      growth: initialGrowth,
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      points: cfg.points,
      wobblePhase: Math.random() * Math.PI * 2,
      beingEatenBy: null,
      sparkleTimer: 0,
      justPlantedTimer: 0.4,
    });
    this.spawnBurst(x, plat.y - 2, '#7d4a2b', 4, 35);
  }

  private spawnRandomAnimal(allowed: AnimalKind[]): void {
    const kind = allowed[Math.floor(Math.random() * allowed.length)];
    const cfg = ANIMAL_CONFIGS[kind];

    if (kind === 'mole') {
      const candidateVeggies = this.veggies.filter(
        (v) =>
          v.growth >= 0.7 &&
          (v.platformId === 'ground' || v.platformId === 'bed_left' || v.platformId === 'bed_right'),
      );
      if (candidateVeggies.length === 0) {
        this.spawnRandomAnimal(['rabbit', 'hedgehog']);
        return;
      }
      const target = candidateVeggies[Math.floor(Math.random() * candidateVeggies.length)];
      const side = Math.random() < 0.5 ? -1 : 1;
      const mx = Math.max(18, Math.min(GAME_WIDTH - 34, target.x + side * 15 - cfg.w / 2));
      const my = target.y - cfg.h;
      this.animals.push({
        id: this.nextId++,
        kind: 'mole',
        name: cfg.name,
        x: mx,
        y: my,
        vx: 0,
        vy: 0,
        w: cfg.w,
        h: cfg.h,
        facing: side === 1 ? -1 : 1,
        onGround: true,
        state: 'burrowing',
        stateTimer: 1.35,
        animTimer: 0,
        hopCooldown: 0,
        targetVeggieId: target.id,
        scareHitsNeeded: cfg.scareHits,
        scareHitsTaken: 0,
        munchProgress: 0,
        emote: '!',
        emoteTimer: 1.2,
        slimeTrailTimer: 0,
      });
      this.spawnBurst(mx + 8, target.y - 2, '#7d4a2b', 7, 50);
      return;
    }

    if (kind === 'crow') {
      const fromLeft = Math.random() < 0.5;
      const facing: 1 | -1 = fromLeft ? 1 : -1;
      this.animals.push({
        id: this.nextId++,
        kind: 'crow',
        name: cfg.name,
        x: fromLeft ? -cfg.w : GAME_WIDTH,
        y: 18 + Math.random() * 26,
        vx: facing * cfg.speed,
        vy: 0,
        w: cfg.w,
        h: cfg.h,
        facing,
        onGround: false,
        state: 'seeking',
        stateTimer: 0,
        animTimer: 0,
        hopCooldown: 0,
        targetVeggieId: null,
        scareHitsNeeded: cfg.scareHits,
        scareHitsTaken: 0,
        munchProgress: 0,
        emote: '',
        emoteTimer: 0,
        slimeTrailTimer: 0,
        hoverPhase: Math.random() * Math.PI * 2,
      });
      return;
    }

    const fromLeft = Math.random() < 0.5;
    const facing: 1 | -1 = fromLeft ? 1 : -1;
    let spawnY = GROUND_Y - cfg.h;

    if ((kind === 'snail' || kind === 'hedgehog') && Math.random() < 0.42) {
      spawnY = 184 - cfg.h;
    } else if (kind === 'deer' && Math.random() < 0.35) {
      spawnY = 132 - cfg.h;
    }

    const spawnX = fromLeft ? -cfg.w + 2 : GAME_WIDTH - 2;
    // Upper platforms start a bit inside the screen: hop in so the animal lands on them
    const hopsIn = spawnY < GROUND_Y - cfg.h;
    this.animals.push({
      id: this.nextId++,
      kind,
      name: cfg.name,
      x: spawnX,
      y: spawnY,
      vx: facing * (hopsIn ? 82 : cfg.speed),
      vy: hopsIn ? -175 : 0,
      w: cfg.w,
      h: cfg.h,
      facing,
      onGround: false,
      state: 'entering',
      stateTimer: 0.65,
      animTimer: 0,
      hopCooldown: 0.35,
      targetVeggieId: null,
      scareHitsNeeded: cfg.scareHits,
      scareHitsTaken: 0,
      munchProgress: 0,
      emote: '',
      emoteTimer: 0,
      slimeTrailTimer: 1.1,
    });
  }

  private updateAnimalPlayer(dt: number, input: InputState, celebrateOnly: boolean): void {
    const p = this.player;
    const aCfg = PLAYABLE_ANIMAL_CONFIGS[p.animalKind];
    p.animTimer += dt;
    p.sprayCooldown = Math.max(0, p.sprayCooldown - dt);
    p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.switchCooldown = Math.max(0, p.switchCooldown - dt);
    p.munchTargetId = null;

    // Regenerate bonus armor for Donkey & Boss Willi slowly after taking a hit
    if (p.maxArmorHits > 0 && p.armorHits < p.maxArmorHits) {
      p.armorRegenTimer += dt;
      if (p.armorRegenTimer >= 11) {
        p.armorRegenTimer = 0;
        p.armorHits = p.maxArmorHits;
        this.spawnFloatingText(p.x + p.w / 2, p.y - 14, 'PANZER BEREIT!', '#ffbe76');
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#ffbe76', 8, 60);
      }
    }

    if (!celebrateOnly && input.switchPressed && this.mode === 'animal') {
      this.switchAnimal();
    }

    const isSnail = p.animalKind === 'snail';
    const isHedgehog = p.animalKind === 'hedgehog';
    const isCrow = p.animalKind === 'crow';
    const isMole = p.animalKind === 'mole';
    const isBoar = p.animalKind === 'boar';

    if (p.water >= ABILITY_RECHARGE_MIN) p.abilityExhausted = false;

    // Held abilities: Snail shell / Hedgehog curl / Mole burrow!
    if (
      !celebrateOnly &&
      (aCfg.abilityKind === 'shield' || aCfg.abilityKind === 'burrow') &&
      input.sprayHeld &&
      !p.abilityExhausted
    ) {
      if (aCfg.abilityKind === 'shield') {
        if (!p.isShellProtected) {
          audio.animalScared(isHedgehog ? 'hedgehog' : 'snail');
          this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, aCfg.abilityColor, 5, 50);
        }
        p.isShellProtected = true;
        p.isBurrowing = false;
      } else {
        if (!p.isBurrowing) {
          this.spawnBurst(p.x + p.w / 2, p.y + p.h - 2, '#7d4a2b', 7, 55);
        }
        p.isBurrowing = true;
        p.isShellProtected = false;
      }
      p.water = Math.max(0, p.water - aCfg.abilityCost * dt);
      if (p.water <= 0.5) {
        p.abilityExhausted = true;
        p.isShellProtected = false;
        p.isBurrowing = false;
      }
    } else {
      if (p.isBurrowing) {
        this.spawnBurst(p.x + p.w / 2, p.y + p.h - 2, '#7d4a2b', 6, 55);
      }
      p.isShellProtected = false;
      p.isBurrowing = false;
      p.water = Math.min(p.maxWater, p.water + aCfg.energyRegen * dt);
    }

    // Trigger abilities: Dash / Leap / Charge / Donkey I-Ah Shove!
    if (!celebrateOnly && input.sprayPressed && p.sprayCooldown <= 0 && p.water >= aCfg.abilityCost) {
      if (aCfg.abilityKind === 'dash') {
        p.water = Math.max(0, p.water - aCfg.abilityCost);
        p.sprayCooldown = 0.55;
        p.dashTimer = isCrow ? 0.28 : 0.25;
        if (p.animalKind === 'deer') {
          p.vx = p.facing * (p.speedBoostTimer > 0 ? 285 : 248);
          p.vy = -265;
          p.onGround = false;
          audio.rabbitDash();
        } else if (isCrow) {
          p.vx = p.facing * (p.speedBoostTimer > 0 ? 290 : 255);
          p.vy = input.down ? 120 : input.up ? -120 : 12;
          audio.animalScared('crow');
        } else {
          p.vx = p.facing * (p.speedBoostTimer > 0 ? 305 : 268);
          p.vy = -125;
          p.onGround = false;
          audio.rabbitDash();
        }
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, aCfg.abilityColor, 9, 80);
      } else if (aCfg.abilityKind === 'charge') {
        // Boss Willi Staub-Sprint!
        p.water = Math.max(0, p.water - aCfg.abilityCost);
        p.sprayCooldown = 0.72;
        p.dashTimer = 0.38;
        p.vx = p.facing * (p.speedBoostTimer > 0 ? 320 : 288);
        p.vy = -35;
        audio.boarEntrance();
        this.triggerShake(2.8, 0.2);
        this.spawnBurst(p.x + p.w / 2, p.y + p.h - 2, '#d9c8a9', 10, 75);
      } else if (aCfg.abilityKind === 'shove') {
        // Donkey I-Ah Shockwave!
        p.water = Math.max(0, p.water - aCfg.abilityCost);
        p.sprayCooldown = 0.75;
        p.dashTimer = 0.22;
        p.vx = p.facing * 125;
        audio.animalScared('donkey');
        this.spawnFloatingText(p.x + p.w / 2, p.y - 14, 'I-AH!!', '#cbd5e1');
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#e2dac8', 12, 95);
        this.triggerShake(2.5, 0.18);
        if (this.aiGardener) {
          const ai = this.aiGardener;
          const dist = Math.hypot(ai.x + ai.w / 2 - (p.x + p.w / 2), ai.y + ai.h / 2 - (p.y + p.h / 2));
          if (dist < 82) {
            const pushDir: 1 | -1 = ai.x >= p.x ? 1 : -1;
            ai.state = 'stunned';
            ai.stateTimer = 1.35;
            ai.vx = pushDir * 155;
            ai.vy = -175;
            ai.onGround = false;
            ai.emote = 'sweat';
            ai.emoteTimer = 1.3;
            this.score += 60;
            if (this.score > this.highScore) this.highScore = this.score;
            this.spawnFloatingText(ai.x + ai.w / 2, ai.y - 12, 'SCHUBBS! +60', '#ffe270');
          }
        }
      }
    }

    // Horizontal movement
    const rawMove = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const moveDir = isSnail && p.isShellProtected ? 0 : rawMove;
    let baseSpeed = aCfg.speed;
    if (isHedgehog && p.isShellProtected) baseSpeed = 58;
    if (isMole && p.isBurrowing) baseSpeed = 128;
    const maxSpeed = p.speedBoostTimer > 0 ? baseSpeed * 1.32 : baseSpeed;

    if (p.dashTimer > 0) {
      p.vx *= Math.pow(0.96, dt * 60);
      if (Math.random() < 0.6) {
        this.particles.push({
          x: p.x + p.w / 2,
          y: p.y + p.h - 2,
          vx: -p.facing * 28,
          vy: -12,
          color: isBoar ? '#d9c8a9' : aCfg.abilityColor,
          size: 2,
          life: 0.24,
          maxLife: 0.24,
          gravity: 40,
        });
      }
    } else if (moveDir !== 0) {
      p.facing = moveDir as 1 | -1;
      const accel = p.onGround || isCrow ? 1050 : 720;
      p.vx += moveDir * accel * dt;
      if (Math.abs(p.vx) > maxSpeed) {
        p.vx = Math.sign(p.vx) * maxSpeed;
      }
    } else {
      const friction = p.onGround || isCrow ? 920 : 260;
      if (Math.abs(p.vx) <= friction * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * friction * dt;
      }
    }

    // Free flight physics for Crow!
    if (isCrow) {
      const flySpeed = p.speedBoostTimer > 0 ? 155 : 118;
      if (p.dashTimer <= 0) {
        if (input.up) {
          p.vy = -flySpeed;
        } else if (input.down) {
          p.vy = flySpeed;
        } else {
          // Gentle cozy wing glide
          p.vy = Math.sin(this.time * 5) * 14;
        }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 4) {
        p.x = 4;
        p.vx = 0;
      } else if (p.x + p.w > GAME_WIDTH - 4) {
        p.x = GAME_WIDTH - 4 - p.w;
        p.vx = 0;
      }
      if (p.y < 14) {
        p.y = 14;
        p.vy = 0;
      } else if (p.y + p.h > GROUND_Y) {
        p.y = GROUND_Y - p.h;
        p.vy = 0;
        p.onGround = true;
      } else {
        p.onGround = false;
      }
    } else {
      // Ground / platformer physics
      if (p.onGround) {
        p.coyoteTimer = 0.11;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (input.jumpPressed && !p.isShellProtected && !p.isBurrowing) {
        p.jumpBufferTimer = 0.12;
      } else {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      if (input.down && !p.isShellProtected && !p.isBurrowing && p.onGround && p.y + p.h < GROUND_Y - 2) {
        if (input.jumpPressed || Math.abs(p.vx) < 25) {
          p.dropThroughTimer = 0.22;
          p.onGround = false;
          p.y += 2;
          p.vy = 55;
          p.jumpBufferTimer = 0;
        }
      }

      if (
        p.jumpBufferTimer > 0 &&
        p.coyoteTimer > 0 &&
        p.dropThroughTimer <= 0 &&
        !p.isShellProtected &&
        !p.isBurrowing
      ) {
        p.vy = p.speedBoostTimer > 0 ? aCfg.jumpVy - 26 : aCfg.jumpVy;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        audio.jump();
        this.spawnBurst(
          p.x + p.w / 2,
          p.y + p.h,
          isSnail ? '#a4f57a' : '#d9efc2',
          4,
          42,
        );
      }

      if (!input.jumpHeld && p.vy < -120 && p.dashTimer <= 0) {
        p.vy *= Math.pow(0.62, dt * 60);
      }

      // Snail leaves glistening slime patches that slow the AI Gardener!
      if (!celebrateOnly && isSnail && p.onGround && Math.abs(p.vx) > 12 && !p.isShellProtected) {
        p.slimeTrailTimer -= dt;
        if (p.slimeTrailTimer <= 0) {
          p.slimeTrailTimer = 0.92;
          if (this.slimePatches.length < 18) {
            this.slimePatches.push({
              id: this.nextId++,
              x: p.x + 1,
              y: p.y + p.h,
              w: 15,
              life: 6.5,
              maxLife: 6.5,
            });
          }
        }
      }

      // Mole burrow dust trail
      if (isMole && p.isBurrowing && Math.abs(p.vx) > 15 && Math.random() < 0.35) {
        this.spawnBurst(p.x + p.w / 2, p.y + p.h - 1, '#7d4a2b', 2, 32);
      }

      p.vy = Math.min(460, p.vy + GRAVITY * dt);
      const prevBottom = p.y + p.h;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.x < 4) {
        p.x = 4;
        p.vx = 0;
      } else if (p.x + p.w > GAME_WIDTH - 4) {
        p.x = GAME_WIDTH - 4 - p.w;
        p.vx = 0;
      }

      p.onGround = false;
      for (const plat of PLATFORMS) {
        if (p.x + p.w <= plat.x + 2 || p.x >= plat.x + plat.w - 2) continue;
        if (plat.oneWay && p.dropThroughTimer > 0) continue;

        if (p.vy >= 0 && prevBottom <= plat.y + 4 && p.y + p.h >= plat.y) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }

      if (p.y + p.h > GROUND_Y) {
        p.y = GROUND_Y - p.h;
        p.vy = 0;
        p.onGround = true;
      }
    }

    if (celebrateOnly) return;

    // Collect Power-ups as playful animal snacks!
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      const dx = Math.abs(p.x + p.w / 2 - pu.x);
      const dy = Math.abs(p.y + p.h - pu.y);
      if (dx < 16 && dy < 18) {
        this.collectPowerUp(i);
      }
    }

    // Automatically nibble nearby ripe veggies!
    if (!p.isShellProtected && !p.isBurrowing) {
      const favoriteKind: VeggieKind = aCfg.favoriteVeggie;
      const target = this.veggies.find(
        (v) =>
          v.growth >= 0.72 &&
          Math.abs(p.x + p.w / 2 - v.x) < (isBoar ? 19 : 16) &&
          Math.abs(p.y + p.h - v.y) < 17,
      );
      if (target) {
        p.munchTargetId = target.id;
        target.beingEatenBy = -99;
        const isFav = target.kind === favoriteKind;
        const dps = aCfg.munchDps * (isFav ? 1.55 : 1.0);
        target.hp -= dps * dt;
        p.munchSoundTimer -= dt;
        if (p.munchSoundTimer <= 0) {
          p.munchSoundTimer = 0.2;
          audio.munch();
          this.spawnBurst(target.x, target.y - 6, VEGGIE_CONFIGS[target.kind].crumbColor, 3, 45);
        }
        if (target.hp <= 0) {
          const idx = this.veggies.findIndex((v) => v.id === target.id);
          if (idx !== -1) {
            this.playerMunchVeggie(idx, isFav);
          }
        }
      }
    }
  }

  private playerMunchVeggie(index: number, isFavorite: boolean): void {
    const v = this.veggies[index];
    this.veggies.splice(index, 1);

    this.combo += 1;
    this.comboTimer = 3.6;
    if (this.combo > this.stats.bestCombo) {
      this.stats.bestCombo = this.combo;
    }

    const mult = Math.min(4, 1 + Math.floor((this.combo - 1) / 2));
    const favFactor = isFavorite ? 1.5 : 1;
    const gained = Math.round(v.points * favFactor * mult);
    this.score += gained;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }

    this.waveHarvested += 1;
    this.stats.munchedByPlayerTotal += 1;
    this.stats.munchedByPlayerByKind[v.kind] += 1;

    const isGolden = v.kind === 'golden_carrot';
    audio.harvest(this.combo, isGolden);

    if (isGolden) {
      this.player.water = this.player.maxWater;
      this.player.speedBoostTimer = Math.max(this.player.speedBoostTimer, 5.5);
      this.spawnFloatingText(v.x, v.y - 22, 'TURBO + ENERGIE!', '#fff5b8');
      this.spawnBurst(v.x, v.y - 8, '#ffe270', 14, 110);
    }

    const cfg = VEGGIE_CONFIGS[v.kind];
    this.spawnBurst(v.x, v.y - 7, cfg.crumbColor, 10, 90);
    this.spawnBurst(v.x, v.y - 9, '#fff9c4', 4, 65);

    const favText = isFavorite ? ' LIEBLINGS-HAPS!' : '';
    const label = mult > 1 ? `+${gained} x${mult}!` : `+${gained}${favText}`;
    this.spawnFloatingText(
      v.x,
      v.y - 14,
      label,
      isGolden ? '#ffe270' : isFavorite ? '#a4f57a' : '#fff5b8',
    );
    this.emitHud();
  }

  private updateAiGardener(dt: number): void {
    const ai = this.aiGardener;
    if (!ai) return;
    const p = this.player;

    ai.animTimer += dt;
    ai.sprayCooldown = Math.max(0, ai.sprayCooldown - dt);
    ai.sprayAnimTimer = Math.max(0, ai.sprayAnimTimer - dt);
    ai.jumpCooldown = Math.max(0, ai.jumpCooldown - dt);
    ai.dropThroughTimer = Math.max(0, ai.dropThroughTimer - dt);
    ai.slimeSlowTimer = Math.max(0, ai.slimeSlowTimer - dt);
    ai.blinkTimer -= dt;
    if (ai.blinkTimer <= 0) ai.blinkTimer = 2.4 + Math.random() * 2.2;
    if (ai.emoteTimer > 0) {
      ai.emoteTimer -= dt;
      if (ai.emoteTimer <= 0) ai.emote = '';
    }

    const px = p.x + p.w / 2;
    const py = p.y + p.h;
    const ax = ai.x + ai.w / 2;
    const ay = ai.y + ai.h;
    const dxPlayer = px - ax;
    const dyPlayer = py - ay;
    const distPlayer = Math.hypot(dxPlayer, dyPlayer);

    const waveSpeedBonus = Math.min(28, (this.wave - 1) * 5);
    const baseSpeed = (82 + waveSpeedBonus) * (ai.slimeSlowTimer > 0 ? 0.56 : 1);

    if (ai.state === 'stunned') {
      ai.stateTimer -= dt;
      ai.vx *= Math.pow(0.84, dt * 60);
      if (ai.stateTimer <= 0) ai.state = 'patrol';
    } else if (ai.state === 'telegraph') {
      // Cute fair warning pause with "!" before spraying water!
      ai.vx *= Math.pow(0.75, dt * 60);
      ai.facing = dxPlayer >= 0 ? 1 : -1;
      ai.stateTimer -= dt;
      if (ai.stateTimer <= 0) {
        ai.state = 'spraying';
        ai.stateTimer = 0.34;
        ai.sprayAnimTimer = 0.34;
        ai.sprayCooldown = Math.max(1.35, 2.25 - this.wave * 0.12);
        this.fireAiWaterSpray(ai);
      }
    } else if (ai.state === 'spraying') {
      ai.vx *= Math.pow(0.8, dt * 60);
      ai.stateTimer -= dt;
      if (ai.stateTimer <= 0) {
        ai.state = 'chasing';
      }
    } else {
      // Check if in good line-of-sight to telegraph a splash!
      if (
        ai.sprayCooldown <= 0 &&
        p.invulnTimer <= 0 &&
        Math.abs(dxPlayer) < 126 &&
        Math.abs(dxPlayer) > 22 &&
        Math.abs(dyPlayer) < 28
      ) {
        ai.state = 'telegraph';
        ai.stateTimer = Math.max(0.45, 0.62 - this.wave * 0.02);
        ai.emote = '!';
        ai.emoteTimer = 0.65;
        ai.facing = dxPlayer >= 0 ? 1 : -1;
        audio.aiAlert();
      } else {
        // Choose target: chase player when close, otherwise harvest ripe veggies!
        let goalX = px;
        let goalY = py;
        const chasing = distPlayer < 175 && p.invulnTimer <= 0;

        if (!chasing) {
          let veg = this.veggies.find((v) => v.id === ai.targetVeggieId && v.growth >= 0.9);
          if (!veg) {
            const ripe = this.veggies.filter((v) => v.growth >= 0.9);
            if (ripe.length > 0) {
              veg = ripe.reduce((best, cur) =>
                Math.hypot(cur.x - ax, cur.y - ay) < Math.hypot(best.x - ax, best.y - ay)
                  ? cur
                  : best,
              );
              ai.targetVeggieId = veg.id;
            }
          }
          if (veg) {
            goalX = veg.x;
            goalY = veg.y;
          }
        }

        const gdx = goalX - ax;
        const gdy = goalY - ay;
        ai.state = chasing ? 'chasing' : 'patrol';

        if (Math.abs(gdx) > 8) {
          ai.facing = gdx >= 0 ? 1 : -1;
          ai.vx = ai.facing * baseSpeed;
        } else {
          ai.vx *= Math.pow(0.8, dt * 60);
        }

        // Climb up platforms!
        if (ai.onGround && gdy < -24 && ai.jumpCooldown <= 0 && Math.abs(gdx) < 120) {
          ai.vy = -318;
          ai.onGround = false;
          ai.jumpCooldown = 0.85;
          audio.jump();
        } else if (ai.onGround && gdy > 28 && ai.y + ai.h < GROUND_Y - 2 && Math.abs(gdx) < 80) {
          ai.dropThroughTimer = 0.25;
          ai.onGround = false;
          ai.y += 2;
          ai.vy = 50;
        }
      }
    }

    // Physics
    ai.vy = Math.min(450, ai.vy + GRAVITY * dt);
    const prevBottom = ai.y + ai.h;
    ai.x += ai.vx * dt;
    ai.y += ai.vy * dt;

    if (ai.x < 8) {
      ai.x = 8;
      ai.facing = 1;
    } else if (ai.x + ai.w > GAME_WIDTH - 8) {
      ai.x = GAME_WIDTH - 8 - ai.w;
      ai.facing = -1;
    }

    ai.onGround = false;
    for (const plat of PLATFORMS) {
      if (ai.x + ai.w <= plat.x + 2 || ai.x >= plat.x + plat.w - 2) continue;
      if (plat.oneWay && ai.dropThroughTimer > 0) continue;
      if (ai.vy >= 0 && prevBottom <= plat.y + 4 && ai.y + ai.h >= plat.y) {
        ai.y = plat.y - ai.h;
        ai.vy = 0;
        ai.onGround = true;
        break;
      }
    }
    if (ai.y + ai.h > GROUND_Y) {
      ai.y = GROUND_Y - ai.h;
      ai.vy = 0;
      ai.onGround = true;
    }

    // Snail slime slows the AI Gardener!
    if (ai.onGround) {
      for (const s of this.slimePatches) {
        if (ai.x + ai.w > s.x && ai.x < s.x + s.w && Math.abs(ai.y + ai.h - s.y) < 5) {
          if (ai.slimeSlowTimer <= 0 && ai.emote === '') {
            ai.emote = 'sweat';
            ai.emoteTimer = 0.85;
          }
          ai.slimeSlowTimer = 0.35;
        }
      }
    }

    // AI Gardener harvests ripe veggies before you can munch them!
    if (ai.state === 'patrol' || ai.state === 'chasing') {
      for (let i = this.veggies.length - 1; i >= 0; i--) {
        const v = this.veggies[i];
        if (v.growth < 0.95) continue;
        if (Math.abs(ai.x + ai.w / 2 - v.x) < 12 && Math.abs(ai.y + ai.h - v.y) < 14) {
          this.veggies.splice(i, 1);
          this.spawnBurst(v.x, v.y - 7, '#a8ff78', 6, 55);
          this.spawnFloatingText(v.x, v.y - 14, 'SCHNAPP!', '#e2dac8');
          ai.targetVeggieId = null;
          ai.emote = 'heart';
          ai.emoteTimer = 0.7;
          break;
        }
      }
    }

    // Contact bump with player animal (shell, spikes, burrow & Boss charge handled!)
    const overlapX = ai.x + ai.w > p.x + 2 && ai.x < p.x + p.w - 2;
    const overlapY = ai.y + ai.h > p.y + 2 && ai.y < p.y + p.h;
    if (overlapX && overlapY && ai.state !== 'stunned' && !p.isBurrowing) {
      const pushDir: 1 | -1 = p.x + p.w / 2 >= ai.x + ai.w / 2 ? 1 : -1;
      const aCfg = PLAYABLE_ANIMAL_CONFIGS[p.animalKind];

      if (p.animalKind === 'boar' && p.dashTimer > 0) {
        // Boss Willi bowls the AI Gardener aside!
        audio.bounceBoop();
        ai.vy = -245;
        ai.vx = -pushDir * 170;
        ai.state = 'stunned';
        ai.stateTimer = 1.45;
        ai.emote = 'sweat';
        ai.emoteTimer = 1.3;
        this.score += 120;
        if (this.score > this.highScore) this.highScore = this.score;
        this.triggerShake(3.5, 0.22);
        this.spawnFloatingText(ai.x + ai.w / 2, ai.y - 12, 'OINK-BOING! +120', '#ff9f43');
        this.spawnBurst(ai.x + ai.w / 2, ai.y + 8, '#ffe270', 12, 95);
      } else if (p.isShellProtected || (aCfg.spiky && ai.vy > 0)) {
        audio.shellBlock();
        ai.vy = -225;
        ai.vx = -pushDir * 105;
        ai.state = 'stunned';
        ai.stateTimer = 0.7;
        ai.emote = 'sweat';
        ai.emoteTimer = 0.85;
        this.spawnFloatingText(
          p.x + p.w / 2,
          p.y - 12,
          aCfg.spiky ? 'PIEK! AUTSCH!' : 'BOING! BLOCK!',
          aCfg.abilityColor,
        );
        this.spawnBurst(p.x + p.w / 2, p.y + 4, aCfg.abilityColor, 8, 70);
      } else if (p.dashTimer <= 0 && p.invulnTimer <= 0) {
        this.hitPlayerAnimal(pushDir);
        ai.state = 'stunned';
        ai.stateTimer = 0.75;
        ai.emote = 'heart';
        ai.emoteTimer = 0.8;
      }
    }
  }

  private fireAiWaterSpray(ai: AiGardener): void {
    audio.spray();
    const nozzleX = ai.facing === 1 ? ai.x + ai.w + 3 : ai.x - 4;
    const nozzleY = ai.y + 7;

    for (let i = 0; i < 4; i++) {
      const spread = (i - 1.5) * 0.14;
      const speed = 165 + i * 10;
      this.droplets.push({
        id: this.nextId++,
        x: nozzleX,
        y: nozzleY,
        vx: ai.facing * speed,
        vy: -42 + spread * 120,
        life: 0.46,
        maxLife: 0.52,
        size: i % 2 === 0 ? 3 : 2,
        owner: 'ai',
      });
    }
  }

  private hitPlayerAnimal(pushDir: 1 | -1): void {
    const p = this.player;
    if (p.invulnTimer > 0 || p.dashTimer > 0 || p.isBurrowing) return;

    const aCfg = PLAYABLE_ANIMAL_CONFIGS[p.animalKind];

    if (p.isShellProtected) {
      audio.shellBlock();
      this.score += 25;
      if (this.score > this.highScore) this.highScore = this.score;
      this.spawnFloatingText(
        p.x + p.w / 2,
        p.y - 12,
        aCfg.spiky ? 'PIEK-BLOCK! +25' : 'PLOPP! +25',
        aCfg.abilityColor,
      );
      this.spawnBurst(p.x + p.w / 2, p.y + 6, aCfg.abilityColor, 6, 65);
      return;
    }

    // Donkey & Boss Willi absorb 1 hit with their stubborn armor!
    if (p.armorHits > 0) {
      p.armorHits -= 1;
      p.armorRegenTimer = 0;
      p.invulnTimer = 0.85;
      p.vx = pushDir * 85;
      audio.animalAnnoyed();
      this.spawnFloatingText(
        p.x + p.w / 2,
        p.y - 14,
        p.animalKind === 'boar' ? 'GRUNZ! ABGEPRALLT!' : 'STUR! NOCH 1x!',
        '#ffbe76',
      );
      this.spawnBurst(p.x + p.w / 2, p.y + 6, '#ffbe76', 8, 70);
      this.emitHud();
      return;
    }

    this.hearts = Math.max(0, this.hearts - 1);
    this.combo = 0;
    p.invulnTimer = 1.45;
    p.vx = pushDir * 145;
    p.vy = -195;
    p.onGround = false;
    audio.animalHit();
    this.triggerShake(4.2, 0.28);
    this.spawnFloatingText(
      p.x + p.w / 2,
      p.y - 14,
      p.animalKind === 'rabbit'
        ? 'HUI! NASS!'
        : p.animalKind === 'crow'
          ? 'KRÄCHZ! NASS!'
          : p.animalKind === 'boar'
            ? 'QUIEK! NASS!'
            : 'PLITSCH!',
      '#ff6b6b',
    );
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#70ddff', 10, 85);
    this.emitHud();
  }

  private updatePlayer(dt: number, input: InputState): void {
    const p = this.player;
    p.animTimer += dt;
    p.sprayCooldown = Math.max(0, p.sprayCooldown - dt);
    p.sprayAnimTimer = Math.max(0, p.sprayAnimTimer - dt);
    p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
    p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
    p.megaCanTimer = Math.max(0, p.megaCanTimer - dt);
    p.slimeSlowTimer = p.speedBoostTimer > 0 ? 0 : Math.max(0, p.slimeSlowTimer - dt);

    p.blinkTimer -= dt;
    if (p.blinkTimer <= 0) {
      p.blinkTimer = 2.4 + Math.random() * 2.8;
    }

    p.water = Math.min(p.maxWater, p.water + (p.megaCanTimer > 0 ? 60 : 27) * dt);

    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const maxSpeed =
      p.speedBoostTimer > 0
        ? PLAYER_BOOST_SPEED
        : p.slimeSlowTimer > 0
          ? PLAYER_SLIME_SPEED
          : PLAYER_RUN_SPEED;

    if (moveDir !== 0) {
      p.facing = moveDir as 1 | -1;
      const accel = p.onGround ? (p.speedBoostTimer > 0 ? 1280 : 980) : 720;
      p.vx += moveDir * accel * dt;
      if (Math.abs(p.vx) > maxSpeed) {
        p.vx = Math.sign(p.vx) * maxSpeed;
      }
    } else {
      const friction = p.onGround ? (p.slimeSlowTimer > 0 ? 320 : 880) : 260;
      if (Math.abs(p.vx) <= friction * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * friction * dt;
      }
    }

    // Golden sparkle boot trail during Turbo Boots!
    if (p.speedBoostTimer > 0 && Math.abs(p.vx) > 60 && p.onGround) {
      this.runTrailTimer -= dt;
      if (this.runTrailTimer <= 0) {
        this.runTrailTimer = 0.07;
        this.particles.push({
          x: p.x + p.w / 2,
          y: p.y + p.h - 2,
          vx: -p.facing * (25 + Math.random() * 25),
          vy: -15 - Math.random() * 20,
          color: Math.random() < 0.5 ? '#ffe270' : '#ffae3b',
          size: 2,
          life: 0.28,
          maxLife: 0.28,
          gravity: 80,
        });
      }
    }

    if (p.onGround) {
      p.coyoteTimer = 0.11;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      p.jumpBufferTimer = 0.12;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    if (input.down && p.onGround && p.y + p.h < GROUND_Y - 2) {
      if (input.jumpPressed || Math.abs(p.vx) < 25) {
        p.dropThroughTimer = 0.22;
        p.onGround = false;
        p.y += 2;
        p.vy = 55;
        p.jumpBufferTimer = 0;
      }
    }

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0 && p.dropThroughTimer <= 0) {
      p.vy = p.speedBoostTimer > 0 ? PLAYER_BOOST_JUMP_VY : PLAYER_JUMP_VY;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      audio.jump();
      this.spawnBurst(
        p.x + p.w / 2,
        p.y + p.h,
        p.speedBoostTimer > 0 ? '#ffe270' : '#d9efc2',
        p.speedBoostTimer > 0 ? 7 : 4,
        48,
      );
    }

    if (!input.jumpHeld && p.vy < -120) {
      p.vy *= Math.pow(0.62, dt * 60);
    }

    // Watering can spray! (Mega-Can costs 0 water and shoots faster!)
    const canSpray = p.megaCanTimer > 0 || p.water >= 12;
    if ((input.sprayPressed || input.sprayHeld) && p.sprayCooldown <= 0 && canSpray) {
      this.fireWaterSpray();
    }

    p.vy = Math.min(460, p.vy + GRAVITY * dt);
    const prevBottom = p.y + p.h;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.x < 4) {
      p.x = 4;
      p.vx = 0;
    } else if (p.x + p.w > GAME_WIDTH - 4) {
      p.x = GAME_WIDTH - 4 - p.w;
      p.vx = 0;
    }

    p.onGround = false;
    for (const plat of PLATFORMS) {
      if (p.x + p.w <= plat.x + 2 || p.x >= plat.x + plat.w - 2) continue;
      if (plat.oneWay && p.dropThroughTimer > 0) continue;

      if (p.vy >= 0 && prevBottom <= plat.y + 4 && p.y + p.h >= plat.y) {
        p.y = plat.y - p.h;
        p.vy = 0;
        p.onGround = true;
        break;
      }
    }

    if (p.y + p.h > GROUND_Y) {
      p.y = GROUND_Y - p.h;
      p.vy = 0;
      p.onGround = true;
    }

    // Snail slime slow check (Turbo Boots are immune!)
    if (p.onGround && p.speedBoostTimer <= 0) {
      for (const s of this.slimePatches) {
        if (p.x + p.w > s.x && p.x < s.x + s.w && Math.abs(p.y + p.h - s.y) < 5) {
          p.slimeSlowTimer = 0.25;
        }
      }
    }

    // Harvest ripe veggies
    for (let i = this.veggies.length - 1; i >= 0; i--) {
      const v = this.veggies[i];
      if (v.growth < 0.95) continue;
      const dx = Math.abs(p.x + p.w / 2 - v.x);
      const dy = Math.abs(p.y + p.h - v.y);
      if (dx < 14 && dy < 15) {
        this.harvestVeggie(i);
      }
    }

    // Collect Power-ups!
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      const dx = Math.abs(p.x + p.w / 2 - pu.x);
      const dy = Math.abs(p.y + p.h - pu.y);
      if (dx < 16 && dy < 18) {
        this.collectPowerUp(i);
      }
    }

    // Gentle head-boop / mid-air shoo on animals!
    for (const a of this.animals) {
      if (a.state === 'scared' || a.state === 'satisfied' || a.state === 'burrowing') continue;
      const overlapX = p.x + p.w > a.x + 1 && p.x < a.x + a.w - 1;
      const overlapY = p.y + p.h > a.y && p.y < a.y + a.h;
      if (!overlapX || !overlapY) continue;

      const cfg = ANIMAL_CONFIGS[a.kind];
      const comingFromAbove = p.vy > 0 && prevBottom <= a.y + a.h * 0.65;

      // Flying Crow can be bumped anywhere while jumping!
      if (cfg.flying && !p.onGround) {
        p.vy = Math.min(p.vy, -190);
        audio.bounceBoop();
        this.applyScareHit(a, 1, p.x + p.w / 2 < a.x + a.w / 2 ? 1 : -1);
        continue;
      }

      if (comingFromAbove) {
        if (cfg.spikyTop) {
          // Prickly Hedgehog! Comical harmless poke-bounce -> reminds player to use watering can!
          p.vy = -275;
          p.onGround = false;
          a.state = 'curled';
          a.stateTimer = 0.8;
          a.vx = 0;
          a.emote = '!';
          a.emoteTimer = 0.8;
          audio.hedgehogPoke();
          this.spawnFloatingText(a.x + a.w / 2, a.y - 10, 'PIEK! GIESSEN!', '#ffd166');
          this.spawnBurst(a.x + a.w / 2, a.y + 3, '#ffd166', 6, 70);
          continue;
        }

        // Joyful Boop Bounce!
        p.vy = -258;
        p.onGround = false;
        audio.bounceBoop();
        this.spawnBurst(a.x + a.w / 2, a.y + 3, '#fff5b8', 7, 75);
        this.applyScareHit(a, 2, p.x + p.w / 2 < a.x + a.w / 2 ? 1 : -1);
      }
    }
  }

  private collectPowerUp(index: number): void {
    const pu = this.powerUps[index];
    this.powerUps.splice(index, 1);

    const cfg = POWERUP_CONFIGS[pu.kind];
    this.stats.powerUpsCollected += 1;
    this.score += 100;
    if (this.score > this.highScore) this.highScore = this.score;

    audio.powerUp();
    this.spawnBurst(pu.x, pu.y - 8, cfg.color, 16, 105);

    if (this.role === 'animal') {
      if (pu.kind === 'turbo_boots') {
        this.player.speedBoostTimer = Math.max(this.player.speedBoostTimer, 8.5);
        this.spawnFloatingText(pu.x, pu.y - 18, 'TURBO-PFOTEN!', cfg.color);
      } else {
        this.player.water = this.player.maxWater;
        this.score += 100;
        if (this.score > this.highScore) this.highScore = this.score;
        this.spawnFloatingText(pu.x, pu.y - 18, 'BONUS-SNACK +200!', '#ffe270');
      }
      this.emitHud();
      return;
    }

    this.spawnFloatingText(pu.x, pu.y - 18, `${cfg.shortLabel}!`, cfg.color);

    if (pu.kind === 'scarecrow') {
      // Place cute animated Scarecrow right on this platform!
      this.scarecrows.push({
        id: this.nextId++,
        x: Math.max(32, Math.min(GAME_WIDTH - 32, pu.x)),
        y: pu.y,
        life: 9.5,
        maxLife: 9.5,
        radius: 105,
        wavePhase: Math.random() * Math.PI * 2,
      });
    } else if (pu.kind === 'turbo_boots') {
      this.player.speedBoostTimer = Math.max(this.player.speedBoostTimer, 8.5);
      this.player.slimeSlowTimer = 0;
    } else if (pu.kind === 'mega_can') {
      this.player.megaCanTimer = Math.max(this.player.megaCanTimer, 8.5);
      this.player.water = this.player.maxWater;
    }

    this.emitHud();
  }

  private updateScarecrows(dt: number): void {
    for (let i = this.scarecrows.length - 1; i >= 0; i--) {
      const sc = this.scarecrows[i];
      sc.life -= dt;
      if (sc.life <= 0) {
        this.spawnBurst(sc.x, sc.y - 12, '#ffe270', 10, 70);
        this.scarecrows.splice(i, 1);
        continue;
      }

      // Gently frighten nearby animals!
      for (const a of this.animals) {
        if (a.state === 'scared' || a.state === 'satisfied' || a.state === 'burrowing') continue;
        const ax = a.x + a.w / 2;
        const ay = a.y + a.h / 2;
        const dist = Math.hypot(ax - sc.x, ay - (sc.y - 12));
        const effectiveRadius = a.kind === 'crow' ? sc.radius * 1.6 : sc.radius;

        if (dist <= effectiveRadius) {
          const pushDir: 1 | -1 = ax >= sc.x ? 1 : -1;
          if (a.isBoss) {
            // Scarecrow pushes Boss Willi back & chips 1 hit on cooldown
            if (a.state !== 'annoyed') {
              this.applyScareHit(a, 1, pushDir);
              a.vx = pushDir * 85;
            }
          } else {
            this.applyScareHit(a, 2, pushDir);
          }
        }
      }
    }
  }

  private updatePowerUps(dt: number): void {
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      this.powerUps[i].life -= dt;
      if (this.powerUps[i].life <= 0) {
        this.powerUps.splice(i, 1);
      }
    }
  }

  private fireWaterSpray(): void {
    const p = this.player;
    const isMega = p.megaCanTimer > 0;
    if (!isMega) {
      p.water = Math.max(0, p.water - 13);
    }
    p.sprayCooldown = isMega ? 0.17 : 0.24;
    p.sprayAnimTimer = 0.22;
    audio.spray();

    const nozzleX = p.facing === 1 ? p.x + p.w + 3 : p.x - 4;
    const nozzleY = p.y + 7;
    const count = isMega ? 9 : 5;

    for (let i = 0; i < count; i++) {
      const spread = isMega
        ? ((i - 4) / 4) * 0.65
        : (i - 2) * 0.12 + (Math.random() - 0.5) * 0.08;
      const speed = (isMega ? 215 : 178) + Math.random() * 44;
      this.droplets.push({
        id: this.nextId++,
        x: nozzleX,
        y: nozzleY + (Math.random() - 0.5) * 3,
        vx: p.facing * speed + p.vx * 0.2,
        vy: (isMega ? -65 : -42) + spread * 165,
        life: (isMega ? 0.52 : 0.42) + Math.random() * 0.14,
        maxLife: 0.66,
        size: isMega ? 3 : i % 2 === 0 ? 3 : 2,
        mega: isMega,
      });
    }
  }

  private harvestVeggie(index: number): void {
    const v = this.veggies[index];
    this.veggies.splice(index, 1);

    this.combo += 1;
    this.comboTimer = 3.2;
    if (this.combo > this.stats.bestCombo) {
      this.stats.bestCombo = this.combo;
    }

    const mult = Math.min(4, 1 + Math.floor((this.combo - 1) / 2));
    const gained = v.points * mult;
    this.score += gained;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }

    this.waveHarvested += 1;
    this.stats.harvestedTotal += 1;
    this.stats.harvestedByKind[v.kind] += 1;

    const isGolden = v.kind === 'golden_carrot';
    audio.harvest(this.combo, isGolden);

    if (isGolden) {
      this.player.water = this.player.maxWater;
      this.player.speedBoostTimer = Math.max(this.player.speedBoostTimer, 5.5);
      this.spawnFloatingText(v.x, v.y - 22, 'TURBO + WASSER!', '#fff5b8');
      this.spawnBurst(v.x, v.y - 8, '#ffe270', 14, 110);
    }

    const cfg = VEGGIE_CONFIGS[v.kind];
    this.spawnBurst(v.x, v.y - 7, cfg.crumbColor, 9, 85);
    this.spawnBurst(v.x, v.y - 9, '#fff9c4', 4, 65);

    const label = mult > 1 ? `+${gained} x${mult}!` : `+${gained}`;
    this.spawnFloatingText(v.x, v.y - 14, label, isGolden ? '#ffe270' : '#a8ff78');
    this.emitHud();
  }

  private updateVeggies(dt: number): void {
    for (const v of this.veggies) {
      const cfg = VEGGIE_CONFIGS[v.kind];
      if (v.growth < 1) {
        v.growth = Math.min(1, v.growth + cfg.growSpeed * dt);
      }
      v.beingEatenBy = null;
      if (v.justPlantedTimer > 0) {
        v.justPlantedTimer -= dt;
      }
    }
  }

  private updateAnimals(dt: number): void {
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      const cfg = ANIMAL_CONFIGS[a.kind];
      a.animTimer += dt;
      a.dropThroughTimer = Math.max(0, (a.dropThroughTimer ?? 0) - dt);
      if (a.emoteTimer > 0) {
        a.emoteTimer -= dt;
        if (a.emoteTimer <= 0) a.emote = '';
      }

      if (a.kind === 'mole') {
        this.updateMole(a, i, dt);
        continue;
      }

      if (a.kind === 'crow') {
        this.updateCrow(a, i, dt);
        continue;
      }

      // Scared or Satisfied: flee out of the garden!
      if (a.state === 'scared' || a.state === 'satisfied') {
        a.vy = Math.min(440, a.vy + GRAVITY * dt);
        a.x += a.vx * dt;
        a.y += a.vy * dt;

        if (a.y + a.h >= GROUND_Y) {
          a.y = GROUND_Y - a.h;
          if (
            a.state === 'scared' &&
            (a.kind === 'rabbit' || a.kind === 'deer' || a.kind === 'donkey' || a.kind === 'boar')
          ) {
            a.vy = a.kind === 'deer' ? -175 : a.kind === 'boar' ? -145 : -130;
            this.spawnBurst(a.x + a.w / 2, GROUND_Y - 1, '#d9c8a9', 4, 45);
          } else {
            a.vy = 0;
          }
          a.onGround = true;
        } else {
          a.onGround = false;
        }

        if (a.x < -50 || a.x > GAME_WIDTH + 50) {
          this.animals.splice(i, 1);
        }
        continue;
      }

      // Annoyed / Curled pause
      if (a.state === 'annoyed' || a.state === 'curled') {
        a.stateTimer -= dt;
        a.vx *= Math.pow(0.85, dt * 60);
        if (a.stateTimer <= 0) {
          a.state = 'seeking';
        }
      } else {
        let target = this.veggies.find(
          (v) => v.id === a.targetVeggieId && v.growth >= 0.65 && this.isVeggieReachable(a, v),
        );
        if (!target) {
          target = this.pickTargetVeggieForAnimal(a);
          a.targetVeggieId = target ? target.id : null;
        }

        if (a.state === 'entering') {
          a.stateTimer -= dt;
          if (a.x > 14 && a.x + a.w < GAME_WIDTH - 14 && a.stateTimer <= 0) {
            a.state = 'seeking';
          }
        } else if (a.kind === 'boar' && a.state === 'charging') {
          // Wild Boar Boss comical dust-cloud charge!
          a.stateTimer -= dt;
          a.vx = a.facing * (cfg.speed * 2.15);
          if (Math.random() < 0.35) {
            this.spawnBurst(a.x + (a.facing === 1 ? 2 : a.w - 2), a.y + a.h - 2, '#d9c8a9', 2, 35);
          }
          if (target && Math.abs(target.x - (a.x + a.w / 2)) < 16 && Math.abs(target.y - (a.y + a.h)) < 14) {
            a.state = 'munching';
          } else if (a.stateTimer <= 0 || a.x <= 8 || a.x + a.w >= GAME_WIDTH - 8) {
            a.state = 'seeking';
            a.chargeCooldown = 3.2;
          }
        } else if (target) {
          const animalCenterX = a.x + a.w / 2;
          const animalBottom = a.y + a.h;
          const dx = target.x - animalCenterX;
          const dy = target.y - animalBottom;

          if (Math.abs(dx) < (a.kind === 'boar' ? 17 : 13) && Math.abs(dy) < 12) {
            a.state = 'munching';
            a.vx = 0;
            a.facing = dx >= 0 ? 1 : -1;
            target.beingEatenBy = a.id;

            const favBoost = target.kind === cfg.favoriteVeggie ? 1.25 : 1.0;
            target.hp -= cfg.munchDps * favBoost * dt;
            a.munchProgress += dt;
            if (a.munchProgress >= 0.34) {
              a.munchProgress = 0;
              audio.munch();
              const vCfg = VEGGIE_CONFIGS[target.kind];
              this.spawnBurst(target.x, target.y - 6, vCfg.crumbColor, 3, 45);
            }

            if (target.hp <= 0) {
              this.onVeggieEaten(a, target);
            }
          } else {
            a.state = 'seeking';
            const dir = dx >= 0 ? 1 : -1;
            a.facing = dir as 1 | -1;

            if (a.dropThroughTimer > 0) {
              a.vx = 0;
            } else if (a.onGround && dy >= 12 && Math.abs(dx) < 11) {
              // Veggie is right below: drop through the one-way platform
              a.dropThroughTimer = 0.22;
              a.onGround = false;
              a.y += 2;
              a.vx = 0;
              a.vy = 55;
            } else if (a.kind === 'rabbit') {
              a.hopCooldown -= dt;
              if (a.onGround && a.hopCooldown <= 0) {
                a.vy = dy < -20 ? -295 : -175;
                a.vx = dir * (cfg.speed * 1.28);
                a.onGround = false;
                a.hopCooldown = 0.55 + Math.random() * 0.25;
              } else if (a.onGround) {
                a.vx *= 0.8;
              }
            } else if (a.kind === 'deer') {
              a.vx = dir * cfg.speed;
              a.hopCooldown -= dt;
              if (a.onGround && dy < -22 && a.hopCooldown <= 0 && Math.abs(dx) < 110) {
                a.vy = -305;
                a.onGround = false;
                a.hopCooldown = 0.95;
              }
            } else if (a.kind === 'boar') {
              a.vx = dir * cfg.speed;
              a.chargeCooldown = (a.chargeCooldown ?? 2.5) - dt;
              if (a.onGround && Math.abs(dy) < 12 && Math.abs(dx) > 65 && a.chargeCooldown <= 0) {
                a.state = 'charging';
                a.stateTimer = 1.15;
                a.emote = 'anger';
                a.emoteTimer = 0.9;
                this.spawnBurst(a.x + a.w / 2, a.y + a.h - 2, '#d9c8a9', 6, 55);
              }
            } else {
              a.vx = dir * cfg.speed;
            }
          }
        } else {
          a.state = 'seeking';
          a.vx = a.facing * (cfg.speed * 0.65);
          if (a.x < 16) a.facing = 1;
          if (a.x + a.w > GAME_WIDTH - 16) a.facing = -1;
        }
      }

      if (a.kind === 'snail' && a.onGround && a.state === 'seeking') {
        a.slimeTrailTimer -= dt;
        if (a.slimeTrailTimer <= 0) {
          a.slimeTrailTimer = 1.25;
          this.slimePatches.push({
            id: this.nextId++,
            x: a.x + 2,
            y: a.y + a.h,
            w: 14,
            life: 4.5,
            maxLife: 4.5,
          });
        }
      }

      const prevBottom = a.y + a.h;
      a.vy = Math.min(440, a.vy + GRAVITY * dt);
      a.x += a.vx * dt;
      a.y += a.vy * dt;

      if (a.state !== 'entering') {
        if (a.x < 6) {
          a.x = 6;
          a.facing = 1;
        } else if (a.x + a.w > GAME_WIDTH - 6) {
          a.x = GAME_WIDTH - 6 - a.w;
          a.facing = -1;
        }
      }

      a.onGround = false;
      for (const plat of PLATFORMS) {
        if (a.x + a.w <= plat.x + 2 || a.x >= plat.x + plat.w - 2) continue;
        if (plat.oneWay && a.dropThroughTimer > 0) continue;
        if (a.vy >= 0 && prevBottom <= plat.y + 5 && a.y + a.h >= plat.y) {
          a.y = plat.y - a.h;
          a.vy = 0;
          a.onGround = true;
          break;
        }
      }
      if (a.y + a.h > GROUND_Y) {
        a.y = GROUND_Y - a.h;
        a.vy = 0;
        a.onGround = true;
      }
    }
  }

  private updateCrow(a: Animal, index: number, dt: number): void {
    const cfg = ANIMAL_CONFIGS.crow;
    if (a.state === 'scared' || a.state === 'satisfied') {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      if (a.x < -36 || a.x > GAME_WIDTH + 36 || a.y < -36) {
        this.animals.splice(index, 1);
      }
      return;
    }

    // Prefer high-up veggies!
    let target = this.veggies.find((v) => v.id === a.targetVeggieId && v.growth >= 0.65);
    if (!target) {
      const ripe = this.veggies.filter((v) => v.growth >= 0.65);
      if (ripe.length > 0) {
        // Crows love upper tiers & tomatoes
        target = ripe.reduce((best, cur) => {
          const bestScore = best.y - (best.kind === 'tomato' ? 45 : 0);
          const curScore = cur.y - (cur.kind === 'tomato' ? 45 : 0);
          return curScore < bestScore ? cur : best;
        });
        a.targetVeggieId = target.id;
      }
    }

    if (target) {
      const goalX = target.x - a.w / 2;
      const goalY = target.y - a.h;
      const dx = goalX - a.x;
      const dy = goalY - a.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 10) {
        a.state = 'munching';
        a.x = goalX;
        a.y = goalY;
        a.vx = 0;
        a.vy = 0;
        target.beingEatenBy = a.id;
        target.hp -= cfg.munchDps * dt;
        a.munchProgress += dt;
        if (a.munchProgress >= 0.34) {
          a.munchProgress = 0;
          audio.munch();
          this.spawnBurst(target.x, target.y - 6, VEGGIE_CONFIGS[target.kind].crumbColor, 3, 45);
        }
        if (target.hp <= 0) {
          this.onVeggieEaten(a, target);
        }
      } else {
        a.state = 'seeking';
        const nx = dx / dist;
        const ny = dy / dist;
        a.facing = dx >= 0 ? 1 : -1;
        a.vx = nx * cfg.speed;
        a.vy = ny * cfg.speed + Math.sin(this.time * 7 + (a.hoverPhase ?? 0)) * 18;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
      }
    } else {
      // Circle playfully high in the sky
      a.state = 'seeking';
      a.x += a.facing * cfg.speed * 0.7 * dt;
      a.y = 48 + Math.sin(this.time * 4 + (a.hoverPhase ?? 0)) * 14;
      if (a.x < 18) a.facing = 1;
      if (a.x + a.w > GAME_WIDTH - 18) a.facing = -1;
    }
  }

  private updateMole(a: Animal, index: number, dt: number): void {
    const cfg = ANIMAL_CONFIGS.mole;
    if (a.state === 'burrowing') {
      a.stateTimer -= dt;
      if (a.stateTimer <= 0) {
        a.state = 'munching';
        a.emote = '';
        this.spawnBurst(a.x + a.w / 2, a.y + a.h - 2, '#7d4a2b', 6, 55);
      }
      return;
    }

    if (a.state === 'scared' || a.state === 'satisfied') {
      a.stateTimer -= dt;
      a.y += 18 * dt;
      if (a.stateTimer <= 0) {
        this.spawnBurst(a.x + a.w / 2, a.y + a.h - 4, '#7d4a2b', 6, 55);
        this.animals.splice(index, 1);
      }
      return;
    }

    const target = this.veggies.find((v) => v.id === a.targetVeggieId);
    if (!target) {
      a.state = 'satisfied';
      a.stateTimer = 0.55;
      a.emote = 'sweat';
      a.emoteTimer = 0.55;
      return;
    }

    target.beingEatenBy = a.id;
    target.hp -= cfg.munchDps * dt;
    a.munchProgress += dt;
    if (a.munchProgress >= 0.36) {
      a.munchProgress = 0;
      audio.munch();
      this.spawnBurst(target.x, target.y - 6, VEGGIE_CONFIGS[target.kind].crumbColor, 3, 42);
    }

    if (target.hp <= 0) {
      this.onVeggieEaten(a, target);
    }
  }

  private isVeggieReachable(a: Animal, v: Veggie): boolean {
    const cfg = ANIMAL_CONFIGS[a.kind];
    const rise = a.y + a.h - v.y;
    if (rise <= 14) return true;
    return cfg.canJumpHigh && rise <= (cfg.maxJumpHeight ?? 0);
  }

  private pickTargetVeggieForAnimal(a: Animal): Veggie | undefined {
    const cfg = ANIMAL_CONFIGS[a.kind];
    const reachable = this.veggies.filter(
      (v) => v.growth >= 0.65 && this.isVeggieReachable(a, v),
    );
    if (reachable.length === 0) return undefined;

    let best: Veggie | undefined;
    let bestScore = Infinity;
    for (const v of reachable) {
      const dist = Math.hypot(v.x - (a.x + a.w / 2), (v.y - (a.y + a.h)) * 1.4);
      const favBonus = v.kind === cfg.favoriteVeggie ? -55 : 0;
      const total = dist + favBonus;
      if (total < bestScore) {
        bestScore = total;
        best = v;
      }
    }
    return best;
  }

  private onVeggieEaten(animal: Animal, veggie: Veggie): void {
    const idx = this.veggies.findIndex((v) => v.id === veggie.id);
    if (idx !== -1) {
      this.veggies.splice(idx, 1);
    }

    this.hearts = Math.max(0, this.hearts - 1);
    this.combo = 0;
    this.stats.eatenByAnimals += 1;
    audio.veggieLost();
    this.triggerShake(4, 0.28);

    this.spawnFloatingText(veggie.x, veggie.y - 16, 'WEGGEMAMPFT!', '#ff6b6b');
    this.spawnBurst(veggie.x, veggie.y - 6, '#ff6b6b', 8, 65);

    // Boss Willi stays hungry until shooed away! Regular animals trot away happily full
    if (animal.isBoss) {
      animal.targetVeggieId = null;
      animal.state = 'seeking';
      animal.emote = 'heart';
      animal.emoteTimer = 1.0;
    } else {
      animal.state = 'satisfied';
      animal.emote = 'heart';
      animal.emoteTimer = 1.6;
      if (animal.kind === 'mole') {
        animal.stateTimer = 0.7;
      } else if (animal.kind === 'crow') {
        const fleeDir: 1 | -1 = animal.x < GAME_WIDTH / 2 ? -1 : 1;
        animal.facing = fleeDir;
        animal.vx = fleeDir * 95;
        animal.vy = -85;
      } else {
        const fleeDir: 1 | -1 = animal.x + animal.w / 2 < GAME_WIDTH / 2 ? -1 : 1;
        animal.facing = fleeDir;
        animal.vx = fleeDir * (ANIMAL_CONFIGS[animal.kind].speed * 1.15);
      }
    }

    this.emitHud();
  }

  private applyScareHit(a: Animal, power: number, pushDir: 1 | -1): void {
    if (a.state === 'scared' || a.state === 'satisfied') return;
    const cfg = ANIMAL_CONFIGS[a.kind];
    a.scareHitsTaken += power;

    if (a.scareHitsTaken < a.scareHitsNeeded) {
      a.state = 'annoyed';
      a.stateTimer = a.isBoss ? 0.45 : 0.55;
      a.emote = 'anger';
      a.emoteTimer = 0.9;
      a.vx = pushDir * (a.isBoss ? 55 : 35);
      audio.animalAnnoyed();
      const left = a.scareHitsNeeded - a.scareHitsTaken;
      this.spawnFloatingText(
        a.x + a.w / 2,
        a.y - 10,
        a.isBoss ? `NOCH ${left}x!` : 'NOCHMAL!',
        '#ffd166',
      );
      this.spawnBurst(a.x + a.w / 2, a.y + 6, '#e2dac8', 6, 60);
      this.emitHud();
      return;
    }

    a.state = 'scared';
    a.emote = '!';
    a.emoteTimer = 1.4;
    audio.animalScared(a.kind);

    this.score += cfg.scarePoints;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
    this.stats.scaredTotal += 1;
    this.stats.scaredByKind[a.kind] += 1;

    if (a.isBoss) {
      this.stats.bossesDefeated += 1;
      this.triggerShake(5, 0.32);
      this.spawnBurst(a.x + a.w / 2, a.y + 8, '#ffe270', 22, 135);
      this.spawnBurst(a.x + a.w / 2, a.y + 8, '#ff9f43', 16, 115);
      this.spawnFloatingText(a.x + a.w / 2, a.y - 16, `BOSS BESIEGT! +${cfg.scarePoints}`, '#ffe270');
      // Reward guaranteed Power-Up drop!
      this.spawnRandomPowerUp({
        x: Math.max(40, Math.min(GAME_WIDTH - 40, a.x + a.w / 2)),
        y: GROUND_Y,
      });
    } else {
      const funnyText =
        a.kind === 'rabbit'
          ? 'HUI!'
          : a.kind === 'snail'
            ? 'PLOPP!'
            : a.kind === 'deer'
              ? 'BOING!'
              : a.kind === 'donkey'
                ? 'I-AH!'
                : a.kind === 'hedgehog'
                  ? 'PIEK-HUI!'
                  : a.kind === 'crow'
                    ? 'KRÄCHZ!'
                    : 'HOPS!';

      this.spawnFloatingText(
        a.x + a.w / 2,
        a.y - 12,
        `${funnyText} +${cfg.scarePoints}`,
        '#70ddff',
      );
      this.spawnBurst(
        a.x + a.w / 2,
        a.y + a.h / 2,
        a.kind === 'crow' ? '#556282' : '#70ddff',
        8,
        80,
      );
    }

    if (a.kind === 'mole') {
      a.stateTimer = 0.55;
    } else if (a.kind === 'crow') {
      a.facing = pushDir;
      a.vx = pushDir * 175;
      a.vy = -145;
    } else {
      a.facing = pushDir;
      const fleeSpeed =
        a.kind === 'deer'
          ? 205
          : a.kind === 'boar'
            ? 195
            : a.kind === 'rabbit'
              ? 185
              : a.kind === 'donkey'
                ? 165
                : 155;
      a.vx = pushDir * fleeSpeed;
      a.vy = a.kind === 'snail' ? -80 : a.kind === 'deer' ? -220 : -165;
      a.onGround = false;
    }

    this.emitHud();
  }

  private updateWaterDroplets(dt: number): void {
    dropletLoop: for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.life -= dt;
      d.vy += 320 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;

      if (d.life <= 0 || d.y > GROUND_Y || d.x < -10 || d.x > GAME_WIDTH + 10) {
        if (d.y >= GROUND_Y) {
          this.spawnBurst(d.x, GROUND_Y - 1, '#70ddff', 2, 35);
        }
        this.droplets.splice(i, 1);
        continue;
      }

      // Watering growing sprouts boosts growth!
      for (const v of this.veggies) {
        if (v.growth < 0.95 && Math.abs(d.x - v.x) < 10 && Math.abs(d.y - (v.y - 6)) < 10) {
          v.growth = Math.min(1, v.growth + (d.mega ? 0.3 : 0.16));
          this.spawnBurst(v.x, v.y - 7, '#a4eb6e', 3, 45);
          this.droplets.splice(i, 1);
          continue dropletLoop;
        }
      }

      // Check AI gardener droplets hitting playable animal!
      if (d.owner === 'ai') {
        const p = this.player;
        if (
          this.role === 'animal' &&
          d.x >= p.x - 2 &&
          d.x <= p.x + p.w + 2 &&
          d.y >= p.y - 2 &&
          d.y <= p.y + p.h + 2
        ) {
          const pushDir: 1 | -1 = d.vx >= 0 ? 1 : -1;
          this.hitPlayerAnimal(pushDir);
          this.spawnBurst(d.x, d.y, '#70ddff', 5, 65);
          this.droplets.splice(i, 1);
          continue dropletLoop;
        }
        continue dropletLoop;
      }

      // Check splashing animals!
      for (const a of this.animals) {
        if (a.state === 'scared' || a.state === 'satisfied' || a.state === 'burrowing') continue;
        if (d.x >= a.x - 2 && d.x <= a.x + a.w + 2 && d.y >= a.y - 2 && d.y <= a.y + a.h + 2) {
          // Prevent multiple droplets from the same burst multi-hitting Donkey/Boss in 1 frame
          if (a.state === 'annoyed') {
            this.droplets.splice(i, 1);
            continue dropletLoop;
          }
          const pushDir: 1 | -1 = d.vx >= 0 ? 1 : -1;
          this.applyScareHit(a, 1, pushDir);
          this.spawnBurst(d.x, d.y, '#70ddff', 5, 65);
          this.droplets.splice(i, 1);
          continue dropletLoop;
        }
      }
    }
  }

  private updateSlimePatches(dt: number): void {
    for (let i = this.slimePatches.length - 1; i >= 0; i--) {
      this.slimePatches[i].life -= dt;
      if (this.slimePatches[i].life <= 0) {
        this.slimePatches.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private completeWave(): void {
    this.phase = 'wave_clear';
    this.waveClearTimer = 2.7;
    audio.waveClear();

    const waveBonus = 250 * this.wave;
    this.score += waveBonus;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
    this.waveHeartBonus = this.hearts < MAX_HEARTS;
    if (this.waveHeartBonus) {
      this.hearts += 1;
    }

    for (const a of this.animals) {
      if (a.state !== 'scared') {
        a.state = 'scared';
        a.emote = '!';
        a.emoteTimer = 1.2;
        const dir: 1 | -1 = a.x < GAME_WIDTH / 2 ? -1 : 1;
        a.facing = dir;
        a.vx = dir * 185;
        a.vy = a.kind === 'crow' ? -130 : -120;
      }
    }

    const nextWave = this.wave + 1;
    const nextRole = this.resolveWaveRole(nextWave);
    const nextCfg = getWaveConfig(nextWave);
    this.waveBannerText = `TAG ${this.wave} GESCHAFFT! +${waveBonus}`;
    if (nextRole.role === 'animal') {
      const nextCfg = PLAYABLE_ANIMAL_CONFIGS[nextRole.animal];
      this.waveSubtitleText = `Seitenwechsel! Gleich spielst du ${nextCfg.title} ${nextCfg.name}!`;
    } else if (this.role === 'animal') {
      this.waveSubtitleText = `Zurück als Gärtner! ${nextCfg.subtitle}`;
    } else {
      this.waveSubtitleText = `Gleich: ${nextCfg.subtitle}`;
    }
    this.spawnBurst(GAME_WIDTH / 2, 110, '#ffe270', 22, 140);
    this.spawnBurst(GAME_WIDTH / 2, 110, '#a4eb6e', 16, 120);
    this.emitHud();
  }

  private triggerGameOver(): void {
    this.persistProgress();
    this.phase = 'gameover';
    audio.stopMusic();
    audio.gameOver();
    this.emitHud();
  }

  private triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = intensity;
    this.shakeTimer = duration;
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 25,
        color,
        size: Math.random() < 0.6 ? 2 : 3,
        life: 0.32 + Math.random() * 0.25,
        maxLife: 0.57,
        gravity: 240,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x: Math.max(46, Math.min(GAME_WIDTH - 46, x)),
      y,
      vy: -26,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const shakeX =
      this.shakeTimer > 0 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;
    const shakeY =
      this.shakeTimer > 0 ? (Math.random() * 2 - 1) * this.shakeIntensity : 0;

    renderGame(ctx, {
      time: this.time,
      shakeX,
      shakeY,
      platforms: PLATFORMS,
      clouds: this.clouds,
      butterflies: this.butterflies,
      slimePatches: this.slimePatches,
      scarecrows: this.scarecrows,
      powerUps: this.powerUps,
      veggies: this.veggies,
      animals: this.animals,
      aiGardener: this.aiGardener,
      player: this.player,
      droplets: this.droplets,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      wave: this.wave,
    });

    if (this.phase === 'playing' && this.waveIntroBannerTimer > 0) {
      const alpha = Math.min(1, this.waveIntroBannerTimer * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(20, 34, 22, 0.86)';
      ctx.fillRect(68, 12, 344, 30);
      ctx.strokeStyle = '#f7d560';
      ctx.lineWidth = 2;
      ctx.strokeRect(68, 12, 344, 30);

      ctx.font = 'bold 9px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe270';
      ctx.fillText(this.waveBannerText, GAME_WIDTH / 2, 25);

      ctx.font = '7px "Silkscreen", monospace';
      ctx.fillStyle = '#fdf6e3';
      ctx.fillText(this.waveSubtitleText, GAME_WIDTH / 2, 36);
      ctx.restore();
    }
  }

  public emitHud(): void {
    const activeBoss = this.animals.find(
      (a) => a.isBoss && a.state !== 'scared' && a.state !== 'satisfied',
    );
    const maxScarecrowTimer = this.scarecrows.reduce((m, s) => Math.max(m, s.life), 0);

    this.hudCallback({
      phase: this.phase,
      mode: this.mode,
      role: this.role,
      playableAnimal: this.playableAnimal,
      selectedStartAnimal: this.selectedStartAnimal,
      canSwitchAnimal: this.mode === 'animal' && this.role === 'animal',
      abilityActive:
        this.player.isShellProtected || this.player.isBurrowing || this.player.dashTimer > 0,
      armorHits: this.player.armorHits,
      maxArmorHits: this.player.maxArmorHits,
      score: this.score,
      highScore: this.highScore,
      wave: this.wave,
      waveHarvested: this.waveHarvested,
      waveTarget: this.waveTarget,
      hearts: this.hearts,
      maxHearts: MAX_HEARTS,
      water: Math.round(this.player.water),
      maxWater: this.player.maxWater,
      combo: this.combo,
      comboTimer: this.comboTimer,
      speedBoostTimer: this.player.speedBoostTimer,
      megaCanTimer: this.player.megaCanTimer,
      scarecrowTimer: maxScarecrowTimer,
      bossActive: activeBoss
        ? {
            name: activeBoss.name,
            hp: Math.max(0, activeBoss.scareHitsNeeded - activeBoss.scareHitsTaken),
            maxHp: activeBoss.scareHitsNeeded,
          }
        : null,
      waveBannerText: this.waveBannerText,
      waveSubtitleText: this.waveSubtitleText,
      waveHeartBonus: this.waveHeartBonus,
      stats: {
        ...this.stats,
        harvestedByKind: { ...this.stats.harvestedByKind },
        munchedByPlayerByKind: { ...this.stats.munchedByPlayerByKind },
        scaredByKind: { ...this.stats.scaredByKind },
      },
      muted: audio.muted,
      musicEnabled: audio.musicEnabled,
    });
  }
}

export { GAME_HEIGHT, GAME_WIDTH };
