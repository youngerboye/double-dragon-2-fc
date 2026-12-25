import type { MissionConfig } from './types';

export const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    title: 'MISSION 1',
    subtitle: 'INTO THE TURF',
    story: 'THE SHADOW WARRIORS TOOK MARIAN. BILLY LEE ENTERS THEIR TURF ALONE.',
    tip: 'GRAB CRATES/BARRELS TO THROW! DISARM FOES WITH HEAVY KNOCKDOWNS!',
    width: 1300,
    bg: 'turf',
    bgm: 'stage1',
    platforms: [{ x1: 230, x2: 430, elev: 46 }],
    ladders: [
      { x: 248, elev: 46 },
      { x: 412, elev: 46 }
    ],
    pits: [],
    conveyors: [],
    gears: [],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: false,
    hasHatch: false,
    exitDoorX: 1225,
    crates: [
      { x: 180, z: 162, elev: 0, kind: 'wood', drop: 'shovel' },
      { x: 330, z: 158, elev: 46, kind: 'wood', drop: 'meat' },
      { x: 640, z: 170, elev: 0, kind: 'barrel', drop: 'dynamite' },
      { x: 960, z: 158, elev: 0, kind: 'wood', drop: 'meat' }
    ],
    encounters: [
      {
        lockX: 140,
        enemies: [
          { type: 'williams', xOff: 425, z: 154 },
          { type: 'williams', xOff: 445, z: 174 },
          { type: 'roper', xOff: -24, z: 164, weapon: 'pipe' }
        ]
      },
      {
        lockX: 520,
        enemies: [
          { type: 'linda', xOff: 420, z: 154, weapon: 'whip' },
          { type: 'roper', xOff: 445, z: 174, weapon: 'knife' },
          { type: 'williams', xOff: -24, z: 164 }
        ]
      },
      {
        lockX: 874,
        isBoss: true,
        bossName: 'BURNOV',
        enemies: [
          { type: 'burnov', xOff: 380, z: 162, isBoss: true },
          { type: 'williams', xOff: -24, z: 176 }
        ]
      }
    ]
  },
  {
    id: 2,
    title: 'MISSION 2',
    subtitle: 'AT THE HELIPORT',
    story: 'ASCENDING THE ROOFTOP HELIPORT TO INTERCEPT THE ESCAPE CHOPPER!',
    tip: 'WATCH THE HIGH ROOFTOP CHASM! USE BARRELS & CYCLONE KICKS!',
    width: 1320,
    bg: 'heliport',
    bgm: 'stage2',
    platforms: [
      { x1: 210, x2: 390, elev: 44 },
      { x1: 680, x2: 860, elev: 44 }
    ],
    ladders: [
      { x: 228, elev: 44 },
      { x: 698, elev: 44 }
    ],
    pits: [{ x1: 470, x2: 545, kind: 'chasm' }],
    conveyors: [],
    gears: [],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: false,
    hasHatch: false,
    exitDoorX: 1245,
    crates: [
      { x: 185, z: 174, elev: 0, kind: 'wood', drop: 'chain' },
      { x: 300, z: 160, elev: 44, kind: 'wood', drop: 'knife' },
      { x: 770, z: 160, elev: 44, kind: 'wood', drop: 'meat' },
      { x: 960, z: 178, elev: 0, kind: 'barrel', drop: 'dynamite' }
    ],
    encounters: [
      {
        lockX: 35,
        enemies: [
          { type: 'ninja', xOff: 380, z: 152 },
          { type: 'roper', xOff: 405, z: 174, weapon: 'shovel' },
          { type: 'linda', xOff: -16, z: 162, weapon: 'whip' }
        ]
      },
      {
        lockX: 580,
        enemies: [
          { type: 'ninja', xOff: 420, z: 154 },
          { type: 'linda', xOff: 445, z: 172, weapon: 'whip' },
          { type: 'roper', xOff: -10, z: 166, weapon: 'dynamite' }
        ]
      },
      {
        lockX: 894,
        isBoss: true,
        bossName: 'ABORE',
        enemies: [
          { type: 'abore', xOff: 375, z: 162, isBoss: true },
          { type: 'ninja', xOff: -24, z: 152 }
        ]
      }
    ]
  },
  {
    id: 3,
    title: 'MISSION 3',
    subtitle: 'BATTLE IN THE CHOPPER',
    story: 'HIGH ABOVE THE CITY IN THE ASSAULT CHOPPER! HOLD ON WHEN THE HATCH OPENS!',
    tip: 'WHEN HATCH OPENS, FIGHT THE WIND OR LAUNCH ENEMIES OUT THE DOOR!',
    cutsceneBefore: 'chopperBoard',
    width: 426,
    bg: 'chopper',
    bgm: 'chopper',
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
      { x: 110, z: 154, elev: 0, kind: 'barrel', drop: 'meat' },
      { x: 245, z: 184, elev: 0, kind: 'wood', drop: 'chain' }
    ],
    encounters: [
      {
        lockX: 0,
        hatchActive: true,
        enemies: [
          { type: 'williams', xOff: 350, z: 152 },
          { type: 'linda', xOff: 370, z: 174, weapon: 'whip' },
          { type: 'roper', xOff: 390, z: 162, weapon: 'knife' }
        ]
      },
      {
        lockX: 0,
        isBoss: true,
        bossName: 'CHOPPER SQUAD',
        hatchActive: true,
        enemies: [
          { type: 'abore', xOff: 335, z: 162, isBoss: true },
          { type: 'ninja', xOff: 375, z: 148 },
          { type: 'ninja', xOff: 375, z: 180 }
        ]
      }
    ]
  },
  {
    id: 4,
    title: 'MISSION 4',
    subtitle: 'UNDERSEA BASE',
    story: 'INFILTRATING THE SECRET UNDERSEA FORTRESS... WATCH THE SPIKED CEILING!',
    tip: 'UPPERCUT OR THROW FOES UP INTO THE SPIKED CEILING FOR INSTANT CRUSH!',
    width: 1260,
    bg: 'traproom',
    bgm: 'stage2',
    platforms: [],
    ladders: [],
    pits: [],
    conveyors: [],
    gears: [],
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
      { x: 160, z: 166, elev: 0, kind: 'wood', drop: 'shovel' },
      { x: 455, z: 154, elev: 0, kind: 'barrel', drop: 'meat' },
      { x: 855, z: 178, elev: 0, kind: 'wood', drop: 'meat' }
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
          { type: 'linda', xOff: 435, z: 168, weapon: 'chain' }
        ]
      },
      {
        lockX: 834,
        isBoss: true,
        bossName: 'BURNOV MK-II',
        enemies: [
          { type: 'burnov', xOff: 360, z: 164, isBoss: true },
          { type: 'roper', xOff: -24, z: 152, weapon: 'knife' }
        ]
      }
    ]
  },
  {
    id: 5,
    title: 'MISSION 5',
    subtitle: 'FOREST CONVOY TRUCK',
    story: 'A HIGH-SPEED ENEMY CONVOY ROARS THROUGH THE FOREST OF DEATH!',
    tip: 'STAY ON THE SPEEDING TRUCK ROOF! KNOCK FOES OFF THE EDGES FOR ROAD KO!',
    cutsceneBefore: 'convoyChase',
    stageSpecial: 'truck',
    width: 426,
    bg: 'turf',
    bgm: 'chopper',
    platforms: [],
    ladders: [],
    pits: [
      { x1: -200, x2: 46, kind: 'highway' },
      { x1: 380, x2: 650, kind: 'highway' }
    ],
    conveyors: [],
    gears: [],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: false,
    hasHatch: false,
    exitDoorX: null,
    crates: [
      { x: 112, z: 154, elev: 0, kind: 'barrel', drop: 'chain' },
      { x: 310, z: 180, elev: 0, kind: 'wood', drop: 'meat' }
    ],
    encounters: [
      {
        lockX: 0,
        enemies: [
          { type: 'roper', xOff: 330, z: 154, weapon: 'knife' },
          { type: 'williams', xOff: 92, z: 178 },
          { type: 'linda', xOff: 342, z: 170, weapon: 'whip' }
        ]
      },
      {
        lockX: 0,
        enemies: [
          { type: 'ninja', xOff: 345, z: 154 },
          { type: 'roper', xOff: 84, z: 166, weapon: 'dynamite' },
          { type: 'chin', xOff: 335, z: 178 }
        ]
      },
      {
        lockX: 0,
        isBoss: true,
        bossName: 'CONVOY ABORE',
        enemies: [
          { type: 'abore', xOff: 330, z: 162, isBoss: true },
          { type: 'ninja', xOff: 92, z: 152 }
        ]
      }
    ]
  },
  {
    id: 6,
    title: 'MISSION 6',
    subtitle: 'THE TRAP ROOM',
    story: 'THE INFAMOUS GEAR CHAMBER! CONVEYORS, GEARS, AND FLYING WALL SPIKES!',
    tip: 'RIDE CONVEYORS, TIME THE STOPPED GEARS, DODGE FLYING SPIKES!',
    width: 1340,
    bg: 'traproom',
    bgm: 'stage3',
    platforms: [],
    ladders: [],
    pits: [{ x1: 625, x2: 885, kind: 'spikes' }],
    conveyors: [{ x1: 230, x2: 495, speed: -0.72 }],
    gears: [
      { x: 668, r: 22, elev: 8, phase: 0 },
      { x: 730, r: 22, elev: 14, phase: 95 },
      { x: 792, r: 22, elev: 14, phase: 45 },
      { x: 850, r: 22, elev: 8, phase: 140 }
    ],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: true,
    hasHatch: false,
    exitDoorX: 1265,
    crates: [
      { x: 190, z: 164, elev: 0, kind: 'wood', drop: 'shovel' },
      { x: 560, z: 162, elev: 0, kind: 'barrel', drop: 'meat' },
      { x: 960, z: 156, elev: 0, kind: 'wood', drop: 'meat' }
    ],
    encounters: [
      {
        lockX: 170,
        enemies: [
          { type: 'roper', xOff: 420, z: 154, weapon: 'dynamite' },
          { type: 'chin', xOff: 445, z: 174 },
          { type: 'ninja', xOff: -24, z: 162 }
        ]
      },
      {
        lockX: 914,
        isBoss: true,
        bossName: 'CHIN',
        enemies: [
          { type: 'chin', xOff: 365, z: 162, isBoss: true },
          { type: 'ninja', xOff: 415, z: 148 },
          { type: 'linda', xOff: -10, z: 176, weapon: 'whip' }
        ]
      }
    ]
  },
  {
    id: 7,
    title: 'MISSION 7',
    subtitle: 'VERTICAL ELEVATOR SHAFT',
    story: 'ASCENDING THE DARK TOWER STEEL ELEVATOR SHAFT TOWARD THE MANSION!',
    tip: 'HOLD THE RISING PLATFORM! THROW ENEMIES OFF INTO THE SHAFT ABYSS!',
    stageSpecial: 'elevator',
    width: 426,
    bg: 'traproom',
    bgm: 'stage3',
    platforms: [],
    ladders: [],
    pits: [
      { x1: -200, x2: 56, kind: 'shaft' },
      { x1: 370, x2: 650, kind: 'shaft' }
    ],
    conveyors: [],
    gears: [],
    ceilingSpikes: [],
    vanishPlatforms: [],
    flyingSpikes: false,
    hasHatch: false,
    exitDoorX: null,
    crates: [
      { x: 118, z: 154, elev: 0, kind: 'barrel', drop: 'shovel' },
      { x: 308, z: 178, elev: 0, kind: 'wood', drop: 'meat' }
    ],
    encounters: [
      {
        lockX: 0,
        enemies: [
          { type: 'ninja', xOff: 332, z: 154 },
          { type: 'linda', xOff: 98, z: 176, weapon: 'chain' },
          { type: 'roper', xOff: 325, z: 174, weapon: 'knife' }
        ]
      },
      {
        lockX: 0,
        enemies: [
          { type: 'chin', xOff: 335, z: 154 },
          { type: 'chin', xOff: 96, z: 176 }
        ]
      },
      {
        lockX: 0,
        isBoss: true,
        bossName: 'SHAFT GUARDIANS',
        enemies: [
          { type: 'burnov', xOff: 330, z: 158, isBoss: true },
          { type: 'abore', xOff: 98, z: 172 }
        ]
      }
    ]
  },
  {
    id: 8,
    title: 'MISSION 8',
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
      { x: 225, z: 162, elev: 0, kind: 'wood', drop: 'meat' },
      { x: 825, z: 158, elev: 0, kind: 'barrel', drop: 'meat' },
      { x: 870, z: 180, elev: 0, kind: 'wood', drop: 'chain' }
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
    id: 9,
    title: 'MISSION 9',
    subtitle: 'FINAL CONFRONTATION',
    story: 'THE SHADOW SANCTUM AWAITS! FACE THE MYSTERIOUS WARRIOR TO AVENGE MARIAN!',
    tip: 'MASTER BLOCK-BREAKS, KNEES, AND UPPERCUTS FOR THE TRUE ENDING!',
    cutsceneBefore: 'sanctumGate',
    width: 1180,
    bg: 'sanctum',
    bgm: 'stage3',
    bossBgm: 'finalBoss',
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
      { x: 240, z: 152, elev: 0, kind: 'barrel', drop: 'shovel' },
      { x: 590, z: 154, elev: 0, kind: 'wood', drop: 'meat' },
      { x: 760, z: 184, elev: 0, kind: 'barrel', drop: 'meat' }
    ],
    encounters: [
      {
        lockX: 160,
        enemies: [
          { type: 'ninja', xOff: 425, z: 152 },
          { type: 'chin', xOff: 445, z: 174 },
          { type: 'roper', xOff: -24, z: 164, weapon: 'dynamite' }
        ]
      },
      {
        lockX: 460,
        enemies: [
          { type: 'abore', xOff: 395, z: 160 },
          { type: 'chin', xOff: -24, z: 174 }
        ]
      },
      {
        lockX: 754,
        isBoss: true,
        bossName: 'MYSTERIOUS WARRIOR',
        enemies: [{ type: 'shadow', xOff: 365, z: 164, isBoss: true }]
      }
    ]
  }
];
