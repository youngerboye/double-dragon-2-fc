import type { EnemySpec, EnemyType } from './types';

export const W = 426;
export const H = 240;
export const HUD_H = 40;
export const PLAY_H = H - HUD_H; // 200
export const LANE_MIN_Z = 140;
export const LANE_MAX_Z = 192;

// Sprite sheet layouts:
//   hero12 (12 frames): 0=idle,1=w1,2=w2,3=crouch,4=jab,5=straight,6=kick,7=upper,8=knee,9=spin/jk,10=jump,11=hurt
//   enemy8 (8 frames):  0=idle,1=w1,2=w2,3=atk1,4=atk2,5=stun/crouch,6=hurt,7=ko_flat
export const ENEMY_SPECS: Record<EnemyType, EnemySpec> = {
  williams: { name: 'WILLIAMS', sheet: 'williams', layout: 'hero12', hp: 32, speed: 1.15, dmg: 3, score: 300, big: false, stunNeed: 3 },
  roper:    { name: 'ROPER',    sheet: 'roper',    layout: 'hero12', hp: 38, speed: 1.22, dmg: 4, score: 400, big: false, stunNeed: 3 },
  chin:     { name: 'CHIN',     sheet: 'chin',     layout: 'hero12', hp: 62, speed: 1.48, dmg: 5, score: 1200, big: false, stunNeed: 4, jumps: true },
  illusion: { name: 'ILLUSION', sheet: 'illusion', layout: 'hero12', hp: 52, speed: 1.55, dmg: 5, score: 1000, big: false, stunNeed: 4, jumps: true },
  linda:    { name: 'LINDA',    sheet: 'linda',    layout: 'enemy8', hp: 30, speed: 1.42, dmg: 4, score: 400, big: false, stunNeed: 2 },
  burnov:   { name: 'BURNOV',   sheet: 'burnov',   layout: 'enemy8', hp: 92, speed: 1.08, dmg: 6, score: 2500, big: true,  stunNeed: 5, charge: true },
  abore:    { name: 'ABORE',    sheet: 'abore',    layout: 'enemy8', hp: 110, speed: 1.12, dmg: 7, score: 3200, big: true,  stunNeed: 6, charge: true },
  ninja:    { name: 'NINJA',    sheet: 'ninja',    layout: 'enemy8', hp: 38, speed: 1.62, dmg: 4, score: 600, big: false, stunNeed: 3, jumps: true },
  shadow:   { name: 'WARRIOR',  sheet: 'shadow',   layout: 'enemy8', hp: 145, speed: 1.60, dmg: 7, score: 8000, big: false, stunNeed: 5, teleports: true }
};
