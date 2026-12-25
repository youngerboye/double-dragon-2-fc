export type ScreenMode =
  | 'loading'
  | 'title'
  | 'prologue'
  | 'intro'
  | 'playing'
  | 'paused'
  | 'stageClear'
  | 'gameover'
  | 'victory';

export type ControlMode = 'classic' | 'modern';
export type SpriteLayout = 'hero12' | 'enemy8';
export type WeaponType = 'pipe' | 'knife' | 'whip' | 'dynamite';
export type ItemType = WeaponType | 'meat';
export type EnemyType =
  | 'williams'
  | 'roper'
  | 'chin'
  | 'illusion'
  | 'linda'
  | 'burnov'
  | 'abore'
  | 'ninja'
  | 'shadow';

export type BgKey = 'title' | 'turf' | 'heliport' | 'chopper' | 'traproom' | 'sanctum';
export type TrackName = 'title' | 'stage1' | 'stage2' | 'stage3' | 'boss' | 'ending';

export type SfxName =
  | 'swing'
  | 'hit'
  | 'heavy'
  | 'playerHit'
  | 'jump'
  | 'knee'
  | 'upper'
  | 'spin'
  | 'ko'
  | 'pickup'
  | 'heal'
  | 'crate'
  | 'explode'
  | 'alarm'
  | 'orb'
  | 'select'
  | 'start'
  | 'go'
  | 'stageClear'
  | 'gameOver'
  | 'bounce'
  | 'stomp'
  | 'bossWarn'
  | 'burnovPoof'
  | 'block'
  | 'doorOpen'
  | 'ceilingSlam';

export interface SpriteAsset {
  img: HTMLImageElement;
  flashImg: HTMLCanvasElement | null;
  fw: number;
  fh: number;
  count: number;
}

export interface BgAsset {
  img: HTMLImageElement;
  w: number;
  h: number;
}

export interface AssetStore {
  sprites: Record<string, SpriteAsset>;
  bgs: Record<string, BgAsset>;
  loaded: number;
  total: number;
}

export interface PlatformDef {
  x1: number;
  x2: number;
  elev: number;
}

export interface LadderDef {
  x: number;
  elev: number;
}

export interface PitDef {
  x1: number;
  x2: number;
  kind: 'chasm' | 'spikes';
}

export interface ConveyorDef {
  x1: number;
  x2: number;
  speed: number;
}

export interface GearDef {
  x: number;
  r: number;
  elev: number;
  phase: number;
}

export interface CeilingSpikeDef {
  x1: number;
  x2: number;
  phase: number;
}

export interface VanishPlatformDef {
  x1: number;
  x2: number;
  elev: number;
  slot: number;
}

export interface CrateSpawnDef {
  x: number;
  z: number;
  elev?: number;
  drop: ItemType;
}

export interface EnemySpawnDef {
  type: EnemyType;
  xOff: number;
  z: number;
  elev?: number;
  weapon?: WeaponType;
  isBoss?: boolean;
}

export interface EncounterDef {
  lockX: number;
  isBoss?: boolean;
  bossName?: string;
  hatchActive?: boolean;
  enemies: EnemySpawnDef[];
}

export interface MissionConfig {
  id: number;
  title: string;
  subtitle: string;
  story: string;
  tip: string;
  width: number;
  bg: BgKey;
  bgm: TrackName;
  platforms: PlatformDef[];
  ladders: LadderDef[];
  pits: PitDef[];
  conveyors: ConveyorDef[];
  gears: GearDef[];
  ceilingSpikes: CeilingSpikeDef[];
  vanishPlatforms: VanishPlatformDef[];
  flyingSpikes: boolean;
  hasHatch: boolean;
  exitDoorX: number | null;
  crates: CrateSpawnDef[];
  encounters: EncounterDef[];
}

export interface EnemySpec {
  name: string;
  sheet: string;
  layout: SpriteLayout;
  hp: number;
  speed: number;
  dmg: number;
  score: number;
  big: boolean;
  stunNeed: number;
  jumps?: boolean;
  charge?: boolean;
  teleports?: boolean;
}

export interface HeldWeapon {
  type: WeaponType;
  uses: number;
}

export interface FighterBase {
  sheet: string;
  name: string;
  x: number;
  z: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  maxHp: number;
  state: string;
  stateTimer: number;
  attackType: string | null;
  attackHitSet: Set<string | number>;
  weapon: HeldWeapon | null;
  invulnTimer: number;
  hitFlash: number;
  bounced: boolean;
  ladderRef: LadderDef | null;
  animTick: number;
  big?: boolean;
  isBoss?: boolean;
  type?: EnemyType;
  layout?: SpriteLayout;
  phase2?: boolean;
  idx?: number;
}

export interface Player extends FighterBase {
  idx: number;
  jumpStartY: number;
  lives: number;
  score: number;
  comboStep: number;
  comboResetTimer: number;
  crouchTimer: number;
  grabTarget: Enemy | null;
  grabHits: number;
}

export interface Enemy extends FighterBase {
  id: string;
  type: EnemyType;
  layout: SpriteLayout;
  isBoss: boolean;
  big: boolean;
  speed: number;
  dmg: number;
  score: number;
  stunNeed: number;
  stunHits: number;
  aiCooldown: number;
  ladderGoalY: number;
  phase2: boolean;
  thrownBy: Player | null;
  flankSide?: number;
}

export interface WorldCrate {
  x: number;
  z: number;
  y: number;
  hp: number;
  drop: ItemType;
  hitFlash: number;
}

export interface WorldItem {
  type: ItemType;
  uses: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
}

export interface WorldProp {
  type: 'burnovMask';
  x: number;
  y: number;
  z: number;
}

export interface Afterimage {
  sheet: string;
  idx: number;
  facing: number;
  x: number;
  y: number;
  z: number;
  tint: string;
  life: number;
  maxLife: number;
}

export interface Projectile {
  owner: Player | Enemy | null;
  fromPlayer: boolean;
  type: 'knife' | 'orb' | 'flySpike';
  x: number;
  y: number;
  z: number;
  vx: number;
  dmg: number;
  life: number;
}

export interface LiveDynamite {
  owner: Player | Enemy | null;
  fromEnemy?: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  fuse: number;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  type: 'dot' | 'star' | 'bigstar' | 'ring' | 'wind';
  color: string;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface SmearArc {
  x: number;
  y: number;
  z: number;
  facing: number;
  kind: 'punch' | 'kick' | 'heavy' | 'upper' | 'knee';
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
}

export interface GroundInfo {
  floorY: number;
  pit: PitDef | null;
  gear: GearDef | null;
  conveyor: number;
}

export interface InputSnapshot {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  atkL: boolean;
  atkR: boolean;
  jump: boolean;
  upper: boolean;
  knee: boolean;
}

export interface GamepadSnapshot extends InputSnapshot {
  start: boolean;
}

export interface BossBanner {
  text: string;
  sub: string;
  timer: number;
}

export interface GameState {
  screen: ScreenMode;
  gameMode: number; // 0=1P, 1=2P A Coop, 2=2P B PvP
  difficulty: number; // 0=Practice, 1=Warrior, 2=Supreme Master
  controlMode: ControlMode;
  titleCursor: number;
  missionIdx: number;
  encounterIdx: number;
  cameraX: number;
  cameraLockX: number | null;
  goArrowTimer: number;
  exitDoorOpen: boolean;
  prologueTimer: number;
  flyingSpikeTimer: number;
  credits: number;
  hiScore: number;
  stageTimer: number;
  stageTimerTick: number;
  frame: number;
  hitstop: number;
  shakeTimer: number;
  shakeMag: number;
  introTimer: number;
  clearTimer: number;
  hatchOpen: boolean;
  hatchWarn: boolean;
  hatchTimer: number;
  hatchSlide: number;
  bossBanner: BossBanner;
  comboCount: number;
  comboTimer: number;
  players: Player[];
  enemies: Enemy[];
  crates: WorldCrate[];
  items: WorldItem[];
  props: WorldProp[];
  afterimages: Afterimage[];
  projectiles: Projectile[];
  dynamites: LiveDynamite[];
  particles: Particle[];
  smears: SmearArc[];
  floatingTexts: FloatingText[];
}
