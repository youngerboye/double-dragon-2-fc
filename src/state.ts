import { ENEMY_SPECS } from './constants';
import { MISSIONS } from './missions';
import type {
  CeilingSpikeDef,
  Enemy,
  EnemySpawnDef,
  FighterBase,
  GameState,
  GearDef,
  GroundInfo,
  Particle,
  Player,
  SmearArc,
  VanishPlatformDef
} from './types';

let savedHi = 10000;
try {
  savedHi = Math.max(10000, parseInt(localStorage.getItem('dd2_hiscore') || '10000', 10) || 10000);
} catch {
  // ignore storage errors
}

export const state: GameState = {
  screen: 'loading',
  difficulty: 1,
  controlMode: 'classic',
  inputTiming: 'standard',
  titleCursor: 0,
  missionIdx: 0,
  encounterIdx: 0,
  cameraX: 0,
  cameraLockX: null,
  goArrowTimer: 0,
  exitDoorOpen: false,
  prologueTimer: 0,
  cutsceneId: null,
  cutsceneTimer: 0,
  victoryTimer: 0,
  flyingSpikeTimer: 95,
  credits: 3,
  creditsUsed: 0,
  hiScore: savedHi,
  maxCombo: 0,
  koCount: 0,
  stageTimer: 99,
  stageTimerTick: 0,
  frame: 0,
  hitstop: 0,
  shakeTimer: 0,
  shakeMag: 0,
  introTimer: 0,
  clearTimer: 0,
  hatchOpen: false,
  hatchWarn: false,
  hatchTimer: 150,
  hatchSlide: 0,
  bossBanner: { text: '', sub: '', timer: 0 },
  comboCount: 0,
  comboTimer: 0,
  lastTargetEnemyId: null,
  lastTargetTimer: 0,
  players: [],
  enemies: [],
  crates: [],
  thrownCrates: [],
  items: [],
  props: [],
  afterimages: [],
  projectiles: [],
  dynamites: [],
  particles: [],
  smears: [],
  floatingTexts: []
};

export function addScore(p: Player | null | undefined, pts: number): void {
  if (!p) return;
  p.score += pts;
  if (p.score > state.hiScore) {
    state.hiScore = p.score;
    try {
      localStorage.setItem('dd2_hiscore', String(state.hiScore));
    } catch {
      // ignore storage errors
    }
  }
}

export function diffScale(): number {
  return [0.76, 1.0, 1.32][state.difficulty] ?? 1.0;
}

export function gearState(g: GearDef): 'stopped' | 'warn' | 'spinning' {
  const t = (state.frame + g.phase) % 180;
  if (t < 95) return 'stopped';
  if (t < 125) return 'warn';
  return 'spinning';
}

export function vanishPlatState(vp: VanishPlatformDef): 'solid' | 'blink' | 'gone' {
  const t = (((state.frame - vp.slot * 42) % 220) + 220) % 220;
  if (t < 105) return 'solid';
  if (t < 140) return 'blink';
  return 'gone';
}

export function ceilingSpikeDrop(cs: CeilingSpikeDef): { drop: number; state: 'up' | 'warn' | 'slam' | 'down' | 'rise' } {
  const t = (state.frame + cs.phase) % 180;
  if (t < 105) return { drop: 0, state: 'up' };
  if (t < 135) return { drop: 0.1 + (t % 4 < 2 ? 0.04 : 0), state: 'warn' };
  if (t < 146) return { drop: 0.12 + ((t - 135) / 11) * 0.88, state: 'slam' };
  if (t < 156) return { drop: 1.0, state: 'down' };
  return { drop: Math.max(0, 1.0 - (t - 156) / 24), state: 'rise' };
}

export function getGroundInfo(x: number, yCurrent: number): GroundInfo {
  const m = MISSIONS[state.missionIdx];
  for (const pl of m.platforms) {
    if (x >= pl.x1 && x <= pl.x2 && yCurrent >= pl.elev - 10) {
      return { floorY: pl.elev, pit: null, gear: null, conveyor: 0 };
    }
  }
  for (const vp of m.vanishPlatforms || []) {
    const vst = vanishPlatState(vp);
    if (vst !== 'gone' && x >= vp.x1 && x <= vp.x2 && yCurrent >= vp.elev - 10) {
      return { floorY: vp.elev, pit: null, gear: null, conveyor: 0 };
    }
  }
  for (const g of m.gears) {
    if (Math.abs(x - g.x) <= g.r + 4 && yCurrent >= g.elev - 10) {
      return { floorY: g.elev, pit: null, gear: g, conveyor: 0 };
    }
  }
  for (const pit of m.pits) {
    if (x > pit.x1 + 6 && x < pit.x2 - 6) {
      return { floorY: -60, pit, gear: null, conveyor: 0 };
    }
  }
  let conv = 0;
  for (const c of m.conveyors) {
    if (x >= c.x1 && x <= c.x2) conv = c.speed;
  }
  return { floorY: 0, pit: null, gear: null, conveyor: conv };
}

export function createPlayer(): Player {
  return {
    idx: 0,
    sheet: 'billy',
    name: 'BILLY',
    x: 96,
    z: 162,
    y: 0,
    jumpStartY: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: 36,
    maxHp: 36,
    lives: 3,
    score: 0,
    state: 'idle',
    stateTimer: 0,
    attackType: null,
    attackHitSet: new Set(),
    comboStep: 0,
    comboResetTimer: 0,
    crouchTimer: 0,
    invulnTimer: 60,
    hitFlash: 0,
    bounced: false,
    grabTarget: null,
    grabHits: 0,
    weapon: null,
    carrying: null,
    ladderRef: null,
    animTick: 0
  };
}

export function createEnemy(def: EnemySpawnDef, baseCamX: number): Enemy {
  const spec = ENEMY_SPECS[def.type];
  const dScale = diffScale();
  return {
    id: Math.random().toString(36).slice(2),
    type: def.type,
    sheet: spec.sheet,
    layout: spec.layout,
    name: spec.name,
    isBoss: !!def.isBoss,
    big: spec.big,
    x: baseCamX + def.xOff,
    z: def.z,
    y: def.elev || 0,
    vx: 0,
    vy: 0,
    facing: def.xOff > 200 ? -1 : 1,
    hp: Math.round(spec.hp * dScale),
    maxHp: Math.round(spec.hp * dScale),
    speed: spec.speed * (0.9 + 0.1 * dScale),
    dmg: Math.max(2, Math.round(spec.dmg * dScale)),
    score: spec.score,
    stunNeed: spec.stunNeed,
    stunHits: 0,
    state: 'idle',
    stateTimer: 0,
    aiCooldown: 24 + Math.floor(Math.random() * 32),
    attackType: 'punch',
    attackHitSet: new Set(),
    weapon: def.weapon ? { type: def.weapon, uses: 4 } : null,
    invulnTimer: 0,
    hitFlash: 0,
    bounced: false,
    ladderRef: null,
    ladderGoalY: 0,
    animTick: 0,
    phase2: false,
    thrownBy: null
  };
}

export function resolveSpriteFrame(
  ent: FighterBase,
  isPlayer: boolean
): { idx: number; rot: number; spinFlip?: boolean } {
  const layout = isPlayer ? 'hero12' : ent.layout;
  if (layout === 'hero12') {
    if (ent.state === 'knockdown') return { idx: 11, rot: ent.y > 4 ? -0.9 : -1.45 };
    if (ent.state === 'hurt') return { idx: 11, rot: 0 };
    if (ent.state === 'stun' || ent.state === 'grabbed') return { idx: 3, rot: 0 };
    if (ent.state === 'crouch' || ent.state === 'windup') return { idx: 3, rot: 0 };
    if (ent.state === 'climb') return { idx: Math.floor(ent.y / 6) % 2 === 0 ? 1 : 2, rot: 0 };
    if (ent.state === 'grab') return { idx: 4, rot: 0 };
    if (ent.state === 'jump') return { idx: 10, rot: 0 };
    if (ent.state === 'attack') {
      if (ent.attackType === 'punch1') return { idx: 4, rot: 0 };
      if (
        ent.attackType === 'punch2' ||
        ent.attackType === 'punch3' ||
        ent.attackType === 'punch' ||
        ent.attackType === 'weapon' ||
        ent.attackType === 'throwCrate'
      ) {
        return { idx: 5, rot: 0 };
      }
      if (ent.attackType === 'kick') return { idx: 6, rot: 0 };
      if (ent.attackType === 'uppercut') return { idx: 7, rot: 0 };
      if (ent.attackType === 'knee') return { idx: 8, rot: 0 };
      if (ent.attackType === 'jumpkick') return { idx: 9, rot: 0 };
      if (ent.attackType === 'spin') return { idx: 9, rot: 0, spinFlip: Math.floor(state.frame / 3) % 2 === 1 };
      if (ent.attackType === 'throw') return { idx: 5, rot: 0 };
      return { idx: 4, rot: 0 };
    }
    if (ent.state === 'walk') {
      const seq = [1, 0, 2, 0];
      return { idx: seq[Math.floor(ent.animTick / 6) % 4], rot: 0 };
    }
    return { idx: 0, rot: 0 };
  }

  if (ent.state === 'knockdown') return { idx: ent.y > 6 ? 6 : 7, rot: ent.y > 6 ? -0.45 : 0 };
  if (ent.state === 'hurt') return { idx: 6, rot: 0 };
  if (ent.state === 'stun' || ent.state === 'grabbed') return { idx: 5, rot: 0 };
  if (ent.state === 'windup') return { idx: 5, rot: 0 };
  if (ent.state === 'attack') {
    if (ent.attackType === 'kick' || ent.attackType === 'charge' || ent.attackType === 'jumpkick') {
      return { idx: 4, rot: 0 };
    }
    return { idx: 3, rot: 0 };
  }
  if (ent.state === 'walk') {
    const seq = [1, 0, 2, 0];
    return { idx: seq[Math.floor(ent.animTick / 7) % 4], rot: 0 };
  }
  return { idx: 0, rot: 0 };
}

export function spawnParticle(
  x: number,
  y: number,
  z: number,
  type: Particle['type'],
  color = '#fcfcfc',
  vx = 0,
  vy = 0,
  life = 16,
  size = 2
): void {
  state.particles.push({ x, y, z, type, color, vx, vy, life, maxLife: life, size });
}

export function spawnAfterimage(ent: FighterBase, isPlayer: boolean, tint = 'rgba(56,189,248,0.45)'): void {
  const pose = resolveSpriteFrame(ent, isPlayer);
  state.afterimages.push({
    sheet: ent.sheet,
    idx: pose.idx,
    facing: ent.facing,
    x: ent.x,
    y: ent.y,
    z: ent.z,
    tint,
    life: 12,
    maxLife: 12
  });
}

export function spawnHitSpark(x: number, y: number, z: number, heavy = false): void {
  spawnParticle(x, y, z, heavy ? 'bigstar' : 'star', heavy ? '#fef08a' : '#ffffff', 0, 0, heavy ? 12 : 8);
  if (heavy) {
    spawnParticle(x, y, z, 'ring', '#fb923c', 0, 0, 12);
  }
  const cnt = heavy ? 9 : 5;
  for (let i = 0; i < cnt; i++) {
    const a = (Math.PI * 2 * i) / cnt + Math.random() * 0.4;
    const spd = heavy ? 2.8 : 1.7;
    spawnParticle(
      x,
      y,
      z,
      'dot',
      i % 2 ? '#f83800' : '#f8d878',
      Math.cos(a) * spd,
      Math.sin(a) * spd,
      14,
      heavy ? 3 : 2
    );
  }
}

export function spawnSmear(
  x: number,
  y: number,
  z: number,
  facing: number,
  kind: SmearArc['kind']
): void {
  state.smears.push({ x, y, z, facing, kind, life: 7, maxLife: 7 });
}

export function addFloat(x: number, y: number, z: number, text: string, color = '#f8d878'): void {
  state.floatingTexts.push({ x, y, z, text, color, life: 42 });
}

export function alivePlayers(): Player[] {
  return state.players.filter((p) => p.state !== 'dead');
}
