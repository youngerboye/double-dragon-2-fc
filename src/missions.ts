import type { MissionConfig } from './types';

export const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    title: 'MISSION 1',
    subtitle: 'INTO THE TURF',
    story: 'THE SHADOW WARRIORS STRUCK THE STREETS. FIGHT TO THE HELIPORT!',
    tip: 'CLIMB LADDERS (W/S) AND KICK FOES OFF THE SCAFFOLD!',
    width: 1260,
    bg: 'turf',
    bgm: 'stage1',
    platforms: [{ x1: 455, x2: 785, elev: 44 }],
    ladders: [{ x: 482, elev: 44 }, { x: 758, elev: 44 }],
    pits: [],
    conveyors: [],
    gears: [],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: false,
    hasHatch: false,
    exitDoorX: 1185,
    crates: [
      { x: 250, z: 150, elev: 0, drop: 'pipe' },
      { x: 610, z: 158, elev: 44, drop: 'meat' },
      { x: 890, z: 175, elev: 0, drop: 'dynamite' }
    ],
    encounters: [
      {
        lockX: 160,
        enemies: [
          { type: 'williams', xOff: 430, z: 154 },
          { type: 'williams', xOff: -25, z: 174 },
          { type: 'roper',    xOff: 450, z: 168, weapon: 'knife' }
        ]
      },
      {
        lockX: 430,
        enemies: [
          { type: 'linda',    xOff: 260, z: 156, elev: 44, weapon: 'whip' },
          { type: 'roper',    xOff: 160, z: 160, elev: 44 },
          { type: 'williams', xOff: 430, z: 176, elev: 0 }
        ]
      },
      {
        lockX: 834,
        isBoss: true,
        bossName: 'BURNOV',
        enemies: [
          { type: 'burnov',   xOff: 375, z: 164, isBoss: true },
          { type: 'williams', xOff: 435, z: 148 }
        ]
      }
    ]
  },
  {
    id: 2,
    title: 'MISSION 2',
    subtitle: 'AT THE HELIPORT',
    story: 'THE ENEMY CHOPPER IS ABOUT TO TAKE OFF FROM THE ROOFTOP!',
    tip: 'JUMP OVER THE ROOFTOP CHASM OR THROW FOES IN!',
    width: 1260,
    bg: 'heliport',
    bgm: 'stage2',
    platforms: [{ x1: 210, x2: 410, elev: 36 }],
    ladders: [{ x: 230, elev: 36 }],
    pits: [{ x1: 550, x2: 616, kind: 'chasm' }],
    conveyors: [],
    gears: [],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: false,
    hasHatch: false,
    exitDoorX: 1185,
    crates: [
      { x: 310, z: 156, elev: 36, drop: 'knife' },
      { x: 740, z: 152, elev: 0, drop: 'meat' },
      { x: 960, z: 180, elev: 0, drop: 'pipe' }
    ],
    encounters: [
      {
        lockX: 160,
        enemies: [
          { type: 'roper', xOff: 430, z: 155, weapon: 'pipe' },
          { type: 'linda', xOff: 160, z: 158, elev: 36, weapon: 'whip' },
          { type: 'ninja', xOff: -24, z: 174 }
        ]
      },
      {
        lockX: 520,
        enemies: [
          { type: 'ninja',    xOff: 380, z: 152 },
          { type: 'williams', xOff: 420, z: 174 },
          { type: 'linda',    xOff: 350, z: 166, weapon: 'whip' }
        ]
      },
      {
        lockX: 834,
        isBoss: true,
        bossName: 'ABORE',
        enemies: [
          { type: 'abore', xOff: 365, z: 164, isBoss: true },
          { type: 'ninja', xOff: -24, z: 152 }
        ]
      }
    ]
  },
  {
    id: 3,
    title: 'MISSION 3',
    subtitle: 'BATTLE IN THE CHOPPER',
    story: 'STOWED ABOARD THE ASSAULT CHOPPER HIGH ABOVE THE CLOUDS!',
    tip: 'HOLD AGAINST HATCH SUCTION OR KNOCK FOES OUT!',
    width: 426,
    bg: 'chopper',
    bgm: 'stage2',
    platforms: [],
    ladders: [],
    pits: [],
    conveyors: [],
    gears: [],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: false,
    hasHatch: true,
    exitDoorX: null,
    crates: [
      { x: 96, z: 156, elev: 0, drop: 'meat' },
      { x: 205, z: 182, elev: 0, drop: 'dynamite' }
    ],
    encounters: [
      {
        lockX: 0,
        hatchActive: true,
        enemies: [
          { type: 'linda', xOff: 320, z: 154, weapon: 'whip' },
          { type: 'roper', xOff: 355, z: 176, weapon: 'knife' },
          { type: 'ninja', xOff: 28,  z: 168 }
        ]
      },
      {
        lockX: 0,
        hatchActive: true,
        isBoss: true,
        bossName: 'ABORE',
        enemies: [
          { type: 'abore', xOff: 330, z: 164, isBoss: true },
          { type: 'linda', xOff: 365, z: 150, weapon: 'whip' }
        ]
      }
    ]
  },
  {
    id: 4,
    title: 'MISSION 4',
    subtitle: 'UNDERSEA BASE',
    story: 'INFILTRATING THE SECRET UNDERSEA FORTRESS... WATCH THE CEILING!',
    tip: 'DODGE DROPPING SPIKE PISTONS - OR UPPERCUT FOES INTO THEM!',
    width: 1260,
    bg: 'traproom',
    bgm: 'stage3',
    platforms: [],
    ladders: [],
    pits: [],
    conveyors: [],
    gears: [],
    // Classic FC Mission 4: Low spiked ceiling pistons that drop rhythmically AND impale uppercutted foes!
    ceilingSpikes: [
      { x1: 230, x2: 335, phase: 0 },
      { x1: 520, x2: 635, phase: 80 },
      { x1: 940, x2: 1065, phase: 40 }
    ],
    vanishPlatforms: [],
    flyingSpikes: false,
    hasHatch: false,
    exitDoorX: 1185,
    crates: [
      { x: 160, z: 166, elev: 0, drop: 'pipe' },
      { x: 455, z: 154, elev: 0, drop: 'meat' },
      { x: 855, z: 178, elev: 0, drop: 'meat' }
    ],
    encounters: [
      {
        lockX: 160,
        enemies: [
          { type: 'roper', xOff: 420, z: 156, weapon: 'dynamite' },
          { type: 'linda', xOff: -24, z: 174, weapon: 'whip' },
          { type: 'williams', xOff: 445, z: 164 }
        ]
      },
      {
        lockX: 460,
        enemies: [
          { type: 'ninja', xOff: 410, z: 152 },
          { type: 'roper', xOff: -24, z: 170, weapon: 'knife' },
          { type: 'linda', xOff: 435, z: 168, weapon: 'whip' }
        ]
      },
      {
        lockX: 834,
        isBoss: true,
        bossName: 'BURNOV MK-II',
        enemies: [
          { type: 'burnov', xOff: 360, z: 164, isBoss: true },
          { type: 'roper',  xOff: -24, z: 152, weapon: 'knife' }
        ]
      }
    ]
  },
  {
    id: 5,
    title: 'MISSION 5',
    subtitle: 'THE TRAP ROOM',
    story: 'THE INFAMOUS GEAR CHAMBER! CONVEYORS, GEARS, AND FLYING SPIKES!',
    tip: 'RIDE CONVEYORS, TIME THE STOPPED GEARS, DODGE FLYING SPIKES!',
    width: 1340,
    bg: 'traproom',
    bgm: 'stage3',
    platforms: [],
    ladders: [],
    pits: [{ x1: 625, x2: 885, kind: 'spikes' }],
    conveyors: [{ x1: 230, x2: 495, speed: -0.72 }],
    gears: [
      { x: 668, r: 22, elev: 8,  phase: 0 },
      { x: 730, r: 22, elev: 14, phase: 95 },
      { x: 792, r: 22, elev: 14, phase: 45 },
      { x: 850, r: 22, elev: 8,  phase: 140 }
    ],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: true,
    hasHatch: false,
    exitDoorX: 1265,
    crates: [
      { x: 190, z: 164, elev: 0, drop: 'pipe' },
      { x: 560, z: 162, elev: 0, drop: 'meat' },
      { x: 960, z: 156, elev: 0, drop: 'meat' }
    ],
    encounters: [
      {
        lockX: 170,
        enemies: [
          { type: 'roper', xOff: 420, z: 154, weapon: 'dynamite' },
          { type: 'chin',  xOff: 445, z: 174 },
          { type: 'ninja', xOff: -24, z: 162 }
        ]
      },
      {
        lockX: 914,
        isBoss: true,
        bossName: 'CHIN',
        enemies: [
          { type: 'chin',  xOff: 365, z: 162, isBoss: true },
          { type: 'ninja', xOff: 415, z: 148 },
          { type: 'linda', xOff: -24, z: 176, weapon: 'whip' }
        ]
      }
    ]
  },
  {
    id: 6,
    title: 'MISSION 6',
    subtitle: 'MANSION OF TERROR',
    story: 'PHANTOM PLATFORMS APPEAR AND VANISH OVER THE ABYSS!',
    tip: 'LEAP ACROSS VANISHING PLATFORMS BEFORE THEY BLINK OUT!',
    width: 1220,
    bg: 'sanctum',
    bgm: 'stage3',
    platforms: [],
    ladders: [],
    pits: [{ x1: 295, x2: 755, kind: 'chasm' }],
    conveyors: [],
    gears: [],
    ceilingSpikes: [],
    // Classic FC Mission 6: 5 Mystical Disappearing Floating Platforms cycling rhythmically!
    vanishPlatforms: [
      { x1: 315, x2: 392, elev: 14, slot: 0 },
      { x1: 405, x2: 482, elev: 26, slot: 1 },
      { x1: 495, x2: 572, elev: 16, slot: 2 },
      { x1: 585, x2: 662, elev: 28, slot: 3 },
      { x1: 672, x2: 745, elev: 14, slot: 4 }
    ],
    flyingSpikes: false,
    hasHatch: false,
    exitDoorX: 1145,
    crates: [
      { x: 225, z: 162, elev: 0, drop: 'meat' },
      { x: 825, z: 158, elev: 0, drop: 'meat' },
      { x: 870, z: 180, elev: 0, drop: 'pipe' }
    ],
    encounters: [
      {
        lockX: 0,
        enemies: [
          { type: 'ninja', xOff: 255, z: 156 },
          { type: 'ninja', xOff: 278, z: 174 }
        ]
      },
      {
        lockX: 794,
        isBoss: true,
        bossName: 'DOUBLE ILLUSION',
        enemies: [
          { type: 'illusion', xOff: 360, z: 154, isBoss: true },
          { type: 'illusion', xOff: 405, z: 176 }
        ]
      }
    ]
  },
  {
    id: 7,
    title: 'MISSION 7',
    subtitle: 'SHADOW SANCTUM',
    story: 'THE FINAL CONFRONTATION WITH THE MYSTERIOUS WARRIOR!',
    tip: 'MASTER BLOCK-BREAKS, KNEES, AND UPPERCUTS FOR TRUE VICTORY!',
    width: 1180,
    bg: 'sanctum',
    bgm: 'stage3',
    platforms: [],
    ladders: [],
    pits: [],
    conveyors: [],
    gears: [],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: false,
    hasHatch: false,
    exitDoorX: null,
    crates: [
      { x: 240, z: 152, elev: 0, drop: 'pipe' },
      { x: 590, z: 154, elev: 0, drop: 'meat' },
      { x: 760, z: 184, elev: 0, drop: 'meat' }
    ],
    encounters: [
      {
        lockX: 160,
        enemies: [
          { type: 'ninja', xOff: 425, z: 152 },
          { type: 'chin',  xOff: 445, z: 174 },
          { type: 'ninja', xOff: -24, z: 164 }
        ]
      },
      {
        lockX: 460,
        enemies: [
          { type: 'abore', xOff: 395, z: 160 },
          { type: 'chin',  xOff: -24, z: 174 }
        ]
      },
      {
        lockX: 754,
        isBoss: true,
        bossName: 'MYSTERIOUS WARRIOR',
        enemies: [
          { type: 'shadow', xOff: 365, z: 164, isBoss: true }
        ]
      }
    ]
  }
];
