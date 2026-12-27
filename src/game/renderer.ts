import {
  ActiveScarecrow,
  AiGardener,
  Animal,
  Butterfly,
  Cloud,
  FloatingText,
  GAME_WIDTH,
  GROUND_Y,
  Particle,
  Platform,
  Player,
  PowerUpPickup,
  SlimePatch,
  Veggie,
  WaterDroplet,
} from './types';
import { drawSprite, SpriteKey } from './sprites';

export interface RenderScene {
  time: number;
  shakeX: number;
  shakeY: number;
  platforms: Platform[];
  clouds: Cloud[];
  butterflies: Butterfly[];
  slimePatches: SlimePatch[];
  scarecrows: ActiveScarecrow[];
  powerUps: PowerUpPickup[];
  veggies: Veggie[];
  animals: Animal[];
  aiGardener: AiGardener | null;
  player: Player;
  droplets: WaterDroplet[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  wave: number;
}

export function renderGame(ctx: CanvasRenderingContext2D, scene: RenderScene): void {
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.translate(Math.round(scene.shakeX), Math.round(scene.shakeY));

  drawBackground(ctx, scene.time, scene.clouds, scene.wave);
  drawPlatforms(ctx, scene.platforms, scene.time);
  drawSlimePatches(ctx, scene.slimePatches, scene.time);
  drawScarecrows(ctx, scene.scarecrows, scene.time);
  drawVeggies(ctx, scene.veggies, scene.time);
  drawPowerUps(ctx, scene.powerUps, scene.time);
  drawAnimals(ctx, scene.animals, scene.time);
  if (scene.aiGardener) {
    drawAiGardener(ctx, scene.aiGardener, scene.time);
  }
  drawPlayer(ctx, scene.player, scene.time);
  drawWaterDroplets(ctx, scene.droplets);
  drawButterflies(ctx, scene.butterflies, scene.time);
  drawParticles(ctx, scene.particles);
  drawFloatingTexts(ctx, scene.floatingTexts);

  ctx.restore();
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  time: number,
  clouds: Cloud[],
  wave: number,
): void {
  // Subtle time-of-day shift across waves (morning -> sunny noon -> golden afternoon!)
  const golden = wave % 3 === 0;
  const skyBands = golden
    ? ['#5c9ed6', '#7bb8e0', '#a9d7ea', '#f7dfb5', '#ffe9c4']
    : ['#5ba7e8', '#7ac0f2', '#a2d9fa', '#c9ecff', '#e4f7ff'];

  const bandHeights = [44, 48, 46, 52, 80];
  let sy = 0;
  for (let i = 0; i < skyBands.length; i++) {
    ctx.fillStyle = skyBands[i];
    ctx.fillRect(0, sy, GAME_WIDTH, bandHeights[i]);
    sy += bandHeights[i];
  }

  // Pixel Sun with pulsing rays
  const sunX = 414;
  const sunY = 34;
  const sunPulse = Math.floor(time * 2) % 2 === 0;
  ctx.fillStyle = 'rgba(255, 245, 184, 0.35)';
  ctx.fillRect(sunX - (sunPulse ? 14 : 12), sunY - (sunPulse ? 14 : 12), sunPulse ? 28 : 24, sunPulse ? 28 : 24);
  ctx.fillStyle = '#ffe270';
  ctx.fillRect(sunX - 9, sunY - 9, 18, 18);
  ctx.fillStyle = '#fff8c9';
  ctx.fillRect(sunX - 6, sunY - 6, 10, 10);

  // Fluffy Pixel Clouds
  for (const c of clouds) {
    drawCloud(ctx, Math.round(c.x), Math.round(c.y), c.variant);
  }

  // Distant Rolling Hills
  ctx.fillStyle = '#79c267';
  for (let x = 0; x < GAME_WIDTH; x += 2) {
    const h = Math.round(Math.sin(x * 0.015 + 0.5) * 14 + Math.cos(x * 0.008) * 9);
    ctx.fillRect(x, 182 - h, 2, 70);
  }
  ctx.fillStyle = '#5da84f';
  for (let x = 0; x < GAME_WIDTH; x += 2) {
    const h = Math.round(Math.sin(x * 0.02 + 2.4) * 10 + 6);
    ctx.fillRect(x, 198 - h, 2, 55);
  }

  // Cute Pixel Greenhouse silhouette on the left hill
  drawGreenhouse(ctx, 202, 166);

  // Wooden Picket Fence across the back of the garden
  const fenceY = GROUND_Y - 22;
  ctx.fillStyle = '#d9c8a9';
  ctx.fillRect(0, fenceY + 6, GAME_WIDTH, 3);
  ctx.fillRect(0, fenceY + 14, GAME_WIDTH, 3);
  for (let x = 4; x < GAME_WIDTH; x += 12) {
    ctx.fillStyle = '#efe5cf';
    ctx.fillRect(x, fenceY + 2, 7, 20);
    ctx.fillRect(x + 1, fenceY, 5, 2);
    ctx.fillRect(x + 2, fenceY - 1, 3, 1);
    ctx.fillStyle = '#c4b18f';
    ctx.fillRect(x + 6, fenceY + 2, 1, 20);
  }

  // Cozy Flower Bushes along the fence
  const bushXs = [18, 112, 232, 344, 446];
  bushXs.forEach((bx, idx) => {
    ctx.fillStyle = '#2d7a36';
    ctx.fillRect(bx - 12, GROUND_Y - 12, 24, 12);
    ctx.fillRect(bx - 8, GROUND_Y - 16, 16, 4);
    ctx.fillStyle = '#47a846';
    ctx.fillRect(bx - 10, GROUND_Y - 12, 20, 7);
    ctx.fillRect(bx - 6, GROUND_Y - 15, 12, 4);
    // Tiny blooming flowers
    const flowerColor = idx % 2 === 0 ? '#ff8da1' : '#ffe270';
    ctx.fillStyle = flowerColor;
    ctx.fillRect(bx - 6, GROUND_Y - 11, 2, 2);
    ctx.fillRect(bx + 3, GROUND_Y - 13, 2, 2);
    ctx.fillRect(bx + 7, GROUND_Y - 9, 2, 2);
  });
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, variant: 0 | 1 | 2): void {
  const w = variant === 0 ? 34 : variant === 1 ? 46 : 28;
  ctx.fillStyle = '#d8eefc';
  ctx.fillRect(x + 2, y + 6, w, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 4, y + 2, w - 4, 8);
  ctx.fillRect(x + 10, y - 2, w - 18, 5);
}

function drawGreenhouse(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  // Subtle distant cozy greenhouse in background
  ctx.fillStyle = '#c9e6f0';
  ctx.fillRect(x + 4, y + 12, 68, 36);
  // Roof triangle stepped
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(x + 4 + i * 2, y + 11 - i, 68 - i * 4, 1);
  }
  // White frame beams
  ctx.fillStyle = '#f2ede1';
  ctx.fillRect(x + 4, y + 12, 68, 2);
  ctx.fillRect(x + 4, y + 12, 2, 36);
  ctx.fillRect(x + 70, y + 12, 2, 36);
  ctx.fillRect(x + 22, y + 12, 2, 36);
  ctx.fillRect(x + 38, y + 12, 2, 36);
  ctx.fillRect(x + 54, y + 12, 2, 36);
  ctx.fillRect(x + 4, y + 28, 68, 2);
  // Tiny silhouettes of potted plants inside
  ctx.fillStyle = '#6abf69';
  ctx.fillRect(x + 10, y + 36, 8, 10);
  ctx.fillRect(x + 44, y + 34, 8, 12);
}

function drawPlatforms(ctx: CanvasRenderingContext2D, platforms: Platform[], time: number): void {
  const sway = Math.round(Math.sin(time * 2.5));

  for (const p of platforms) {
    if (p.style === 'ground') {
      // Rich meadow grass top + garden earth below
      ctx.fillStyle = '#4cb844';
      ctx.fillRect(p.x, p.y, p.w, 6);
      ctx.fillStyle = '#73d658';
      ctx.fillRect(p.x, p.y, p.w, 2);

      // Garden soil patches on left and right sides
      drawSoilStrip(ctx, 18, p.y, 165);
      drawSoilStrip(ctx, 297, p.y, 165);

      // Stone pathway in the center
      ctx.fillStyle = '#b8b09c';
      for (let sx = 196; sx < 282; sx += 18) {
        ctx.fillRect(sx, p.y + 1, 14, 4);
        ctx.fillStyle = '#d4ccb8';
        ctx.fillRect(sx + 1, p.y + 1, 12, 2);
        ctx.fillStyle = '#b8b09c';
      }

      // Deep soil underground texture
      ctx.fillStyle = '#6e4228';
      ctx.fillRect(p.x, p.y + 6, p.w, p.h - 6);
      ctx.fillStyle = '#54301c';
      ctx.fillRect(p.x, p.y + 14, p.w, p.h - 14);
      // Cute pebbles in soil
      ctx.fillStyle = '#875739';
      for (let px = 12; px < GAME_WIDTH; px += 26) {
        ctx.fillRect(px, p.y + 10 + (px % 5), 4, 2);
        ctx.fillRect(px + 11, p.y + 20 + (px % 4), 3, 2);
      }

      // Animated little grass blades on top
      ctx.fillStyle = '#5ec94f';
      for (let gx = 6; gx < GAME_WIDTH; gx += 22) {
        if ((gx > 20 && gx < 180) || (gx > 300 && gx < 460)) continue;
        ctx.fillRect(gx + (gx % 2 === 0 ? sway : 0), p.y - 2, 1, 2);
        ctx.fillRect(gx + 2, p.y - 3, 1, 3);
      }
      continue;
    }

    if (p.style === 'raised_bed') {
      // Wooden posts down to ground (visual depth)
      ctx.fillStyle = '#6b3e23';
      ctx.fillRect(p.x + 6, p.y + p.h, 4, GROUND_Y - (p.y + p.h));
      ctx.fillRect(p.x + p.w - 10, p.y + p.h, 4, GROUND_Y - (p.y + p.h));
      ctx.fillStyle = '#8c5633';
      ctx.fillRect(p.x + 7, p.y + p.h, 2, GROUND_Y - (p.y + p.h));
      ctx.fillRect(p.x + p.w - 9, p.y + p.h, 2, GROUND_Y - (p.y + p.h));

      // Soil rim on top
      ctx.fillStyle = '#5e351e';
      ctx.fillRect(p.x + 2, p.y, p.w - 4, 4);
      ctx.fillStyle = '#7d4a2b';
      for (let sx = p.x + 6; sx < p.x + p.w - 6; sx += 8) {
        ctx.fillRect(sx, p.y + 1, 4, 2);
      }
      // Wooden plank body
      ctx.fillStyle = '#a86b3e';
      ctx.fillRect(p.x, p.y + 3, p.w, p.h - 3);
      ctx.fillStyle = '#c98853';
      ctx.fillRect(p.x + 1, p.y + 4, p.w - 2, 2);
      ctx.fillStyle = '#754424';
      ctx.fillRect(p.x, p.y + p.h - 2, p.w, 2);
      // Plank seams & nails
      ctx.fillStyle = '#382114';
      ctx.fillRect(p.x, p.y + 3, 2, p.h - 3);
      ctx.fillRect(p.x + p.w - 2, p.y + 3, 2, p.h - 3);
      for (let nx = p.x + 28; nx < p.x + p.w - 10; nx += 32) {
        ctx.fillRect(nx, p.y + 4, 1, p.h - 5);
      }
      continue;
    }

    if (p.style === 'trellis') {
      // Climbing vine trellis platform
      ctx.fillStyle = '#694028';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#9c663b';
      ctx.fillRect(p.x + 1, p.y + 1, p.w - 2, 3);
      ctx.fillStyle = '#4a2b19';
      ctx.fillRect(p.x, p.y + p.h - 2, p.w, 2);
      // Lattice squares
      ctx.fillStyle = '#7a4b29';
      for (let lx = p.x + 8; lx < p.x + p.w - 6; lx += 12) {
        ctx.fillRect(lx, p.y + 4, 2, p.h - 5);
      }
      // Cute dangling ivy leaves
      ctx.fillStyle = '#49ad45';
      for (let lx = p.x + 10; lx < p.x + p.w - 8; lx += 22) {
        ctx.fillRect(lx, p.y + p.h, 3, 3);
        ctx.fillRect(lx + 1 + sway, p.y + p.h + 2, 2, 2);
        ctx.fillStyle = '#84e05a';
        ctx.fillRect(lx, p.y + p.h, 1, 1);
        ctx.fillStyle = '#49ad45';
      }
      continue;
    }

    if (p.style === 'pergola') {
      // Decorative garden pergola beam with hanging blossoms
      ctx.fillStyle = '#7d4d2c';
      ctx.fillRect(p.x - 4, p.y, p.w + 8, 4);
      ctx.fillStyle = '#b57b4a';
      ctx.fillRect(p.x - 3, p.y + 1, p.w + 6, 2);
      ctx.fillStyle = '#5c361c';
      ctx.fillRect(p.x, p.y + 4, p.w, p.h - 4);
      // Green mossy top strip
      ctx.fillStyle = '#56bd4b';
      ctx.fillRect(p.x + 4, p.y, p.w - 8, 2);
      // Hanging blossoms
      for (let fx = p.x + 16; fx < p.x + p.w - 14; fx += 28) {
        ctx.fillStyle = '#388a3a';
        ctx.fillRect(fx, p.y + p.h, 2, 5);
        ctx.fillStyle = fx % 56 === 16 ? '#ff8da1' : '#ffe270';
        ctx.fillRect(fx - 1, p.y + p.h + 4, 4, 3);
      }
      continue;
    }

    if (p.style === 'balcony') {
      // Sunny planter box high up!
      ctx.fillStyle = '#4c2c18';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#c4834b';
      ctx.fillRect(p.x + 1, p.y + 3, p.w - 2, p.h - 4);
      ctx.fillStyle = '#e0a267';
      ctx.fillRect(p.x + 2, p.y + 3, p.w - 4, 2);
      // Rich dark soil bed inside
      ctx.fillStyle = '#5e351e';
      ctx.fillRect(p.x + 3, p.y, p.w - 6, 3);
      // Little hanging strawberries/vines
      for (let bx = p.x + 12; bx < p.x + p.w - 12; bx += 24) {
        ctx.fillStyle = '#4cb844';
        ctx.fillRect(bx, p.y + p.h, 3, 2);
        ctx.fillStyle = '#f7d560';
        ctx.fillRect(bx + 1, p.y + p.h + 2, 2, 2);
      }
    }
  }
}

function drawSoilStrip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  ctx.fillStyle = '#5e351e';
  ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = '#7d4a2b';
  for (let i = x + 4; i < x + w - 4; i += 10) {
    ctx.fillRect(i, y + 1, 5, 2);
  }
}

function drawSlimePatches(
  ctx: CanvasRenderingContext2D,
  patches: SlimePatch[],
  time: number,
): void {
  for (const s of patches) {
    const alpha = Math.min(1, s.life / 1.5);
    ctx.save();
    ctx.globalAlpha = 0.78 * alpha;
    ctx.fillStyle = '#a4f57a';
    ctx.fillRect(Math.round(s.x), Math.round(s.y - 2), Math.round(s.w), 3);
    ctx.fillStyle = '#e8ffcf';
    const shimmer = Math.floor(time * 6 + s.id) % Math.max(4, Math.floor(s.w - 3));
    ctx.fillRect(Math.round(s.x + shimmer), Math.round(s.y - 2), 3, 1);
    ctx.restore();
  }
}

function drawVeggies(ctx: CanvasRenderingContext2D, veggies: Veggie[], time: number): void {
  for (const v of veggies) {
    const bob =
      v.growth >= 0.95
        ? Math.sin(time * 5 + v.wobblePhase) > 0.35
          ? -1
          : 0
        : 0;
    const shake = v.beingEatenBy !== null ? (Math.floor(time * 24) % 2 === 0 ? -1 : 1) : 0;

    let key: SpriteKey = v.kind;
    if (v.growth < 0.45) {
      key = 'sprout_0';
    } else if (v.growth < 0.95) {
      key = 'sprout_1';
    }

    const drawX = Math.round(v.x - 7 + shake);
    const drawY = Math.round(v.y - 14 + bob);

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(20, 32, 18, 0.32)';
    ctx.fillRect(Math.round(v.x - 5), Math.round(v.y - 1), 10, 2);

    drawSprite(ctx, key, drawX, drawY);

    // Golden sparkle / ripe twinkle!
    if (v.growth >= 0.95) {
      const tw = (time * 3 + v.wobblePhase) % 2.4;
      if (v.kind === 'golden_carrot' || tw < 0.35) {
        const sx = Math.round(v.x + (v.kind === 'golden_carrot' ? Math.sin(time * 6) * 6 : 5));
        const sy = Math.round(v.y - 15 + (v.kind === 'golden_carrot' ? Math.cos(time * 5) * 3 : 0));
        ctx.fillStyle = '#fff9c4';
        ctx.fillRect(sx, sy, 2, 2);
        ctx.fillRect(sx - 1, sy, 4, 1);
        ctx.fillRect(sx, sy - 1, 1, 4);
      }
    }

    // Munch progress bar when an animal is actively nibbling!
    if (v.hp < v.maxHp) {
      const bw = 16;
      const ratio = Math.max(0, v.hp / v.maxHp);
      const bx = Math.round(v.x - bw / 2);
      const by = Math.round(v.y - 20);
      ctx.fillStyle = '#261b18';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = '#522222';
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = ratio > 0.45 ? '#76db54' : '#ff594a';
      ctx.fillRect(bx, by, Math.ceil(bw * ratio), 3);
    }
  }
}

function drawAnimals(ctx: CanvasRenderingContext2D, animals: Animal[], time: number): void {
  for (const a of animals) {
    const flipX = a.facing === -1;
    let key: SpriteKey = 'rabbit_hop_0';
    let yOffset = 0;

    if (a.kind === 'rabbit') {
      if (a.state === 'scared') {
        key = 'rabbit_scared';
        yOffset = Math.floor(time * 24) % 2 === 0 ? -1 : 0;
      } else if (a.state === 'munching') {
        key = Math.floor(a.animTimer * 8) % 2 === 0 ? 'rabbit_munch_0' : 'rabbit_munch_1';
      } else {
        key = !a.onGround ? 'rabbit_hop_1' : 'rabbit_hop_0';
      }
    } else if (a.kind === 'snail') {
      if (a.state === 'scared') {
        key = 'snail_scared';
        // Cute rolling bounce!
        yOffset = Math.floor(time * 20) % 2 === 0 ? -1 : 0;
      } else if (a.state === 'munching') {
        key = Math.floor(a.animTimer * 6) % 2 === 0 ? 'snail_munch_0' : 'snail_munch_1';
      } else {
        key = Math.floor(a.animTimer * 4) % 2 === 0 ? 'snail_crawl_0' : 'snail_crawl_1';
      }
    } else if (a.kind === 'deer') {
      if (a.state === 'scared') {
        key = 'deer_scared';
      } else if (a.state === 'munching') {
        key = Math.floor(a.animTimer * 7) % 2 === 0 ? 'deer_munch_0' : 'deer_munch_1';
      } else if (!a.onGround) {
        key = 'deer_jump';
      } else {
        key = Math.floor(a.animTimer * 7) % 2 === 0 ? 'deer_walk_0' : 'deer_walk_1';
      }
    } else if (a.kind === 'donkey') {
      if (a.state === 'scared') {
        key = 'donkey_scared';
      } else if (a.state === 'annoyed') {
        key = 'donkey_annoyed';
        yOffset = Math.floor(time * 24) % 2 === 0 ? -1 : 0;
      } else if (a.state === 'munching') {
        key = Math.floor(a.animTimer * 6) % 2 === 0 ? 'donkey_munch_0' : 'donkey_munch_1';
      } else {
        key = Math.floor(a.animTimer * 5) % 2 === 0 ? 'donkey_walk_0' : 'donkey_walk_1';
      }
    } else if (a.kind === 'mole') {
      if (a.state === 'burrowing') {
        key = Math.floor(a.animTimer * 10) % 2 === 0 ? 'mole_mound_0' : 'mole_mound_1';
      } else if (a.state === 'scared') {
        key = 'mole_scared';
      } else {
        key = Math.floor(a.animTimer * 6) % 2 === 0 ? 'mole_peek_0' : 'mole_peek_1';
      }
    } else if (a.kind === 'hedgehog') {
      if (a.state === 'scared') {
        key = 'hedgehog_scared';
        yOffset = Math.floor(time * 22) % 2 === 0 ? -1 : 0;
      } else if (a.state === 'curled') {
        key = 'hedgehog_curled';
      } else {
        key = Math.floor(a.animTimer * 7) % 2 === 0 ? 'hedgehog_walk_0' : 'hedgehog_walk_1';
      }
    } else if (a.kind === 'crow') {
      if (a.state === 'scared') {
        key = 'crow_scared';
        yOffset = Math.floor(time * 24) % 2 === 0 ? -1 : 1;
      } else if (a.state === 'munching') {
        key = Math.floor(a.animTimer * 8) % 2 === 0 ? 'crow_peck_0' : 'crow_peck_1';
      } else {
        key = Math.floor(a.animTimer * 10) % 2 === 0 ? 'crow_fly_0' : 'crow_fly_1';
      }
    } else if (a.kind === 'boar') {
      if (a.state === 'scared') {
        key = 'boar_scared';
      } else if (a.state === 'charging') {
        key = Math.floor(a.animTimer * 14) % 2 === 0 ? 'boar_charge_0' : 'boar_charge_1';
      } else {
        key = Math.floor(a.animTimer * 7) % 2 === 0 ? 'boar_walk_0' : 'boar_walk_1';
      }
    }

    // Shadow
    if ((a.onGround || a.kind === 'mole') && a.kind !== 'crow') {
      ctx.fillStyle = 'rgba(20, 30, 18, 0.3)';
      ctx.fillRect(Math.round(a.x + 2), Math.round(a.y + a.h - 1), a.w - 4, 2);
    }

    drawSprite(ctx, key, a.x, a.y + yOffset, flipX);

    // Multi-hit HP pips above Donkey & Boss Willi
    if (
      (a.kind === 'donkey' || a.kind === 'boar') &&
      a.state !== 'scared' &&
      a.state !== 'satisfied' &&
      (a.kind === 'boar' || a.scareHitsTaken > 0)
    ) {
      const remaining = Math.max(0, a.scareHitsNeeded - a.scareHitsTaken);
      const total = a.scareHitsNeeded;
      const barW = total * 5 + 2;
      const bx = Math.round(a.x + a.w / 2 - barW / 2);
      const by = Math.round(a.y - 6);
      ctx.fillStyle = '#261b18';
      ctx.fillRect(bx, by, barW, 4);
      for (let h = 0; h < total; h++) {
        ctx.fillStyle = h < remaining ? (a.kind === 'boar' ? '#ff9f43' : '#ff6b6b') : '#4a302b';
        ctx.fillRect(bx + 1 + h * 5, by + 1, 4, 2);
      }
    }

    // Cute floating pixel emote bubble (!, heart, anger, sweat)
    if (a.emote && a.emoteTimer > 0) {
      const emoteKey: SpriteKey | null =
        a.emote === '!'
          ? 'emote_bang'
          : a.emote === 'heart'
            ? 'emote_heart'
            : a.emote === 'anger'
              ? 'emote_anger'
              : a.emote === 'sweat'
                ? 'emote_sweat'
                : null;
      if (emoteKey) {
        const ebob = Math.sin(time * 16) * 1.5;
        drawSprite(ctx, emoteKey, a.x + a.w / 2 - 4, a.y - 12 + ebob);
      }
    }
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: Player, time: number): void {
  const flipX = p.facing === -1;

  // Blink while briefly invulnerable after getting splashed
  if (p.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) {
    return;
  }

  // Ground shadow
  if (p.onGround) {
    ctx.fillStyle = 'rgba(20, 30, 18, 0.35)';
    ctx.fillRect(Math.round(p.x + 1), Math.round(p.y + p.h - 1), p.w - 2, 2);
  }

  // Speed boost golden aura / Mega-Can cyan aura / Dash aura
  if (p.dashTimer > 0) {
    ctx.fillStyle = 'rgba(255, 245, 184, 0.48)';
    ctx.fillRect(Math.round(p.x - 3), Math.round(p.y - 2), p.w + 6, p.h + 4);
  } else if (p.speedBoostTimer > 0 && Math.floor(time * 16) % 2 === 0) {
    ctx.fillStyle = 'rgba(255, 226, 112, 0.38)';
    ctx.fillRect(Math.round(p.x - 2), Math.round(p.y - 2), p.w + 4, p.h + 4);
  } else if (p.megaCanTimer > 0 && Math.floor(time * 14) % 2 === 0) {
    ctx.fillStyle = 'rgba(107, 212, 255, 0.35)';
    ctx.fillRect(Math.round(p.x - 2), Math.round(p.y - 2), p.w + 4, p.h + 4);
  }

  if (p.role === 'animal') {
    let key: SpriteKey = 'rabbit_hop_0';
    let drawYOffset = 0;

    if (p.animalKind === 'rabbit') {
      if (p.invulnTimer > 0.9) {
        key = 'rabbit_scared';
      } else if (p.munchTargetId !== null) {
        key = Math.floor(p.animTimer * 10) % 2 === 0 ? 'rabbit_munch_0' : 'rabbit_munch_1';
      } else if (!p.onGround || p.dashTimer > 0) {
        key = 'rabbit_hop_1';
      } else {
        key = Math.floor(p.animTimer * 8) % 2 === 0 ? 'rabbit_hop_0' : 'rabbit_hop_1';
      }
      drawYOffset = -1;
    } else if (p.animalKind === 'snail') {
      if (p.isShellProtected) {
        key = 'snail_scared';
      } else if (p.munchTargetId !== null) {
        key = Math.floor(p.animTimer * 8) % 2 === 0 ? 'snail_munch_0' : 'snail_munch_1';
      } else {
        const rate = Math.abs(p.vx) > 6 ? 7 : 3;
        key = Math.floor(p.animTimer * rate) % 2 === 0 ? 'snail_crawl_0' : 'snail_crawl_1';
      }
    } else if (p.animalKind === 'hedgehog') {
      if (p.invulnTimer > 0.9) {
        key = 'hedgehog_scared';
      } else if (p.isShellProtected) {
        key = 'hedgehog_curled';
      } else {
        const rate = Math.abs(p.vx) > 6 ? 8 : 3;
        key = Math.floor(p.animTimer * rate) % 2 === 0 ? 'hedgehog_walk_0' : 'hedgehog_walk_1';
      }
    } else if (p.animalKind === 'crow') {
      if (p.invulnTimer > 0.9) {
        key = 'crow_scared';
      } else if (p.munchTargetId !== null) {
        key = Math.floor(p.animTimer * 10) % 2 === 0 ? 'crow_peck_0' : 'crow_peck_1';
      } else {
        const rate = p.dashTimer > 0 ? 18 : 10;
        key = Math.floor(p.animTimer * rate) % 2 === 0 ? 'crow_fly_0' : 'crow_fly_1';
      }
    } else if (p.animalKind === 'deer') {
      if (p.invulnTimer > 0.9) {
        key = 'deer_scared';
      } else if (p.munchTargetId !== null) {
        key = Math.floor(p.animTimer * 8) % 2 === 0 ? 'deer_munch_0' : 'deer_munch_1';
      } else if (!p.onGround || p.dashTimer > 0) {
        key = 'deer_jump';
      } else {
        const rate = Math.abs(p.vx) > 6 ? 8 : 3;
        key = Math.floor(p.animTimer * rate) % 2 === 0 ? 'deer_walk_0' : 'deer_walk_1';
      }
    } else if (p.animalKind === 'donkey') {
      if (p.invulnTimer > 0.9) {
        key = 'donkey_scared';
      } else if (p.dashTimer > 0) {
        key = 'donkey_annoyed';
      } else if (p.munchTargetId !== null) {
        key = Math.floor(p.animTimer * 7) % 2 === 0 ? 'donkey_munch_0' : 'donkey_munch_1';
      } else {
        const rate = Math.abs(p.vx) > 6 ? 7 : 3;
        key = Math.floor(p.animTimer * rate) % 2 === 0 ? 'donkey_walk_0' : 'donkey_walk_1';
      }
    } else if (p.animalKind === 'mole') {
      if (p.isBurrowing) {
        key = Math.floor(p.animTimer * 12) % 2 === 0 ? 'mole_mound_0' : 'mole_mound_1';
      } else if (p.invulnTimer > 0.9) {
        key = 'mole_scared';
      } else {
        const rate = Math.abs(p.vx) > 6 ? 8 : 4;
        key = Math.floor(p.animTimer * rate) % 2 === 0 ? 'mole_peek_0' : 'mole_peek_1';
      }
    } else if (p.animalKind === 'boar') {
      if (p.invulnTimer > 0.9) {
        key = 'boar_scared';
      } else if (p.dashTimer > 0) {
        key = Math.floor(p.animTimer * 16) % 2 === 0 ? 'boar_charge_0' : 'boar_charge_1';
      } else {
        const rate = Math.abs(p.vx) > 6 ? 8 : 3;
        key = Math.floor(p.animTimer * rate) % 2 === 0 ? 'boar_walk_0' : 'boar_walk_1';
      }
    }

    // Protective shimmering bubble around tucked Snail / curled Hedgehog!
    if (p.isShellProtected) {
      const cx = Math.round(p.x + p.w / 2);
      const cy = Math.round(p.y + p.h / 2);
      const isSpiky = p.animalKind === 'hedgehog';
      ctx.save();
      ctx.strokeStyle = isSpiky
        ? Math.floor(time * 12) % 2 === 0
          ? '#ffd166'
          : '#ff8da1'
        : Math.floor(time * 12) % 2 === 0
          ? '#70ddff'
          : '#fff5b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isSpiky ? 'rgba(255, 209, 102, 0.16)' : 'rgba(112, 221, 255, 0.18)';
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle dirt halo when Mole is burrowing underground
    if (p.isBurrowing) {
      ctx.fillStyle = 'rgba(125, 74, 43, 0.45)';
      ctx.fillRect(Math.round(p.x - 2), Math.round(p.y + p.h - 4), p.w + 4, 5);
    }

    drawSprite(ctx, key, p.x, p.y + drawYOffset, flipX);

    // Extra armor shield pips for Donkey & Boss Willi
    if (p.maxArmorHits > 0) {
      const barW = p.maxArmorHits * 6 + 2;
      const bx = Math.round(p.x + p.w / 2 - barW / 2);
      const by = Math.round(p.y - 12);
      ctx.fillStyle = '#261b18';
      ctx.fillRect(bx, by, barW, 4);
      for (let i = 0; i < p.maxArmorHits; i++) {
        ctx.fillStyle = i < p.armorHits ? '#ffbe76' : '#4a302b';
        ctx.fillRect(bx + 1 + i * 6, by + 1, 5, 2);
      }
    }

    // Tiny golden arrow indicator above the playable animal so you spot yourself effortlessly
    const ax = Math.round(p.x + p.w / 2);
    const arrowBase = p.maxArmorHits > 0 ? p.y - 17 : p.y - 8;
    const ay = Math.round(arrowBase + Math.sin(time * 8) * 1.2);
    ctx.fillStyle = '#261b18';
    ctx.fillRect(ax - 3, ay - 2, 6, 3);
    ctx.fillRect(ax - 2, ay + 1, 4, 2);
    ctx.fillRect(ax - 1, ay + 3, 2, 1);
    ctx.fillStyle = p.isShellProtected || p.isBurrowing ? '#70ddff' : '#ffe270';
    ctx.fillRect(ax - 2, ay - 1, 4, 2);
    ctx.fillRect(ax - 1, ay + 1, 2, 2);
    return;
  }

  let key: SpriteKey = 'player_idle_0';
  if (p.sprayAnimTimer > 0) {
    key = 'player_spray';
  } else if (!p.onGround) {
    key = p.vy < 0 ? 'player_jump' : 'player_fall';
  } else if (Math.abs(p.vx) > 8) {
    key = Math.floor(p.animTimer * 10) % 2 === 0 ? 'player_run_0' : 'player_run_1';
  } else if (p.blinkTimer > 0 && p.blinkTimer < 0.14) {
    key = 'player_blink';
  } else {
    key = Math.floor(p.animTimer * 3) % 2 === 0 ? 'player_idle_0' : 'player_idle_1';
  }

  // Offset sprite horizontally because sprite is 16px wide and hitbox is 12px
  const drawX = p.x - 2;
  const drawY = p.y - 1;
  drawSprite(ctx, key, drawX, drawY, flipX);

  // Tiny slime sticky indicator on boots
  if (p.slimeSlowTimer > 0) {
    ctx.fillStyle = '#a4f57a';
    ctx.fillRect(Math.round(p.x + 1), Math.round(p.y + p.h - 2), p.w - 2, 2);
  }
}

function drawAiGardener(ctx: CanvasRenderingContext2D, ai: AiGardener, time: number): void {
  const flipX = ai.facing === -1;

  if (ai.onGround) {
    ctx.fillStyle = 'rgba(20, 30, 18, 0.34)';
    ctx.fillRect(Math.round(ai.x + 1), Math.round(ai.y + ai.h - 1), ai.w - 2, 2);
  }

  // Slight warning ring when telegraphing a water spray!
  if (ai.state === 'telegraph' && Math.floor(time * 20) % 2 === 0) {
    ctx.fillStyle = 'rgba(255, 107, 107, 0.28)';
    ctx.fillRect(Math.round(ai.x - 3), Math.round(ai.y - 2), ai.w + 6, ai.h + 4);
  }

  let key: SpriteKey = 'player_idle_0';
  if (ai.sprayAnimTimer > 0 || ai.state === 'spraying') {
    key = 'player_spray';
  } else if (!ai.onGround) {
    key = ai.vy < 0 ? 'player_jump' : 'player_fall';
  } else if (Math.abs(ai.vx) > 8) {
    key = Math.floor(ai.animTimer * 9) % 2 === 0 ? 'player_run_0' : 'player_run_1';
  } else if (ai.blinkTimer > 0 && ai.blinkTimer < 0.14) {
    key = 'player_blink';
  } else {
    key = Math.floor(ai.animTimer * 3) % 2 === 0 ? 'player_idle_0' : 'player_idle_1';
  }

  drawSprite(ctx, key, ai.x - 2, ai.y - 1, flipX);

  if (ai.slimeSlowTimer > 0) {
    ctx.fillStyle = '#a4f57a';
    ctx.fillRect(Math.round(ai.x + 1), Math.round(ai.y + ai.h - 2), ai.w - 2, 2);
  }

  if (ai.emote && ai.emoteTimer > 0) {
    const emoteKey: SpriteKey | null =
      ai.emote === '!'
        ? 'emote_bang'
        : ai.emote === 'heart'
          ? 'emote_heart'
          : ai.emote === 'anger'
            ? 'emote_anger'
            : ai.emote === 'sweat'
              ? 'emote_sweat'
              : null;
    if (emoteKey) {
      const ebob = Math.sin(time * 16) * 1.5;
      drawSprite(ctx, emoteKey, ai.x + ai.w / 2 - 4, ai.y - 12 + ebob);
    }
  }
}

function drawWaterDroplets(ctx: CanvasRenderingContext2D, droplets: WaterDroplet[]): void {
  for (const d of droplets) {
    const rx = Math.round(d.x);
    const ry = Math.round(d.y);
    ctx.fillStyle = d.mega ? '#1d8cf8' : '#2678bf';
    ctx.fillRect(rx - 1, ry, d.size + 1, d.size + 1);
    ctx.fillStyle = d.mega ? '#9ef0ff' : '#70ddff';
    ctx.fillRect(rx, ry, d.size, d.size);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx, ry, 1, 1);
  }
}

function drawScarecrows(
  ctx: CanvasRenderingContext2D,
  scarecrows: ActiveScarecrow[],
  time: number,
): void {
  for (const sc of scarecrows) {
    const pulse = Math.sin(time * 6 + sc.wavePhase) * 4;
    const r = Math.round(sc.radius + pulse);
    const cx = Math.round(sc.x);
    const cy = Math.round(sc.y - 14);

    // Warm protective dashed golden pixel ring
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 226, 112, 0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Subtle glowing ground halo
    ctx.fillStyle = 'rgba(255, 232, 130, 0.16)';
    ctx.fillRect(cx - r, Math.round(sc.y - 3), r * 2, 4);

    // Flapping scarecrow sprite!
    const key = Math.floor(time * 5 + sc.wavePhase) % 2 === 0 ? 'scarecrow_placed_0' : 'scarecrow_placed_1';
    drawSprite(ctx, key, sc.x - 9, sc.y - 26);

    // Remaining duration bar
    const bw = 20;
    const ratio = Math.max(0, sc.life / sc.maxLife);
    ctx.fillStyle = '#261b18';
    ctx.fillRect(cx - 10, Math.round(sc.y - 31), bw, 4);
    ctx.fillStyle = '#ffe270';
    ctx.fillRect(cx - 9, Math.round(sc.y - 30), Math.ceil((bw - 2) * ratio), 2);
  }
}

function drawPowerUps(
  ctx: CanvasRenderingContext2D,
  powerUps: PowerUpPickup[],
  time: number,
): void {
  for (const pu of powerUps) {
    // Blink slightly when about to expire
    if (pu.life < 2.2 && Math.floor(time * 12) % 2 === 0) continue;

    const bob = Math.round(Math.sin(time * 5 + pu.bobPhase) * 2.5);
    const cx = Math.round(pu.x);
    const cy = Math.round(pu.y - 10 + bob);

    // Glowing retro halo behind pickup
    const glowColor =
      pu.kind === 'scarecrow'
        ? 'rgba(255, 226, 112, 0.35)'
        : pu.kind === 'turbo_boots'
          ? 'rgba(255, 174, 59, 0.35)'
          : 'rgba(107, 212, 255, 0.38)';
    ctx.fillStyle = glowColor;
    ctx.fillRect(cx - 9, cy - 9, 18, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(cx - 6, cy - 6, 12, 12);

    const key: SpriteKey =
      pu.kind === 'scarecrow'
        ? 'powerup_scarecrow'
        : pu.kind === 'turbo_boots'
          ? 'powerup_boots'
          : 'powerup_megacan';
    drawSprite(ctx, key, cx - 7, cy - 7);

    // Orbiting sparkle pixel
    const sx = Math.round(cx + Math.cos(time * 6 + pu.bobPhase) * 8);
    const sy = Math.round(cy + Math.sin(time * 6 + pu.bobPhase) * 6);
    ctx.fillStyle = '#fff9c4';
    ctx.fillRect(sx, sy, 2, 2);
  }
}

function drawButterflies(
  ctx: CanvasRenderingContext2D,
  butterflies: Butterfly[],
  time: number,
): void {
  for (const b of butterflies) {
    const flap = Math.floor(time * 10 + b.phase) % 2 === 0;
    const x = Math.round(b.x);
    const y = Math.round(b.y);
    ctx.fillStyle = b.color;
    if (flap) {
      ctx.fillRect(x - 2, y - 1, 2, 2);
      ctx.fillRect(x + 1, y - 1, 2, 2);
    } else {
      ctx.fillRect(x - 1, y - 2, 1, 2);
      ctx.fillRect(x + 1, y - 2, 1, 2);
    }
    ctx.fillStyle = '#261b18';
    ctx.fillRect(x, y, 1, 2);
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const pt of particles) {
    const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    ctx.restore();
  }
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
  ctx.font = 'bold 8px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  for (const t of texts) {
    const alpha = Math.max(0, Math.min(1, (t.life / t.maxLife) * 1.4));
    ctx.save();
    ctx.globalAlpha = alpha;
    const rx = Math.round(t.x);
    const ry = Math.round(t.y);
    ctx.fillStyle = '#1b1412';
    ctx.fillText(t.text, rx + 1, ry + 1);
    ctx.fillText(t.text, rx - 1, ry);
    ctx.fillText(t.text, rx, ry - 1);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, rx, ry);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}
