import { audio } from './audio';
import { LANE_MAX_Z, LANE_MIN_Z, W } from './constants';
import { readInput } from './input';
import { MISSIONS } from './missions';
import {
  addFloat,
  addScore,
  alivePlayers,
  diffScale,
  gearState,
  getGroundInfo,
  spawnAfterimage,
  spawnHitSpark,
  spawnParticle,
  spawnSmear,
  state
} from './state';
import type { CrateKind, Enemy, ItemType, LiveDynamite, Player, WorldCrate } from './types';

function spawnCrateDrop(x: number, y: number, z: number, drop: ItemType): void {
  state.items.push({
    type: drop,
    uses: drop === 'meat' ? 1 : drop === 'dynamite' ? 1 : 6,
    x,
    y: y + 8,
    z,
    vx: (Math.random() - 0.5) * 1.4,
    vy: 3.0
  });
}

function shatterCrateFX(x: number, y: number, z: number, kind: CrateKind, drop?: ItemType): void {
  audio.sfx('crate');
  for (let i = 0; i < 12; i++) {
    const col =
      kind === 'barrel'
        ? i % 2
          ? '#ef4444'
          : '#94a3b8'
        : i % 2
          ? '#c2854a'
          : '#784820';
    spawnParticle(
      x,
      y + 12,
      z,
      'dot',
      col,
      (Math.random() - 0.5) * 4.4,
      1.6 + Math.random() * 2.6,
      22,
      3
    );
  }
  if (drop) spawnCrateDrop(x, y, z, drop);
}

export function hitCrate(c: WorldCrate, attacker: Player | null): void {
  c.hp--;
  c.hitFlash = 6;
  spawnHitSpark(c.x, c.y + 14, c.z, c.hp <= 0);
  audio.sfx('crate');
  if (c.hp <= 0) {
    shatterCrateFX(c.x, c.y, c.z, c.kind, c.drop);
    if (attacker) addScore(attacker, 100);
  }
}

export function damageEnemy(
  enemy: Enemy,
  attacker: Player | null,
  dmg: number,
  kbX: number,
  kbY: number,
  forceKD: boolean,
  isSpecial = false
): void {
  if (enemy.state === 'dead' || enemy.state === 'teleport') return;
  if (enemy.invulnTimer > 0 && !isSpecial) return;

  // Track last-engaged enemy for Solo Right-Side HUD!
  state.lastTargetEnemyId = enemy.id;
  state.lastTargetTimer = 240;

  // Classic FC Guard / Block AI on Warrior & Supreme Master for elite foes against light frontal jabs!
  const canBlock =
    !isSpecial &&
    !forceKD &&
    state.difficulty >= 1 &&
    (enemy.type === 'chin' ||
      enemy.type === 'ninja' ||
      enemy.type === 'illusion' ||
      enemy.type === 'shadow' ||
      enemy.isBoss) &&
    (enemy.state === 'idle' || enemy.state === 'walk') &&
    attacker &&
    Math.sign(attacker.x - enemy.x) === enemy.facing;

  if (canBlock && Math.random() < (state.difficulty === 2 ? 0.5 : 0.28)) {
    enemy.state = 'hurt';
    enemy.stateTimer = 8;
    enemy.vx = kbX * 0.25;
    enemy.aiCooldown = Math.min(enemy.aiCooldown, 12);
    audio.sfx('block');
    spawnParticle(enemy.x + enemy.facing * 12, enemy.y + 28, enemy.z, 'ring', '#38bdf8', 0, 0, 10);
    addFloat(enemy.x, enemy.y + 52, enemy.z, 'BLOCKED!', '#38bdf8');
    return;
  }

  enemy.hp -= dmg;
  enemy.hitFlash = 5;
  enemy.ladderRef = null;
  if (attacker) {
    enemy.facing = attacker.x < enemy.x ? -1 : 1;
    state.comboCount++;
    state.comboTimer = 105;
    if (state.comboCount > state.maxCombo) state.maxCombo = state.comboCount;
  }

  // Disarm & Steal: Heavy/Special knockdown or KO knocks held weapon out of enemy's hand!
  if (enemy.weapon && ((forceKD && isSpecial) || enemy.hp <= 0)) {
    const dropped = enemy.weapon;
    enemy.weapon = null;
    state.items.push({
      type: dropped.type,
      uses: Math.max(2, dropped.uses),
      x: enemy.x,
      y: enemy.y + 24,
      z: enemy.z,
      vx: Math.sign(kbX || enemy.facing) * 2.1,
      vy: 3.4
    });
    audio.sfx('disarm');
    addFloat(enemy.x, enemy.y + 62, enemy.z, 'DISARMED!', '#38bdf8');
  }

  spawnHitSpark(enemy.x, enemy.y + 28, enemy.z, isSpecial || forceKD);
  audio.sfx(isSpecial || forceKD ? 'heavy' : 'hit');
  state.hitstop = isSpecial ? 5 : forceKD ? 3 : 2;
  state.shakeTimer = isSpecial ? 9 : forceKD ? 5 : 2;
  state.shakeMag = isSpecial ? 3.2 : forceKD ? 1.8 : 0.9;

  // Shadow Boss Phase 2 Awakening at 50% HP!
  if (enemy.type === 'shadow' && !enemy.phase2 && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.phase2 = true;
    enemy.sheet = 'shadow2';
    enemy.speed *= 1.18;
    state.bossBanner = { text: 'SHADOW AWAKENS!!', sub: 'FINAL PHASE!', timer: 55 };
    audio.sfx('bossWarn');
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      spawnParticle(
        enemy.x,
        enemy.y + 26,
        enemy.z,
        'dot',
        '#f8d878',
        Math.cos(a) * 3.5,
        Math.sin(a) * 3.5,
        22,
        3
      );
    }
  }

  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.state = 'knockdown';
    enemy.stateTimer = 46;
    enemy.bounced = false;
    enemy.vx = kbX * 1.25;
    enemy.vy = Math.max(3.8, kbY);
    enemy.y = Math.max(enemy.y + 2, 2);
    state.koCount++;
    audio.sfx('ko');
    if (attacker) {
      addScore(attacker, enemy.score);
      addFloat(enemy.x, enemy.y + 42, enemy.z, `+${enemy.score}`, '#fef08a');
    }
    return;
  }

  enemy.stunHits++;
  if (forceKD) {
    enemy.state = 'knockdown';
    enemy.stateTimer = 42;
    enemy.bounced = false;
    enemy.stunHits = 0;
    enemy.vx = kbX;
    enemy.vy = Math.max(3.2, kbY);
    enemy.y = Math.max(enemy.y + 2, 2);
  } else if (enemy.stunHits >= enemy.stunNeed && !enemy.big) {
    enemy.state = 'stun';
    enemy.stateTimer = 82;
    enemy.stunHits = 0;
    enemy.vx = kbX * 0.25;
  } else if (enemy.stunHits >= enemy.stunNeed && enemy.big) {
    enemy.state = 'hurt';
    enemy.stateTimer = 24;
    enemy.stunHits = 0;
    enemy.vx = kbX * 0.4;
  } else {
    enemy.state = 'hurt';
    enemy.stateTimer = 15;
    enemy.vx = kbX * 0.3;
  }
}

export function damagePlayer(
  p: Player,
  dmg: number,
  kbX: number,
  kd = false,
  srcX: number | null = null
): void {
  if (p.state === 'dead' || p.invulnTimer > 0) return;

  p.hp -= dmg;
  p.hitFlash = 4;
  state.comboCount = 0;
  state.comboTimer = 0;
  if (p.grabTarget) {
    if (p.grabTarget.state === 'grabbed') p.grabTarget.state = 'idle';
    p.grabTarget = null;
  }
  if (p.carrying) {
    shatterCrateFX(p.x, p.y + 18, p.z, p.carrying.kind, p.carrying.drop);
    p.carrying = null;
  }
  p.ladderRef = null;

  spawnHitSpark(p.x, p.y + 26, p.z, kd);
  audio.sfx('playerHit');
  state.shakeTimer = kd ? 7 : 3;
  state.shakeMag = kd ? 2.5 : 1.2;
  if (srcX !== null) p.facing = srcX < p.x ? -1 : 1;

  if (p.hp <= 0) {
    p.hp = 0;
    p.state = 'knockdown';
    p.stateTimer = 55;
    p.bounced = false;
    p.vx = kbX * 1.1;
    p.vy = 3.6;
    p.y += 2;
    audio.sfx('ko');
  } else if (kd) {
    p.state = 'knockdown';
    p.stateTimer = 38;
    p.bounced = false;
    p.vx = kbX;
    p.vy = 3.1;
    p.y += 2;
    p.invulnTimer = 22;
  } else {
    p.state = 'hurt';
    p.stateTimer = 15;
    p.vx = kbX * 0.35;
    p.invulnTimer = 16;
  }
}

export function triggerDynamiteBlast(d: LiveDynamite): void {
  audio.sfx('explode');
  state.shakeTimer = 14;
  state.shakeMag = 4;
  for (let i = 0; i < 24; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 1 + Math.random() * 4.5;
    spawnParticle(
      d.x,
      d.y + 12,
      d.z,
      'dot',
      i % 3 === 0 ? '#fef08a' : i % 2 ? '#f83800' : '#fb923c',
      Math.cos(a) * spd,
      Math.sin(a) * spd + 1.5,
      22,
      4
    );
  }
  spawnParticle(d.x, d.y + 14, d.z, 'ring', '#fef08a', 0, 0, 16);
  addFloat(d.x, d.y + 38, d.z, 'BOOM!', '#f83800');

  for (const e of state.enemies) {
    if (e.state === 'dead') continue;
    if (d.fromEnemy && e === d.owner) continue;
    if (Math.hypot(e.x - d.x, (e.z - d.z) * 1.4) < 62) {
      const dir = e.x >= d.x ? 1 : -1;
      damageEnemy(e, d.fromEnemy ? null : (d.owner as Player | null), 26, dir * 4.2, 4.6, true, true);
    }
  }
  if (d.fromEnemy) {
    for (const p of alivePlayers()) {
      if (Math.hypot(p.x - d.x, (p.z - d.z) * 1.4) < 56 && Math.abs(p.y - d.y) < 34) {
        const dir = p.x >= d.x ? 1 : -1;
        damagePlayer(p, 8, dir * 3.6, true, d.x);
      }
    }
  }
  for (const c of state.crates) {
    if (c.hp > 0 && Math.abs(c.x - d.x) < 55) {
      hitCrate(c, d.fromEnemy ? null : (d.owner as Player | null));
    }
  }
}

export function startPlayerAttack(p: Player, type: string, fromHardcoreCrouch = false): void {
  p.state = 'attack';
  p.attackType = type;
  p.attackHitSet.clear();

  if (type === 'throwCrate' && p.carrying) {
    const carried = p.carrying;
    p.carrying = null;
    p.stateTimer = 16;
    audio.sfx('crateThrow');
    state.thrownCrates.push({
      owner: p,
      kind: carried.kind,
      drop: carried.drop,
      x: p.x + p.facing * 16,
      y: p.y + 28,
      z: p.z,
      vx: p.facing * (carried.kind === 'barrel' ? 4.4 : 4.8),
      vy: carried.kind === 'barrel' ? 2.2 : 2.8,
      rot: 0,
      hitSet: new Set(),
      bounces: 0
    });
    addFloat(p.x, p.y + 52, p.z, carried.kind === 'barrel' ? 'BARREL THROW!' : 'CRATE THROW!', '#fb923c');
    return;
  }

  if (type === 'punch1' || type === 'punch2') {
    p.stateTimer = 11;
    audio.sfx('swing');
    spawnSmear(p.x + p.facing * 20, p.y + 32, p.z, p.facing, 'punch');
  } else if (type === 'punch3') {
    p.stateTimer = 16;
    audio.sfx('swing');
    spawnSmear(p.x + p.facing * 24, p.y + 32, p.z, p.facing, 'heavy');
  } else if (type === 'kick') {
    p.stateTimer = 15;
    audio.sfx('swing');
    spawnSmear(p.x + p.facing * 24, p.y + 34, p.z, p.facing, 'kick');
  } else if (type === 'uppercut') {
    p.stateTimer = 24;
    p.vy = 4.6;
    p.vx = p.facing * 1.4;
    p.y += 2;
    p.invulnTimer = 20;
    audio.sfx('upper');
    spawnSmear(p.x + p.facing * 16, p.y + 42, p.z, p.facing, 'upper');
    if (fromHardcoreCrouch) {
      addScore(p, 250);
      addFloat(p.x, p.y + 52, p.z, 'PURE FC UPPER! +250', '#38bdf8');
    } else {
      addFloat(p.x, p.y + 52, p.z, 'HYPER UPPERCUT!', '#38bdf8');
    }
  } else if (type === 'knee') {
    p.stateTimer = 22;
    p.vy = 2.9;
    p.vx = p.facing * 4.5;
    p.y += 2;
    p.invulnTimer = 18;
    audio.sfx('knee');
    spawnSmear(p.x + p.facing * 18, p.y + 28, p.z, p.facing, 'knee');
    if (fromHardcoreCrouch) {
      addScore(p, 250);
      addFloat(p.x, p.y + 52, p.z, 'PURE FC KNEE! +250', '#facc15');
    } else {
      addFloat(p.x, p.y + 52, p.z, 'FLYING KNEE!', '#f8d878');
    }
  } else if (type === 'spin') {
    p.stateTimer = 28;
    p.vy = Math.max(p.vy, 1.8);
    p.vx = p.facing * 1.8;
    p.invulnTimer = 16;
    audio.sfx('spin');
    addFloat(p.x, p.y + 50, p.z, 'SPIN KICK!', '#fb923c');
  } else if (type === 'jumpkick') {
    p.stateTimer = 18;
    audio.sfx('swing');
  } else if (type === 'weapon') {
    p.stateTimer = 16;
    audio.sfx('swing');
    if (p.weapon && p.weapon.type === 'knife') {
      state.projectiles.push({
        owner: p,
        fromPlayer: true,
        type: 'knife',
        x: p.x + p.facing * 18,
        y: p.y + 30,
        z: p.z,
        vx: p.facing * 6.2,
        dmg: 16,
        life: 70
      });
      p.weapon.uses--;
      if (p.weapon.uses <= 0) p.weapon = null;
    } else if (p.weapon && p.weapon.type === 'dynamite') {
      state.dynamites.push({
        owner: p,
        x: p.x + p.facing * 14,
        y: p.y + 26,
        z: p.z,
        vx: p.facing * 3.4,
        vy: 3.4,
        fuse: 58
      });
      p.weapon = null;
    } else {
      spawnSmear(p.x + p.facing * 26, p.y + 30, p.z, p.facing, 'heavy');
    }
  }
}

export function tryPickupItem(p: Player): boolean {
  for (let i = 0; i < state.items.length; i++) {
    const it = state.items[i];
    if (Math.abs(it.y - p.y) < 16 && Math.abs(it.x - p.x) < 26 && Math.abs(it.z - p.z) < 16) {
      state.items.splice(i, 1);
      if (it.type === 'meat') {
        p.hp = Math.min(p.maxHp, p.hp + 14);
        audio.sfx('heal');
        addFloat(p.x, p.y + 46, p.z, 'HP +14!', '#4ade80');
      } else {
        p.weapon = { type: it.type, uses: it.uses };
        audio.sfx('pickup');
        addFloat(p.x, p.y + 46, p.z, it.type.toUpperCase(), '#4ade80');
      }
      return true;
    }
  }
  return false;
}

function tryLiftCrate(p: Player): boolean {
  if (p.carrying || p.weapon) return false;
  for (let i = 0; i < state.crates.length; i++) {
    const c = state.crates[i];
    if (c.hp <= 0) continue;
    if (Math.abs(c.y - p.y) < 14 && Math.abs(c.x - p.x) < 26 && Math.abs(c.z - p.z) < 15) {
      p.carrying = { kind: c.kind, drop: c.drop };
      state.crates.splice(i, 1);
      audio.sfx('pickup');
      addFloat(p.x, p.y + 52, p.z, c.kind === 'barrel' ? 'LIFT BARREL!' : 'LIFT CRATE!', '#fef08a');
      return true;
    }
  }
  return false;
}

export function respawnFromPit(p: Player): void {
  const m = MISSIONS[state.missionIdx];
  let safeX = Math.max(state.cameraX + 36, p.x - 44);
  if (m.stageSpecial === 'truck' || m.stageSpecial === 'elevator') {
    safeX = 213;
  } else {
    for (const pit of m.pits) {
      if (safeX >= pit.x1 - 16 && safeX <= pit.x2 + 16) safeX = Math.max(36, pit.x1 - 28);
    }
    // Pull camera back if it already scrolled past the left edge of a wide pit (M6 gears / M8 vanishing platforms)!
    if (state.cameraLockX === null && safeX < state.cameraX + 28) {
      state.cameraX = Math.max(0, safeX - 72);
    }
  }
  p.x = safeX;
  p.y = 32;
  p.vx = 0;
  p.vy = 0;
  p.carrying = null;
  p.grabTarget = null;

  damagePlayer(p, 10, 0, false);
  if (p.hp <= 0) {
    p.lives--;
    if (p.lives <= 0) {
      p.y = 0;
      p.state = 'dead';
      return;
    }
    p.hp = p.maxHp;
  }
  p.state = 'jump';
  p.invulnTimer = 80;
  addFloat(p.x, p.y + 42, p.z, 'WATCH YOUR STEP!', '#f87858');
}

export function updatePlayer(p: Player): void {
  if (p.state === 'dead') return;
  p.animTick++;
  if (p.invulnTimer > 0) p.invulnTimer--;
  if (p.hitFlash > 0) p.hitFlash--;
  if (p.comboResetTimer > 0) {
    p.comboResetTimer--;
    if (p.comboResetTimer === 0) p.comboStep = 0;
  }

  const inp = readInput();
  const m = MISSIONS[state.missionIdx];
  const gInfo = getGroundInfo(p.x, p.y);

  // Mission 3 Helicopter Hatch Suction Wind
  if (state.hatchOpen && m.hasHatch) {
    p.x += 1.45;
    if (p.x > state.cameraX + W - 32) {
      damagePlayer(p, 10, -3.5, true);
      p.x = state.cameraX + W - 62;
      addFloat(p.x, p.y + 48, p.z, 'SUCTION BLAST!', '#f83800');
    }
  }

  // Ladder Climbing State
  if (p.state === 'climb') {
    const lad = p.ladderRef;
    if (!lad) {
      p.state = 'idle';
      return;
    }
    p.x = lad.x;
    if (inp.up) p.y += 1.7;
    if (inp.down) p.y -= 1.7;
    if (inp.jump) {
      p.ladderRef = null;
      p.state = 'jump';
      p.jumpStartY = p.y;
      p.vy = 3.8;
      p.vx = inp.left ? -2 : inp.right ? 2 : 0;
      audio.sfx('jump');
      return;
    }
    if (p.y >= lad.elev) {
      p.y = lad.elev;
      p.ladderRef = null;
      p.state = 'idle';
    } else if (p.y <= 0) {
      p.y = 0;
      p.ladderRef = null;
      p.state = 'idle';
    }
    return;
  }

  // Conveyor & Spinning Gear interaction when grounded
  if (p.y <= gInfo.floorY + 1 && p.state !== 'jump' && p.state !== 'knockdown') {
    if (gInfo.conveyor) p.x += gInfo.conveyor;
    if (gInfo.gear && gearState(gInfo.gear) === 'spinning') {
      p.state = 'jump';
      p.jumpStartY = p.y;
      p.vy = 2.6;
      p.vx = p.x >= gInfo.gear.x ? 2.1 : -2.1;
      p.y += 2;
      addFloat(p.x, p.y + 44, p.z, 'SLIPPED!', '#fb923c');
    }
  }

  if (p.state === 'hurt') {
    p.x += p.vx;
    p.vx *= 0.84;
    p.stateTimer--;
    if (p.stateTimer <= 0) p.state = 'idle';
  } else if (p.state === 'knockdown') {
    p.x += p.vx;
    p.y += p.vy;
    p.vy -= 0.28;
    const g2 = getGroundInfo(p.x, p.y);
    if (p.y <= g2.floorY) {
      if (g2.pit) {
        if (p.y < -36) {
          respawnFromPit(p);
          return;
        }
      } else if (!p.bounced && p.vy < -2.4) {
        p.y = g2.floorY + 1;
        p.vy = 1.9;
        p.vx *= 0.6;
        p.bounced = true;
        audio.sfx('bounce');
        spawnParticle(p.x - 10, g2.floorY + 2, p.z, 'dot', '#d4d4d8', -1.2, 0.7, 12, 2);
        spawnParticle(p.x + 10, g2.floorY + 2, p.z, 'dot', '#d4d4d8', 1.2, 0.7, 12, 2);
      } else {
        p.y = g2.floorY;
        p.vy = 0;
        p.vx *= 0.72;
      }
    }
    p.stateTimer--;
    if (p.stateTimer <= 0 && p.y <= g2.floorY + 1 && !g2.pit) {
      const crouchFrames = state.inputTiming === 'hardcore' ? 9 : 18;
      if (p.hp <= 0) {
        p.lives--;
        if (p.lives > 0) {
          p.hp = p.maxHp;
          p.state = 'crouch';
          p.crouchTimer = crouchFrames;
          p.invulnTimer = 90;
        } else {
          p.state = 'dead';
        }
      } else {
        p.state = 'crouch';
        p.crouchTimer = crouchFrames;
        p.invulnTimer = 42;
      }
    }
  } else if (p.state === 'crouch') {
    if (p.y > gInfo.floorY + 2) {
      p.state = 'jump';
      p.jumpStartY = p.y;
      p.vy = 0;
    } else if (p.carrying) {
      p.crouchTimer--;
      if (inp.atkL || inp.atkR) startPlayerAttack(p, 'throwCrate');
      else if (p.crouchTimer <= 0) p.state = 'idle';
    } else {
      p.crouchTimer--;
      const pressedFwd = (p.facing === 1 && inp.atkR) || (p.facing === -1 && inp.atkL);
      const anyAtk = inp.atkL || inp.atkR;
      const isHC = state.inputTiming === 'hardcore';
      if (inp.upper || (inp.jump && anyAtk)) {
        startPlayerAttack(p, 'uppercut', isHC);
      } else if (inp.knee || pressedFwd || (state.controlMode === 'modern' && inp.atkR)) {
        startPlayerAttack(p, 'knee', isHC);
      } else if (anyAtk) {
        startPlayerAttack(p, 'uppercut', isHC);
      } else if (p.crouchTimer <= 0) {
        p.state = 'idle';
      }
    }
  } else if (p.state === 'grab') {
    const t = p.grabTarget;
    if (!t || t.state !== 'grabbed' || t.hp <= 0) {
      p.grabTarget = null;
      p.state = 'idle';
    } else {
      t.x = p.x + p.facing * 22;
      t.z = p.z;
      t.y = p.y;
      t.facing = -p.facing;
      p.stateTimer--;
      const pressedFwd = (p.facing === 1 && inp.atkR) || (p.facing === -1 && inp.atkL);
      const pressedBack = (p.facing === 1 && inp.atkL) || (p.facing === -1 && inp.atkR);
      if (pressedBack || (state.controlMode === 'modern' && inp.atkR) || (p.grabHits >= 2 && pressedFwd)) {
        t.x = p.x - p.facing * 14;
        t.state = 'knockdown';
        damageEnemy(t, p, 16, -p.facing * 4.4, 4.4, true, true);
        t.thrownBy = p;
        p.grabTarget = null;
        p.state = 'attack';
        p.attackType = 'throw';
        p.stateTimer = 16;
        addFloat(p.x, p.y + 48, p.z, 'SHOULDER THROW!', '#f8d878');
      } else if (pressedFwd) {
        p.grabHits++;
        p.stateTimer = 54;
        t.hitFlash = 4;
        state.comboCount++;
        state.comboTimer = 105;
        if (state.comboCount > state.maxCombo) state.maxCombo = state.comboCount;
        spawnHitSpark(t.x, t.y + 26, t.z, false);
        audio.sfx('hit');
        state.hitstop = 2;
        t.hp -= 7;
        if (t.hp <= 0) {
          damageEnemy(t, p, 1, p.facing * 3.0, 3.6, true, false);
          p.grabTarget = null;
          p.state = 'idle';
        }
      } else if (p.stateTimer <= 0 || inp.jump) {
        t.state = 'idle';
        p.grabTarget = null;
        p.state = 'idle';
      }
    }
  } else if (p.state === 'jump') {
    if (inp.left) p.vx = Math.max(p.vx - 0.18, -2.5);
    if (inp.right) p.vx = Math.min(p.vx + 0.18, 2.5);
    p.x += p.vx;
    p.y += p.vy;
    p.vy -= 0.28;

    if (inp.atkL || inp.atkR) {
      if (p.carrying) {
        startPlayerAttack(p, 'throwCrate');
      } else if (Math.abs(p.vy) < 2.2 && p.y > gInfo.floorY + 12) {
        startPlayerAttack(p, 'spin');
      } else {
        if (state.controlMode === 'classic') p.facing = inp.atkR ? 1 : -1;
        startPlayerAttack(p, 'jumpkick');
      }
    }

    const g2 = getGroundInfo(p.x, p.y);
    if (p.vy <= 0 && p.y <= g2.floorY) {
      if (g2.pit) {
        if (p.y < -36) {
          respawnFromPit(p);
          return;
        }
      } else {
        p.y = g2.floorY;
        p.vy = 0;
        p.vx = 0;
        p.jumpStartY = g2.floorY;
        spawnParticle(p.x - 8, p.y + 2, p.z, 'dot', '#d4d4d8', -0.8, 0.4, 10, 2);
        spawnParticle(p.x + 8, p.y + 2, p.z, 'dot', '#d4d4d8', 0.8, 0.4, 10, 2);
        p.state = 'crouch';
        p.crouchTimer = state.inputTiming === 'hardcore' ? 8 : 15;
      }
    }
  } else if (p.state === 'attack') {
    p.stateTimer--;
    if (
      p.attackType === 'uppercut' ||
      p.attackType === 'knee' ||
      p.attackType === 'spin' ||
      p.attackType === 'jumpkick'
    ) {
      p.x += p.vx;
      const g2 = getGroundInfo(p.x, p.y);
      if (p.y > g2.floorY || p.vy > 0) {
        p.y += p.vy;
        p.vy -= p.attackType === 'spin' ? 0.16 : 0.25;
        if (p.y <= g2.floorY && !g2.pit) {
          p.y = g2.floorY;
          p.vy = 0;
          p.vx = 0;
        } else if (g2.pit && p.y < -36) {
          respawnFromPit(p);
          return;
        }
      }
      if ((p.attackType === 'knee' || p.attackType === 'uppercut') && p.stateTimer % 3 === 0) {
        spawnAfterimage(p, true, p.attackType === 'knee' ? 'rgba(250,204,21,0.5)' : 'rgba(56,189,248,0.5)');
      }
    }

    checkPlayerAttackHits(p);

    if (p.stateTimer <= 0) {
      const g2 = getGroundInfo(p.x, p.y);
      if (p.y > g2.floorY + 1) {
        p.state = 'jump';
      } else {
        p.vx = 0;
        p.state = 'idle';
      }
    }
  } else {
    let dx = 0;
    let dz = 0;
    if (inp.left) dx -= 1;
    if (inp.right) dx += 1;
    if (inp.up) dz -= 1;
    if (inp.down) dz += 1;

    // Ladder Climb Trigger (not while carrying a heavy crate!)
    if (!p.carrying && (inp.up || inp.down)) {
      for (const lad of m.ladders) {
        if (Math.abs(p.x - lad.x) < 16 && p.z <= LANE_MIN_Z + 18) {
          if ((inp.up && p.y < lad.elev) || (inp.down && p.y > 0)) {
            p.state = 'climb';
            p.ladderRef = lad;
            p.x = lad.x;
            p.z = LANE_MIN_Z + 8;
            return;
          }
        }
      }
    }

    const spdX = p.carrying ? 1.85 : 2.25;
    const spdZ = p.carrying ? 1.15 : 1.35;
    if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
    p.x += dx * spdX;
    p.z += dz * spdZ;
    p.state = dx !== 0 || dz !== 0 ? 'walk' : 'idle';

    const g2 = getGroundInfo(p.x, p.y);
    if (p.y > g2.floorY + 2) {
      p.state = 'jump';
      p.jumpStartY = p.y;
      p.vy = 0;
      p.vx = dx * 1.4;
    }

    // Auto-pickup meat
    for (let i = state.items.length - 1; i >= 0; i--) {
      const it = state.items[i];
      if (it.type === 'meat' && Math.abs(it.x - p.x) < 20 && Math.abs(it.z - p.z) < 14 && Math.abs(it.y - p.y) < 14) {
        state.items.splice(i, 1);
        p.hp = Math.min(p.maxHp, p.hp + 14);
        audio.sfx('heal');
        addFloat(p.x, p.y + 46, p.z, 'HP +14!', '#4ade80');
      }
    }

    // Auto-grab stunned enemies (when not carrying)
    if (!p.carrying && (dx !== 0 || dz !== 0) && p.state === 'walk') {
      for (const e of state.enemies) {
        if (e.state === 'stun' && Math.abs(e.x - p.x) < 24 && Math.abs(e.z - p.z) < 14 && Math.abs(e.y - p.y) < 14) {
          p.state = 'grab';
          p.grabTarget = e;
          p.grabHits = 0;
          p.stateTimer = 78;
          e.state = 'grabbed';
          p.facing = e.x >= p.x ? 1 : -1;
          break;
        }
      }
    }

    if (p.state === 'idle' || p.state === 'walk') {
      if (p.carrying) {
        if (inp.atkL || inp.atkR) {
          if (state.controlMode === 'classic') p.facing = inp.atkR ? 1 : -1;
          startPlayerAttack(p, 'throwCrate');
        } else if (inp.jump) {
          p.state = 'jump';
          p.jumpStartY = p.y;
          p.vy = 4.6;
          p.vx = dx * 1.9;
          p.y += 2;
          audio.sfx('jump');
        }
      } else if (inp.upper) {
        startPlayerAttack(p, 'uppercut');
      } else if (inp.knee) {
        startPlayerAttack(p, 'knee');
      } else if (inp.jump) {
        p.state = 'jump';
        p.jumpStartY = p.y;
        p.vy = 5.4;
        p.vx = dx * 2.3;
        p.y += 2;
        audio.sfx('jump');
      } else if (inp.atkL || inp.atkR) {
        if (!p.weapon && tryPickupItem(p)) {
          // picked up item
        } else if (!p.weapon && tryLiftCrate(p)) {
          // lifted crate/barrel overhead!
        } else if (p.weapon) {
          if (state.controlMode === 'classic') p.facing = inp.atkR ? 1 : -1;
          startPlayerAttack(p, 'weapon');
        } else if (state.controlMode === 'classic') {
          const pressedDir = inp.atkR ? 1 : -1;
          if (pressedDir === p.facing) {
            p.comboStep = (p.comboStep % 3) + 1;
            p.comboResetTimer = 30;
            startPlayerAttack(p, p.comboStep === 3 ? 'punch3' : p.comboStep === 2 ? 'punch2' : 'punch1');
          } else {
            p.facing = pressedDir;
            startPlayerAttack(p, 'kick');
          }
        } else {
          if (inp.atkL) {
            p.comboStep = (p.comboStep % 3) + 1;
            p.comboResetTimer = 30;
            startPlayerAttack(p, p.comboStep === 3 ? 'punch3' : p.comboStep === 2 ? 'punch2' : 'punch1');
          } else {
            startPlayerAttack(p, 'kick');
          }
        }
      }
    }
  }

  p.z = Math.max(LANE_MIN_Z, Math.min(LANE_MAX_Z, p.z));
  const minX = state.cameraX + 18;
  const maxX = state.cameraLockX !== null ? state.cameraLockX + W - 18 : m.width - 18;
  p.x = Math.max(minX, Math.min(maxX, p.x));
}

export function checkPlayerAttackHits(p: Player): void {
  const t = p.attackType;
  if (t === 'throw' || t === 'throwCrate' || (t === 'weapon' && !p.weapon)) return;

  let reach = 34;
  let zTol = 16;
  let dmg = 7;
  let kb = 2.6;
  let ku = 3.0;
  let kd = false;
  let special = false;
  let bothSides = false;

  if (t === 'punch1' || t === 'punch2') { reach = 32; dmg = 7; kb = 1.6; }
  else if (t === 'punch3') { reach = 36; dmg = 12; kb = 3.4; ku = 3.6; kd = true; }
  else if (t === 'kick') { reach = 40; dmg = 9; kb = 2.8; ku = 2.8; }
  else if (t === 'jumpkick') { reach = 38; dmg = 11; kb = 3.2; ku = 3.2; kd = true; }
  else if (t === 'spin') { reach = 42; zTol = 20; dmg = 14; kb = 3.8; ku = 3.6; kd = true; special = true; bothSides = true; }
  else if (t === 'knee') { reach = 38; zTol = 18; dmg = 22; kb = 4.8; ku = 3.8; kd = true; special = true; }
  else if (t === 'uppercut') { reach = 34; zTol = 18; dmg = 19; kb = 2.4; ku = 5.4; kd = true; special = true; }
  else if (t === 'weapon' && p.weapon) {
    const wt = p.weapon.type;
    if (wt === 'chain') { reach = 56; dmg = 15; kb = 3.8; ku = 3.8; kd = true; special = true; }
    else if (wt === 'shovel') { reach = 48; dmg = 18; kb = 4.4; ku = 4.0; kd = true; special = true; }
    else if (wt === 'whip') { reach = 52; dmg = 13; kb = 3.6; ku = 3.6; kd = true; }
    else { reach = 44; dmg = 16; kb = 3.6; ku = 3.6; kd = true; }
  }

  const isHighDrop = (t === 'jumpkick' || t === 'spin') && p.jumpStartY >= 24 && p.y < p.jumpStartY - 8;
  if (isHighDrop) dmg = Math.round(dmg * 1.5);

  // Smash Crates
  for (let i = 0; i < state.crates.length; i++) {
    const c = state.crates[i];
    if (c.hp <= 0 || p.attackHitSet.has('crate_' + i)) continue;
    const dx = c.x - p.x;
    const inFront = bothSides ? Math.abs(dx) <= reach : dx * p.facing >= -8 && dx * p.facing <= reach;
    if (inFront && Math.abs(c.z - p.z) <= zTol + 4 && Math.abs(c.y - p.y) < 28) {
      p.attackHitSet.add('crate_' + i);
      hitCrate(c, p);
    }
  }

  // Hit Enemies (including Ground Stomp!)
  for (const e of state.enemies) {
    if (e.state === 'dead' || e.state === 'teleport') continue;
    if (p.attackHitSet.has(e.id)) continue;

    const dx = e.x - p.x;
    const inFront = bothSides ? Math.abs(dx) <= reach : dx * p.facing >= -8 && dx * p.facing <= reach;

    if (e.state === 'knockdown') {
      const eg = getGroundInfo(e.x, e.y);
      if (
        (t === 'kick' || t === 'punch1' || t === 'punch2') &&
        e.hp > 0 &&
        e.y <= eg.floorY + 2 &&
        Math.abs(dx) <= 26 &&
        Math.abs(e.z - p.z) <= 13 &&
        Math.abs(e.y - p.y) < 12
      ) {
        p.attackHitSet.add(e.id);
        e.hp = Math.max(0, e.hp - 6);
        e.hitFlash = 4;
        e.stateTimer = Math.max(e.stateTimer, 18);
        state.comboCount++;
        state.comboTimer = 105;
        if (state.comboCount > state.maxCombo) state.maxCombo = state.comboCount;
        audio.sfx('stomp');
        spawnHitSpark(e.x, e.y + 8, e.z, false);
        addFloat(e.x, e.y + 30, e.z, 'STOMP!', '#fb923c');
        state.hitstop = 3;
        if (e.hp <= 0) {
          state.koCount++;
          audio.sfx('ko');
          addScore(p, e.score);
        }
      }
      continue;
    }

    if (inFront && Math.abs(e.z - p.z) <= zTol && Math.abs(e.y - p.y) < 34) {
      p.attackHitSet.add(e.id);
      const dir = dx >= 0 ? 1 : -1;
      if (isHighDrop) addFloat(e.x, e.y + 54, e.z, 'HIGH DROP!', '#fef08a');
      damageEnemy(e, p, dmg, (bothSides ? dir : p.facing) * kb, ku, kd, special || isHighDrop);
      if (t === 'weapon' && p.weapon) {
        p.weapon.uses--;
        if (p.weapon.uses <= 0) p.weapon = null;
      }
    }
  }
}

function pitCallout(kind: string): string {
  if (kind === 'spikes') return 'SPIKED KO!';
  if (kind === 'highway') return 'ROAD KILL!';
  if (kind === 'shaft') return 'SHAFT DROP!';
  return 'RING OUT!';
}

export function updateEnemy(e: Enemy): void {
  if (e.state === 'dead') return;
  e.animTick++;
  if (e.invulnTimer > 0) e.invulnTimer--;
  if (e.hitFlash > 0) e.hitFlash--;

  const m = MISSIONS[state.missionIdx];

  // Mission 3 Helicopter Hatch Suction
  if (state.hatchOpen && m.hasHatch) {
    e.x += e.state === 'knockdown' ? 2.2 : 1.15;
    if (e.x > state.cameraX + W - 12) {
      e.hp = 0;
      e.state = 'dead';
      state.koCount++;
      audio.sfx('ko');
      addFloat(state.cameraX + W - 52, 52, e.z, 'SUCKED OUT!', '#fef08a');
      if (state.players[0]) addScore(state.players[0], e.score + 500);
      return;
    }
  }

  // Enemy Ladder Climbing State
  if (e.state === 'climb') {
    const lad = e.ladderRef;
    if (!lad) {
      e.state = 'idle';
      return;
    }
    e.x = lad.x;
    e.z = LANE_MIN_Z + 8;
    const dirY = Math.sign(e.ladderGoalY - e.y);
    e.y += dirY * 1.45;
    if ((dirY > 0 && e.y >= e.ladderGoalY) || (dirY < 0 && e.y <= e.ladderGoalY) || dirY === 0) {
      e.y = e.ladderGoalY;
      e.ladderRef = null;
      e.state = 'idle';
      e.aiCooldown = 12;
    }
    return;
  }

  // Thrown enemy bowling into other enemies
  if (e.state === 'knockdown' && e.thrownBy && e.y > 4) {
    for (const other of state.enemies) {
      if (other === e || other.state === 'dead' || other.state === 'knockdown') continue;
      if (Math.abs(other.x - e.x) < 24 && Math.abs(other.z - e.z) < 16 && Math.abs(other.y - e.y) < 24) {
        damageEnemy(other, e.thrownBy, 12, Math.sign(e.vx) * 3.0, 3.4, true, false);
      }
    }
  }

  if (e.state === 'grabbed') return;

  const gInfo = getGroundInfo(e.x, e.y);
  if (e.y <= gInfo.floorY + 1 && e.state !== 'knockdown' && e.state !== 'attack') {
    if (gInfo.conveyor) e.x += gInfo.conveyor;
  }

  if (e.state === 'hurt') {
    e.x += e.vx;
    e.vx *= 0.82;
    e.stateTimer--;
    if (e.stateTimer <= 0) e.state = 'idle';
  } else if (e.state === 'stun') {
    e.x += e.vx;
    e.vx *= 0.8;
    e.stateTimer--;
    if (e.stateTimer <= 0) e.state = 'idle';
  } else if (e.state === 'knockdown') {
    const prevY = e.y;
    e.x += e.vx;
    e.y += e.vy;
    e.vy -= 0.27;

    // Mission 4 Ceiling Spike Impale
    if (m.ceilingSpikes && m.ceilingSpikes.length > 0 && e.y > 42 && e.vy > 0) {
      for (const cs of m.ceilingSpikes) {
        if (e.x >= cs.x1 && e.x <= cs.x2) {
          e.y = 40;
          e.vy = -2.4;
          e.hp = Math.max(0, e.hp - 20);
          e.hitFlash = 6;
          audio.sfx('ceilingSlam');
          spawnHitSpark(e.x, e.y + 38, e.z, true);
          addFloat(e.x, e.y + 52, e.z, 'CEILING SPIKE!', '#ef4444');
          state.shakeTimer = 7;
          state.shakeMag = 2.8;
          if (e.hp <= 0 && state.players[0]) {
            state.koCount++;
            addScore(state.players[0], e.score + 300);
          }
          break;
        }
      }
    }

    const g2 = getGroundInfo(e.x, e.y);
    if (e.y <= g2.floorY) {
      if (g2.pit) {
        if (e.y < -36) {
          e.hp = 0;
          e.state = 'dead';
          state.koCount++;
          audio.sfx('ko');
          addFloat(Math.max(40, Math.min(m.width - 40, e.x)), 28, e.z, pitCallout(g2.pit.kind), '#f83800');
          if (state.players[0]) addScore(state.players[0], e.score + 400);
          return;
        }
      } else {
        if (prevY - g2.floorY > 8 && e.vy < -4.2) {
          e.hp = Math.max(0, e.hp - 12);
          addFloat(e.x, g2.floorY + 34, e.z, 'FALL DMG!', '#fb923c');
          state.shakeTimer = 5;
          state.shakeMag = 2;
        }
        if (!e.bounced && e.vy < -2.3) {
          e.y = g2.floorY + 1;
          e.vy = 2.0;
          e.vx *= 0.62;
          e.bounced = true;
          audio.sfx('bounce');
          spawnParticle(e.x - 10, g2.floorY + 2, e.z, 'dot', '#cbd5e1', -1.3, 0.7, 13, 2);
          spawnParticle(e.x + 10, g2.floorY + 2, e.z, 'dot', '#cbd5e1', 1.3, 0.7, 13, 2);
        } else {
          e.y = g2.floorY;
          e.vy = 0;
          e.vx *= 0.72;
          e.thrownBy = null;
        }
      }
    }
    e.stateTimer--;
    if (e.stateTimer <= 0 && e.y <= g2.floorY + 1 && !g2.pit) {
      if (e.hp <= 0) {
        e.state = 'dead';
        if (e.type === 'burnov') {
          audio.sfx('burnovPoof');
          state.props.push({ type: 'burnovMask', x: e.x, y: e.y, z: e.z });
          addFloat(e.x, e.y + 40, e.z, 'VANISHED!!', '#fef08a');
          for (let i = 0; i < 18; i++) {
            const a = (Math.PI * 2 * i) / 18;
            spawnParticle(
              e.x,
              e.y + 16,
              e.z,
              'dot',
              i % 2 ? '#ffffff' : '#ef4444',
              Math.cos(a) * 2.8,
              Math.sin(a) * 2.2 + 0.8,
              22,
              3
            );
          }
        } else {
          for (let i = 0; i < 10; i++) {
            spawnParticle(
              e.x + (Math.random() - 0.5) * 24,
              e.y + 10 + Math.random() * 18,
              e.z,
              'dot',
              '#fcfcfc',
              0,
              0.9,
              16,
              2
            );
          }
        }
        return;
      }
      e.state = 'idle';
      e.invulnTimer = 24;
      e.aiCooldown = 18;
    }
  } else if (e.state === 'teleport') {
    e.stateTimer--;
    if (e.stateTimer === 15) {
      const targets = alivePlayers();
      if (targets.length > 0) {
        const tp = targets[0];
        const side = tp.x > state.cameraX + W / 2 ? -1 : 1;
        e.x = Math.max(state.cameraX + 36, Math.min(state.cameraX + W - 36, tp.x + side * 95));
        e.z = Math.max(LANE_MIN_Z + 6, Math.min(LANE_MAX_Z - 6, tp.z));
        e.y = tp.y;
        e.facing = tp.x >= e.x ? 1 : -1;
      }
    }
    if (e.stateTimer <= 0) {
      e.state = 'windup';
      e.attackType = e.phase2 && Math.random() < 0.5 ? 'ghostDash' : 'orb';
      e.stateTimer = 16;
    }
  } else if (e.state === 'windup') {
    e.stateTimer--;
    if (e.stateTimer <= 0) {
      e.state = 'attack';
      e.attackHitSet.clear();
      if (e.attackType === 'jumpkick') {
        e.stateTimer = 26;
        e.vy = 3.8;
        e.vx = e.facing * 3.4;
        e.y += 2;
        audio.sfx('jump');
      } else if (e.attackType === 'bodySlam') {
        e.stateTimer = 36;
        e.vy = 5.4;
        e.vx = e.facing * 2.4;
        e.y += 2;
        audio.sfx('jump');
        addFloat(e.x, e.y + 62, e.z, 'BODY SLAM!', '#f87171');
      } else if (e.attackType === 'ghostDash') {
        e.stateTimer = 22;
        e.vx = e.facing * 5.2;
        audio.sfx('knee');
        addFloat(e.x, e.y + 54, e.z, 'SHADOW DASH!', e.phase2 ? '#facc15' : '#38bdf8');
      } else if (e.attackType === 'charge') {
        e.stateTimer = 28;
        e.vx = e.facing * 3.5;
        audio.sfx('swing');
      } else if (e.attackType === 'orb') {
        e.stateTimer = 20;
        audio.sfx('orb');
        const spd = e.phase2 ? 3.5 : 2.7;
        state.projectiles.push({
          owner: e,
          fromPlayer: false,
          type: 'orb',
          x: e.x + e.facing * 20,
          y: e.y + 30,
          z: e.z,
          vx: e.facing * spd,
          dmg: e.dmg,
          life: 130
        });
        if (e.phase2) {
          state.projectiles.push({
            owner: e,
            fromPlayer: false,
            type: 'orb',
            x: e.x + e.facing * 14,
            y: e.y + 18,
            z: Math.min(LANE_MAX_Z, e.z + 14),
            vx: e.facing * (spd * 0.85),
            dmg: e.dmg,
            life: 130
          });
        }
      } else if (e.attackType === 'throwKnife' && e.weapon) {
        e.stateTimer = 16;
        audio.sfx('swing');
        state.projectiles.push({
          owner: e,
          fromPlayer: false,
          type: 'knife',
          x: e.x + e.facing * 16,
          y: e.y + 30,
          z: e.z,
          vx: e.facing * 4.4,
          dmg: e.dmg + 1,
          life: 90
        });
        e.weapon.uses--;
        if (e.weapon.uses <= 0) e.weapon = null;
      } else if (e.attackType === 'throwDynamite' && e.weapon) {
        e.stateTimer = 18;
        audio.sfx('swing');
        state.dynamites.push({
          owner: e,
          fromEnemy: true,
          x: e.x + e.facing * 14,
          y: e.y + 26,
          z: e.z,
          vx: e.facing * 3.1,
          vy: 3.3,
          fuse: 62
        });
        addFloat(e.x, e.y + 50, e.z, 'DYNAMITE!', '#f97316');
        e.weapon.uses--;
        if (e.weapon.uses <= 0) e.weapon = null;
      } else {
        e.stateTimer = 16;
        audio.sfx('swing');
      }
    }
  } else if (e.state === 'attack') {
    e.stateTimer--;
    if (e.attackType === 'jumpkick' || e.attackType === 'bodySlam') {
      e.x += e.vx;
      e.y += e.vy;
      e.vy -= 0.25;
      const g2 = getGroundInfo(e.x, e.y);
      if (e.y <= g2.floorY && !g2.pit) {
        e.y = g2.floorY;
        e.vy = 0;
        e.vx = 0;
        if (e.attackType === 'bodySlam') {
          audio.sfx('heavy');
          state.shakeTimer = 10;
          state.shakeMag = 3.5;
          spawnParticle(e.x, e.y + 6, e.z, 'ring', '#f97316', 0, 0, 14);
          for (const p of alivePlayers()) {
            if (!e.attackHitSet.has(p.idx) && Math.abs(p.x - e.x) < 54 && Math.abs(p.z - e.z) < 22 && p.y <= e.y + 14) {
              e.attackHitSet.add(p.idx);
              damagePlayer(p, e.dmg + 2, (p.x >= e.x ? 1 : -1) * 3.8, true, e.x);
            }
          }
          e.stateTimer = 0;
        }
      }
    } else if (e.attackType === 'ghostDash') {
      e.x += e.vx;
      e.vx *= 0.93;
      if (e.stateTimer % 3 === 0) {
        spawnAfterimage(e, false, e.phase2 ? 'rgba(250,204,21,0.55)' : 'rgba(56,189,248,0.55)');
      }
    } else if (e.attackType === 'charge') {
      e.x += e.vx;
      e.vx *= 0.94;
    }

    if (
      e.attackType !== 'orb' &&
      e.attackType !== 'throwKnife' &&
      e.attackType !== 'throwDynamite' &&
      e.attackType !== 'bodySlam'
    ) {
      const reach = e.big
        ? 42
        : e.weapon && (e.weapon.type === 'whip' || e.weapon.type === 'chain')
          ? 48
          : e.weapon && e.weapon.type === 'shovel'
            ? 42
            : 32;
      const kd = e.attackType === 'jumpkick' || e.attackType === 'charge' || e.attackType === 'ghostDash' || e.big;
      for (const p of alivePlayers()) {
        if (e.attackHitSet.has(p.idx)) continue;
        const dx = p.x - e.x;
        if (dx * e.facing >= -6 && dx * e.facing <= reach && Math.abs(p.z - e.z) <= 14 && Math.abs(p.y - e.y) < 30) {
          e.attackHitSet.add(p.idx);
          damagePlayer(p, e.dmg, e.facing * (kd ? 3.2 : 1.8), kd, e.x);
        }
      }
    }

    const g2 = getGroundInfo(e.x, e.y);
    if (e.stateTimer <= 0 && (e.y <= g2.floorY + 1 || g2.pit)) {
      e.vx = 0;
      e.state = 'idle';
      e.aiCooldown = Math.round((30 + Math.random() * 24) / diffScale());
    }
  } else {
    // Gravity if enemy stepped off platform or over an open pit
    if (e.y > gInfo.floorY + 2) {
      e.y -= 3.2;
      if (gInfo.pit && e.y < -36) {
        e.hp = 0;
        e.state = 'dead';
        state.koCount++;
        audio.sfx('ko');
        addFloat(Math.max(40, Math.min(m.width - 40, e.x)), 28, e.z, pitCallout(gInfo.pit.kind), '#f83800');
        if (state.players[0]) addScore(state.players[0], e.score + 400);
        return;
      }
      if (!gInfo.pit && e.y <= gInfo.floorY) e.y = gInfo.floorY;
    }

    const targets = alivePlayers();
    if (targets.length === 0) {
      e.state = 'idle';
      return;
    }
    const target = targets[0];
    if (e.aiCooldown > 0) e.aiCooldown--;

    // Enemy Ladder-Chasing AI
    if (!e.big && m.ladders.length > 0 && Math.abs(target.y - e.y) > 18) {
      let bestLad = m.ladders[0];
      let ladD = Infinity;
      for (const lad of m.ladders) {
        const d = Math.abs(lad.x - e.x);
        if (d < ladD) {
          ladD = d;
          bestLad = lad;
        }
      }
      const dxL = bestLad.x - e.x;
      const dzL = LANE_MIN_Z + 8 - e.z;
      if (Math.abs(dxL) < 10 && Math.abs(dzL) < 10) {
        e.state = 'climb';
        e.ladderRef = bestLad;
        e.ladderGoalY = target.y > e.y ? bestLad.elev : 0;
        return;
      }
      e.facing = dxL >= 0 ? 1 : -1;
      if (Math.abs(dxL) > 4) e.x += Math.sign(dxL) * e.speed;
      if (Math.abs(dzL) > 4) e.z += Math.sign(dzL) * e.speed * 0.7;
      e.state = 'walk';
      e.z = Math.max(LANE_MIN_Z, Math.min(LANE_MAX_Z, e.z));
      return;
    }

    // Enemy Weapon-Scramble AI
    if (!e.weapon && !e.big && !e.isBoss && state.items.length > 0) {
      let pickIdx = -1;
      let pickDist = 96;
      for (let i = 0; i < state.items.length; i++) {
        const it = state.items[i];
        if (it.type === 'meat' || it.type === 'dynamite') continue;
        if (Math.abs(it.y - e.y) > 12) continue;
        const d = Math.hypot(it.x - e.x, it.z - e.z);
        if (d < pickDist) {
          pickDist = d;
          pickIdx = i;
        }
      }
      if (pickIdx >= 0) {
        const it = state.items[pickIdx];
        if (pickDist < 16 && it.type !== 'meat') {
          e.weapon = { type: it.type, uses: it.uses };
          state.items.splice(pickIdx, 1);
          audio.sfx('pickup');
          addFloat(e.x, e.y + 46, e.z, 'ARMED!', '#f87171');
        } else {
          e.facing = it.x >= e.x ? 1 : -1;
          e.x += Math.sign(it.x - e.x) * e.speed * 1.1;
          e.z += Math.sign(it.z - e.z) * e.speed * 0.7;
          e.state = 'walk';
          e.z = Math.max(LANE_MIN_Z, Math.min(LANE_MAX_Z, e.z));
          return;
        }
      }
    }

    const dx = target.x - e.x;
    const dz = target.z - e.z;
    e.facing = dx >= 0 ? 1 : -1;

    if (e.type === 'shadow' && e.aiCooldown <= 0 && Math.random() < (e.phase2 ? 0.055 : 0.03)) {
      e.state = 'teleport';
      e.stateTimer = 30;
      e.aiCooldown = e.phase2 ? 50 : 78;
      for (let i = 0; i < 8; i++) {
        spawnParticle(
          e.x,
          e.y + 26,
          e.z,
          'dot',
          e.phase2 ? '#f8d878' : '#38bdf8',
          (Math.random() - 0.5) * 3,
          (Math.random() - 0.5) * 3,
          18,
          3
        );
      }
      return;
    }

    if (
      e.weapon &&
      e.weapon.type === 'knife' &&
      e.aiCooldown <= 0 &&
      Math.abs(dz) < 14 &&
      Math.abs(dx) > 85 &&
      Math.abs(dx) < 220 &&
      Math.abs(e.y - target.y) < 16
    ) {
      e.state = 'windup';
      e.attackType = 'throwKnife';
      e.stateTimer = 18;
      return;
    }

    if (
      e.weapon &&
      e.weapon.type === 'dynamite' &&
      e.aiCooldown <= 0 &&
      Math.abs(dz) < 22 &&
      Math.abs(dx) > 75 &&
      Math.abs(dx) < 195 &&
      Math.abs(e.y - target.y) < 16
    ) {
      e.state = 'windup';
      e.attackType = 'throwDynamite';
      e.stateTimer = 22;
      return;
    }

    const desiredRange = e.big ? 36 : 30;
    const flank = e.flankSide || (e.x < target.x ? -1 : 1);
    const goalX = target.x + flank * desiredRange;
    const distX = goalX - e.x;
    const activeAttackers = state.enemies.filter((o) => o.state === 'windup' || o.state === 'attack').length;

    if (
      Math.abs(dx) <= desiredRange + 8 &&
      Math.abs(dz) <= 13 &&
      Math.abs(e.y - target.y) < 20 &&
      e.aiCooldown <= 0 &&
      activeAttackers < 2
    ) {
      e.state = 'windup';
      if (e.type === 'burnov' && Math.random() < 0.34) {
        e.attackType = 'bodySlam';
        e.stateTimer = 22;
      } else if (e.big && Math.random() < 0.42) {
        e.attackType = 'charge';
        e.stateTimer = 20;
      } else if (
        (e.type === 'ninja' || e.type === 'chin' || e.type === 'shadow' || e.type === 'illusion') &&
        Math.random() < 0.36
      ) {
        e.attackType = 'jumpkick';
        e.stateTimer = 14;
      } else {
        e.attackType = Math.random() < 0.42 ? 'kick' : 'punch';
        e.stateTimer = 15;
      }
    } else if (
      (e.type === 'ninja' || e.type === 'chin') &&
      e.aiCooldown <= 0 &&
      Math.abs(dz) < 12 &&
      Math.abs(dx) > 66 &&
      Math.abs(dx) < 130 &&
      Math.abs(e.y - target.y) < 16 &&
      activeAttackers < 2 &&
      Math.random() < 0.035
    ) {
      e.state = 'windup';
      e.attackType = 'jumpkick';
      e.stateTimer = 14;
    } else {
      let mx = 0;
      let mz = 0;
      if (Math.abs(distX) > 5) mx = Math.sign(distX) * e.speed;
      if (Math.abs(dz) > 4) mz = Math.sign(dz) * e.speed * 0.65;
      const nextG = getGroundInfo(e.x + mx * 6, e.y);
      const isOffscreen = state.cameraLockX !== null && (e.x < state.cameraLockX + 12 || e.x > state.cameraLockX + W - 12);
      if (nextG.pit && !isOffscreen) mx = 0;
      e.x += mx;
      e.z += mz;
      e.state = mx !== 0 || mz !== 0 ? 'walk' : 'idle';
    }
  }

  e.z = Math.max(LANE_MIN_Z, Math.min(LANE_MAX_Z, e.z));
  if (state.cameraLockX !== null) {
    e.x = Math.max(state.cameraLockX - 28, Math.min(state.cameraLockX + W + 28, e.x));
  }
}

export function updateWorldObjects(): void {
  if (state.bossBanner.timer > 0) state.bossBanner.timer--;
  if (state.lastTargetTimer > 0) {
    state.lastTargetTimer--;
    if (state.lastTargetTimer === 0) state.lastTargetEnemyId = null;
  }
  if (state.comboTimer > 0) {
    state.comboTimer--;
    if (state.comboTimer === 0) state.comboCount = 0;
  }

  for (const it of state.items) {
    const g = getGroundInfo(it.x, it.y);
    if (it.y > g.floorY || it.vy > 0) {
      it.x += it.vx;
      it.y += it.vy;
      it.vy -= 0.25;
      if (it.y <= g.floorY) {
        it.y = g.floorY;
        it.vy = 0;
        it.vx = 0;
      }
    }
  }

  // Thrown Crates & Rolling Oil Barrels!
  for (let i = state.thrownCrates.length - 1; i >= 0; i--) {
    const tc = state.thrownCrates[i];
    tc.x += tc.vx;
    tc.y += tc.vy;
    tc.vy -= 0.26;
    tc.rot += Math.sign(tc.vx) * 0.22;

    // Bowl over enemies in path!
    for (const e of state.enemies) {
      if (e.state === 'dead' || e.state === 'teleport' || tc.hitSet.has(e.id)) continue;
      if (Math.abs(e.x - tc.x) < 26 && Math.abs(e.z - tc.z) < 18 && Math.abs(e.y + 20 - tc.y) < 30) {
        tc.hitSet.add(e.id);
        damageEnemy(e, tc.owner, 24, Math.sign(tc.vx) * 4.4, 4.2, true, true);
        addFloat(
          e.x,
          e.y + 54,
          e.z,
          tc.kind === 'barrel' ? 'BARREL ROLL!' : 'CRATE SMASH!',
          '#facc15'
        );
      }
    }

    const g = getGroundInfo(tc.x, tc.y);
    const offscreen = tc.x < state.cameraX - 30 || tc.x > state.cameraX + W + 30;
    if (offscreen || (g.pit && tc.y < -30)) {
      state.thrownCrates.splice(i, 1);
      continue;
    }

    if (tc.y <= g.floorY && !g.pit) {
      tc.y = g.floorY;
      if (tc.kind === 'barrel' && tc.bounces < 2) {
        tc.bounces++;
        tc.vy = 2.1 / tc.bounces;
        tc.vx *= 0.85;
        audio.sfx('bounce');
      } else {
        shatterCrateFX(tc.x, tc.y, tc.z, tc.kind, tc.drop);
        addScore(tc.owner, 150);
        state.thrownCrates.splice(i, 1);
      }
    }
  }

  for (let i = state.dynamites.length - 1; i >= 0; i--) {
    const d = state.dynamites[i];
    const g = getGroundInfo(d.x, d.y);
    if (d.y > g.floorY || d.vy > 0) {
      d.x += d.vx;
      d.y += d.vy;
      d.vy -= 0.25;
      if (d.y <= g.floorY) {
        d.y = g.floorY;
        d.vy = 0;
        d.vx *= 0.4;
      }
    } else {
      d.vx *= 0.8;
      d.x += d.vx;
    }
    d.fuse--;
    if (d.fuse <= 0) {
      triggerDynamiteBlast(d);
      state.dynamites.splice(i, 1);
    }
  }

  for (let i = state.crates.length - 1; i >= 0; i--) {
    if (state.crates[i].hitFlash > 0) state.crates[i].hitFlash--;
    if (state.crates[i].hp <= 0) state.crates.splice(i, 1);
  }

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.x += pr.vx;
    pr.life--;
    let hit = false;
    if (pr.fromPlayer) {
      for (const e of state.enemies) {
        if (e.state === 'dead' || e.state === 'knockdown' || e.state === 'teleport') continue;
        if (Math.abs(e.x - pr.x) < 18 && Math.abs(e.z - pr.z) < 15 && Math.abs(e.y + 26 - pr.y) < 26) {
          damageEnemy(e, pr.owner as Player | null, pr.dmg, Math.sign(pr.vx) * 3.4, 3.2, true, false);
          hit = true;
          break;
        }
      }
    } else {
      for (const p of alivePlayers()) {
        if (Math.abs(p.x - pr.x) < 16 && Math.abs(p.z - pr.z) < 14 && Math.abs(p.y + 26 - pr.y) < 22) {
          damagePlayer(p, pr.dmg, Math.sign(pr.vx) * 2.6, pr.type === 'orb', pr.x);
          hit = true;
          break;
        }
      }
    }
    if (hit || pr.life <= 0 || pr.x < state.cameraX - 24 || pr.x > state.cameraX + W + 24) {
      state.projectiles.splice(i, 1);
    }
  }

  for (let i = state.afterimages.length - 1; i >= 0; i--) {
    state.afterimages[i].life--;
    if (state.afterimages[i].life <= 0) state.afterimages.splice(i, 1);
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    if (pt.type === 'dot' && pt.vy !== 0) pt.vy -= 0.08;
    pt.life--;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.smears.length - 1; i >= 0; i--) {
    state.smears[i].life--;
    if (state.smears[i].life <= 0) state.smears.splice(i, 1);
  }
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    state.floatingTexts[i].y += 0.5;
    state.floatingTexts[i].life--;
    if (state.floatingTexts[i].life <= 0) state.floatingTexts.splice(i, 1);
  }
}
