import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Droplets,
  Heart,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Shield,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { GAME_HEIGHT, GAME_WIDTH, GardenGameEngine } from './game/engine';
import {
  ANIMAL_CONFIGS,
  PLAYABLE_ANIMAL_CONFIGS,
  PLAYABLE_ANIMAL_ORDER,
  POWERUP_CONFIGS,
  VEGGIE_CONFIGS,
} from './game/level';
import {
  AnimalKind,
  GameMode,
  HudSnapshot,
  InputState,
  PlayableAnimalKind,
  PowerUpKind,
  VeggieKind,
} from './game/types';
import { SpriteKey } from './game/sprites';
import { SpritePreview } from './components/SpritePreview';
import { loadProgress } from './game/storage';

const ANIMAL_SHOWCASE: { kind: AnimalKind; sprite: SpriteKey }[] = [
  { kind: 'rabbit', sprite: 'rabbit_hop_0' },
  { kind: 'snail', sprite: 'snail_crawl_0' },
  { kind: 'hedgehog', sprite: 'hedgehog_walk_0' },
  { kind: 'crow', sprite: 'crow_fly_0' },
  { kind: 'deer', sprite: 'deer_walk_0' },
  { kind: 'donkey', sprite: 'donkey_walk_0' },
  { kind: 'mole', sprite: 'mole_peek_0' },
  { kind: 'boar', sprite: 'boar_walk_0' },
];

const POWERUP_SHOWCASE: { kind: PowerUpKind; sprite: SpriteKey }[] = [
  { kind: 'scarecrow', sprite: 'powerup_scarecrow' },
  { kind: 'turbo_boots', sprite: 'powerup_boots' },
  { kind: 'mega_can', sprite: 'powerup_megacan' },
];

const VEGGIE_LIST: VeggieKind[] = [
  'carrot',
  'lettuce',
  'tomato',
  'pumpkin',
  'radish',
  'golden_carrot',
];

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  return matches;
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GardenGameEngine | null>(null);
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    jumpPressed: false,
    jumpHeld: false,
    sprayPressed: false,
    sprayHeld: false,
    switchPressed: false,
  });
  const pressedCodesRef = useRef<Set<string>>(new Set());
  const touchHeldRef = useRef({
    left: false,
    right: false,
    down: false,
    jump: false,
    spray: false,
  });

  const syncInput = () => {
    const inp = inputRef.current;
    const pressed = pressedCodesRef.current;
    const touch = touchHeldRef.current;
    const anyPressed = (codes: string[]) => codes.some((code) => pressed.has(code));

    inp.left = anyPressed(['ArrowLeft', 'KeyA']) || touch.left;
    inp.right = anyPressed(['ArrowRight', 'KeyD']) || touch.right;
    inp.down = anyPressed(['ArrowDown', 'KeyS']) || touch.down;
    inp.jumpHeld = anyPressed(['ArrowUp', 'KeyW', 'Space']) || touch.jump;
    inp.up = inp.jumpHeld;
    inp.sprayHeld =
      anyPressed(['KeyE', 'KeyF', 'KeyJ', 'KeyX', 'ShiftLeft', 'ShiftRight']) || touch.spray;
  };

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [showTouch, setShowTouch] = useState(false);
  // compact: menus cover the whole screen; short: phone in landscape
  const compact = useMediaQuery('(max-width: 819px), (max-height: 520px)');
  const short = useMediaQuery('(max-height: 520px) and (orientation: landscape)');

  const isEmbedded = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('embed') === '1';
  }, []);

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) {
      setShowTouch(true);
    }
  }, []);

  useEffect(() => {
    const engine = new GardenGameEngine((snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'Space' ||
        code === 'Tab'
      ) {
        e.preventDefault();
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (!e.repeat) engine.togglePause();
        return;
      }

      if ((code === 'KeyQ' || code === 'Tab') && !e.repeat) {
        inputRef.current.switchPressed = true;
        return;
      }

      if (code === 'Enter' && (engine.getPhase() === 'title' || engine.getPhase() === 'gameover')) {
        engine.startNewGame();
        return;
      }

      const inp = inputRef.current;
      const wasJumpHeld = inp.jumpHeld;
      const wasSprayHeld = inp.sprayHeld;
      pressedCodesRef.current.add(code);
      syncInput();

      const isJump = code === 'ArrowUp' || code === 'KeyW' || code === 'Space';
      const isSpray =
        code === 'KeyE' ||
        code === 'KeyF' ||
        code === 'KeyJ' ||
        code === 'KeyX' ||
        code === 'ShiftLeft' ||
        code === 'ShiftRight';
      if (isJump && !wasJumpHeld && inp.jumpHeld) inp.jumpPressed = true;
      if (isSpray && !wasSprayHeld && inp.sprayHeld) inp.sprayPressed = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      pressedCodesRef.current.delete(e.code);
      syncInput();
    };

    const handleBlur = () => {
      pressedCodesRef.current.clear();
      touchHeldRef.current = { left: false, right: false, down: false, jump: false, spray: false };
      syncInput();
      inputRef.current.jumpPressed = false;
      inputRef.current.sprayPressed = false;
      inputRef.current.switchPressed = false;
    };

    const handlePageHide = () => engine.persistProgress();

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('pagehide', handlePageHide);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      engine.update(dt, inputRef.current);
      inputRef.current.jumpPressed = false;
      inputRef.current.sprayPressed = false;
      inputRef.current.switchPressed = false;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          engine.render(ctx);
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('pagehide', handlePageHide);
      engine.dispose();
    };
  }, []);

  // Buttons can vanish or be covered while a finger is still down: never keep them "held"
  const phase = hud?.phase;
  useEffect(() => {
    if (phase === 'playing' || phase === 'wave_clear') return;
    touchHeldRef.current = { left: false, right: false, down: false, jump: false, spray: false };
    syncInput();
  }, [phase, showTouch]);

  const savedStats = useMemo(() => loadProgress(), [hud?.phase]);

  const setTouchKey = (key: 'left' | 'right' | 'down' | 'jump' | 'spray', pressed: boolean) => {
    const inp = inputRef.current;
    const wasJumpHeld = inp.jumpHeld;
    const wasSprayHeld = inp.sprayHeld;
    touchHeldRef.current[key] = pressed;
    syncInput();
    if (key === 'jump' && pressed && !wasJumpHeld && inp.jumpHeld) inp.jumpPressed = true;
    if (key === 'spray' && pressed && !wasSprayHeld && inp.sprayHeld) inp.sprayPressed = true;
  };

  const progressPct = hud
    ? Math.min(100, Math.round((hud.waveHarvested / Math.max(1, hud.waveTarget)) * 100))
    : 0;
  const waterPct = hud ? Math.round((hud.water / hud.maxWater) * 100) : 100;

  const isAnimalRole = hud?.role === 'animal';
  const currentAnimalCfg = hud ? PLAYABLE_ANIMAL_CONFIGS[hud.playableAnimal] : PLAYABLE_ANIMAL_CONFIGS.rabbit;
  const nextAnimalKind: PlayableAnimalKind = hud
    ? PLAYABLE_ANIMAL_ORDER[
        (PLAYABLE_ANIMAL_ORDER.indexOf(hud.playableAnimal) + 1) % PLAYABLE_ANIMAL_ORDER.length
      ]
    : 'snail';
  const nextAnimalCfg = PLAYABLE_ANIMAL_CONFIGS[nextAnimalKind];
  const hudSprite: SpriteKey = isAnimalRole ? currentAnimalCfg.sprite : 'carrot';
  const energyLabel = isAnimalRole
    ? `${currentAnimalCfg.abilityName}: ${currentAnimalCfg.tip}`
    : 'Gießkanne (E / F / Shift)';
  const selectedMode: GameMode = hud?.mode ?? 'alternating';
  const selectedAnimal: PlayableAnimalKind = hud?.selectedStartAnimal ?? 'rabbit';
  const selectedAnimalCfg = PLAYABLE_ANIMAL_CONFIGS[selectedAnimal];
  const combinedVeggies = hud
    ? VEGGIE_LIST.reduce((acc, k) => {
        acc[k] = (hud.stats.harvestedByKind[k] ?? 0) + (hud.stats.munchedByPlayerByKind[k] ?? 0);
        return acc;
      }, {} as Record<VeggieKind, number>)
    : null;
  const totalVeggieCount = hud
    ? hud.stats.harvestedTotal + hud.stats.munchedByPlayerTotal
    : 0;

  return (
    <div
      className={`min-h-screen w-full flex flex-col items-center justify-center ${
        isEmbedded || short
          ? 'p-1.5 bg-[#1b2b1e]'
          : 'p-3 sm:p-5 bg-gradient-to-b from-[#162619] via-[#1f3422] to-[#132015]'
      }`}
    >
      <div className={`w-full max-w-[980px] flex flex-col ${short ? 'gap-1.5' : 'gap-2.5'}`}>
        {/* Top Retro HUD Bar */}
        <header
          className={`pixel-panel flex items-center justify-between gap-2 text-xs ${
            short ? 'px-2 py-0' : 'px-3 py-2 flex-wrap'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <SpritePreview sprite={hudSprite} scale={isAnimalRole ? 1.8 : 2} />
              <div>
                <h1
                  className={`font-pixel text-[11px] sm:text-xs text-[#ffe270] tracking-wide leading-tight ${
                    short && hud?.phase !== 'title' ? 'hidden' : ''
                  }`}
                >
                  GARTEN-HOPS!
                </h1>
                {hud && hud.phase !== 'title' && (
                  <div className="text-[10px] text-emerald-300 leading-tight mt-0.5 flex items-center gap-1.5">
                    <span>
                      TAG {hud.wave} &middot; {isAnimalRole ? 'MAMPF' : 'ERNTE'}{' '}
                      {hud.waveHarvested}/{hud.waveTarget}
                    </span>
                    {hud.mode === 'alternating' && (
                      <span
                        className={`px-1 py-0 text-[8px] font-pixel ${
                          isAnimalRole
                            ? 'bg-amber-400 text-[#261b18]'
                            : 'bg-emerald-500 text-[#112111]'
                        }`}
                      >
                        {isAnimalRole ? currentAnimalCfg.name.toUpperCase() : 'GÄRTNER'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {hud && hud.phase !== 'title' && !short && (
              <div className="hidden sm:flex flex-col gap-0.5 min-w-[100px]">
                <div className="w-full h-3 bg-[#121f14] border-2 border-[#0c140d] p-0.5">
                  <div
                    className={`h-full transition-all duration-150 ${
                      isAnimalRole ? 'bg-[#ffe270]' : 'bg-[#6cd952]'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Hearts, Watering Can / Ability Energy & Active Power-up Timers */}
          {hud && hud.phase !== 'title' && (
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="flex items-center gap-0.5"
                title={isAnimalRole ? 'Tier-Herzen' : 'Verbleibende Garten-Herzen'}
              >
                {Array.from({ length: hud.maxHearts }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`w-4 h-4 ${
                      idx < hud.hearts
                        ? 'text-[#ff5d6c] fill-[#ff5d6c]'
                        : 'text-[#3f5743] fill-[#1a2b1d]'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5" title={energyLabel}>
                {isAnimalRole ? (
                  currentAnimalCfg.abilityKind === 'shield' ||
                  currentAnimalCfg.abilityKind === 'burrow' ? (
                    <Shield
                      className="w-4 h-4"
                      style={{ color: hud.abilityActive ? '#fff5b8' : currentAnimalCfg.abilityColor }}
                    />
                  ) : (
                    <Zap
                      className="w-4 h-4"
                      style={{ color: hud.abilityActive ? '#fff5b8' : currentAnimalCfg.abilityColor }}
                    />
                  )
                ) : (
                  <Droplets className="w-4 h-4 text-[#6bd4ff]" />
                )}
                <div className="w-16 sm:w-20 h-3 bg-[#121f14] border-2 border-[#0c140d] p-0.5">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${waterPct}%`,
                      backgroundColor: isAnimalRole
                        ? hud.abilityActive
                          ? '#fff5b8'
                          : currentAnimalCfg.abilityColor
                        : hud.megaCanTimer > 0
                          ? '#9ef0ff'
                          : '#6bd4ff',
                    }}
                  />
                </div>
              </div>

              {isAnimalRole && hud.maxArmorHits > 0 && (
                <span
                  title="Sturkopf-Panzer (fängt 1 Treffer ab!)"
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-pixel text-[8px] border border-[#121f14] ${
                    hud.armorHits > 0
                      ? 'bg-[#ffbe76] text-[#261b18]'
                      : 'bg-[#2c3f2f] text-emerald-200/50'
                  }`}
                >
                  <Shield className="w-2.5 h-2.5" /> {hud.armorHits}/{hud.maxArmorHits}
                </span>
              )}

              {hud.canSwitchAnimal && hud.phase === 'playing' && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.switchAnimal()}
                  title={`Tier wechseln (Q / Tab) → ${nextAnimalCfg.title} ${nextAnimalCfg.name}`}
                  className="pixel-btn px-2 py-0.5 bg-[#36543b] hover:bg-[#426648] text-[#ffe270] font-pixel text-[8px] flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  Q: {nextAnimalCfg.title.toUpperCase()}
                </button>
              )}

              {hud.speedBoostTimer > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#ffae3b] text-[#261b18] font-pixel text-[8px]">
                  <Zap className="w-3 h-3 fill-current" /> {Math.ceil(hud.speedBoostTimer)}s
                </span>
              )}
              {hud.megaCanTimer > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#6bd4ff] text-[#112130] font-pixel text-[8px]">
                  <Sparkles className="w-3 h-3" /> {Math.ceil(hud.megaCanTimer)}s
                </span>
              )}
              {hud.scarecrowTimer > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#ffe270] text-[#261b18] font-pixel text-[8px]">
                  <Shield className="w-3 h-3" /> {Math.ceil(hud.scarecrowTimer)}s
                </span>
              )}
            </div>
          )}

          {/* Score + Audio/Pause Controls */}
          <div className="flex items-center gap-2 ml-auto">
            {hud && (
              <div className="flex items-center gap-2.5 bg-[#162418] border-2 border-[#0e1810] px-2.5 py-1">
                <div className="text-right">
                  <div className="text-[9px] text-emerald-300/80 leading-none">PUNKTE</div>
                  <div className="font-pixel text-[11px] text-white leading-tight mt-0.5">
                    {hud.score.toLocaleString('de-DE')}
                  </div>
                </div>
                {hud.combo > 1 && hud.phase === 'playing' && (
                  <span className="px-1.5 py-0.5 bg-amber-400 text-[#1b1412] font-pixel text-[8px]">
                    x{Math.min(4, 1 + Math.floor((hud.combo - 1) / 2))}
                  </span>
                )}
                <div className="text-right border-l border-emerald-900/80 pl-2">
                  <div className="text-[9px] text-amber-300/90 leading-none flex items-center gap-0.5 justify-end">
                    <Trophy className="w-2.5 h-2.5" /> REKORD
                  </div>
                  <div className="font-pixel text-[10px] text-[#ffe270] leading-tight mt-0.5">
                    {hud.highScore.toLocaleString('de-DE')}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMusic()}
                title={hud?.musicEnabled ? 'Musik aus' : 'Musik an'}
                className={`pixel-btn p-1.5 ${
                  hud?.musicEnabled ? 'bg-emerald-700 text-white' : 'bg-[#324a36] text-emerald-200/50'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                title={hud?.muted ? 'Ton an' : 'Stummschalten'}
                className={`pixel-btn p-1.5 ${
                  hud?.muted ? 'bg-rose-800 text-white' : 'bg-emerald-700 text-white'
                }`}
              >
                {hud?.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              {hud && (hud.phase === 'playing' || hud.phase === 'paused') && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  title="Pause (P)"
                  className="pixel-btn p-1.5 bg-amber-600 text-white"
                >
                  {hud.phase === 'paused' ? (
                    <Play className="w-3.5 h-3.5" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Pixel Canvas Stage */}
        <div
          className="relative w-full mx-auto aspect-video pixel-panel overflow-hidden bg-[#5ba7e8] select-none"
          style={short ? { maxWidth: 'calc((100dvh - 68px) * 16 / 9)' } : undefined}
        >
          <canvas
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            className="w-full h-full block pixelated"
          />

          {/* Live Boss HP Bar (Top-Center when Boss Willi is active!) */}
          {hud?.phase === 'playing' && hud.bossActive && (
            <div className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-none">
              <div className="bg-[#241614]/90 border-2 border-[#ff9f43] px-3 py-1 flex items-center gap-2 shadow-lg">
                <SpritePreview sprite="boar_walk_0" scale={1.2} />
                <div className="flex flex-col gap-0.5">
                  <span className="font-pixel text-[8px] text-[#ffbe76] tracking-wide">
                    {hud.bossActive.name.toUpperCase()}
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: hud.bossActive.maxHp }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-5 h-2 border border-[#120b0a] ${
                          i < hud.bossActive!.hp ? 'bg-[#ff7f3f]' : 'bg-[#422723]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TITLE OVERLAY                                                   */}
          {/* =============================================================== */}
          {hud?.phase === 'title' && (
            <div
              className={`${
                compact ? 'fixed z-50 bg-[#122014]/90' : 'absolute bg-[#122014]/65 backdrop-blur-[1px]'
              } inset-0 flex p-2 sm:p-4 text-center overflow-y-auto`}
            >
              <div className="m-auto pixel-panel max-w-[740px] w-full p-3 sm:p-4 flex flex-col items-center gap-2.5 bg-[#203323]/95">
                <div className="flex items-center gap-3">
                  <SpritePreview sprite="player_idle_0" scale={1.8} />
                  <div>
                    <h2 className="font-pixel text-base sm:text-xl text-[#ffe270] drop-shadow-[0_3px_0_#1b1412]">
                      GARTEN-HOPS!
                    </h2>
                    <p className="text-[11px] sm:text-xs text-emerald-200 mt-0.5">
                      Ernte dein Gemüse, schnapp dir Power-ups &amp; verscheuche 8 süße Garten-Diebe!
                    </p>
                  </div>
                  <SpritePreview sprite="golden_carrot" scale={1.8} />
                </div>

                {/* All 8 Adorable Pixel Animals (clickable in TIER-MODUS!) */}
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 w-full">
                  {ANIMAL_SHOWCASE.map(({ kind, sprite }) => {
                    const cfg = ANIMAL_CONFIGS[kind];
                    const pCfg = PLAYABLE_ANIMAL_CONFIGS[kind];
                    const isPicked = selectedMode === 'animal' && selectedAnimal === kind;
                    const clickable = selectedMode === 'animal';
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => {
                          if (clickable) engineRef.current?.setSelectedStartAnimal(kind);
                        }}
                        className={`border-2 p-1.5 flex flex-col items-center gap-0.5 transition-transform ${
                          clickable ? 'cursor-pointer hover:brightness-110' : 'cursor-default'
                        } ${
                          isPicked
                            ? 'bg-[#355a34] border-[#ffe270] scale-[1.03]'
                            : cfg.isBoss
                              ? 'bg-[#2e1c18] border-[#ff9f43]'
                              : 'bg-[#162519] border-[#0e1910]'
                        }`}
                        title={clickable ? `${pCfg.name}: ${pCfg.tip}` : cfg.description}
                      >
                        <div className="h-8 flex items-end justify-center">
                          <SpritePreview sprite={sprite} scale={cfg.isBoss ? 1.25 : 1.5} />
                        </div>
                        <div
                          className={`font-pixel text-[7px] truncate max-w-full ${
                            isPicked
                              ? 'text-white'
                              : cfg.isBoss
                                ? 'text-[#ffbe76]'
                                : 'text-[#ffe270]'
                          }`}
                        >
                          {cfg.isBoss ? 'BOSS' : cfg.title}
                        </div>
                        <div className="text-[9px] text-emerald-200/80 leading-tight truncate max-w-full">
                          {cfg.name}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedMode === 'animal' && (
                  <div className="w-full bg-[#1a2e1d] border-2 border-[#ffe270]/70 px-2.5 py-1 flex flex-wrap items-center justify-center gap-2 text-[10px]">
                    <SpritePreview sprite={selectedAnimalCfg.sprite} scale={1.3} />
                    <strong className="font-pixel text-[8px]" style={{ color: selectedAnimalCfg.abilityColor }}>
                      {selectedAnimalCfg.title.toUpperCase()} {selectedAnimalCfg.name.toUpperCase()}:
                    </strong>
                    <span className="text-emerald-100">{selectedAnimalCfg.tip}</span>
                    <span className="text-amber-300/90 text-[9px]">
                      (oben anklicken oder im Spiel <strong>Q</strong>!)
                    </span>
                  </div>
                )}

                {/* Power-Ups Row */}
                <div className="grid grid-cols-3 gap-1.5 w-full">
                  {POWERUP_SHOWCASE.map(({ kind, sprite }) => {
                    const cfg = POWERUP_CONFIGS[kind];
                    return (
                      <div
                        key={kind}
                        className="bg-[#162519] border-2 border-[#0e1910] px-2 py-1.5 flex items-center gap-2 text-left"
                      >
                        <SpritePreview sprite={sprite} scale={1.6} />
                        <div className="min-w-0">
                          <div className="font-pixel text-[7px]" style={{ color: cfg.color }}>
                            {cfg.label}
                          </div>
                          <div className="text-[9px] text-emerald-200/80 leading-tight mt-0.5 line-clamp-2">
                            {cfg.description}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mode Selection */}
                <div className="w-full bg-[#162519] border-2 border-[#0e1910] p-2 flex flex-col gap-1.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          mode: 'gardener' as GameMode,
                          title: 'GÄRTNER',
                          desc: 'Ernten & verscheuchen',
                          sprite: 'player_idle_0' as SpriteKey,
                        },
                        {
                          mode: 'alternating' as GameMode,
                          title: 'ABWECHSELND',
                          desc: 'Gärtner ↔ alle 8 Tiere',
                          sprite: 'carrot' as SpriteKey,
                        },
                        {
                          mode: 'animal' as GameMode,
                          title: 'TIER-MODUS',
                          desc: 'Alle 8 Tiere spielbar',
                          sprite: selectedAnimalCfg.sprite,
                        },
                      ]
                    ).map((opt) => {
                      const active = selectedMode === opt.mode;
                      return (
                        <button
                          key={opt.mode}
                          type="button"
                          onClick={() => engineRef.current?.setMode(opt.mode)}
                          className={`pixel-btn px-2 py-1.5 flex items-center justify-center gap-1.5 cursor-pointer text-left ${
                            active
                              ? 'bg-[#ffe270] text-[#1f1612]'
                              : 'bg-[#223826] text-emerald-100 hover:bg-[#2a452f]'
                          }`}
                        >
                          <SpritePreview sprite={opt.sprite} scale={1.3} />
                          <div className="min-w-0">
                            <div className="font-pixel text-[7px] sm:text-[8px] truncate">
                              {opt.title}
                            </div>
                            <div
                              className={`text-[9px] leading-tight truncate hidden sm:block ${
                                active ? 'text-[#3d2b20]' : 'text-emerald-200/75'
                              }`}
                            >
                              {opt.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Controls Hint */}
                <div className="w-full bg-[#162519] border-2 border-[#0e1910] px-2.5 py-1.5 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-0.5 text-[10px] text-emerald-100">
                  <span>
                    <strong className="text-[#ffe270]">A / D / Pfeile</strong> Laufen
                  </span>
                  <span>
                    <strong className="text-[#ffe270]">W / Leertaste</strong> Hüpfen
                  </span>
                  <span>
                    <strong className="text-[#6bd4ff]">E / F / Shift</strong>{' '}
                    {selectedMode === 'gardener'
                      ? 'Gießkanne'
                      : selectedMode === 'animal'
                        ? selectedAnimalCfg.abilityName
                        : 'Gießen / Spezialfähigkeit'}
                  </span>
                  {selectedMode === 'animal' && (
                    <span>
                      <strong className="text-[#ffe270]">Q / Tab</strong> Tier wechseln
                    </span>
                  )}
                  <span>
                    <strong className="text-emerald-300">S / ↓</strong> Runterfallen
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startNewGame()}
                    className="pixel-btn bg-[#52b846] hover:bg-[#5ec951] text-[#112111] font-pixel text-xs sm:text-sm px-6 py-2.5 flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />{' '}
                    {selectedMode === 'animal'
                      ? 'MAMPF STARTEN!'
                      : selectedMode === 'alternating'
                        ? 'LOS GEHT\'S!'
                        : 'ERNTE STARTEN!'}
                  </button>
                  {savedStats.totalHarvested > 0 && (
                    <div className="text-[10px] text-emerald-200/80 px-1">
                      Gesamt geerntet: <strong className="text-[#ffe270]">{savedStats.totalHarvested}</strong> &middot;
                      Bester Tag: <strong className="text-[#ffe270]">{savedStats.bestWave}</strong>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* WAVE CLEAR BANNER                                               */}
          {/* =============================================================== */}
          {hud?.phase === 'wave_clear' && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-4">
              <div className="pixel-panel px-6 py-4 text-center bg-[#1e3322]/95 border-[#ffe270] animate-bounce">
                <div className="font-pixel text-sm sm:text-base text-[#ffe270]">
                  {hud.waveBannerText}
                </div>
                <div className="text-xs sm:text-sm text-emerald-100 mt-1.5">
                  {hud.waveSubtitleText}
                </div>
                {hud.waveHeartBonus && (
                  <div className="text-[11px] text-pink-300 mt-1">+1 Garten-Herz aufgefüllt!</div>
                )}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PAUSE OVERLAY                                                   */}
          {/* =============================================================== */}
          {hud?.phase === 'paused' && (
            <div
              className={`${compact ? 'fixed z-50' : 'absolute'} inset-0 bg-[#101c12]/70 flex p-4 overflow-y-auto`}
            >
              <div className="m-auto pixel-panel p-5 max-w-xs w-full text-center flex flex-col gap-3">
                <h2 className="font-pixel text-sm text-[#ffe270]">GARTEN-PAUSE</h2>
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="pixel-btn bg-[#52b846] text-[#112111] font-pixel text-[11px] py-2.5 cursor-pointer"
                >
                  WEITERSPIELEN
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNewGame()}
                  className="pixel-btn bg-amber-500 text-[#1b1412] font-pixel text-[11px] py-2.5 cursor-pointer"
                >
                  NEU STARTEN
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="pixel-btn bg-[#344d38] text-emerald-100 font-pixel text-[10px] py-2 cursor-pointer"
                >
                  ZUM TITEL
                </button>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* GAME OVER / ERNTEBERICHT OVERLAY                                */}
          {/* =============================================================== */}
          {hud?.phase === 'gameover' && (
            <div
              className={`${compact ? 'fixed z-50' : 'absolute'} inset-0 bg-[#101b12]/80 flex p-2.5 overflow-y-auto`}
            >
              <div className="m-auto pixel-panel max-w-[640px] w-full p-3.5 sm:p-4 flex flex-col gap-2.5 bg-[#203323]/98">
                <div className="text-center">
                  <div className="font-pixel text-sm sm:text-base text-[#ff8da1]">
                    {hud.role === 'animal' ? 'NASS GEWORDEN!' : 'DIE TIERE SIND SATT!'}
                  </div>
                  <p className="text-xs text-emerald-200 mt-1">
                    Du hast bis <strong className="text-[#ffe270]">Tag {hud.wave}</strong> durchgehalten und{' '}
                    <strong className="text-[#ffe270]">{hud.score.toLocaleString('de-DE')} Punkte</strong> geholt!
                    {hud.stats.powerUpsCollected > 0 && (
                      <>
                        {' '}
                        &middot; <strong className="text-amber-300">{hud.stats.powerUpsCollected}</strong> Power-ups
                      </>
                    )}
                  </p>
                </div>

                {/* Harvested & Munched Veggies Breakdown */}
                <div className="bg-[#152418] border-2 border-[#0e1910] p-2">
                  <div className="font-pixel text-[8px] text-emerald-300 mb-1.5">
                    {hud.stats.munchedByPlayerTotal > 0 && hud.stats.harvestedTotal > 0
                      ? `GEERNTET (${hud.stats.harvestedTotal}) & GEMAMPFT (${hud.stats.munchedByPlayerTotal}) = ${totalVeggieCount} GEMÜSE`
                      : hud.stats.munchedByPlayerTotal > 0
                        ? `DEINE MAMPF-BEUTE (${hud.stats.munchedByPlayerTotal} GEMÜSE)`
                        : `DEIN ERNTEKORB (${hud.stats.harvestedTotal} GEMÜSE)`}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {VEGGIE_LIST.map((kind) => (
                      <div
                        key={kind}
                        className="bg-[#1e3121] border border-[#2f4b33] py-1 px-1 flex flex-col items-center gap-0.5"
                      >
                        <SpritePreview sprite={kind} scale={1.5} />
                        <span className="font-pixel text-[9px] text-white">
                          {combinedVeggies ? combinedVeggies[kind] : 0}
                        </span>
                        <span className="text-[9px] text-emerald-200/75 truncate max-w-full">
                          {VEGGIE_CONFIGS[kind].label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Scared Animals Breakdown */}
                <div className="bg-[#152418] border-2 border-[#0e1910] p-2">
                  <div className="font-pixel text-[8px] text-[#6bd4ff] mb-1.5">
                    SANFT VERSCHEUCHT ({hud.stats.scaredTotal} TIERE &middot; BESTE KOMBO x
                    {Math.max(1, Math.min(4, 1 + Math.floor((hud.stats.bestCombo - 1) / 2)))})
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
                    {ANIMAL_SHOWCASE.map(({ kind, sprite }) => (
                      <div
                        key={kind}
                        className="bg-[#1e3121] border border-[#2f4b33] py-1 px-0.5 flex flex-col items-center gap-0.5"
                      >
                        <SpritePreview sprite={sprite} scale={kind === 'boar' ? 1.0 : 1.2} />
                        <span className="font-pixel text-[8px] text-[#6bd4ff]">
                          {hud.stats.scaredByKind[kind]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-0.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startNewGame()}
                    className="pixel-btn bg-[#52b846] text-[#112111] font-pixel text-xs px-5 py-2.5 flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> NOCHMAL ERNTEN!
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.returnToTitle()}
                    className="pixel-btn bg-[#344d38] text-emerald-100 font-pixel text-[10px] px-4 py-2.5 cursor-pointer"
                  >
                    TITELBILD
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Optional On-Screen Touch Controls */}
        {showTouch && hud && hud.phase !== 'title' && hud.phase !== 'gameover' && (
          <div
            onContextMenu={(e) => e.preventDefault()}
            className={
              short
                ? 'fixed inset-x-1.5 bottom-2 z-40 flex items-end justify-between select-none touch-none pointer-events-none [&_button]:pointer-events-auto [&_button]:opacity-85'
                : 'pixel-panel p-2.5 flex items-center justify-between gap-3 select-none touch-none'
            }
          >
            <div className={`shrink-0 flex items-center gap-1.5 ${short ? 'w-[102px] flex-wrap-reverse' : ''}`}>
              <button
                type="button"
                onPointerDown={() => setTouchKey('left', true)}
                onPointerUp={() => setTouchKey('left', false)}
                onPointerLeave={() => setTouchKey('left', false)}
                className="pixel-btn bg-[#344d38] text-white w-12 h-12 flex items-center justify-center"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchKey('down', true)}
                onPointerUp={() => setTouchKey('down', false)}
                onPointerLeave={() => setTouchKey('down', false)}
                className={`${short ? 'order-last ' : ''}pixel-btn bg-[#344d38] text-white w-12 h-12 flex items-center justify-center`}
              >
                <ArrowDown className="w-6 h-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchKey('right', true)}
                onPointerUp={() => setTouchKey('right', false)}
                onPointerLeave={() => setTouchKey('right', false)}
                className="pixel-btn bg-[#344d38] text-white w-12 h-12 flex items-center justify-center"
              >
                <ArrowRight className="w-6 h-6" />
              </button>
            </div>
            <div className={`flex gap-2 ${short ? 'flex-col items-stretch' : 'min-w-0 flex-wrap items-center justify-end'}`}>
              {hud.canSwitchAnimal && !short && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.switchAnimal()}
                  className="pixel-btn bg-[#36543b] text-[#ffe270] px-3 h-12 hidden sm:flex items-center gap-1 font-pixel text-[9px]"
                >
                  <RefreshCw className="w-4 h-4" />
                  {nextAnimalCfg.title.toUpperCase()}
                </button>
              )}
              <button
                type="button"
                onPointerDown={() => setTouchKey('spray', true)}
                onPointerUp={() => setTouchKey('spray', false)}
                onPointerLeave={() => setTouchKey('spray', false)}
                className="pixel-btn bg-[#3498db] text-white px-4 h-12 flex items-center gap-1.5 font-pixel text-[10px]"
              >
                {isAnimalRole ? (
                  currentAnimalCfg.abilityKind === 'shield' ||
                  currentAnimalCfg.abilityKind === 'burrow' ? (
                    <>
                      <Shield className="w-5 h-5" /> {currentAnimalCfg.abilityShort}
                    </>
                  ) : (
                    <>
                      <Zap className="w-5 h-5" /> {currentAnimalCfg.abilityShort}
                    </>
                  )
                ) : (
                  <>
                    <Droplets className="w-5 h-5" /> GIESSEN
                  </>
                )}
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchKey('jump', true)}
                onPointerUp={() => setTouchKey('jump', false)}
                onPointerLeave={() => setTouchKey('jump', false)}
                className="pixel-btn bg-[#52b846] text-[#112111] px-4 h-12 flex items-center gap-1.5 font-pixel text-[10px]"
              >
                <ArrowUp className="w-5 h-5" /> HOPS
              </button>
            </div>
          </div>
        )}

        {/* Cozy Footer Tips (hidden in ?embed=1 mode) */}
        {!isEmbedded && !short && (
          <footer className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-emerald-200/75">
            <div>
              Tipp: Igel Pieksi lieber mit der Gießkanne spritzen! Vogelscheuchen verjagen auch
              fliegende Krähen.
            </div>
            <button
              type="button"
              onClick={() => setShowTouch((v) => !v)}
              className="underline hover:text-emerald-100 cursor-pointer"
            >
              {showTouch ? 'Touch-Buttons ausblenden' : 'Touch-Buttons einblenden'}
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}

export default App;
