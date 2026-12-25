import './style.css';

import { loadAllAssets } from './assets';
import { audio } from './audio';
import { damageEnemy, damagePlayer, updateEnemy, updatePlayer, updateWorldObjects } from './combat';
import { H, LANE_MAX_Z, LANE_MIN_Z, W } from './constants';
import { clearFrameInputs, initInputListeners, keysJust, pollGamepad, touchJust } from './input';
import { MISSIONS } from './missions';
import { render } from './renderer';
import {
  addFloat,
  addScore,
  alivePlayers,
  ceilingSpikeDrop,
  createEnemy,
  createPlayer,
  spawnParticle,
  state
} from './state';
import type { EncounterDef } from './types';

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d', { alpha: false })!;
ctx.imageSmoothingEnabled = false;

export function startNewGame(startMission = 0, showPrologue = true): void {
  state.credits = 3;
  state.creditsUsed = 0;
  state.maxCombo = 0;
  state.koCount = 0;
  state.players = [createPlayer()];
  audio.sfx('start');
  if (startMission === 0 && showPrologue) {
    state.missionIdx = 0;
    state.screen = 'prologue';
    state.prologueTimer = 260;
    audio.playBgm('title');
  } else {
    beginMission(startMission, false);
  }
}

export function beginMission(idx: number, allowCutscene = true): void {
  const m = MISSIONS[idx];
  state.missionIdx = idx;

  // Trigger dramatic intermission cutscene before iconic stages!
  if (allowCutscene && m.cutsceneBefore) {
    state.cutsceneId = m.cutsceneBefore;
    state.cutsceneTimer = 210;
    state.screen = 'cutscene';
    audio.playBgm(m.cutsceneBefore === 'sanctumGate' ? 'stage3' : 'title');
    return;
  }

  state.cutsceneId = null;
  state.encounterIdx = 0;
  state.cameraX = 0;
  state.cameraLockX = null;
  state.goArrowTimer = 0;
  state.exitDoorOpen = false;
  state.stageTimer = 99;
  state.stageTimerTick = 0;
  state.enemies = [];
  state.items = [];
  state.props = [];
  state.afterimages = [];
  state.projectiles = [];
  state.dynamites = [];
  state.thrownCrates = [];
  state.particles = [];
  state.smears = [];
  state.floatingTexts = [];
  state.hatchOpen = false;
  state.hatchWarn = false;
  state.hatchTimer = 150;
  state.hatchSlide = 0;
  state.flyingSpikeTimer = 95;
  state.bossBanner = { text: '', sub: '', timer: 0 };
  state.comboCount = 0;
  state.comboTimer = 0;
  state.lastTargetEnemyId = null;
  state.lastTargetTimer = 0;

  state.crates = (m.crates || []).map((c) => ({
    x: c.x,
    z: c.z,
    y: c.elev || 0,
    hp: 2,
    kind: c.kind || 'wood',
    drop: c.drop,
    hitFlash: 0
  }));

  const p1 = state.players[0];
  if (p1) {
    if (p1.lives <= 0) p1.lives = 1;
    p1.hp = p1.maxHp;
    p1.x = m.stageSpecial === 'truck' || m.stageSpecial === 'elevator' ? 148 : 68;
    p1.z = 162;
    p1.y = 0;
    p1.jumpStartY = 0;
    p1.vx = 0;
    p1.vy = 0;
    p1.facing = 1;
    p1.state = 'idle';
    p1.weapon = null;
    p1.carrying = null;
    p1.grabTarget = null;
    p1.ladderRef = null;
    p1.hitFlash = 0;
    p1.invulnTimer = 50;
  }

  state.screen = 'intro';
  state.introTimer = 130;
  audio.stopBgm();
  audio.sfx('go');
}

function triggerEncounter(enc: EncounterDef): void {
  const m = MISSIONS[state.missionIdx];
  state.cameraLockX = enc.lockX;
  state.goArrowTimer = 0;
  enc.enemies.forEach((def, idx) => {
    const e = createEnemy(def, enc.lockX);
    e.flankSide = idx % 2 === 0 ? 1 : -1;
    state.enemies.push(e);
  });
  if (enc.isBoss) {
    state.bossBanner = {
      text: `WARNING!! ${enc.bossName || 'BOSS'}`,
      sub: 'GET READY TO FIGHT!',
      timer: 75
    };
    audio.sfx('bossWarn');
    audio.playBgm(m.bossBgm || 'boss');
  }
}

function updateTitle(): void {
  if (keysJust.has('ArrowUp') || keysJust.has('KeyW') || touchJust.has('up')) {
    state.titleCursor = (state.titleCursor + 2) % 3;
    audio.sfx('select');
  }
  if (keysJust.has('ArrowDown') || keysJust.has('KeyS') || touchJust.has('down')) {
    state.titleCursor = (state.titleCursor + 1) % 3;
    audio.sfx('select');
  }
  if (keysJust.has('ArrowLeft') || keysJust.has('KeyA') || touchJust.has('left')) {
    if (state.titleCursor === 0) state.difficulty = (state.difficulty + 2) % 3;
    if (state.titleCursor === 1) {
      state.inputTiming = state.inputTiming === 'standard' ? 'hardcore' : 'standard';
      syncTimingUi();
    }
    audio.sfx('select');
  }
  if (keysJust.has('ArrowRight') || keysJust.has('KeyD') || touchJust.has('right')) {
    if (state.titleCursor === 0) state.difficulty = (state.difficulty + 1) % 3;
    if (state.titleCursor === 1) {
      state.inputTiming = state.inputTiming === 'standard' ? 'hardcore' : 'standard';
      syncTimingUi();
    }
    audio.sfx('select');
  }
  const gp = pollGamepad();
  if (
    keysJust.has('Enter') ||
    keysJust.has('Space') ||
    keysJust.has('KeyJ') ||
    keysJust.has('KeyK') ||
    touchJust.has('atkR') ||
    gp.start ||
    gp.jump
  ) {
    startNewGame(0);
  }
}

function updateGame(): void {
  state.frame++;
  if (state.screen === 'loading') return;
  if (state.screen === 'title') {
    updateTitle();
    return;
  }

  if (state.screen === 'prologue') {
    const prevElapsed = 260 - state.prologueTimer;
    state.prologueTimer--;
    if (prevElapsed === 22) audio.sfx('gunshot');
    const gp = pollGamepad();
    if (
      state.prologueTimer <= 0 ||
      keysJust.has('Enter') ||
      keysJust.has('Space') ||
      keysJust.has('KeyJ') ||
      keysJust.has('KeyK') ||
      touchJust.has('atkR') ||
      gp.start ||
      gp.jump
    ) {
      beginMission(0, false);
    }
    return;
  }

  if (state.screen === 'cutscene') {
    state.cutsceneTimer--;
    const gp = pollGamepad();
    if (
      state.cutsceneTimer <= 0 ||
      keysJust.has('Enter') ||
      keysJust.has('Space') ||
      keysJust.has('KeyJ') ||
      keysJust.has('KeyK') ||
      touchJust.has('atkR') ||
      gp.start ||
      gp.jump
    ) {
      beginMission(state.missionIdx, false);
    }
    return;
  }

  if (state.screen === 'intro') {
    state.introTimer--;
    if (state.introTimer <= 0 || keysJust.has('Enter') || keysJust.has('Space')) {
      state.screen = 'playing';
      audio.playBgm(MISSIONS[state.missionIdx].bgm);
    }
    return;
  }

  if (state.screen === 'paused') {
    if (keysJust.has('KeyP') || keysJust.has('Enter')) {
      state.screen = 'playing';
      audio.sfx('select');
    }
    return;
  }

  if (state.screen === 'stageClear') {
    state.clearTimer--;
    if (state.clearTimer <= 0 || keysJust.has('Enter')) {
      if (state.missionIdx + 1 < MISSIONS.length) beginMission(state.missionIdx + 1, true);
      else {
        state.screen = 'victory';
        state.victoryTimer = 0;
        audio.playBgm('ending');
      }
    }
    return;
  }

  if (state.screen === 'gameover') {
    if (keysJust.has('Enter') || keysJust.has('Space')) {
      if (state.credits > 0) {
        const mCur = MISSIONS[state.missionIdx];
        state.credits--;
        state.creditsUsed++;
        state.players.forEach((p) => {
          p.lives = 3;
          p.hp = p.maxHp;
          p.y = 0;
          p.vx = 0;
          p.vy = 0;
          p.carrying = null;
          p.grabTarget = null;
          p.ladderRef = null;
          if (mCur.stageSpecial === 'truck' || mCur.stageSpecial === 'elevator') {
            p.x = 213;
          } else {
            for (const pit of mCur.pits) {
              if (p.x >= pit.x1 - 16 && p.x <= pit.x2 + 16) {
                p.x = Math.max(36, pit.x1 - 28);
                if (state.cameraLockX === null && p.x < state.cameraX + 28) {
                  state.cameraX = Math.max(0, p.x - 72);
                }
              }
            }
          }
          p.state = 'idle';
          p.invulnTimer = 90;
        });
        state.screen = 'playing';
        audio.sfx('start');
        audio.playBgm(mCur.bgm);
      } else {
        state.screen = 'title';
        audio.playBgm('title');
      }
    }
    return;
  }

  if (state.screen === 'victory') {
    state.victoryTimer++;
    if (state.victoryTimer > 60 && (keysJust.has('Enter') || keysJust.has('Space'))) {
      state.screen = 'title';
      audio.playBgm('title');
    }
    return;
  }

  if (keysJust.has('KeyP')) {
    state.screen = 'paused';
    audio.sfx('select');
    return;
  }

  if (state.hitstop > 0) {
    state.hitstop--;
    return;
  }
  if (state.shakeTimer > 0) state.shakeTimer--;

  state.stageTimerTick++;
  if (state.stageTimerTick >= 90) {
    state.stageTimerTick = 0;
    if (state.stageTimer > 0) state.stageTimer--;
  }

  const m = MISSIONS[state.missionIdx];
  const enc = m.encounters[state.encounterIdx];

  // Mission 3 Helicopter Hatch Suction Cycle
  if (m.hasHatch && state.cameraLockX !== null && enc && enc.hatchActive) {
    state.hatchTimer--;
    if (!state.hatchOpen && !state.hatchWarn && state.hatchTimer <= 65) {
      state.hatchWarn = true;
      audio.sfx('alarm');
    }
    if (!state.hatchOpen && state.hatchTimer <= 0) {
      state.hatchOpen = true;
      state.hatchWarn = false;
      state.hatchTimer = 175;
      audio.sfx('alarm');
    } else if (state.hatchOpen && state.hatchTimer <= 0) {
      state.hatchOpen = false;
      state.hatchTimer = 210;
    }
    state.hatchSlide += ((state.hatchOpen ? 1 : 0) - state.hatchSlide) * 0.12;
    if (state.hatchOpen && state.frame % 4 === 0) {
      spawnParticle(
        state.cameraX + Math.random() * 140,
        12 + Math.random() * 80,
        LANE_MIN_Z + Math.random() * 50,
        'wind',
        '#e0f2fe',
        8.5,
        0,
        26
      );
    }
  } else {
    state.hatchOpen = false;
    state.hatchWarn = false;
    state.hatchSlide *= 0.88;
  }

  // Mission 4 Spiked Ceiling Crusher Pistons
  if (m.ceilingSpikes && m.ceilingSpikes.length > 0) {
    for (const cs of m.ceilingSpikes) {
      const t = (state.frame + cs.phase) % 180;
      const csd = ceilingSpikeDrop(cs);
      const onScreen = cs.x2 >= state.cameraX - 20 && cs.x1 <= state.cameraX + W + 20;
      if (onScreen && t === 145) {
        audio.sfx('ceilingSlam');
        state.shakeTimer = Math.max(state.shakeTimer, 6);
        state.shakeMag = Math.max(state.shakeMag, 2.2);
        spawnParticle((cs.x1 + cs.x2) / 2, 4, 162, 'ring', '#cbd5e1', 0, 0, 12);
      }
      if (csd.drop > 0.72) {
        for (const p of alivePlayers()) {
          if (p.x >= cs.x1 + 4 && p.x <= cs.x2 - 4 && p.state !== 'knockdown' && p.invulnTimer <= 0) {
            damagePlayer(p, 7, p.x < (cs.x1 + cs.x2) / 2 ? -2.6 : 2.6, true, (cs.x1 + cs.x2) / 2);
            addFloat(p.x, p.y + 46, p.z, 'CRUSHED!', '#ef4444');
          }
        }
        for (const e of state.enemies) {
          if (e.state !== 'dead' && e.state !== 'knockdown' && e.invulnTimer <= 0 && e.x >= cs.x1 + 4 && e.x <= cs.x2 - 4) {
            damageEnemy(e, null, 14, e.x < (cs.x1 + cs.x2) / 2 ? -2.4 : 2.4, 2.8, true, true);
            addFloat(e.x, e.y + 46, e.z, 'CRUSHED!', '#f97316');
          }
        }
      }
    }
  }

  // Mission 6 Flying Wall Spikes
  if (m.flyingSpikes) {
    state.flyingSpikeTimer--;
    if (state.flyingSpikeTimer <= 0) {
      state.flyingSpikeTimer = 115;
      const activeP = alivePlayers();
      const inZone = activeP.some((p) => p.x >= 480 && p.x <= 920);
      if (inZone) {
        const targetZ = activeP[0]
          ? Math.max(LANE_MIN_Z + 8, Math.min(LANE_MAX_Z - 8, activeP[0].z))
          : 162;
        const spawnX = Math.min(m.width - 20, state.cameraX + W + 12);
        audio.sfx('swing');
        state.projectiles.push({
          owner: null,
          fromPlayer: false,
          type: 'flySpike',
          x: spawnX,
          y: 20 + Math.floor(Math.random() * 14),
          z: targetZ,
          vx: -3.9,
          dmg: 6,
          life: 140
        });
        addFloat(state.cameraX + W - 36, 48, targetZ, 'SPIKE!', '#ef4444');
      }
    }
  }

  state.players.forEach(updatePlayer);
  state.enemies.forEach(updateEnemy);
  state.enemies = state.enemies.filter((e) => e.state !== 'dead');
  updateWorldObjects();

  if (alivePlayers().length === 0) {
    state.screen = 'gameover';
    audio.stopBgm();
    audio.sfx('gameOver');
    return;
  }

  // Camera Scroll, Encounter Triggers & Interactive Exit Doors
  const leadX = Math.max(...alivePlayers().map((p) => p.x));
  if (state.cameraLockX === null) {
    const targetCam = Math.max(0, Math.min(m.width - W, leadX - 180));
    if (targetCam > state.cameraX) state.cameraX += Math.min(3.0, targetCam - state.cameraX);
    if (enc && state.cameraX >= enc.lockX - 4) {
      state.cameraX = enc.lockX;
      triggerEncounter(enc);
    }
    if (state.exitDoorOpen && m.exitDoorX !== null) {
      const entered = alivePlayers().some((p) => p.x >= m.exitDoorX! - 24 || p.x >= m.width - 34);
      if (entered) {
        state.exitDoorOpen = false;
        state.screen = 'stageClear';
        state.clearTimer = 185;
        audio.stopBgm();
        audio.sfx('stageClear');
        state.players.forEach((p) => {
          if (p.state !== 'dead') addScore(p, 2000);
        });
        return;
      }
    }
  } else if (state.enemies.length === 0) {
    state.cameraLockX = null;
    state.encounterIdx++;
    if (state.encounterIdx >= m.encounters.length) {
      if (m.exitDoorX !== null) {
        state.exitDoorOpen = true;
        state.goArrowTimer = 240;
        audio.sfx('doorOpen');
        audio.playBgm(m.bgm);
        addFloat(m.exitDoorX, 58, 150, 'ENTER DOOR!', '#4ade80');
      } else {
        state.screen = 'stageClear';
        state.clearTimer = 185;
        audio.stopBgm();
        audio.sfx('stageClear');
        state.players.forEach((p) => {
          if (p.state !== 'dead') addScore(p, 2000);
        });
      }
    } else {
      state.goArrowTimer = 150;
      audio.sfx('go');
      audio.playBgm(m.bgm);
    }
  }

  if (state.goArrowTimer > 0) state.goArrowTimer--;
}

let lastT = 0;
let accum = 0;
const STEP = 1000 / 60;

function loop(ts: number): void {
  if (!lastT) lastT = ts;
  accum += Math.min(ts - lastT, 100);
  lastT = ts;
  while (accum >= STEP) {
    updateGame();
    clearFrameInputs();
    accum -= STEP;
  }
  render(ctx);
  requestAnimationFrame(loop);
}

initInputListeners();

canvas.addEventListener('pointerdown', (ev) => {
  audio.init();
  canvas.focus();
  if (state.screen === 'title') {
    const rect = canvas.getBoundingClientRect();
    const ny = ((ev.clientY - rect.top) / rect.height) * H;
    if (ny >= 167 && ny <= 182) {
      state.titleCursor = 0;
      state.difficulty = (state.difficulty + 1) % 3;
      audio.sfx('select');
      audio.playBgm('title');
    } else if (ny > 182 && ny <= 198) {
      state.titleCursor = 1;
      state.inputTiming = state.inputTiming === 'standard' ? 'hardcore' : 'standard';
      syncTimingUi();
      audio.sfx('select');
      audio.playBgm('title');
    } else {
      startNewGame(0);
    }
  } else if (
    state.screen === 'prologue' ||
    state.screen === 'cutscene' ||
    state.screen === 'gameover' ||
    state.screen === 'victory' ||
    state.screen === 'intro'
  ) {
    keysJust.add('Enter');
  }
});

const btnControlMode = document.getElementById('btnControlMode');
const labelAtk = document.getElementById('labelAtk');
btnControlMode?.addEventListener('click', () => {
  state.controlMode = state.controlMode === 'classic' ? 'modern' : 'classic';
  btnControlMode.textContent = state.controlMode === 'classic' ? '键位：FC原版' : '键位：现代拳腿';
  if (labelAtk) {
    labelAtk.textContent =
      state.controlMode === 'classic'
        ? '左打 / 右打（顺向出拳·反向踢腿）'
        : '拳连击 / 踢腿（J出拳·K踢腿）';
  }
});

const btnTimingMode = document.getElementById('btnTimingMode');
function syncTimingUi(): void {
  if (btnTimingMode) {
    btnTimingMode.textContent = state.inputTiming === 'standard' ? '手感：标准' : '手感：FC硬核';
  }
}
btnTimingMode?.addEventListener('click', () => {
  state.inputTiming = state.inputTiming === 'standard' ? 'hardcore' : 'standard';
  syncTimingUi();
});

const btnCrt = document.getElementById('btnCrt');
const crtOverlay = document.getElementById('crtOverlay');
let crtOn = true;
btnCrt?.addEventListener('click', () => {
  crtOn = !crtOn;
  crtOverlay?.classList.toggle('active', crtOn);
  btnCrt.textContent = `CRT扫描线：${crtOn ? '开' : '关'}`;
});

const btnAudio = document.getElementById('btnAudio');
btnAudio?.addEventListener('click', () => {
  audio.init();
  audio.setMuted(!audio.muted);
  btnAudio.textContent = `音效：${audio.muted ? '关' : '开'}`;
});

const btnFullscreen = document.getElementById('btnFullscreen');
const arcadeFrame = document.getElementById('arcadeFrame');
btnFullscreen?.addEventListener('click', () => {
  if (!arcadeFrame) return;
  if (!document.fullscreenElement) arcadeFrame.requestFullscreen?.();
  else document.exitFullscreen?.();
});

const virtualGamepad = document.getElementById('virtualGamepad');
document.getElementById('btnGamepadToggle')?.addEventListener('click', () => {
  virtualGamepad?.classList.toggle('hidden');
});
if (window.innerWidth < 768) virtualGamepad?.classList.remove('hidden');

document.getElementById('btnReset')?.addEventListener('click', () => {
  state.screen = 'title';
  audio.playBgm('title');
});

document.getElementById('btnPause')?.addEventListener('click', () => {
  if (state.screen === 'playing') state.screen = 'paused';
  else if (state.screen === 'paused') state.screen = 'playing';
});

document.querySelectorAll<HTMLButtonElement>('.stage-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.init();
    const idx = parseInt(btn.dataset.stage || '0', 10);
    if (state.players.length === 0) startNewGame(idx, false);
    else beginMission(idx, false);
  });
});

(window as unknown as { __DD2__: unknown }).__DD2__ = { state, startNewGame, beginMission };

loadAllAssets(() => {
  state.screen = 'title';
});
requestAnimationFrame(loop);
