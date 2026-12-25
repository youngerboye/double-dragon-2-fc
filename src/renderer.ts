import { IMAGES } from './assets';
import { H, HUD_H, LANE_MAX_Z, LANE_MIN_Z, PLAY_H, W } from './constants';
import { drawPxText } from './font';
import { MISSIONS } from './missions';
import {
  alivePlayers,
  ceilingSpikeDrop,
  gearState,
  getGroundInfo,
  resolveSpriteFrame,
  state,
  vanishPlatState
} from './state';
import type { FighterBase, MissionConfig, WeaponType, WorldCrate, WorldItem } from './types';

function drawBackdropAndTerrain(ctx: CanvasRenderingContext2D, m: MissionConfig, camX: number): void {
  const bgObj = IMAGES.bgs[m.bg];
  const cx = Math.floor(camX);

  if (bgObj && bgObj.img) {
    const bw = bgObj.w; // 426
    const startTile = Math.floor(cx / bw);
    for (let t = startTile; t <= startTile + 2; t++) {
      const dx = t * bw - cx;
      ctx.save();
      if (Math.abs(t) % 2 === 1) {
        ctx.translate(dx + bw, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(bgObj.img, 0, 0, bw, PLAY_H);
      } else {
        ctx.drawImage(bgObj.img, dx, 0, bw, PLAY_H);
      }
      ctx.restore();

      // Mask tile join cleanly with a crisp theme-matched pixel architectural column grounded on sidewalk!
      if (t > 0 && dx > -16 && dx < W + 16) {
        const baseY = LANE_MIN_Z + 12;
        if (m.bg === 'turf') {
          ctx.fillStyle = '#291007'; ctx.fillRect(dx - 6, 0, 12, baseY);
          ctx.fillStyle = '#7c2d12'; ctx.fillRect(dx - 4, 0, 8, baseY);
          ctx.fillStyle = '#c2410c'; ctx.fillRect(dx - 3, 0, 2, baseY);
          for (let ry = 8; ry < baseY - 6; ry += 14) {
            ctx.fillStyle = '#291007'; ctx.fillRect(dx - 2, ry, 4, 3);
          }
          ctx.fillStyle = '#334155'; ctx.fillRect(dx - 8, baseY - 4, 16, 5);
        } else if (m.bg === 'heliport') {
          ctx.fillStyle = '#1e293b'; ctx.fillRect(dx - 4, 24, 8, baseY - 24);
          ctx.fillStyle = '#64748b'; ctx.fillRect(dx - 2, 24, 3, baseY - 24);
          ctx.fillStyle = state.frame % 30 < 15 ? '#ef4444' : '#7f1d1d';
          ctx.fillRect(dx - 3, 18, 6, 6);
          ctx.fillStyle = '#334155'; ctx.fillRect(dx - 7, baseY - 4, 14, 5);
        } else if (m.bg === 'traproom') {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(dx - 7, 0, 14, baseY);
          ctx.fillStyle = '#334155'; ctx.fillRect(dx - 5, 0, 10, baseY);
          ctx.fillStyle = '#64748b'; ctx.fillRect(dx - 4, 0, 2, baseY);
        } else if (m.bg === 'sanctum') {
          ctx.fillStyle = '#1e1b4b'; ctx.fillRect(dx - 7, 0, 14, baseY);
          ctx.fillStyle = '#475569'; ctx.fillRect(dx - 5, 0, 10, baseY);
          ctx.fillStyle = '#94a3b8'; ctx.fillRect(dx - 4, 0, 2, baseY);
          ctx.fillStyle = '#334155'; ctx.fillRect(dx - 9, baseY - 5, 18, 6);
        }
      }
    }
  } else {
    ctx.fillStyle = '#181828';
    ctx.fillRect(0, 0, W, PLAY_H);
  }

  // Live Mission-specific ambient overlays
  if (m.hasHatch) {
    if (state.hatchWarn || state.hatchOpen) {
      ctx.fillStyle = state.frame % 12 < 6 ? 'rgba(248, 40, 0, 0.14)' : 'rgba(248, 40, 0, 0.03)';
      ctx.fillRect(0, 0, W, PLAY_H);
    }
    const doorH = Math.round((1 - state.hatchSlide) * 105);
    if (doorH > 2) {
      ctx.fillStyle = '#334139';
      ctx.fillRect(W - 58, 44, 58, doorH);
      ctx.fillStyle = '#1e2923';
      for (let y = 50; y < 44 + doorH; y += 10) ctx.fillRect(W - 56, y, 54, 2);
      ctx.fillStyle = '#facc15';
      for (let x = W - 58; x < W; x += 12) ctx.fillRect(x, 44 + doorH - 5, 6, 5);
    }
  }

  // Draw Pits (Chasm or Underfloor Spikes with shaded depth walls!)
  for (const pit of m.pits) {
    const l = Math.round(pit.x1 - cx);
    const r = Math.round(pit.x2 - cx);
    if (r < 0 || l > W) continue;
    const pw = r - l;
    const topY = LANE_MIN_Z - 6;
    const pitH = PLAY_H - topY;
    // Gradient furnace/shadow depth inside abyss
    const pGrad = ctx.createLinearGradient(0, topY, 0, PLAY_H);
    pGrad.addColorStop(0, '#07060d');
    pGrad.addColorStop(0.75, pit.kind === 'spikes' ? '#1c0d12' : '#090912');
    pGrad.addColorStop(1, pit.kind === 'spikes' ? '#361310' : '#05050a');
    ctx.fillStyle = pGrad;
    ctx.fillRect(l, topY, pw, pitH);
    // Inner side steel wall bevels
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(l, topY, 4, pitH);
    ctx.fillRect(r - 4, topY, 4, pitH);
    // Hazard caution borders
    ctx.fillStyle = '#eab308';
    ctx.fillRect(l - 4, topY, 4, pitH);
    ctx.fillRect(r, topY, 4, pitH);
    ctx.fillStyle = '#18181b';
    for (let y = LANE_MIN_Z; y < PLAY_H; y += 10) {
      ctx.fillRect(l - 4, y, 4, 5);
      ctx.fillRect(r, y, 4, 5);
    }
    if (pit.kind === 'spikes') {
      // 3-tone gleaming metallic steel spikes in trap abyss
      for (let sx = l + 5; sx < r - 5; sx += 10) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(sx + 1, PLAY_H - 6, 7, 6);
        ctx.fillRect(sx + 2, PLAY_H - 13, 5, 7);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx + 2, PLAY_H - 6, 3, 6);
        ctx.fillRect(sx + 3, PLAY_H - 19, 2, 13);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + 3, PLAY_H - 19, 1, 8);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(sx + 3, PLAY_H - 19, 2, 3);
      }
    }
  }

  // Draw Animated Conveyor Belts (Mission 4)
  for (const conv of m.conveyors) {
    const l = Math.round(conv.x1 - cx);
    const r = Math.round(conv.x2 - cx);
    if (r < 0 || l > W) continue;
    const cw = r - l;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(l, LANE_MIN_Z - 3, cw, LANE_MAX_Z - LANE_MIN_Z + 8);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(l + 2, LANE_MIN_Z, cw - 4, LANE_MAX_Z - LANE_MIN_Z + 2);
    const shift = Math.floor(state.frame * conv.speed * 2.2) % 14;
    for (let sx = l + ((shift + 14) % 14); sx < r - 4; sx += 14) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx, LANE_MIN_Z + 1, 5, LANE_MAX_Z - LANE_MIN_Z);
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx, LANE_MIN_Z + 1, 2, LANE_MAX_Z - LANE_MIN_Z);
    }
    for (let sx = l; sx < r; sx += 10) {
      ctx.fillStyle = ((Math.floor((sx + cx) / 10)) % 2 === 0) ? '#eab308' : '#18181b';
      ctx.fillRect(sx, LANE_MIN_Z - 3, Math.min(10, r - sx), 3);
      ctx.fillRect(sx, LANE_MAX_Z + 2, Math.min(10, r - sx), 3);
    }
    for (let sx = l + 16; sx < r - 20; sx += 54) {
      drawPxText(ctx, conv.speed < 0 ? '<<' : '>>', sx, LANE_MIN_Z + 23, 1, '#facc15');
    }
  }

  // Draw Shaded Forged-Iron Industrial Cogwheels (Mission 4 Trap Room!)
  for (const g of m.gears) {
    const gx = Math.round(g.x - cx);
    if (gx < -40 || gx > W + 40) continue;
    const gy = Math.round(166 - g.elev);
    const st = gearState(g);
    const angle = st === 'spinning' ? state.frame * 0.28 : (st === 'warn' ? (state.frame % 4 < 2 ? 0.08 : -0.08) : 0);

    // Subtle danger glow behind spinning/warning gear
    if (st !== 'stopped') {
      ctx.fillStyle = st === 'spinning' ? 'rgba(239,68,68,0.22)' : 'rgba(250,204,21,0.18)';
      ctx.beginPath(); ctx.arc(gx, gy, g.r + 7, 0, Math.PI * 2); ctx.fill();
    }

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(angle);
    const rimHi = st === 'spinning' ? '#f87171' : (st === 'warn' ? '#fde047' : '#94a3b8');
    const rimMid = st === 'spinning' ? '#991b1b' : (st === 'warn' ? '#a16207' : '#475569');
    const rimDk = '#1e293b';

    // Dark outer outline
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.arc(0, 0, g.r + 2, 0, Math.PI * 2); ctx.fill();

    // 8 Beveled metallic cog teeth
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 8);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-5, -g.r - 5, 10, 8);
      ctx.fillStyle = rimMid;
      ctx.fillRect(-4, -g.r - 4, 8, 7);
      ctx.fillStyle = rimHi;
      ctx.fillRect(-4, -g.r - 4, 3, 6);
      ctx.restore();
    }

    // Main forged iron body + inner cutout ring + 4 spokes
    ctx.fillStyle = rimMid;
    ctx.beginPath(); ctx.arc(0, 0, g.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rimHi;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, g.r - 2, -Math.PI * 0.8, 0.2); ctx.stroke();
    ctx.lineWidth = 1;

    // Recessed dark gear interior
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(0, 0, g.r - 6, 0, Math.PI * 2); ctx.fill();

    // 4 Forged iron cross-spokes with rivets
    ctx.fillStyle = rimMid;
    ctx.fillRect(-g.r + 5, -3, (g.r - 5) * 2, 6);
    ctx.fillRect(-3, -g.r + 5, 6, (g.r - 5) * 2);
    ctx.fillStyle = rimHi;
    ctx.fillRect(-g.r + 5, -2, (g.r - 5) * 2, 1);
    ctx.fillRect(-2, -g.r + 5, 1, (g.r - 5) * 2);

    // Center axle hub + indicator LED
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rimDk;
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = st === 'stopped' ? '#4ade80' : (st === 'warn' ? '#facc15' : '#ef4444');
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();

    // Top platform footing strip (shows walkable flat bar!)
    ctx.fillStyle = '#09090b';
    ctx.fillRect(gx - g.r + 3, gy - 4, (g.r - 3) * 2, 4);
    ctx.fillStyle = st === 'stopped' ? '#4ade80' : (st === 'warn' ? '#facc15' : '#ef4444');
    ctx.fillRect(gx - g.r + 4, gy - 3, (g.r - 4) * 2, 2);
  }

  // Draw Elevated Steel Scaffold Platforms (Mission 1 & 2)
  for (const pl of m.platforms) {
    const l = Math.round(pl.x1 - cx);
    const r = Math.round(pl.x2 - cx);
    if (r < 0 || l > W) continue;
    const pw = r - l;
    const topY = LANE_MIN_Z - pl.elev - 4;
    const deckH = 44;

    ctx.fillStyle = '#291007';
    ctx.fillRect(l + 8, topY + deckH, 10, pl.elev + 12);
    ctx.fillRect(r - 18, topY + deckH, 10, pl.elev + 12);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(l + 10, topY + deckH, 6, pl.elev + 12);
    ctx.fillRect(r - 16, topY + deckH, 6, pl.elev + 12);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(l + 11, topY + deckH, 2, pl.elev + 12);
    ctx.fillRect(r - 15, topY + deckH, 2, pl.elev + 12);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(l, topY, pw, deckH);
    ctx.fillStyle = '#334155';
    for (let gx = l + 2; gx < r - 2; gx += 8) {
      ctx.fillRect(gx, topY + 3, 4, deckH - 12);
    }
    ctx.fillStyle = '#0f172a';
    for (let gy = topY + 6; gy < topY + deckH - 9; gy += 6) {
      ctx.fillRect(l, gy, pw, 1);
    }
    ctx.fillStyle = '#64748b';
    ctx.fillRect(l, topY, pw, 3);

    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(l, topY + deckH - 9, pw, 9);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(l, topY + deckH - 9, pw, 2);
    ctx.fillStyle = '#291007';
    ctx.fillRect(l, topY + deckH - 2, pw, 2);
    for (let rx = l + 6; rx < r - 6; rx += 14) {
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(rx, topY + deckH - 6, 2, 2);
      ctx.fillStyle = '#291007';
      ctx.fillRect(rx + 1, topY + deckH - 5, 2, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(l + 4, LANE_MIN_Z + 2, pw - 8, 12);
  }

  // Draw Steel Ladders + Interactive Climb Hint!
  for (const lad of m.ladders) {
    const lx = Math.round(lad.x - cx);
    if (lx < -20 || lx > W + 20) continue;
    const botY = LANE_MIN_Z + 12;
    const topY = botY - lad.elev - 12;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(lx - 10, topY, 4, botY - topY);
    ctx.fillRect(lx + 6, topY, 4, botY - topY);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(lx - 9, topY, 2, botY - topY);
    ctx.fillRect(lx + 7, topY, 2, botY - topY);
    for (let ry = topY + 6; ry < botY - 2; ry += 8) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(lx - 8, ry - 1, 16, 4);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(lx - 8, ry, 16, 2);
    }
    // Show subtle climb prompt when a player stands near the ladder
    for (const p of alivePlayers()) {
      if (Math.abs(p.x - lad.x) < 26 && p.state !== 'climb') {
        const hintY = p.y < lad.elev / 2 ? topY - 12 : topY - 12;
        const bob = Math.round(Math.sin(state.frame * 0.2) * 1.5);
        drawPxText(ctx, p.y < lad.elev / 2 ? 'W' : 'S', lx, hintY + bob, 1, '#fef08a', null, 'center');
        break;
      }
    }
  }

  // Draw Mission 6 Disappearing Floating Platforms (Mansion of Terror!)
  for (const vp of (m.vanishPlatforms || [])) {
    const l = Math.round(vp.x1 - cx);
    const r = Math.round(vp.x2 - cx);
    if (r < -10 || l > W + 10) continue;
    const pw = r - l;
    const topY = LANE_MIN_Z - vp.elev - 4;
    const deckH = 44;
    const vst = vanishPlatState(vp);

    if (vst === 'gone') {
      // Faint spectral wireframe outline so players can anticipate reappearance timing
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.30)';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(l + 1, topY + 1, pw - 2, deckH - 2);
      ctx.restore();
    } else {
      const blinkOff = vst === 'blink' && Math.floor(state.frame / 3) % 2 === 0;
      ctx.save();
      ctx.globalAlpha = blinkOff ? 0.32 : 0.96;
      // Mystical cyan/amber underglow
      ctx.fillStyle = vst === 'blink' ? 'rgba(250, 204, 21, 0.25)' : 'rgba(56, 189, 248, 0.24)';
      ctx.fillRect(l - 2, topY + deckH - 2, pw + 4, 8);
      // Dark carved obsidian body
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(l, topY, pw, deckH);
      ctx.fillStyle = vst === 'blink' ? '#451a03' : '#1e1b4b';
      ctx.fillRect(l + 2, topY + 2, pw - 4, deckH - 10);
      // Top walkable bevel & mystic runes
      ctx.fillStyle = vst === 'blink' ? '#facc15' : '#38bdf8';
      ctx.fillRect(l, topY, pw, 3);
      ctx.fillRect(l, topY + deckH - 8, pw, 2);
      for (let rx = l + 8; rx < r - 8; rx += 14) {
        ctx.fillStyle = vst === 'blink' ? '#fb923c' : '#818cf8';
        ctx.fillRect(rx, topY + 10, 6, 4);
        ctx.fillRect(rx + 2, topY + 20, 3, 6);
      }
      // Bottom stone cornice
      ctx.fillStyle = '#334155';
      ctx.fillRect(l + 1, topY + deckH - 6, pw - 2, 6);
      ctx.restore();
    }
  }

  // Draw Interactive Stage Exit Door (Classic FC Walk-In Clear Portal!)
  if (m.exitDoorX !== null && m.exitDoorX !== undefined) {
    const dx = Math.round(m.exitDoorX - cx);
    if (dx > -40 && dx < W + 40) {
      const baseY = LANE_MIN_Z + 12;
      const doorW = 36, doorH = 56;
      const left = dx - Math.floor(doorW / 2);
      const top = baseY - doorH;

      // Heavy steel archway frame
      ctx.fillStyle = '#09090b';
      ctx.fillRect(left - 5, top - 6, doorW + 10, doorH + 6);
      ctx.fillStyle = '#475569';
      ctx.fillRect(left - 4, top - 5, doorW + 8, doorH + 5);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(left - 4, top - 5, doorW + 8, 2);

      if (state.exitDoorOpen) {
        // Glowing open doorway!
        const pulse = 0.72 + Math.sin(state.frame * 0.22) * 0.25;
        const grad = ctx.createLinearGradient(0, top, 0, baseY);
        grad.addColorStop(0, `rgba(56, 189, 248, ${pulse})`);
        grad.addColorStop(0.5, `rgba(254, 240, 138, ${pulse})`);
        grad.addColorStop(1, 'rgba(74, 222, 128, 0.9)');
        ctx.fillStyle = grad;
        ctx.fillRect(left, top, doorW, doorH);
        // Light beam spilling onto floor
        ctx.fillStyle = 'rgba(254, 240, 138, 0.20)';
        ctx.beginPath();
        ctx.moveTo(left, baseY);
        ctx.lineTo(left + doorW, baseY);
        ctx.lineTo(left + doorW + 12, baseY + 26);
        ctx.lineTo(left - 12, baseY + 26);
        ctx.closePath();
        ctx.fill();
        if (state.frame % 24 < 16) {
          drawPxText(ctx, 'EXIT', dx, top - 16, 1, '#4ade80', '#ffffff', 'center');
        }
      } else {
        // Locked shuttered iron door
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(left, top, doorW, doorH);
        ctx.fillStyle = '#0f172a';
        for (let sy = top + 6; sy < baseY - 2; sy += 8) {
          ctx.fillRect(left + 2, sy, doorW - 4, 2);
        }
        // Red lock light
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(dx - 3, top - 11, 6, 4);
      }
    }
  }
}

function drawCrate(ctx: CanvasRenderingContext2D, c: WorldCrate): void {
  const sx = Math.round(c.x - state.cameraX);
  const sy = Math.round(c.z - c.y);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(sx, Math.round(c.z - 1), 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const dk = '#291408';
  const mid = c.hitFlash > 0 ? '#ffffff' : '#7c4318';
  const lit = c.hitFlash > 0 ? '#ffffff' : '#b4692b';
  const shd = c.hitFlash > 0 ? '#fef08a' : '#52290e';

  ctx.fillStyle = dk;
  ctx.fillRect(sx - 13, sy - 25, 26, 25);
  ctx.fillStyle = mid;
  ctx.fillRect(sx - 11, sy - 23, 22, 21);
  // Horizontal plank seams & wood shading
  ctx.fillStyle = lit;
  ctx.fillRect(sx - 11, sy - 23, 22, 3);
  ctx.fillRect(sx - 11, sy - 15, 22, 2);
  ctx.fillStyle = shd;
  ctx.fillRect(sx - 11, sy - 6, 22, 4);
  ctx.fillStyle = dk;
  ctx.fillRect(sx - 11, sy - 16, 22, 1);
  ctx.fillRect(sx - 11, sy - 9, 22, 1);
  // Outer wooden frame border
  ctx.fillStyle = lit;
  ctx.fillRect(sx - 11, sy - 23, 3, 21);
  ctx.fillRect(sx + 8, sy - 23, 3, 21);
  // Iron corner brackets & nails
  ctx.fillStyle = '#64748b';
  ctx.fillRect(sx - 12, sy - 24, 4, 4);
  ctx.fillRect(sx + 8, sy - 24, 4, 4);
  ctx.fillRect(sx - 12, sy - 5, 4, 4);
  ctx.fillRect(sx + 8, sy - 5, 4, 4);
}

function drawItem(ctx: CanvasRenderingContext2D, it: WorldItem): void {
  const sx = Math.round(it.x - state.cameraX);
  const sy = Math.round(it.z - it.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(sx - 8, Math.round(it.z - 1), 16, 3);

  const bob = Math.round(Math.sin(state.frame * 0.14) * 1.5);
  if (it.type === 'meat') {
    // Classic Arcade Roast Meat HP Pickup!
    ctx.fillStyle = '#0c0c14';
    ctx.fillRect(sx - 9, sy - 11 + bob, 18, 10);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(sx - 8, sy - 7 + bob, 4, 3);
    ctx.fillRect(sx + 5, sy - 7 + bob, 4, 3);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(sx - 5, sy - 10 + bob, 11, 8);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(sx - 4, sy - 9 + bob, 8, 3);
  } else if (it.type === 'dynamite') {
    ctx.fillStyle = '#0c0c14';
    ctx.fillRect(sx - 7, sy - 9 + bob, 14, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(sx - 6, sy - 8 + bob, 12, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sx - 2, sy - 8 + bob, 4, 6);
    ctx.fillStyle = state.frame % 6 < 3 ? '#ffffff' : '#f97316';
    ctx.fillRect(sx + 6, sy - 10 + bob, 3, 3);
  } else {
    drawWeaponSprite(ctx, it.type as WeaponType, sx - 6, sy - 5 + bob, 1, false);
  }
}

function drawWeaponSprite(ctx: CanvasRenderingContext2D, type: WeaponType, sx: number, sy: number, facing: number, swinging = false): void {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));
  ctx.scale(facing, 1);
  if (type === 'pipe') {
    ctx.fillStyle = '#0c0c14';
    ctx.fillRect(-1, swinging ? -3 : -1, swinging ? 26 : 18, 6);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, swinging ? -2 : 0, swinging ? 24 : 16, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, swinging ? -2 : 0, swinging ? 22 : 14, 1);
  } else if (type === 'knife') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-3, 0, 5, 3);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(2, -1, 10, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(10, 0, 3, 2);
  } else if (type === 'whip') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-3, 0, 5, 3);
    ctx.fillStyle = '#eab308';
    if (swinging) {
      ctx.fillRect(2, 0, 34, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(32, -2, 6, 6);
    } else {
      ctx.fillRect(2, 0, 10, 2);
      ctx.fillRect(10, 2, 6, 3);
    }
  } else if (type === 'dynamite') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, -2, 10, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(3, -2, 3, 5);
  }
  ctx.restore();
}


function drawFighter(ctx: CanvasRenderingContext2D, ent: FighterBase, isPlayer: boolean): void {
  if (ent.state === 'dead') return;
  if (ent.state === 'teleport') {
    if (state.frame % 4 < 2) {
      ctx.fillStyle = ent.phase2 ? '#f8d878' : '#38bdf8';
      ctx.fillRect(Math.round(ent.x - state.cameraX - 6), Math.round(ent.z - ent.y - 50), 12, 50);
    }
    return;
  }
  if (ent.invulnTimer > 0 && Math.floor(state.frame / 3) % 2 === 0 && ent.state !== 'attack') return;

  const sx = Math.round(ent.x - state.cameraX);
  const groundInfo = getGroundInfo(ent.x, ent.y);
  const shadowY = Math.round(ent.z - Math.max(0, groundInfo.floorY));
  const sy = Math.round(ent.z - ent.y);

  // Ground elliptical shadow (only if not over an open pit)
  if (!groundInfo.pit) {
    const shW = Math.max(12, (ent.big ? 36 : 26) - Math.floor(Math.max(0, ent.y - groundInfo.floorY) * 0.16));
    ctx.fillStyle = 'rgba(0,0,0,0.46)';
    ctx.beginPath();
    ctx.ellipse(sx, shadowY - 1, shW / 2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cyclone Spin Kick whirlwind ring!
  if (isPlayer && ent.state === 'attack' && ent.attackType === 'spin') {
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 26, 30, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  // Shadow Boss aura glow
  if (!isPlayer && ent.type === 'shadow' && state.frame % 6 < 3) {
    ctx.fillStyle = ent.phase2 ? 'rgba(248, 113, 113, 0.25)' : 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 28, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const sprObj = IMAGES.sprites[ent.sheet];
  if (sprObj && sprObj.img) {
    const pose = resolveSpriteFrame(ent, isPlayer);
    const flip = pose.spinFlip ? -ent.facing : ent.facing;
    const srcImg = (ent.hitFlash > 0 && sprObj.flashImg) ? sprObj.flashImg : sprObj.img;
    ctx.save();
    // Ground-aligned lying KO offset so rotated hero12 bodies rest cleanly on the pavement
    const koDropY = (pose.rot && pose.rot < -1.0) ? 10 : 0;
    ctx.translate(sx, sy + koDropY);
    ctx.scale(flip, 1);
    if (pose.rot) {
      ctx.translate(0, -14);
      ctx.rotate(pose.rot);
      ctx.translate(0, 14);
    }
    ctx.drawImage(
      srcImg,
      pose.idx * sprObj.fw, 0, sprObj.fw, sprObj.fh,
      -Math.floor(sprObj.fw / 2), -sprObj.fh + 3, sprObj.fw, sprObj.fh
    );
    ctx.restore();
  }

  // Ladder-climbing alternating rung grip accent
  if (ent.state === 'climb') {
    const alt = Math.floor(ent.y / 6) % 2;
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(sx - 9, sy - (alt ? 46 : 38), 4, 3);
    ctx.fillRect(sx + 5, sy - (alt ? 38 : 46), 4, 3);
  }

  // Held Weapon
  if (ent.weapon && ent.state !== 'knockdown') {
    const sw = ent.state === 'attack' && ent.attackType === 'weapon';
    drawWeaponSprite(ctx, ent.weapon.type, sx + ent.facing * (sw ? 18 : 12), sy - 26, ent.facing, sw);
  }

  // Landing crouch visual glint (signals Flying Knee / Uppercut window!)
  if (isPlayer && ent.state === 'crouch') {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx - 12, sy - 1, 24, 2);
  }

  // Stunned orbiting stars (signals walk-in GRAB!)
  if (!isPlayer && ent.state === 'stun') {
    const a = state.frame * 0.25;
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx + Math.round(Math.cos(a) * 12) - 1, sy - 54, 3, 3);
    ctx.fillRect(sx + Math.round(Math.cos(a + Math.PI) * 12) - 1, sy - 54, 3, 3);
  }

  // 1P / 2P tag in co-op
  if (isPlayer && state.players.length > 1) {
    drawPxText(ctx, ent.idx === 0 ? '1P' : '2P', sx, sy - 64, 1, ent.idx === 0 ? '#38bdf8' : '#f87171', null, 'center');
  }

  // Overhead mini HP bar on damaged enemies & bosses
  if (!isPlayer && (ent.isBoss || ent.hp < ent.maxHp)) {
    const bw = ent.isBoss ? 44 : 26;
    const ratio = Math.max(0, ent.hp / ent.maxHp);
    const hy = sy - (ent.big ? 74 : 62);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(sx - bw / 2 - 1, hy, bw + 2, 5);
    ctx.fillStyle = ent.isBoss ? '#ef4444' : '#f59e0b';
    ctx.fillRect(sx - bw / 2, hy + 1, Math.ceil(bw * ratio), 3);
  }
}

function drawPortrait(ctx: CanvasRenderingContext2D, sheetKey: string, x: number, y: number, size = 24): void {
  const sp = IMAGES.sprites[sheetKey];
  ctx.fillStyle = '#181825';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = '#475569';
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  if (sp && sp.img) {
    // Crop head/upper torso from idle frame 0!
    const srcX = Math.floor(sp.fw * 0.22);
    const srcY = Math.floor(sp.fh * 0.08);
    const srcS = Math.floor(sp.fw * 0.52);
    ctx.drawImage(sp.img, srcX, srcY, srcS, srcS, x + 1, y + 1, size - 2, size - 2);
  }
}

function drawHud(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#07070c';
  ctx.fillRect(0, PLAY_H, W, HUD_H);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, PLAY_H, W, 2);

  // 1P Panel (Left)
  const p1 = state.players[0];
  if (p1) {
    drawPortrait(ctx, 'billy', 6, PLAY_H + 8, 24);
    drawPxText(ctx, '1P', 35, PLAY_H + 7, 1, '#38bdf8');
    drawPxText(ctx, String(p1.score).padStart(6, '0'), 54, PLAY_H + 7, 1, '#ffffff');
    drawPxText(ctx, `X${Math.max(0, p1.lives)}`, 98, PLAY_H + 7, 1, '#facc15');

    // 10 segmented DD2 energy blocks
    const segs = 10;
    const filled = Math.ceil((p1.hp / p1.maxHp) * segs);
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i < filled ? (filled <= 2 ? '#ef4444' : '#f97316') : '#1e293b';
      ctx.fillRect(35 + i * 9, PLAY_H + 17, 7, 10);
      if (i < filled) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(35 + i * 9, PLAY_H + 17, 7, 2);
      }
    }
    drawPxText(ctx, p1.weapon ? `WPN:${p1.weapon.type}` : (state.controlMode === 'classic' ? 'FC-CTRL' : 'MOD-CTRL'), 35, PLAY_H + 30, 1, p1.weapon ? '#4ade80' : '#94a3b8');
  }

  // Center: TIME & MISSION
  drawPxText(ctx, 'TIME', W / 2, PLAY_H + 6, 1, '#facc15', null, 'center');
  drawPxText(ctx, String(state.stageTimer).padStart(2, '0'), W / 2, PLAY_H + 15, 2, state.stageTimer <= 15 ? '#ef4444' : '#ffffff', null, 'center');
  drawPxText(ctx, `M-${state.missionIdx + 1}/${MISSIONS.length}`, W / 2, PLAY_H + 31, 1, '#94a3b8', null, 'center');

  // Right Panel: 2P or Boss Bar
  const p2 = state.players[1];
  const boss = state.enemies.find(e => e.isBoss);
  if (p2) {
    drawPortrait(ctx, 'jimmy', W - 30, PLAY_H + 8, 24);
    drawPxText(ctx, '2P', W - 134, PLAY_H + 7, 1, '#f87171');
    drawPxText(ctx, String(p2.score).padStart(6, '0'), W - 115, PLAY_H + 7, 1, '#ffffff');
    drawPxText(ctx, `X${Math.max(0, p2.lives)}`, W - 68, PLAY_H + 7, 1, '#facc15');
    const segs = 10;
    const filled = Math.ceil((p2.hp / p2.maxHp) * segs);
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i < filled ? '#ef4444' : '#1e293b';
      ctx.fillRect(W - 134 + i * 9, PLAY_H + 17, 7, 10);
      if (i < filled) {
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(W - 134 + i * 9, PLAY_H + 17, 7, 2);
      }
    }
    drawPxText(ctx, state.gameMode === 2 ? 'MODE B: PVP!' : 'MODE A: CO-OP', W - 134, PLAY_H + 30, 1, state.gameMode === 2 ? '#ef4444' : '#4ade80');
  } else if (boss) {
    drawPortrait(ctx, boss.sheet, W - 30, PLAY_H + 8, 24);
    drawPxText(ctx, `BOSS ${boss.name}`, W - 144, PLAY_H + 7, 1, '#f87171');
    const segs = 12;
    const filled = Math.ceil((boss.hp / boss.maxHp) * segs);
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i < filled ? '#dc2626' : '#2a1215';
      ctx.fillRect(W - 144 + i * 9, PLAY_H + 17, 7, 10);
      if (i < filled) {
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(W - 144 + i * 9, PLAY_H + 17, 7, 2);
      }
    }
    drawPxText(ctx, `CREDITS: ${state.credits}`, W - 144, PLAY_H + 30, 1, '#facc15');
  } else {
    drawPxText(ctx, `HI:${String(state.hiScore).padStart(6, '0')}`, W - 12, PLAY_H + 8, 1, '#facc15', null, 'right');
    drawPxText(ctx, `CREDITS: ${state.credits}`, W - 12, PLAY_H + 19, 1, '#ffffff', null, 'right');
    drawPxText(ctx, ['PRACTICE', 'WARRIOR', 'SUPREME MASTER'][state.difficulty], W - 12, PLAY_H + 30, 1, '#94a3b8', null, 'right');
  }
}

function drawTitleScreen(ctx: CanvasRenderingContext2D): void {
  const bg = IMAGES.bgs.title;
  if (bg && bg.img) {
    ctx.drawImage(bg.img, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#090914';
    ctx.fillRect(0, 0, W, H);
  }

  // Dark gradient strip at top & bottom for crisp arcade logo and menu contrast
  const gradTop = ctx.createLinearGradient(0, 0, 0, 68);
  gradTop.addColorStop(0, 'rgba(5,5,12,0.85)');
  gradTop.addColorStop(1, 'rgba(5,5,12,0)');
  ctx.fillStyle = gradTop;
  ctx.fillRect(0, 0, W, 68);

  const gradBot = ctx.createLinearGradient(0, 148, 0, H);
  gradBot.addColorStop(0, 'rgba(5,5,12,0)');
  gradBot.addColorStop(0.28, 'rgba(5,5,12,0.88)');
  gradBot.addColorStop(1, 'rgba(5,5,12,0.96)');
  ctx.fillStyle = gradBot;
  ctx.fillRect(0, 148, W, H - 148);

  // Metallic Flame Pixel Title Logo + Persistent HI-SCORE
  drawPxText(ctx, 'DOUBLE DRAGON II', W / 2, 10, 3, '#f97316', '#fef08a', 'center');
  drawPxText(ctx, 'THE REVENGE  -  FC 7-MISSION EDITION', W / 2, 37, 1, '#e2e8f0', null, 'center');
  drawPxText(ctx, `HI-SCORE ${String(state.hiScore).padStart(6, '0')}`, W / 2, 50, 1, '#facc15', null, 'center');

  // Interactive Menu Overlay at bottom
  const modes = ['1P PLAY', '2P PLAY A (CO-OP)', '2P PLAY B (PVP)'];
  const diffs = ['PRACTICE', 'WARRIOR', 'SUPREME MASTER'];
  const rows = [
    { label: `MODE: < ${modes[state.gameMode]} >`, y: 174 },
    { label: `DIFF: < ${diffs[state.difficulty]} >`, y: 188 },
    { label: '>> START MISSION <<', y: 204 }
  ];

  rows.forEach((r, i) => {
    const sel = state.titleCursor === i;
    if (sel) {
      drawPxText(ctx, '>', W / 2 - 96, r.y, 1, '#ef4444');
    }
    drawPxText(ctx, r.label, W / 2, r.y, 1, sel ? '#fef08a' : '#cbd5e1', null, 'center');
  });

  if (state.frame % 44 < 28) {
    drawPxText(ctx, 'PRESS ENTER OR CLICK TO START', W / 2, 223, 1, '#38bdf8', null, 'center');
  }
}

export function render(ctx: CanvasRenderingContext2D): void {
  if (state.screen === 'loading') {
    ctx.fillStyle = '#07070c';
    ctx.fillRect(0, 0, W, H);
    drawPxText(ctx, `LOADING ASSETS ${IMAGES.loaded}/${IMAGES.total}`, W / 2, H / 2 - 4, 1, '#facc15', null, 'center');
    return;
  }

  if (state.screen === 'title') {
    drawTitleScreen(ctx);
    return;
  }

  if (state.screen === 'prologue') {
    // Classic FC Double Dragon II Opening Story Cutscene (Letterbox Cinema!)
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 0, W, H);

    const bg = IMAGES.bgs.turf;
    if (bg && bg.img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(24, 28, W - 48, 108);
      ctx.clip();
      ctx.drawImage(bg.img, 24, 14, W - 48, 130);
      ctx.fillStyle = 'rgba(127, 29, 29, 0.45)';
      ctx.fillRect(24, 28, W - 48, 108);
      ctx.restore();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 28, W - 48, 108);
      ctx.lineWidth = 1;
    }

    // Billy & Jimmy resolute stance inside cinema frame
    const b = IMAGES.sprites.billy;
    const j = IMAGES.sprites.jimmy;
    if (b && b.img) ctx.drawImage(b.img, 0, 0, b.fw, b.fh, 132, 68, b.fw, b.fh);
    if (j && j.img) ctx.drawImage(j.img, 0, 0, j.fw, j.fh, 224, 68, j.fw, j.fh);

    // Cinema Header & Typewriter Revenge Story
    drawPxText(ctx, '1989 - NEW YORK CITY', W / 2, 10, 1, '#ef4444', null, 'center');
    const elapsed = 250 - state.prologueTimer;
    const lines = [
      'THE SHADOW WARRIORS STRUCK IN THE NIGHT...',
      'MARIAN HAS FALLEN BEFORE THE DRAGON TWINS.',
      'BILLY & JIMMY LEE VOW VENGEANCE!'
    ];
    lines.forEach((ln, idx) => {
      if (elapsed >= idx * 45) {
        const chars = Math.min(ln.length, Math.floor((elapsed - idx * 45) * 1.4));
        drawPxText(ctx, ln.slice(0, chars), W / 2, 152 + idx * 18, 1, idx === 2 ? '#fef08a' : '#f1f5f9', null, 'center');
      }
    });

    if (state.frame % 36 < 24) {
      drawPxText(ctx, 'PRESS ENTER OR CLICK TO SKIP', W / 2, 220, 1, '#38bdf8', null, 'center');
    }
    return;
  }

  if (state.screen === 'intro') {
    const m = MISSIONS[state.missionIdx];
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 0, W, H);
    drawPxText(ctx, m.title, W / 2, 46, 2, '#ef4444', '#fca5a5', 'center');
    drawPxText(ctx, m.subtitle, W / 2, 74, 2, '#ffffff', '#fef08a', 'center');
    if (m.story) {
      drawPxText(ctx, m.story, W / 2, 110, 1, '#cbd5e1', null, 'center');
    }
    drawPxText(ctx, m.tip, W / 2, 132, 1, '#38bdf8', null, 'center');
    // Showcase Billy sprite ready
    const b = IMAGES.sprites.billy;
    if (b && b.img) ctx.drawImage(b.img, 0, 0, b.fw, b.fh, Math.floor(W / 2 - b.fw / 2), 156, b.fw, b.fh);
    return;
  }

  if (state.screen === 'victory') {
    const bg = IMAGES.bgs.title;
    if (bg && bg.img) {
      ctx.drawImage(bg.img, 0, 0, W, H);
      ctx.fillStyle = 'rgba(6, 4, 18, 0.72)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#070514';
      ctx.fillRect(0, 0, W, H);
    }
    drawPxText(ctx, 'CONGRATULATIONS!', W / 2, 34, 2, '#f97316', '#fef08a', 'center');
    drawPxText(ctx, 'THE MYSTERIOUS WARRIOR IS DEFEATED.', W / 2, 68, 1, '#ffffff', null, 'center');
    drawPxText(ctx, 'PEACE RETURNS TO THE STREETS!', W / 2, 84, 1, '#4ade80', null, 'center');

    const b = IMAGES.sprites.billy;
    const j = IMAGES.sprites.jimmy;
    if (b && b.img) ctx.drawImage(b.img, 7 * b.fw, 0, b.fw, b.fh, Math.floor(W / 2 - 66), 102, b.fw, b.fh);
    if (j && j.img) ctx.drawImage(j.img, 7 * j.fw, 0, j.fw, j.fh, Math.floor(W / 2 - 6), 102, j.fw, j.fh);

    const tot = state.players.reduce((a, p) => a + p.score, 0);
    drawPxText(ctx, `FINAL SCORE: ${tot}`, W / 2, 182, 2, '#38bdf8', null, 'center');
    if (state.frame % 40 < 26) {
      drawPxText(ctx, 'PRESS ENTER TO RETURN TO TITLE', W / 2, 214, 1, '#fef08a', null, 'center');
    }
    return;
  }

  // Gameplay Scene
  ctx.save();
  if (state.shakeTimer > 0) {
    ctx.translate(
      Math.round((Math.random() - 0.5) * 2 * state.shakeMag),
      Math.round((Math.random() - 0.5) * 2 * state.shakeMag)
    );
  }

  const m = MISSIONS[state.missionIdx];
  drawBackdropAndTerrain(ctx, m, state.cameraX);

  // Draw Afterimages (Flying Knee, Uppercut, Shadow Boss Ghost Dash!)
  for (const af of state.afterimages) {
    const sp = IMAGES.sprites[af.sheet];
    if (!sp || !sp.flashImg) continue;
    const ax = Math.round(af.x - state.cameraX);
    const ay = Math.round(af.z - af.y);
    ctx.save();
    ctx.globalAlpha = (af.life / af.maxLife) * 0.45;
    ctx.translate(ax, ay);
    ctx.scale(af.facing, 1);
    ctx.drawImage(sp.flashImg, af.idx * sp.fw, 0, sp.fw, sp.fh, -Math.floor(sp.fw / 2), -sp.fh + 3, sp.fw, sp.fh);
    ctx.restore();
  }

  // Draw Special Props (e.g. Burnov's dropped red mask & suspenders KO Easter egg!)
  for (const pr of state.props) {
    if (pr.type === 'burnovMask') {
      const px = Math.round(pr.x - state.cameraX);
      const py = Math.round(pr.z - pr.y);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(px - 10, py - 6, 20, 7);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px - 9, py - 5, 18, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(px - 5, py - 4, 3, 2);
      ctx.fillRect(px + 2, py - 4, 3, 2);
    }
  }

  // Z-sorted world objects (Crates, Items, Players, Enemies)
  const drawables: Array<{ z: number; fn: () => void }> = [];
  state.crates.forEach(c => drawables.push({ z: c.z, fn: () => drawCrate(ctx, c) }));
  state.items.forEach(it => drawables.push({ z: it.z - 0.5, fn: () => drawItem(ctx, it) }));
  state.players.forEach(p => drawables.push({ z: p.z, fn: () => drawFighter(ctx, p, true) }));
  state.enemies.forEach(e => drawables.push({ z: e.z, fn: () => drawFighter(ctx, e, false) }));
  drawables.sort((a, b) => a.z - b.z);
  for (const d of drawables) d.fn();

  // Foreground Mission 4 Spiked Ceiling Crusher Pistons!
  if (m.ceilingSpikes && m.ceilingSpikes.length > 0) {
    const cx = Math.floor(state.cameraX);
    for (const cs of m.ceilingSpikes) {
      const l = Math.round(cs.x1 - cx);
      const r = Math.round(cs.x2 - cx);
      if (r < -12 || l > W + 12) continue;
      const cw = r - l;
      const csd = ceilingSpikeDrop(cs);
      // Bottom edge of the piston beam: raised sits at y=42, slammed reaches y=156
      const beamBottom = Math.round(42 + csd.drop * 114);

      // Floor shadow warning zone directly beneath piston
      ctx.fillStyle = csd.state === 'warn' && state.frame % 6 < 3
        ? 'rgba(239, 68, 68, 0.36)'
        : `rgba(0, 0, 0, ${0.22 + csd.drop * 0.35})`;
      ctx.fillRect(l + 2, LANE_MIN_Z, cw - 4, LANE_MAX_Z - LANE_MIN_Z);
      if (csd.state === 'warn') {
        ctx.strokeStyle = state.frame % 8 < 4 ? '#facc15' : '#ef4444';
        ctx.strokeRect(l + 2.5, LANE_MIN_Z + 0.5, cw - 5, LANE_MAX_Z - LANE_MIN_Z - 1);
      }

      // Hydraulic steel support shafts from top of screen
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(l + 14, 0, 12, beamBottom - 18);
      ctx.fillRect(r - 26, 0, 12, beamBottom - 18);
      ctx.fillStyle = '#475569';
      ctx.fillRect(l + 16, 0, 8, beamBottom - 18);
      ctx.fillRect(r - 24, 0, 8, beamBottom - 18);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(l + 17, 0, 2, beamBottom - 18);
      ctx.fillRect(r - 23, 0, 2, beamBottom - 18);

      // Heavy riveted iron crusher slab
      const slabTop = beamBottom - 20;
      ctx.fillStyle = '#09090b';
      ctx.fillRect(l - 1, slabTop - 1, cw + 2, 21);
      ctx.fillStyle = csd.state === 'warn' ? '#7f1d1d' : '#334155';
      ctx.fillRect(l, slabTop, cw, 19);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(l, slabTop, cw, 3);
      // Caution stripes & rivets
      for (let rx = l + 6; rx < r - 6; rx += 12) {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(rx, slabTop + 5, 6, 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(rx + 2, slabTop + 12, 2, 2);
      }

      // Downward-pointing razor steel spikes with crimson tips!
      for (let sx = l + 4; sx < r - 8; sx += 11) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sx, beamBottom, 9, 4);
        ctx.fillRect(sx + 1, beamBottom + 4, 7, 5);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx + 2, beamBottom, 4, 9);
        ctx.fillRect(sx + 3, beamBottom + 9, 3, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + 3, beamBottom, 1, 11);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(sx + 3, beamBottom + 13, 3, 4);
      }
    }
  }

  // Live Dynamites on ground
  for (const d of state.dynamites) {
    const dx = Math.round(d.x - state.cameraX);
    const dy = Math.round(d.z - d.y);
    ctx.fillStyle = d.fuse % 6 < 3 ? '#ffffff' : '#dc2626';
    ctx.fillRect(dx - 5, dy - 6, 10, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(dx + 4, dy - 8, 3, 3);
  }

  // Combat Motion Smear Arcs
  for (const sm of state.smears) {
    const alpha = sm.life / sm.maxLife;
    const sx = Math.round(sm.x - state.cameraX);
    const sy = Math.round(sm.z - sm.y);
    ctx.save();
    ctx.globalAlpha = alpha * 0.78;
    ctx.strokeStyle = sm.kind === 'upper' ? '#38bdf8' : (sm.kind === 'knee' || sm.kind === 'heavy' ? '#fef08a' : '#ffffff');
    ctx.lineWidth = sm.kind === 'punch' ? 2 : 3;
    ctx.beginPath();
    if (sm.kind === 'upper') {
      ctx.arc(sx, sy, 18, -Math.PI * 0.8, 0);
    } else {
      ctx.arc(sx - sm.facing * 8, sy, 18, sm.facing > 0 ? -0.7 : Math.PI - 0.7, sm.facing > 0 ? 0.7 : Math.PI + 0.7);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Projectiles (Knives, Flying Wall Spikes & Shadow Energy Orbs)
  for (const pr of state.projectiles) {
    const px = Math.round(pr.x - state.cameraX);
    const py = Math.round(pr.z - pr.y);
    if (pr.type === 'knife') {
      drawWeaponSprite(ctx, 'knife', px, py, Math.sign(pr.vx), false);
    } else if (pr.type === 'flySpike') {
      // Horizontal flying iron wall spear with crimson tip & trailing glint!
      ctx.fillStyle = '#09090b';
      ctx.fillRect(px - 12, py - 3, 24, 6);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px - 10, py - 2, 20, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 9, py - 2, 16, 1);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px - 13, py - 1, 5, 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.7)';
      ctx.fillRect(px + 12, py - 1, 8, 2);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Particles
  for (const pt of state.particles) {
    const px = Math.round(pt.x - state.cameraX);
    const py = Math.round(pt.z - pt.y);
    if (pt.type === 'star' || pt.type === 'bigstar') {
      const sz = pt.type === 'bigstar' ? 11 : 7;
      ctx.fillStyle = pt.color;
      ctx.fillRect(px - sz, py - 1, sz * 2 + 1, 3);
      ctx.fillRect(px - 1, py - sz, 3, sz * 2 + 1);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(px - 3, py - 3, 6, 6);
    } else if (pt.type === 'ring') {
      const prog = 1 - pt.life / pt.maxLife;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 6 + prog * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    } else if (pt.type === 'wind') {
      ctx.fillStyle = 'rgba(224,242,254,0.72)';
      ctx.fillRect(px, py, 26, 2);
    } else {
      ctx.fillStyle = pt.color;
      ctx.fillRect(px, py, pt.size, pt.size);
    }
  }

  // Floating Combat Callouts
  for (const ft of state.floatingTexts) {
    drawPxText(ctx, ft.text, ft.x - state.cameraX, ft.z - ft.y, 1, ft.color, null, 'center');
  }

  // Off-Screen Enemy Direction Indicator Arrows!
  for (const e of state.enemies) {
    if (e.state === 'dead') continue;
    const ex = e.x - state.cameraX;
    if (ex < 4 && state.frame % 16 < 10) {
      drawPxText(ctx, '<', 6, Math.max(40, Math.min(PLAY_H - 20, e.z - e.y - 26)), 1, '#ef4444');
    } else if (ex > W - 4 && state.frame % 16 < 10) {
      drawPxText(ctx, '>', W - 12, Math.max(40, Math.min(PLAY_H - 20, e.z - e.y - 26)), 1, '#ef4444');
    }
  }

  // Arcade Combo Counter Badge (top-left)
  if (state.comboCount >= 2 && state.comboTimer > 0) {
    const cCol = state.comboCount >= 7 ? '#f43f5e' : (state.comboCount >= 4 ? '#f97316' : '#facc15');
    drawPxText(ctx, `${state.comboCount} HIT!`, 12, 12, 2, cCol, '#ffffff');
    const barW = Math.round((state.comboTimer / 105) * 64);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(12, 29, 64, 3);
    ctx.fillStyle = cCol;
    ctx.fillRect(12, 29, barW, 3);
  }

  // Dramatic Boss Entrance Warning Banner!
  if (state.bossBanner.timer > 0) {
    const blink = state.frame % 10 < 7;
    ctx.fillStyle = 'rgba(127, 29, 29, 0.86)';
    ctx.fillRect(0, 56, W, 38);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 56, W, 2);
    ctx.fillRect(0, 92, W, 2);
    if (blink) {
      drawPxText(ctx, state.bossBanner.text, W / 2, 63, 2, '#fef08a', '#ffffff', 'center');
    }
    drawPxText(ctx, state.bossBanner.sub, W / 2, 81, 1, '#fca5a5', null, 'center');
  }

  // Flashing GO>> Arrow
  if (state.goArrowTimer > 0 && Math.floor(state.frame / 10) % 2 === 0) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(W - 66, 22, 54, 18);
    ctx.strokeStyle = '#fef08a';
    ctx.strokeRect(W - 65.5, 22.5, 53, 17);
    drawPxText(ctx, 'GO >>', W - 39, 27, 1, '#fef08a', null, 'center');
  }

  // Helicopter Hatch Warning Banner
  if (state.hatchWarn || state.hatchOpen) {
    if (state.frame % 14 < 9) {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(W / 2 - 102, 10, 204, 16);
      ctx.strokeStyle = '#fef08a';
      ctx.strokeRect(W / 2 - 101.5, 10.5, 203, 15);
      drawPxText(ctx, state.hatchOpen ? '! HATCH OPEN: SUCTION !' : '! WARNING: HATCH OPENING !', W / 2, 14, 1, '#ffffff', null, 'center');
    }
  }

  ctx.restore();

  // Bottom Classic HUD
  drawHud(ctx);

  // Overlays
  if (state.screen === 'paused') {
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.fillRect(0, 0, W, PLAY_H);
    drawPxText(ctx, 'PAUSED', W / 2, 76, 2, '#fef08a', null, 'center');
    drawPxText(ctx, 'PRESS P OR ENTER TO RESUME', W / 2, 108, 1, '#ffffff', null, 'center');
  } else if (state.screen === 'stageClear') {
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.fillRect(0, 0, W, PLAY_H);
    drawPxText(ctx, `${m.title} CLEAR!`, W / 2, 66, 2, '#f97316', '#fef08a', 'center');
    drawPxText(ctx, 'STAGE BONUS +2000', W / 2, 100, 1, '#4ade80', null, 'center');
    drawPxText(ctx, 'ENERGY FULLY RESTORED!', W / 2, 118, 1, '#ffffff', null, 'center');
  } else if (state.screen === 'gameover') {
    ctx.fillStyle = 'rgba(0,0,0,0.74)';
    ctx.fillRect(0, 0, W, PLAY_H);
    drawPxText(ctx, 'GAME OVER', W / 2, 68, 2, '#ef4444', '#fca5a5', 'center');
    if (state.credits > 0) {
      drawPxText(ctx, `CONTINUE? (CREDITS: ${state.credits})`, W / 2, 104, 1, '#fef08a', null, 'center');
      drawPxText(ctx, 'PRESS ENTER OR CLICK TO CONTINUE', W / 2, 122, 1, '#ffffff', null, 'center');
    } else {
      drawPxText(ctx, 'PRESS ENTER FOR TITLE', W / 2, 106, 1, '#fef08a', null, 'center');
    }
  }
}

